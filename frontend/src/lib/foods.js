// Gym-Bro — tabla de alimentos comunes (valores aproximados por 100 g, tablas USDA/ARGENFOODS
// redondeadas). Sirve para cargar rápido; el usuario puede crear los suyos.
// [id, nombre, kcal, proteína, carbohidratos, grasa, porción g, nombre de porción]
const RAW = [
  ['huevo', 'Huevo', 143, 12.6, 0.7, 9.5, 50, '1 huevo'],
  ['clara', 'Clara de huevo', 52, 10.9, 0.7, 0.2, 33, '1 clara'],
  ['pollo', 'Pechuga de pollo (cocida)', 165, 31, 0, 3.6, 150, '1 pechuga chica'],
  ['bife', 'Carne vacuna magra (cocida)', 210, 29, 0, 10, 150, '1 bife'],
  ['picada', 'Carne picada (cocida)', 254, 26, 0, 17, 100, '1 porción'],
  ['milanesa', 'Milanesa de carne (frita)', 270, 18, 14, 16, 130, '1 milanesa'],
  ['milapollo', 'Milanesa de pollo (al horno)', 220, 22, 12, 9, 130, '1 milanesa'],
  ['cerdo', 'Lomo de cerdo (cocido)', 170, 27, 0, 6, 150, '1 porción'],
  ['atun', 'Atún al natural', 116, 26, 0, 1, 120, '1 lata'],
  ['salmon', 'Salmón (cocido)', 208, 20, 0, 13, 150, '1 filete'],
  ['merluza', 'Merluza (cocida)', 90, 19, 0, 1.3, 150, '1 filete'],
  ['arroz', 'Arroz blanco (cocido)', 130, 2.7, 28, 0.3, 150, '1 taza'],
  ['fideos', 'Fideos (cocidos)', 158, 5.8, 31, 0.9, 200, '1 plato'],
  ['papa', 'Papa (hervida)', 87, 1.9, 20, 0.1, 150, '1 papa mediana'],
  ['batata', 'Batata (hervida)', 76, 1.4, 17.7, 0.1, 150, '1 batata chica'],
  ['pan', 'Pan blanco / francés', 265, 9, 49, 3.2, 60, '1 pan'],
  ['panint', 'Pan integral', 247, 13, 41, 3.4, 30, '1 rebanada'],
  ['avena', 'Avena', 389, 16.9, 66, 6.9, 40, '4 cdas'],
  ['granola', 'Granola', 471, 10, 64, 20, 40, '1/2 taza'],
  ['galletitas', 'Galletitas de agua', 420, 10, 70, 11, 25, '4 galletitas'],
  ['lentejas', 'Lentejas (cocidas)', 116, 9, 20, 0.4, 150, '1 taza'],
  ['garbanzos', 'Garbanzos (cocidos)', 164, 8.9, 27, 2.6, 150, '1 taza'],
  ['banana', 'Banana', 89, 1.1, 23, 0.3, 120, '1 banana'],
  ['manzana', 'Manzana', 52, 0.3, 14, 0.2, 180, '1 manzana'],
  ['naranja', 'Naranja', 47, 0.9, 12, 0.1, 150, '1 naranja'],
  ['frutillas', 'Frutillas', 32, 0.7, 7.7, 0.3, 150, '1 taza'],
  ['palta', 'Palta', 160, 2, 8.5, 14.7, 70, '1/2 palta'],
  ['ensalada', 'Ensalada (lechuga, tomate)', 17, 1, 3.4, 0.2, 200, '1 plato'],
  ['verduras', 'Verduras cocidas (mix)', 40, 2, 7, 0.3, 200, '1 plato'],
  ['leche', 'Leche entera', 61, 3.2, 4.8, 3.3, 250, '1 vaso'],
  ['lechedes', 'Leche descremada', 34, 3.4, 5, 0.1, 250, '1 vaso'],
  ['yogur', 'Yogur natural', 61, 3.5, 4.7, 3.3, 190, '1 pote'],
  ['griego', 'Yogur griego 0 %', 59, 10, 3.6, 0.4, 170, '1 pote'],
  ['queso', 'Queso cremoso', 300, 20, 2, 24, 30, '1 feta gruesa'],
  ['rallado', 'Queso rallado', 420, 36, 3, 29, 10, '1 cda'],
  ['whey', 'Proteína en polvo (whey)', 400, 80, 8, 6, 30, '1 scoop'],
  ['mani', 'Mantequilla de maní', 588, 25, 20, 50, 16, '1 cda'],
  ['frutossecos', 'Frutos secos (mix)', 600, 18, 20, 52, 30, '1 puñado'],
  ['aceite', 'Aceite', 884, 0, 0, 100, 14, '1 cda'],
  ['manteca', 'Manteca', 717, 0.9, 0.1, 81, 10, '1 rulo'],
  ['dulceleche', 'Dulce de leche', 315, 6.8, 55, 7.4, 20, '1 cda'],
  ['miel', 'Miel', 304, 0.3, 82, 0, 21, '1 cda'],
  ['azucar', 'Azúcar', 387, 0, 100, 0, 5, '1 cdita'],
  ['empanada', 'Empanada de carne', 280, 11, 25, 15, 90, '1 empanada'],
  ['pizza', 'Pizza de muzzarella', 270, 11, 32, 11, 120, '1 porción'],
  ['hamburguesa', 'Hamburguesa con pan', 250, 13, 24, 11, 200, '1 hamburguesa'],
  ['medialuna', 'Medialuna', 410, 7.5, 47, 21, 40, '1 medialuna'],
  ['alfajor', 'Alfajor', 450, 5, 63, 20, 50, '1 alfajor'],
  ['chocolate', 'Chocolate', 546, 4.9, 61, 31, 25, '1 barrita'],
  ['barra', 'Barra de cereal', 390, 6, 70, 9, 25, '1 barra'],
  ['gaseosa', 'Gaseosa común', 42, 0, 10.6, 0, 350, '1 lata'],
  ['jugo', 'Jugo de naranja', 45, 0.7, 10.4, 0.2, 250, '1 vaso'],
  ['cerveza', 'Cerveza', 43, 0.5, 3.6, 0, 500, '1 pinta'],
]

export const FOODS = RAW.map(([id, name, kcal, p, c, f, portion, portionName]) => ({ id, name, kcal, p, c, f, portion, portionName }))

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// Busca en la tabla + los alimentos propios del usuario. Sin texto: primero los recientes.
export function searchFoods(q, custom = [], recentIds = []) {
  const all = [...custom, ...FOODS]
  const n = norm(q).trim()
  if (!n) {
    const rec = recentIds.map(id => all.find(f => f.id === id)).filter(Boolean)
    return [...rec, ...all.filter(f => !recentIds.includes(f.id))]
  }
  const words = n.split(/\s+/)
  return all.filter(f => words.every(w => norm(f.name).includes(w)))
    .sort((a, b) => (norm(a.name).startsWith(n) ? 0 : 1) - (norm(b.name).startsWith(n) ? 0 : 1))
}
