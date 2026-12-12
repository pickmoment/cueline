import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { Ball, Mode, Point } from './engine';
import type { CueBallColor } from './cueBall';
import type { ShotSettings } from './simulation';
import { BALL_DRAG_SLOP, TIP_HOLD_MS, tipFromDrag } from './tipGesture';

type Gesture = {
  pointerId: number; ball: Ball; original: Ball[]; kind: 'pending' | 'move' | 'tip';
  start: Point; tip: Point;
};
type Props = {
  positionLocked?: boolean;
  balls: Ball[]; mode: Mode; settings: ShotSettings; disabled: boolean;
  svgRef: RefObject<SVGSVGElement | null>; rootRef: RefObject<HTMLDivElement | null>;
  onMove: (id: string, point: Point) => void; onCommit: (original: Ball[]) => void;
  onSelect: (id: string) => void; onCueSelect: (color: CueBallColor) => void;
  onChange: (change: Partial<ShotSettings>) => void; onAdjustingChange: (active: boolean) => void;
};
export default function useBallGestures(p: Props) {
  const gesture = useRef<Gesture | null>(null), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tipPosition, setTipPosition] = useState<Point | null>(null);
  const clearTimer = () => { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => () => {
    clearTimer();
    if (gesture.current) p.onAdjustingChange(false);
  }, [p.onAdjustingChange]);
  useEffect(() => {
    clearTimer();
    if (gesture.current) { gesture.current = null; setTipPosition(null); p.onAdjustingChange(false); }
  }, [p.disabled, p.positionLocked, p.mode, p.onAdjustingChange]);

  function start(event: PointerEvent<SVGGElement>, ball: Ball) {
    if (p.disabled || gesture.current || event.button !== 0) return;
    event.preventDefault(); p.onSelect(ball.id);
    const next: Gesture = {
      pointerId: event.pointerId, ball, original: p.balls.map(b => ({ ...b })), kind: 'pending',
      start: { x: event.clientX, y: event.clientY }, tip: { x: p.settings.tipX, y: p.settings.tipY },
    };
    gesture.current = next;
    event.currentTarget.setPointerCapture(event.pointerId);
    p.onAdjustingChange(true);
    if (ball.id !== 'cue') return;
    timer.current = setTimeout(() => {
      timer.current = null;
      if (gesture.current !== next || next.kind !== 'pending') return;
      const rect = p.rootRef.current?.getBoundingClientRect(); if (!rect) return;
      next.kind = 'tip';
      const x = next.start.x - rect.left, y = next.start.y - rect.top;
      setTipPosition({
        x: Math.max(8, Math.min(rect.width - 144, x + 164 < rect.width ? x + 28 : x - 164)),
        y: Math.max(8, Math.min(rect.height - 164, y - 78)),
      });
    }, TIP_HOLD_MS);
  }
  function move(event: PointerEvent) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const delta = { x: event.clientX - current.start.x, y: event.clientY - current.start.y };
    if (current.kind === 'tip') {
      const tip = tipFromDrag(current.tip, delta);
      p.onChange({ tipX: tip.x, tipY: tip.y });
      return;
    }
    if (current.kind === 'pending') {
      if (Math.hypot(delta.x, delta.y) <= BALL_DRAG_SLOP) return;
      if (p.positionLocked) return;
      clearTimer(); current.kind = 'move';
    }
    const matrix = p.svgRef.current?.getScreenCTM(); if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    p.onMove(current.ball.id, { x: point.x, y: point.y });
  }
  function end(event: PointerEvent) {
    if (!gesture.current || gesture.current.pointerId !== event.pointerId) return;
    if (event.type === 'pointerup') move(event);
    const current = gesture.current;
    clearTimer(); gesture.current = null; setTipPosition(null); p.onAdjustingChange(false);
    if (current.kind === 'move') p.onCommit(current.original);
    if (current.kind === 'pending' && event.type === 'pointerup' && !current.ball.id.startsWith('red')) {
      p.onCueSelect(current.ball.color === '#f2c950' ? 'yellow' : 'white');
    }
  }
  return { start, move, end, tipPosition };
}
