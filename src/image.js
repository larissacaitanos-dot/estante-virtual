/** Reduz a foto (celulares tiram fotos enormes) antes de enviar. */
export async function resizeImage(file, max = 900) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85))
}

/** Lê o texto da capa (OCR) para sugerir o título na busca. */
export async function readCoverText(blob, onProgress) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(['por', 'eng'], 1, {
    logger: (m) => m.status === 'recognizing text' && onProgress?.(m.progress),
  })
  try {
    const { data } = await worker.recognize(blob, {}, { text: true, blocks: true })
    const all = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines))
    if (!all.length) return (data.text || '').split('\n').slice(0, 2).join(' ').trim()
    // fica com as linhas de "texto grande", que costumam ser título e autor
    const lines = all
      .filter((l) => l.confidence > 55)
      .map((l) => ({ t: l.text.replace(/[^\p{L}\p{N}\s'’:-]/gu, '').trim(), h: l.bbox.y1 - l.bbox.y0 }))
      .filter((l) => l.t.length > 1)
      .sort((a, b) => b.h - a.h)
      .slice(0, 3)
      .map((l) => l.t)
    return lines.join(' ').replace(/\s+/g, ' ').trim()
  } finally {
    await worker.terminate()
  }
}
