import { describe, it, expect } from 'vitest'
import { validateSchema } from './schema-validate.js'

const schema = {
  type: 'array',
  items: { $ref: '#/$defs/ex' },
  $defs: {
    steps: { type: 'array', items: { type: 'string', minLength: 1 } },
    ex: {
      type: 'object',
      properties: {
        id: { type: 'string', pattern: '^[0-9]{4}$' },
        body_part: { type: 'string', enum: ['back', 'chest'] },
        steps: { type: 'object', properties: { es: { $ref: '#/$defs/steps' } }, required: ['es'], additionalProperties: { $ref: '#/$defs/steps' } },
      },
      required: ['id', 'body_part', 'steps'],
      additionalProperties: false,
    },
  },
}
const good = { id: '0001', body_part: 'back', steps: { es: ['Paso 1'], en: ['Step 1'] } }

describe('validateSchema', () => {
  it('acepta datos válidos', () => {
    expect(validateSchema(schema, [good])).toEqual([])
  })
  it('detecta patrón, enum, requeridos y campos extra', () => {
    const bad = { id: '1', body_part: 'legs', steps: { en: [''] }, extra: 1 }
    const e = validateSchema(schema, [bad]).join('\n')
    expect(e).toMatch(/patrón/)
    expect(e).toMatch(/fuera de la lista/)
    expect(e).toMatch(/falta el campo "es"/)
    expect(e).toMatch(/más corto/)
    expect(e).toMatch(/no permitido "extra"/)
  })
  it('detecta tipos equivocados', () => {
    expect(validateSchema(schema, {})[0]).toMatch(/se esperaba array/)
  })
  it('corta en max errores', () => {
    expect(validateSchema(schema, Array(10).fill({}), { max: 3 })).toHaveLength(3)
  })
})
