import { it, expect } from 'vitest'
import { webpName, animName } from './media-name.js'
it('cambia la extensión', () => {
  expect(webpName('0001-2gPfomN.gif')).toBe('0001-2gPfomN.webp')
  expect(animName('a.gif', 'gif')).toBe('a.gif')
  expect(animName('a.gif')).toBe('a.webp')
})
