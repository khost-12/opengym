// Validador mínimo de JSON Schema (el subconjunto que usa data/exercises.schema.json del
// dataset): type, $ref local, properties, required, additionalProperties, items, enum,
// pattern, minLength. Puro y sin dependencias para poder correrlo en el build y en Vitest.
// Devuelve una lista de errores "ruta: mensaje" (vacía = válido). Corta en `max` errores.

const typeOf = v => Array.isArray(v) ? 'array' : v === null ? 'null'
  : (typeof v === 'number' && Number.isInteger(v)) ? 'integer' : typeof v

function resolve(root, ref) {
  if (!ref.startsWith('#/')) throw new Error('solo se admiten $ref locales: ' + ref)
  return ref.slice(2).split('/').reduce((o, k) => o?.[k], root)
}

export function validateSchema(schema, data, { max = 50 } = {}) {
  const errors = []
  const err = (path, msg) => { if (errors.length < max) errors.push(`${path || '$'}: ${msg}`) }

  const walk = (s, v, path) => {
    if (errors.length >= max || !s) return
    if (s.$ref) return walk(resolve(schema, s.$ref), v, path)
    if (s.type) {
      const t = typeOf(v)
      const ok = Array.isArray(s.type) ? s.type.includes(t) : (s.type === t || (s.type === 'number' && t === 'integer'))
      if (!ok) return err(path, `se esperaba ${s.type} y llegó ${t}`)
    }
    if (s.enum && !s.enum.includes(v)) err(path, `valor fuera de la lista: ${JSON.stringify(v)}`)
    if (typeof v === 'string') {
      if (s.minLength != null && v.length < s.minLength) err(path, `texto más corto que ${s.minLength}`)
      if (s.pattern && !new RegExp(s.pattern, 'u').test(v)) err(path, `no cumple el patrón ${s.pattern}`)
    }
    if (Array.isArray(v) && s.items) v.forEach((x, i) => walk(s.items, x, `${path}[${i}]`))
    if (typeOf(v) === 'object') {
      for (const k of s.required || []) if (!(k in v)) err(path, `falta el campo "${k}"`)
      const props = s.properties || {}
      for (const [k, x] of Object.entries(v)) {
        if (props[k]) walk(props[k], x, `${path}.${k}`)
        else if (s.additionalProperties === false) err(path, `campo no permitido "${k}"`)
        else if (typeof s.additionalProperties === 'object') walk(s.additionalProperties, x, `${path}.${k}`)
      }
    }
  }
  walk(schema, data, '$')
  return errors
}
