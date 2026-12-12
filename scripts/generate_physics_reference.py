"""Generate numeric parity fixtures from an independently checked-out pooltool tree.
Usage: python3 scripts/generate_physics_reference.py /path/to/pooltool
Development-only; requires numpy. Does not import or modify pooltool itself.
"""
import ast
import json
import math
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace
import numpy as np

root = Path(sys.argv[1])

def rotate(v, phi):
    c, s = math.cos(phi), math.sin(phi)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]) @ v

def unit(v):
    return v / np.linalg.norm(v) if np.linalg.norm(v) else v.copy()

ptmath = SimpleNamespace(angle=lambda v: math.atan2(v[1], v[0]) % (2 * math.pi), coordinate_rotation=rotate, cross=np.cross, unit_vector=unit, norm3d=np.linalg.norm)
scope = dict(np=np, ptmath=ptmath, const=SimpleNamespace(EPS=1e-12), NDArray=np.ndarray, get_ball_cushion_restitution=lambda rvw, e: e, get_ball_cushion_friction=lambda rvw, mu: mu, surface_velocity_vw=lambda v, w, n, r: v + np.cross(w, r * n), rel_velocity=lambda rvw, r: rvw[1] + np.cross(rvw[2], [0, 0, -r]))

def load(path, names):
    tree = ast.parse((root / path).read_text())
    nodes = []
    for node in tree.body:
        if isinstance(node, ast.FunctionDef) and node.name in names:
            node.decorator_list = []
            nodes.append(node)
    exec(compile(ast.Module(body=nodes, type_ignores=[]), str(root / path), 'exec'), scope)

load('pooltool/physics/resolve/ball_cushion/han_2005/model.py', ['han2005'])
load('pooltool/physics/evolve/__init__.py', ['_evolve_slide_state', '_evolve_roll_state', '_evolve_perpendicular_spin_component', '_evolve_perpendicular_spin_state'])
load('pooltool/physics/resolve/stick_ball/instantaneous_point/__init__.py', ['cue_strike'])
load('pooltool/physics/resolve/stick_ball/squirt.py', ['get_squirt_angle'])
load('pooltool/physics/resolve/ball_ball/frictional_inelastic/__init__.py', ['_resolve_ball_ball_x_normal'])
r, m, g = .03075, .210, 9.81
fixture = {'upstream': 'https://github.com/ekiefl/pooltool', 'commit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip(), 'radius': r, 'mass': m, 'cushion': [], 'cloth': [], 'cue': [], 'ballCollision': []}
for v, w, normal in [([2.1, .7, 0], [4, 32, 18], [1, 0, 0]), ([1.2, -1.7, 0], [-18, 12, -33], [0, -1, 0]), ([-2, .8, 0], [2, -30, 40], [-1, 0, 0])]:
    rvw = np.array([[1., .6, r], v, w], dtype=float)
    output = scope['han2005'](rvw.copy(), np.array(normal, dtype=float), r, m, r * 1.27, .85, .15)
    fixture['cushion'].append(dict(v=v, w=w, normal=normal, expectedV=output[1].tolist(), expectedW=output[2].tolist()))
for v, w, duration in [([2., .3, 0], [1., -12., 35.], .04), ([.8, 1.1, 0], [-9., 18., -20.], .025)]:
    rvw = np.array([[1., .6, r], v, w], dtype=float)
    output = scope['_evolve_slide_state'](rvw.copy(), r, m, .2, 10.9 * 2 * r / (5 * g), g, duration)
    fixture['cloth'].append(dict(v=v, w=w, duration=duration, expectedV=output[1].tolist(), expectedW=output[2].tolist()))
# Physical cue speeds keep parity cases independent of the UI power mapping.
for x, y, v0, phi in [(.3, .2, 1.7729732431679415, .4), (-.35, -.25, 2.8299477474317545, 1.2)]:
    q = r * np.array([-x, math.sqrt(1 - x*x - y*y), y])
    v, w = scope['cue_strike'](m, .54, r, v0, phi * 180 / math.pi, 0, q)
    squirt = scope['get_squirt_angle'](m, .006, -x, 1)
    v = rotate(v, squirt)
    fixture['cue'].append(dict(x=x, y=y, cueSpeed=v0, phi=phi, expectedV=v.tolist(), expectedW=w.tolist()))
for v1, w1, v2, w2 in [([2, .4, 0], [2, 30, 20], [-.2, .1, 0], [-3, 2, -12]), ([1, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0])]:
    n = np.array([1., 0, 0])
    rel = scope['surface_velocity_vw'](np.array([0., v1[1], 0]), np.array(w1), n, r) - scope['surface_velocity_vw'](np.array([0., v2[1], 0]), np.array(w2), -n, r)
    mu = .009951 + .108 * math.exp(-1.088 * np.linalg.norm(rel))
    outputs = scope['_resolve_ball_ball_x_normal'](np.array(v1, dtype=float), np.array(w1, dtype=float), m, r, np.array(v2, dtype=float), np.array(w2, dtype=float), m, r, mu, .95)
    # Planar variants discard vertical center velocities after resolving the 3D impulse.
    expected = [out.tolist() for out in outputs]; expected[0][2] = 0.; expected[2][2] = 0.
    fixture['ballCollision'].append(dict(v1=v1, w1=w1, v2=v2, w2=w2, expected=expected))
Path('src/fixtures/pooltool-reference.json').write_text(json.dumps(fixture, indent=2) + '\n')
print('Generated', len(fixture['cushion']) + len(fixture['cloth']) + len(fixture['cue']) + len(fixture['ballCollision']), 'upstream parity cases')
