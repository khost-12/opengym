// A number and its unit must never end up on different lines ("19" / "% más volumen").
// U+00A0 is a no-break space: it looks like a space but the browser won't wrap there.
export const NBSP = ' '
export const withUnit = (n, unit) => `${n}${NBSP}${unit}`
export const pct = n => withUnit(n, '%')
