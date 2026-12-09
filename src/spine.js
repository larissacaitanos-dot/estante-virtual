// Aparência das lombadas: tamanho, cor (tirada da capa) e estilo.

export const hash = (s) => [...(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

// cores "de livro" para quando não dá para ler a cor da capa
const FALLBACK = ['#2f4a3a', '#22314d', '#6b2a2a', '#b8892f', '#e8dfcc', '#a5532f', '#46505a',
  '#1f1d1a', '#7a6a8a', '#3e6a6a', '#c9b79c', '#8a3b4a', '#55603a', '#d7c4a3']

export function spineSize(book, maxH, scale = 1) {
  const h = hash(book.id + book.title)
  const pages = book.pages || 250
  const width = Math.round(Math.min(64, Math.max(24, 18 + pages / 10)) * scale)
  const height = Math.round(maxH * (0.8 + ((h % 21) / 100))) // 80%–100% da altura
  return { width, height }
}

export function spineStyle(book) {
  const h = hash(book.title + (book.author || ''))
  return { variant: h % 4, fallback: FALLBACK[h % FALLBACK.length] }
}

export function textColor(rgb) {
  const [r, g, b] = rgb.match(/\d+/g).map(Number)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lum > 0.6 ? '#1f1d1a' : '#f7f3ea'
}

const KEY = 'estante:spine-colors'
let cache
const load = () => (cache ??= JSON.parse(localStorage.getItem(KEY) || '{}'))
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* cheio */ } }
const pending = new Map()

/** Cor predominante da capa (null se a imagem não permitir leitura). */
export function coverColor(url) {
  if (!url) return Promise.resolve(null)
  const c = load()
  if (url in c) return Promise.resolve(c[url])
  if (pending.has(url)) return pending.get(url)
  const p = new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      let color = null
      try {
        const cv = document.createElement('canvas')
        cv.width = 24; cv.height = 36
        const ctx = cv.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(img, 0, 0, 24, 36)
        const { data } = ctx.getImageData(0, 0, 24, 36)
        const buckets = new Map()
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
          const k = `${r >> 5},${g >> 5},${b >> 5}`
          const max = Math.max(r, g, b), min = Math.min(r, g, b)
          const sat = max ? (max - min) / max : 0
          const e = buckets.get(k) || { n: 0, r: 0, g: 0, b: 0, s: 0 }
          e.n++; e.r += r; e.g += g; e.b += b; e.s += sat
          buckets.set(k, e)
        }
        let best, score = -1
        for (const e of buckets.values()) {
          const sc = e.n * (0.45 + e.s / e.n)
          if (sc > score) { score = sc; best = e }
        }
        if (best && img.naturalWidth > 2)
          color = `rgb(${Math.round(best.r / best.n)},${Math.round(best.g / best.n)},${Math.round(best.b / best.n)})`
      } catch { /* imagem sem CORS */ }
      c[url] = color; save(); resolve(color)
    }
    img.onerror = () => { c[url] = null; save(); resolve(null) }
    img.src = url
  })
  pending.set(url, p)
  return p
}
