import { describe, it, expect } from 'vitest'
import { moveItem, moveExercise, dropIndex, shiftFor } from './reorder.js'

describe('moveItem', () => {
  it('mueve hacia abajo y hacia arriba', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c'])
  })
  it('no muta el original y tolera índices raros', () => {
    const a = ['a', 'b']
    expect(moveItem(a, 0, 9)).toEqual(['b', 'a'])
    expect(moveItem(a, 5, 0)).toEqual(['a', 'b'])
    expect(a).toEqual(['a', 'b'])
  })
})

describe('moveExercise', () => {
  it('conserva la config de cada ejercicio', () => {
    const ex = [{ id: '1', sets: 4, repsPlan: [12, 12, 8, 8] }, { id: '2', sets: 3 }]
    moveExercise(ex, 0, 1)
    expect(ex.map(e => e.id)).toEqual(['2', '1'])
    expect(ex[1].repsPlan).toEqual([12, 12, 8, 8])
  })
  it('desarma una superserie que queda con uno solo', () => {
    const ex = [{ id: 'a', sg: 'g' }, { id: 'b', sg: 'g' }, { id: 'c' }]
    moveExercise(ex, 0, 2)
    expect(ex.map(e => e.id)).toEqual(['b', 'c', 'a'])
    expect(ex.some(e => e.sg)).toBe(false)
  })
  it('mantiene una superserie que sigue junta', () => {
    const ex = [{ id: 'c' }, { id: 'a', sg: 'g' }, { id: 'b', sg: 'g' }]
    moveExercise(ex, 0, 2)
    expect(ex.map(e => e.sg)).toEqual(['g', 'g', undefined])
  })
})

describe('dropIndex / shiftFor', () => {
  const centers = [25, 75, 125, 175]
  it('calcula el destino según la Y del dedo', () => {
    expect(dropIndex(centers, 0, 10)).toBe(0)
    expect(dropIndex(centers, 0, 130)).toBe(2)
    expect(dropIndex(centers, 3, 60)).toBe(1)
    expect(dropIndex(centers, 1, 999)).toBe(3)
  })
  it('corre las filas intermedias', () => {
    expect([0, 1, 2, 3].map(i => shiftFor(i, 0, 2, 50))).toEqual([0, -50, -50, 0])
    expect([0, 1, 2, 3].map(i => shiftFor(i, 3, 1, 50))).toEqual([0, 50, 50, 0])
  })
})
