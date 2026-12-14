// Gym-Bro — vibraciones cortas para las microinteracciones. Usa @capacitor/haptics en el APK
// y navigator.vibrate como respaldo. Si nada está disponible, no hace nada.
export const PATTERNS = { tap: [10], select: [6], success: [12, 60, 18], warn: [30, 40, 30], pr: [20, 50, 20, 50, 40] }

export function patternFor(kind) { return PATTERNS[kind] || PATTERNS.tap }

let enabled = true
export const setHaptics = on => { enabled = on !== false }

let cap = null
const load = () => cap || (cap = import('@capacitor/haptics').catch(() => null))

export async function vibrate(kind = 'tap') {
  if (!enabled) return false
  try {
    const m = await load()
    if (m?.Haptics) {
      if (kind === 'success' || kind === 'pr') await m.Haptics.notification({ type: m.NotificationType?.Success ?? 'SUCCESS' })
      else if (kind === 'warn') await m.Haptics.notification({ type: m.NotificationType?.Warning ?? 'WARNING' })
      else await m.Haptics.impact({ style: kind === 'select' ? (m.ImpactStyle?.Light ?? 'LIGHT') : (m.ImpactStyle?.Medium ?? 'MEDIUM') })
      return true
    }
  } catch (e) { /* web sin plugin nativo */ }
  if (typeof navigator !== 'undefined' && navigator.vibrate) return navigator.vibrate(patternFor(kind))
  return false
}
export const tap = () => { vibrate('tap') }
export const success = () => { vibrate('success') }
export const prBuzz = () => { vibrate('pr') }
