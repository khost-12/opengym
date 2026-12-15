// Gym-Bro type scale: seven text sizes instead of the ~25 the CSS had grown. Each is a CSS
// variable (--fs-xs … --fs-3xl) in index.css; icons and big display numbers (onboarding,
// logo) keep their own sizes.
export const SCALE = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28, '2xl': 34, '3xl': 44 }

// Nearest step for an old px size; ties go up (bigger is easier to read mid-set).
export function stepFor(px) {
  let best = null
  for (const [k, v] of Object.entries(SCALE)) {
    const d = Math.abs(v - px)
    if (!best || d < best.d || (d === best.d && v > best.v)) best = { k, v, d }
  }
  return best.k
}

// Selectors whose font-size sizes an icon or a display number, not running text.
export const NON_TEXT = /icn|icon|logo|flame|-i\b|play|\.cir|chk|thumb-x|-ok\b|ob-num-v input|ob-pm|ring-big|gb-streak-n\b|setck \.icn/
