import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { spineSize, spineStyle, coverColor, textColor } from '../spine'

const GAP = 2
const PAD = 14

function Spine({ book, maxH, scale, onOpen, arriving, index, lean }) {
  const { width, height } = spineSize(book, maxH, scale)
  const { variant, fallback } = spineStyle(book)
  const [color, setColor] = useState(null)
  const [pulling, setPulling] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    let alive = true
    coverColor(book.cover_url).then((c) => alive && setColor(c))
    return () => { alive = false }
  }, [book.cover_url])

  useEffect(() => {
    if (arriving) setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }, [arriving])

  const bg = color || fallback
  const fg = textColor(bg.startsWith('#') ? hexToRgb(bg) : bg)
  const small = width < 30
  const fontSize = small ? 10.5 : width > 46 ? 13.5 : 12
  // só mostra o autor se couber junto com o título
  const capacity = (height - 24) / (fontSize * 0.56)
  const surname = (book.author || '').split(',')[0].trim().split(/\s+/).pop()

  function click() {
    setPulling(true)
    setTimeout(() => { onOpen(book.id); setPulling(false) }, 230)
  }

  return (
    <button ref={ref} onClick={click}
      className={`spine v${variant} ${arriving ? 'arrive' : ''} ${pulling ? 'pulling' : ''} ${lean ? 'lean' : ''}`}
      style={{
        width, height, '--bg': bg, '--fg': fg,
        '--delay': `${Math.min(index * 22, 700)}ms`,
        marginLeft: lean ? Math.round(height * 0.1) : undefined,
      }}
      aria-label={`${book.title}${book.author ? ', de ' + book.author : ''}`}>
      <span className="spine-text" style={{ fontSize }}>
        <span className="st-title">{book.title}</span>
        {surname && width > 32 && book.title.length + surname.length * 1.3 + 3 < capacity && <span className="st-author">{surname}</span>}
      </span>
      {book.status === 'reading' && <span className="ribbon" />}
      {book.favorite && <span className="spine-fav">♥</span>}
      <span className="spine-tip">
        <strong>{book.title}</strong>
        {book.author && <em>{book.author}</em>}
        {book.rating > 0 && <span className="tip-stars">{'★'.repeat(book.rating)}</span>}
        {book.status === 'reading' && book.pages > 0 &&
          <span>{Math.round(((book.current_page || 0) / book.pages) * 100)}% lido</span>}
      </span>
    </button>
  )
}

const hexToRgb = (h) => {
  const n = parseInt(h.slice(1), 16)
  return `rgb(${n >> 16},${(n >> 8) & 255},${n & 255})`
}

/** Estante com lombadas, organizada em prateleiras conforme a largura da tela. */
export default function Bookcase({ books, onOpen, arrivingId }) {
  const wrap = useRef(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = wrap.current
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const mobile = width < 500
  const maxH = mobile ? 180 : 200
  const scale = mobile ? 0.85 : 1
  const inner = width - PAD * 2

  // distribui os livros em prateleiras
  const rows = []
  let row = [], used = 0
  for (const b of books) {
    const w = spineSize(b, maxH, scale).width + GAP
    if (row.length && used + w > inner) { rows.push({ row, used }); row = []; used = 0 }
    row.push(b); used += w
  }
  if (row.length) rows.push({ row, used })
  const lastFilled = rows.length - 1
  while (rows.length < 2) rows.push({ row: [], used: 0 }) // sempre ao menos 2 prateleiras

  let idx = 0
  return (
    <div className="bookcase" ref={wrap}>
      {width > 0 && rows.map(({ row, used }, r) => {
        const free = inner - used
        return (
          <div className="shelf-row" key={r} style={{ height: maxH + 26 }}>
            {row.map((b, i) => {
              const last = i === row.length - 1
              const lean = last && row.length >= 3 && free > 60 && r === lastFilled && b.id !== arrivingId
              return <Spine key={b.id} book={b} maxH={maxH} scale={scale} onOpen={onOpen} index={idx++}
                arriving={b.id === arrivingId} lean={lean} />
            })}
          </div>
        )
      })}
    </div>
  )
}
