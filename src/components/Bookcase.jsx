import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { spineSize, spineLook, fitSize, measure, AUTHOR_FONT, useFontsReady } from '../spine'
import { useThemeData } from '../theme'

const GAP = 3

export function Spine({ book, width, height, colors, onOpen, arriving, index = 0, lean, still }) {
  const { font, deco } = spineLook(book)
  const [bg, fg] = colors
  const [pulling, setPulling] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (arriving) setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }, [arriving])

  const title = font.upper ? book.title.toUpperCase() : book.title
  const author = (book.author || '').split(',')[0].trim()
  const decoH = deco >= 1 && deco <= 3 ? Math.round(height * 0.2) : 0
  const padTop = decoH + (deco === 4 ? 20 : 11)
  const padBottom = deco === 5 ? Math.round(height * 0.09) + 10 : deco === 4 ? 20 : 11
  const avail = height - padTop - padBottom
  const maxSize = width * 0.7
  const alone = fitSize(title, font, avail, maxSize)
  const authorSize = Math.max(8, Math.min(11, width * 0.22))
  const authorLen = (measure(author.toUpperCase(), AUTHOR_FONT) * authorSize) / 100 + 12
  const withAuthor = fitSize(title, font, avail - authorLen, maxSize)
  const showAuthor = author && width >= 34 && (withAuthor >= alone * 0.8 || withAuthor >= 22)
  const size = Math.max(10, showAuthor ? withAuthor : alone)

  function click() {
    if (!onOpen) return
    setPulling(true)
    setTimeout(() => { onOpen(book.id); setPulling(false) }, 230)
  }

  return (
    <button ref={ref} onClick={click} tabIndex={still ? -1 : 0}
      className={`spine d${deco} ${arriving ? 'arrive' : ''} ${pulling ? 'pulling' : ''} ${lean ? 'lean' : ''} ${still ? 'still' : ''}`}
      style={{
        width, height, '--bg': bg, '--fg': fg, '--delay': `${Math.min(index * 30, 800)}ms`,
        paddingTop: padTop, paddingBottom: padBottom, marginLeft: lean ? Math.round(height * 0.1) : undefined,
      }}
      aria-label={`${book.title}${book.author ? ', de ' + book.author : ''}`}>
      <span className="spine-text">
        <span className="st-title" style={{
          fontFamily: `'${font.family}'`, fontSize: size, letterSpacing: `${font.spacing}em`,
          fontStyle: font.italic ? 'italic' : 'normal', fontWeight: font.weight || 400,
        }}>{title}</span>
        {showAuthor && <span className="st-author" style={{ fontSize: authorSize }}>{author}</span>}
      </span>
      {book.status === 'reading' && <span className="ribbon" />}
      {book.favorite && <span className="spine-fav">♥</span>}
      {!still && (
        <span className="spine-tip">
          <strong>{book.title}</strong>
          {book.author && <em>{book.author}</em>}
          {book.rating > 0 && <span className="tip-stars">{'★'.repeat(book.rating)}</span>}
          {book.status === 'reading' && book.pages > 0 &&
            <span>{Math.round(((book.current_page || 0) / book.pages) * 100)}% lido</span>}
        </span>
      )}
    </button>
  )
}

/** Estante com lombadas, organizada em prateleiras conforme a largura da tela. */
export default function Bookcase({ books, onOpen, arrivingId }) {
  const theme = useThemeData()
  useFontsReady()
  const wrap = useRef(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [])

  const mobile = width < 500
  const maxH = mobile ? 210 : 250
  const scale = mobile ? 0.82 : 1
  const inner = width - 24

  // cores: segue a paleta do tema, sem repetir a cor do vizinho
  const pal = theme.spines
  const colorOf = new Map()
  let prev = -1
  for (const b of books) {
    let c = spineLook(b).color % pal.length
    if (c === prev) c = (c + 1) % pal.length
    colorOf.set(b.id, pal[c]); prev = c
  }

  const rows = []
  let row = [], used = 0
  for (const b of books) {
    const w = spineSize(b, maxH, scale).width + GAP
    if (row.length && used + w > inner) { rows.push({ row, used }); row = []; used = 0 }
    row.push(b); used += w
  }
  if (row.length) rows.push({ row, used })
  const lastFilled = rows.length - 1

  let idx = 0
  return (
    <div className="bookcase" ref={wrap}>
      {width > 0 && rows.map(({ row, used }, r) => {
        const free = inner - used
        return (
          <div className="shelf-row" key={r} style={{ minHeight: maxH + 20 }}>
            {row.map((b, i) => {
              const lean = i === row.length - 1 && row.length >= 3 && free > 70 && r === lastFilled && b.id !== arrivingId
              const { width: w, height: h } = spineSize(b, maxH, scale)
              return <Spine key={b.id} book={b} width={w} height={h} colors={colorOf.get(b.id)}
                onOpen={onOpen} index={idx++} arriving={b.id === arrivingId} lean={lean} />
            })}
          </div>
        )
      })}
    </div>
  )
}
