// Gym-Bro — conecta el plugin nativo con el estado. La lógica vive en watch.js (con tests).
import { useStore } from '../store/useStore.js'
import { watchStatus, watchRead } from './mobile.js'
import { applySync, syncWindow, shouldAutoSync, watchState } from './watch.js'

let running = null
export function syncWatch({ force = false } = {}) {
  if (running) return running
  running = (async () => {
    const { S, update } = useStore.getState()
    const now = Date.now()
    if (!force && !shouldAutoSync(S.watch, now)) return { skipped: true }
    const st = await watchStatus()
    if (!st.available || !st.granted) return { ok: false, status: st }
    const { start, end } = syncWindow(watchState(S).lastSync, now)
    const raw = await watchRead(start, end)
    update(s => { applySync(s, raw, now, s.profile?.age) })
    return { ok: true, raw: { steps: raw.steps?.length || 0, hr: raw.hr?.length || 0, sleep: raw.sleep?.length || 0, errors: raw.errors || [] } }
  })().finally(() => { running = null })
  return running
}
