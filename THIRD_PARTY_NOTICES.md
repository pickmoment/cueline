# Third-party notices

## pooltool

Portions of `src/physics.ts` are adapted from [pooltool](https://github.com/ekiefl/pooltool), commit `6004a1fdfe0261bb7e9310e2d5f5eff965f93626`, distributed under the Apache License, Version 2.0. The repository identifies Evan Kiefl and pooltool contributors as its authors. The full upstream license is included at `public/licenses/pooltool-Apache-2.0.txt` and distributed with the static application.

Adapted portions: analytical sliding/rolling/spinning velocity evolution; Han (2005) cushion collision equations; instantaneous point cue strike and squirt formulas; speed-dependent Alciatore ball-ball friction fit. Changes: TypeScript implementation in SI units, planar center positions with three-axis rotation, different data structures, continuous collision detection inside split friction steps, user-configurable parameters, quaternion rendering and invariant tests. This is not pooltool itself and is not an assertion of matching every pooltool simulation or of upstream endorsement.

References exposed in the app and documentation:

- Inhwan Han (2005), *Dynamics in Carom and Three Cushion Billiards*.
- Evan Kiefl, [The physics of pool](https://ekiefl.github.io/2020/04/24/pooltool-theory/).
- David Alciatore, technical proofs A-14 (ball friction), A-30 (cue impulse), A-31 (squirt), linked from [Dr. Dave Pool Info](https://drdavepoolinfo.com/).

The cloth and cushion defaults assume a maintained, relatively fast carom table rather than measurements of a particular venue. Rolling friction is adjusted to 0.008; other stated defaults remain explicit modelling assumptions.
