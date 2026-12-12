import { useLayoutEffect, type RefObject } from 'react';
import { W, type Ball, type Point } from './engine';
import { TABLE_LENGTH } from './physics';
import { createStrokeProfile } from './strokes';
import type { ShotSettings } from './simulation';
import { cueLayout } from './cueLayout';
import { placeFloatingPanels, type PanelRect } from './floatingPanels';

export default function useFloatingPanels(ref: RefObject<HTMLElement | null>, balls: Ball[], settings: ShotSettings, replaying: boolean) {
  useLayoutEffect(() => {
    const controller = ref.current, board = controller?.closest<HTMLElement>('.studio-board');
    const shell = board?.closest('.studio-shell'), svg = board?.querySelector<SVGSVGElement>('.billiard-table');
    if (!controller || !board || !shell || !svg) return;
    const panels = [...controller.querySelectorAll<HTMLElement>('.table-sight, .controller-inputs')];
    const update = () => {
      if (!shell.classList.contains('is-table-fullscreen')) {
        panels.forEach(panel => { panel.style.removeProperty('left'); panel.style.removeProperty('right'); panel.style.removeProperty('top'); panel.style.removeProperty('bottom'); panel.style.removeProperty('visibility'); panel.inert = false; });
        return;
      }
      const stage = board.getBoundingClientRect(), matrix = svg.getScreenCTM();
      if (!matrix || !stage.width || !stage.height) return;
      const rect = (element: Element): PanelRect => {
        const box = element.getBoundingClientRect();
        return { x: box.left - stage.left, y: box.top - stage.top, width: box.width, height: box.height };
      };
      const screen = (point: Point) => {
        const p = new DOMPoint(point.x, point.y).matrixTransform(matrix);
        return { x: p.x - stage.left, y: p.y - stage.top };
      };
      const { cue, rear, dir, butt, front } = cueLayout(balls, settings);
      // Reserve the full backswing/follow-through envelope before the shot too.
      const profile = createStrokeProfile(settings);
      const rearLength = butt + Math.max(0, profile.backswing - profile.readyGap) * W / TABLE_LENGTH;
      const frontLength = Math.max(front, (profile.readyGap + profile.followDistance) * W / TABLE_LENGTH);
      const segment = {
        start: screen({ x: cue.x + rear.x * rearLength, y: cue.y + rear.y * rearLength }),
        end: screen({ x: cue.x + dir.x * frontLength, y: cue.y + dir.y * frontLength }),
      };
      const blocked = [...board.querySelectorAll('.table-toolbar, .table-fullscreen-replay')].map(rect).filter(box => box.width && box.height);
      const visible = panels.filter(panel => getComputedStyle(panel).display !== 'none');
      const placements = placeFloatingPanels(stage.width, stage.height, visible.map(panel => {
        const box = rect(panel), sight = panel.classList.contains('table-sight');
        return {
          size: { width: box.width, height: box.height },
          current: { x: box.x, y: box.y },
          preferred: sight
            ? { x: 8, y: stage.height - box.height - (replaying ? 76 : 8) }
            : { x: stage.width - box.width - 8, y: 60 },
        };
      }), segment, balls.map(screen), blocked);
      visible.forEach((panel, i) => {
        const next = placements[i];
        panel.style.visibility = next ? 'visible' : 'hidden';
        panel.inert = !next;
        if (next) Object.assign(panel.style, { left: `${next.x}px`, top: `${next.y}px`, right: 'auto', bottom: 'auto' });
      });
    };
    const sizes = new ResizeObserver(update);
    sizes.observe(board); panels.forEach(panel => sizes.observe(panel));
    const changes = new MutationObserver(update);
    changes.observe(shell, { attributes: true, attributeFilter: ['class'] });
    changes.observe(svg, { attributes: true, attributeFilter: ['style'] });
    update();
    return () => { sizes.disconnect(); changes.disconnect(); };
  }, [ref, balls, settings, replaying]);
}
