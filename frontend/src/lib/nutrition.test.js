import { describe, it, expect } from 'vitest'
import { dayBudget, workoutKcal, cardioMet, currentWeight, foodEntry, manualEntry, totals, addEntry, removeEntry, copyMeal, saveCustomFood, nutritionPrefs, shiftDay } from './nutrition.js'
import { FOODS, searchFoods } from './foods.js'

const profile = { sex: 'male', age: 25, heightCm: 178, weightKg: 71, goal: 'muscle', daysPerWeek: 3, createdAt: 'x' }

describe('peso y gasto', () => {
  it('usa el último pesaje, si no el del perfil', () => {
    expect(currentWeight({ profile })).toBe(71)
    expect(currentWeight({ profile, bodyweight: [{ d: '2026-12-14', w: 72 }, { d: '2026-12-01', w: 70 }] })).toBe(72)
  })
  it('entreno de pesas de 60 min a 71 kg ≈ 284 kcal netas', () => {
    expect(workoutKcal({ start: 0, end: 3600000, entries: [] }, 71)).toBe(284)
  })
  it('suma cardio aparte y tolera entrenos sin horario', () => {
    const w = { start: 0, end: 3600000, entries: [{ sets: [{ done: true, min: 20, speed: 8 }] }] }
    expect(workoutKcal(w, 70)).toBeGreaterThan(workoutKcal({ start: 0, end: 3600000, entries: [] }, 70))
    expect(workoutKcal({ entries: [{ sets: [{ done: true }, { done: true }] }] }, 70)).toBeGreaterThan(0)
    expect(cardioMet(5)).toBeCloseTo(3.5); expect(cardioMet(10)).toBeCloseTo(10.3)
  })
  it('día de descanso vs día de entreno', () => {
    const S = { profile, workouts: [{ d: '2026-12-14', start: 0, end: 3600000, entries: [] }] }
    const rest = dayBudget(S, '2026-12-15'), train = dayBudget(S, '2026-12-14')
    expect(rest.basal).toBe(1703)   // Mifflin: 710 + 1112.5 - 125 + 5 = 1702.5
    expect(rest.training).toBe(0)
    expect(train.training).toBe(284)
    expect(train.target - rest.target).toBe(284)
    expect(rest.target).toBe(rest.total + 300)
    expect(rest.macros.p).toBe(142)
  })
  it('con pasos del reloj usa los pasos reales', () => {
    const b = dayBudget({ profile, watch: { days: { '2026-12-15': { steps: 10000 } } } }, '2026-12-15')
    expect(b.dailySource).toBe('watch')
    expect(b.daily).toBe(170 + 355)   // 10 % del basal + 10.000 pasos × 71 kg × 0,0005
    expect(dayBudget({ profile }, '2026-12-15').dailySource).toBe('lifestyle')
  })
  it('sin perfil no inventa números; meta manual pisa la calculada', () => {
    expect(dayBudget({}, '2026-12-15')).toBe(null)
    expect(dayBudget({ profile, nutrition: { kcalGoal: 2500 } }, '2026-12-15').target).toBe(2500)
    expect(nutritionPrefs({ nutrition: { lifestyle: 'raro' } }).lifestyle).toBe('light')
  })
})

describe('diario de comidas', () => {
  const pollo = FOODS.find(f => f.id === 'pollo')
  it('calcula una porción', () => {
    const e = foodEntry(pollo, 200, 'lunch', 1)
    expect(e).toMatchObject({ kcal: 330, p: 62, c: 0, f: 7.2, g: 200, meal: 'lunch' })
    expect(manualEntry({ name: '', kcal: '512.4', p: 30 }, 'dinner').kcal).toBe(512)
  })
  it('agrega, suma, copia y borra sin tocar los entrenos', () => {
    const s = { workouts: [{ id: 'ayer' }] }
    addEntry(s, '2026-12-14', foodEntry(pollo, 100, 'lunch'))
    addEntry(s, '2026-12-14', manualEntry({ name: 'Mate', kcal: 20 }, 'breakfast'))
    expect(totals(s.food['2026-12-14']).kcal).toBe(185)
    expect(s.foodRecent).toEqual(['pollo'])
    expect(copyMeal(s, '2026-12-14', '2026-12-15', 'lunch')).toBe(1)
    expect(s.food['2026-12-15'][0].id).not.toBe(s.food['2026-12-14'][0].id)
    removeEntry(s, '2026-12-15', s.food['2026-12-15'][0].id)
    expect(s.food['2026-12-15']).toBeUndefined()
    expect(s.workouts).toEqual([{ id: 'ayer' }])
  })
  it('alimentos propios y búsqueda sin tildes', () => {
    const s = {}
    const f = saveCustomFood(s, { name: 'Tarta de jamón', kcal: 250, p: 10 })
    expect(searchFoods('tarta', s.foods)[0].id).toBe(f.id)
    expect(searchFoods('salmon')[0].name).toMatch(/Salmón/)
    expect(searchFoods('', [], ['whey'])[0].id).toBe('whey')
    expect(FOODS.every(x => x.kcal > 0 || x.id === 'aceite')).toBe(true)
  })
  it('cambia de día', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28')
  })
})
