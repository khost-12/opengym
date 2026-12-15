// WCAG 2 contrast for the theme tokens. Text colours in index.css are often semi-transparent
// (rgba), so they are blended over the background they sit on before measuring.
export function parseColor(str) {
  const s = String(str).trim()
  let m = s.match(/^#([0-9a-f]{6})$/i)
  if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).concat(1)
  m = s.match(/^rgba?\(([^)]+)\)$/i)
  if (m) {
    const p = m[1].split(',').map(x => parseFloat(x))
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]
  }
  throw new Error('Unsupported colour: ' + str)
}

export function blend(fg, bg) {
  const [r, g, b, a] = parseColor(fg)
  const [R, G, B] = parseColor(bg)
  return [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)]
}

function lum(rgb) {
  const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// contrast(text, background) → ratio such as 4.5
export function contrast(fg, bg) {
  const a = lum(blend(fg, bg)), b = lum(parseColor(bg).slice(0, 3))
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

// Pull `--name: value` pairs out of one CSS rule body.
export function tokens(css, selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m0 = new RegExp(esc + '\\s*\\{').exec(css)
  if (!m0) return {}
  const i = m0.index
  const body = css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i))
  const out = {}
  for (const decl of body.replace(/\/\*[\s\S]*?\*\//g, '').split(';')) {
    const m = decl.match(/--([a-z0-9-]+)\s*:\s*(.+)/i)
    if (m) out[m[1]] = m[2].trim()
  }
  return out
}
