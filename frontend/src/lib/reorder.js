import { cleanupSg } from './history.js'

// Mueve un elemento de `from` a `to` (índices finales) y devuelve un array NUEVO.
// No toca los objetos: solo cambia el orden. Fuera de rango → copia igual.
export function moveItem(arr, from, to) {
  const out = arr.slice()
  if (from === to || from < 0 || from >= out.length) return out
  const dest = Math.max(0, Math.min(out.length - 1, to))
  const [it] = out.splice(from, 1)
  out.splice(dest, 0, it)
  return out
}

// Igual pero sobre la lista de ejercicios de una rutina, mutándola (para usar dentro de update()).
// Si al mover un ejercicio una superserie queda con uno solo, se desarma (cleanupSg).
export function moveExercise(ex, from, to) {
  const next = moveItem(ex, from, to)
  ex.splice(0, ex.length, ...next)
  cleanupSg(ex)
  return ex
}

// Dado el centro vertical de cada fila (en px) y la Y del dedo, ¿a qué índice cae el arrastrado?
// `from` es la fila que se está arrastrando: no cuenta su propio centro.
export function dropIndex(centers, from, y) {
  let idx = 0
  centers.forEach((c, i) => { if (i !== from && y > c) idx++ })
  return idx
}

// Desplazamiento en px de la fila `i` mientras `from` se arrastra hacia `to`.
export function shiftFor(i, from, to, h) {
  if (i === from) return 0
  if (from < to && i > from && i <= to) return -h
  if (from > to && i >= to && i < from) return h
  return 0
}
