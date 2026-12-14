// Gym-Bro — vista previa de la tarjeta de resumen y botón para compartirla.
import { useEffect, useRef, useState } from 'react'
import { summaryData, drawShareCard } from '../lib/share-card.js'
import { shareImage } from '../lib/mobile.js'
import { tap } from '../lib/haptics.js'
import { Button } from './ui.jsx'

export default function ShareCard({ w, S, prs = [], close }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const c = ref.current
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#30d158'
    drawShareCard(c.getContext('2d'), summaryData(w, S, prs), accent.startsWith('#') ? accent : '#30d158')
  }, [w, S, prs])
  const share = async () => {
    tap(); setBusy(true)
    try { await shareImage(ref.current.toDataURL('image/png'), `gymbro-${w.d}.png`) } catch (e) { /* cancelado */ }
    setBusy(false)
  }
  return <div className="gb-share">
    <canvas ref={ref} width={1080} height={1350} />
    <Button variant="primary" icon="upload" className="press" disabled={busy} onClick={share} style={{ minHeight: 52 }}>Compartir</Button>
    {close && <><div style={{ height: 8 }} /><Button variant="ghost" onClick={close}>Cerrar</Button></>}
  </div>
}
