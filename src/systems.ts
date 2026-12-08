/** Corner-5 arithmetic only; callers must obtain numbers from the same system's scale. */
export function fiveAndHalf(departure: number, arrival: number) {
  return departure - arrival;
}
/** Bottom-cushion reflection in normalized 0..1 coordinates, for point balls and zero spin. */
export function mirrorBounce(source: { x: number; y: number }, target: { x: number; y: number }) {
  const mirrorY = 2 - target.y;
  const t = (1 - source.y) / (mirrorY - source.y);
  return { x: source.x + (target.x - source.x) * t, y: 1, mirrorY };
}

export type LessonPoint = { x: number; y: number };
/** Corner-5 reference numbering, displayed at 10× the reference handout values. */
export function systemTableLayout(departure: number, arrival: number, flipped = false) {
  const aim = fiveAndHalf(departure, arrival);
  const valid = aim >= 10 && aim <= 60 && arrival >= 10 && arrival <= 50;
  const departurePoint = departure <= 50
    ? { x: (50 - departure) * 25, y: -30 }
    : { x: -30, y: (departure - 50) * 12.5 };
  const aimPoint = { x: 1000 - aim * 12.5, y: 530 };
  const cue = { x: departurePoint.x + (aimPoint.x - departurePoint.x) * .2, y: departurePoint.y + (aimPoint.y - departurePoint.y) * .2 };
  const firstT = (500 - departurePoint.y) / (aimPoint.y - departurePoint.y);
  const first = { x: departurePoint.x + (aimPoint.x - departurePoint.x) * firstT, y: 500 };
  const third = { x: 1000 - arrival * 12.5, y: 0 };
  // The connecting track illustrates system order; it is not a calibrated physical prediction.
  const second = { x: 1000, y: 500 * (1000 - third.x) / (2000 - first.x - third.x) };
  const transform = (point: LessonPoint) => ({ ...point, x: flipped ? 1000 - point.x : point.x });
  return { aim, valid, departurePoint: transform(departurePoint), aimPoint: transform(aimPoint), cue: transform(cue), points: [cue, first, second, third].map(transform) };
}
/** Local correction assumes the same departure number, tip and speed are maintained. */
export function localAimCorrection(departure: number, arrival: number, measured: number) {
  return fiveAndHalf(departure, arrival) + measured - arrival;
}
