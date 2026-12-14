// Gym-Bro — nombre del archivo de animación que va en el APK (WebP animado en vez de GIF).
// GYMBRO_GIF=1 en el build (VITE_GIF_EXT=gif) vuelve a usar los .gif originales.
export const webpName = gif => String(gif).replace(/\.gif$/i, '.webp')
export const animName = (gif, ext = 'webp') => (ext === 'gif' ? gif : webpName(gif))
