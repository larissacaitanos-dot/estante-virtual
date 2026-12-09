// Aparência das lombadas: tamanho, tipografia, estampa.

export const hash = (s) => [...(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

// fator = largura média de um caractere em relação ao tamanho da fonte
export const FONTS = [
  { family: 'Anton', upper: true, factor: 0.5, spacing: 0.01 },
  { family: 'Bebas Neue', upper: true, factor: 0.42, spacing: 0.22 },
  { family: 'Playfair Display', italic: true, weight: 700, factor: 0.5, spacing: 0 },
  { family: 'Jost', upper: true, weight: 600, factor: 0.62, spacing: 0.04 },
  { family: 'DM Serif Display', factor: 0.5, spacing: 0 },
  { family: 'Archivo Black', upper: true, factor: 0.72, spacing: -0.01 },
]

export function spineSize(book, maxH, scale = 1) {
  const h = hash(book.id + book.title)
  const pages = book.pages || 250
  const width = Math.round(Math.min(74, Math.max(28, 22 + pages / 9)) * scale)
  const height = Math.round(maxH * (0.82 + ((h % 19) / 100)))
  return { width, height }
}

export function spineLook(book) {
  const h = hash(book.title + '|' + (book.author || ''))
  return { font: FONTS[h % FONTS.length], deco: (h >>> 4) % 6, color: (h >>> 8) }
}

import { useEffect, useState } from 'react'

const fontCss = (f, size) => `${f.italic ? 'italic ' : ''}${f.weight || 400} ${size}px '${f.family}'`
let ctx
const widths = new Map()

/** Largura real do texto (em px) com fonte de 100px, incluindo o espaçamento entre letras. */
export function measure(text, font) {
  const key = font.family + (font.italic ? 'i' : '') + (font.weight || 400) + '|' + text
  if (widths.has(key)) return widths.get(key)
  ctx ??= document.createElement('canvas').getContext('2d')
  ctx.font = fontCss(font, 100)
  const w = ctx.measureText(text).width + text.length * (font.spacing || 0) * 100
  widths.set(key, w)
  return w
}

/** Maior tamanho de fonte em que o texto cabe numa linha do comprimento dado. */
export function fitSize(text, font, length, maxSize) {
  const w = measure(text, font) || text.length * 60
  return Math.min(maxSize, (length * 0.96 * 100) / w)
}

export const AUTHOR_FONT = { family: 'Jost', weight: 500, spacing: 0.12 }

// carrega as fontes das lombadas e avisa quando estiverem prontas (para medir certo)
const fontsReady = typeof document !== 'undefined' && document.fonts
  ? Promise.all([...FONTS, AUTHOR_FONT].map((f) => document.fonts.load(fontCss(f, 40)).catch(() => null)))
      .then(() => widths.clear())
  : Promise.resolve()

export function useFontsReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => { let on = true; fontsReady.then(() => on && setReady(true)); return () => { on = false } }, [])
  return ready
}
