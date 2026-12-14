// Gym-Bro — partículas del festejo (PR, fin de entreno). Generación pura y determinística
// con semilla, así el componente solo las dibuja y el test puede verificarlas.
export const CONFETTI_COLORS = ['var(--acc)', '#ffffff', '#30d158', '#a6f4b8', '#ffd60a']

// PRNG mulberry32
export function rng(seed = 1) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function confettiPieces(count = 40, seed = 7) {
  const r = rng(seed)
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.round(r() * 100),                       // % horizontal de salida
    dx: Math.round((r() - 0.5) * 160),              // deriva lateral en px
    delay: Math.round(r() * 250),                   // ms
    dur: 900 + Math.round(r() * 700),               // ms
    rot: Math.round(r() * 720 - 360),               // grados
    size: 6 + Math.round(r() * 6),                  // px
    round: r() > 0.6,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  }))
}

// Cuánto festejar según lo logrado.
export function celebrationLevel({ prs = 0, e1prs = 0 } = {}) {
  if (prs > 0) return 'pr'
  if (e1prs > 0) return 'small'
  return 'done'
}
