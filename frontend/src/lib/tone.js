// One meaning per colour across the app: green = good or done, blue = normal / no change,
// orange = pay attention, red = danger. The accent colour is for actions, not for verdicts,
// so a pink accent never turns "your sleep was good" pink. CSS tokens live in index.css.
export const TONE = { good: 'var(--good)', neutral: 'var(--neutral)', warn: 'var(--warn)', bad: 'var(--bad)' }

// Watch readiness levels → tone. "ok" means "train as usual": neutral, not a warning.
export const readinessTone = level => ({ good: 'good', ok: 'neutral', low: 'warn' })[level] || null

// A week-over-week change. betterWhen = 1 when up is good (steps, sleep), -1 when down is
// good (resting pulse).
export const trendTone = (d, betterWhen = 1) => (!d ? 'neutral' : d * betterWhen > 0 ? 'good' : 'warn')
