import { describe, it, expect, vi } from 'vitest'
import { patternFor, PATTERNS, setHaptics, vibrate } from './haptics.js'

vi.mock('@capacitor/haptics', () => { throw new Error('no native') })

describe('haptics', () => {
  it('patrones conocidos y fallback', () => {
    expect(patternFor('pr')).toBe(PATTERNS.pr)
    expect(patternFor('nada')).toBe(PATTERNS.tap)
  })
  it('usa navigator.vibrate y respeta el apagado', async () => {
    const spy = vi.fn(() => true)
    vi.stubGlobal('navigator', { vibrate: spy })
    expect(await vibrate('success')).toBe(true)
    expect(spy).toHaveBeenCalledWith(PATTERNS.success)
    setHaptics(false)
    expect(await vibrate('tap')).toBe(false)
    setHaptics(true)
  })
})
