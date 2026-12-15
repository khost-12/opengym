// Layout of one set row in the active workout, built for one-handed use: every control
// keeps a 48 px touch height, so on a 360 dp phone only two steppers fit next to the
// set button. A third control (effort, or the start button of a timed set) moves to a
// second line under them instead of squeezing every button down to 20 px.
export const TOUCH = 48

export function setRowLayout({ timed = false, effort = false } = {}) {
  if (timed) return { lines: 2, second: 'start' }
  if (effort) return { lines: 2, second: 'effort' }
  return { lines: 1, second: null }
}
