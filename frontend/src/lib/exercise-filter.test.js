import { describe, it, expect } from 'vitest'
import { filterExercises, musclesOf, fold, worksMuscle } from './exercise-filter.js'
import { EXDB } from './exercises.js'

const L = [
  { id: '1', n: 'barbell bench press', bp: 'chest', eq: 'barbell', tg: 'pectorals', sm: ['triceps', 'shoulders'] },
  { id: '2', n: 'dumbbell curl', bp: 'upper arms', eq: 'dumbbell', tg: 'biceps', sm: ['forearms'] },
  { id: '3', n: 'close grip push-up', bp: 'chest', eq: 'body weight', tg: 'triceps', sm: ['pectorals'] },
]
const es = { pectorals: 'pectorales', biceps: 'bíceps', triceps: 'tríceps', chest: 'pecho' }
const tr = x => es[x] || x

describe('filtros de ejercicios', () => {
  it('sin tildes', () => { expect(fold('Bíceps ')).toBe('biceps') })
  it('por grupo, equipo y músculo (objetivo o secundario)', () => {
    expect(filterExercises(L, { bp: 'chest' }).map(e => e.id)).toEqual(['1', '3'])
    expect(filterExercises(L, { eq: 'dumbbell' }).map(e => e.id)).toEqual(['2'])
    expect(filterExercises(L, { muscle: 'triceps' }).map(e => e.id)).toEqual(['1', '3'])
    expect(worksMuscle(L[2], 'pectorals')).toBe(true)
  })
  it('busca en español y por varias palabras', () => {
    expect(filterExercises(L, { q: 'biceps' }, tr).map(e => e.id)).toEqual(['2'])
    expect(filterExercises(L, { q: 'pecho triceps' }, tr).map(e => e.id)).toEqual(['1', '3'])
    expect(filterExercises(L, { q: 'press barbell' }, tr).map(e => e.id)).toEqual(['1'])
  })
  it('lista de músculos ordenada por frecuencia', () => {
    expect(musclesOf(L).slice(0, 2)).toEqual(['pectorals', 'triceps'])
  })
  it('funciona con el dataset real', () => {
    expect(EXDB.length).toBeGreaterThan(1300)
    expect(filterExercises(EXDB, { bp: 'chest', muscle: 'triceps' }).length).toBeGreaterThan(5)
  })
})
