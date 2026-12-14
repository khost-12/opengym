import { describe, it, expect } from 'vitest'
import { fieldError, profileErrors, bmi, bmiCategory, bmr, calories, proteinG, buildProfile, applyProfile, isOnboarded, activityFactor } from './profile.js'

const answers = { name: ' Uri ', sex: 'male', age: 25, heightCm: 178, weightKg: 75.04, goal: 'muscle', level: 'beginner', daysPerWeek: 4 }

describe('profile', () => {
  it('valida cada campo', () => {
    expect(fieldError('name', '  ')).toBeTruthy()
    expect(fieldError('heightCm', 90)).toMatch(/120 y 230 cm/)
    expect(fieldError('weightKg', 80)).toBeNull()
    expect(fieldError('targetKg', null)).toBeNull()
    expect(fieldError('targetKg', 10)).toBeTruthy()
    expect(fieldError('goal', 'x')).toBeTruthy()
    expect(profileErrors(answers)).toEqual({})
  })
  it('calcula IMC y categoría', () => {
    expect(bmi(75, 178)).toBe(23.7)
    expect(bmiCategory(23.7)).toBe('Normal')
    expect(bmiCategory(17)).toBe('Bajo peso')
    expect(bmiCategory(31)).toBe('Obesidad')
    expect(bmi(0, 178)).toBeNull()
  })
  it('calcula metabolismo, calorías y proteína', () => {
    expect(bmr(answers)).toBe(Math.round(10 * 75.04 + 6.25 * 178 - 5 * 25 + 5))
    expect(bmr({ ...answers, sex: 'female' })).toBe(bmr(answers) - 166)
    expect(activityFactor(4)).toBe(1.55)
    const c = calories(answers)
    expect(c.target - c.maintenance).toBe(300)
    expect(proteinG(answers)).toBe(150)
  })
  it('arma el perfil limpio o tira error', () => {
    const p = buildProfile(answers, new Date('2026-12-14T10:00:00Z'))
    expect(p).toMatchObject({ name: 'Uri', weightKg: 75, heightCm: 178, targetKg: null, createdAt: '2026-12-14T10:00:00.000Z' })
    expect(() => buildProfile({ ...answers, age: 5 })).toThrow(/13 y 100/)
  })
  it('aplica el perfil al estado', () => {
    const S = { bodyweight: [{ d: '2026-12-14', w: 80 }, { d: '2026-12-01', w: 81 }] }
    const p = buildProfile({ ...answers, sex: 'female', targetKg: 70 })
    applyProfile(S, p, '2026-12-14')
    expect(isOnboarded(S)).toBe(true)
    expect(S.body).toBe('female')
    expect(S.targetW).toBe(70)
    expect(S.bodyweight).toHaveLength(2)
    expect(S.bodyweight[1]).toMatchObject({ d: '2026-12-14', w: 75 })
    expect(isOnboarded({})).toBe(false)
  })
})
