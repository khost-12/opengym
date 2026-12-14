// Gym-Bro — lluvia de confeti para festejar un PR.
import { confettiPieces } from '../lib/confetti.js'

export default function Confetti({ count = 40, seed = Date.now() % 1000 }) {
  return <div className="gb-confetti" aria-hidden="true">
    {confettiPieces(count, seed).map(p => <i key={p.id} style={{
      left: p.x + '%', width: p.size, height: p.round ? p.size : p.size * 0.45, background: p.color,
      borderRadius: p.round ? '50%' : 2, animationDelay: p.delay + 'ms', animationDuration: p.dur + 'ms',
      '--dx': p.dx + 'px', '--rot': p.rot + 'deg',
    }} />)}
  </div>
}
