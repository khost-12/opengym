// Gym-Bro — anillo de progreso animado (SVG). value 0…1; el centro muestra los children.
import { ringGeometry } from '../lib/ring.js'

export default function ProgressRing({ value = 0, size = 120, stroke = 10, color = 'var(--acc)', track = 'var(--surface-2)', children, className = '' }) {
  const { r, c, offset, center } = ringGeometry(size, stroke, value)
  return <div className={'pring ' + className} style={{ width: size, height: size }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={center} cy={center} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle className="pring-arc" cx={center} cy={center} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset}
        style={{ '--c': c }} transform={`rotate(-90 ${center} ${center})`} />
    </svg>
    <div className="pring-in">{children}</div>
  </div>
}
