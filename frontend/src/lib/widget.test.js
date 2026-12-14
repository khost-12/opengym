import { describe, it, expect } from 'vitest'
import { widgetData } from './widget.js'

const now = new Date('2026-12-16T10:00:00') // miércoles
const base = { week: { 1: 'a', 3: 'b' }, routines: [{ id: 'a', name: 'Día 1' }, { id: 'b', name: 'Día 2' }] }

describe('widget', () => {
  it('rutina de hoy y semana', () => {
    const w = widgetData({ ...base, workouts: [{ d: '2026-12-14' }] }, now)
    expect(w).toMatchObject({ streak: 1, today: 'Hoy: Día 2', week: 'Semana 1/2' })
  })
  it('hecho, en curso y descanso', () => {
    expect(widgetData({ ...base, workouts: [{ d: '2026-12-16' }] }, now).today).toMatch(/hecho/)
    expect(widgetData({ ...base, active: { name: 'Día 2' } }, now).today).toBe('En curso: Día 2')
    expect(widgetData({ workouts: [] }, now).today).toBe('Hoy: descanso')
  })
})
