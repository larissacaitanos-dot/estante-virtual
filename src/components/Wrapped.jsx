import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { computeWrapped } from '../wrappedStats'
import { spineSize } from '../spine'
import { Spine } from './Bookcase'
import { useThemeData } from '../theme'

const SCHEMES = {
  red: { bg: '#a3212b', fg: '#fff4ec', ac: '#ffc2d6' },
  pink: { bg: '#f3bdd6', fg: '#1d1d1f', ac: '#c2272d' },
  yellow: { bg: '#f7b21b', fg: '#1d1d1f', ac: '#c2272d' },
  blue: { bg: '#1d3fd6', fg: '#fff1df', ac: '#ffd23f' },
  black: { bg: '#1d1d1f', fg: '#fff1df', ac: '#f27bb3' },
  green: { bg: '#2e8b6a', fg: '#fff1df', ac: '#ffd23f' },
}
const DONUT = ['#f27bb3', '#ffd23f', '#7fcf9c', '#a8d5f2', '#ff7a45', '#c9b6ff', '#fff1df', '#5aa9e6', '#f5a623']
const n = (x) => Math.round(x).toLocaleString('pt-BR')
const DURATION = 6500

function MiniShelf({ books, max = 14, maxH = 150 }) {
  const theme = useThemeData()
  return (
    <div className="w-shelf">
      {books.slice(0, max).map((b, i) => {
        const { width, height } = spineSize(b, maxH, 0.62)
        return <Spine key={b.id} book={b} width={width} height={height} index={i} still
          colors={theme.spines[i % theme.spines.length]} />
      })}
    </div>
  )
}

function buildSlides(s, who, Who, self) {
  const slides = []
  slides.push({
    scheme: 'red', key: 'intro',
    body: (
      <>
        <p className="w-kicker">{self ? 'sua' : 'a'} retrospectiva</p>
        <h1 className="w-display">{s.year}<br />em livros</h1>
        <p className="w-script">{self ? 'vamos relembrar?' : `de ${who}`}</p>
        {s.read.length > 0 && <MiniShelf books={s.read} />}
      </>
    ),
  })
  if (!s.read.length) {
    slides.push({
      scheme: 'pink', key: 'empty',
      body: (<><h1 className="w-display">Nenhum livro<br />finalizado</h1>
        <p className="w-text">Ainda não tem livros lidos em {s.year}. A estante está esperando!</p></>),
    })
    return slides
  }
  slides.push({
    scheme: 'yellow', key: 'books',
    body: (
      <>
        <p className="w-kicker">{Who} terminou</p>
        <p className="w-huge">{s.read.length}</p>
        <p className="w-big">{s.read.length === 1 ? 'livro' : 'livros'}</p>
        <p className="w-text">Isso dá um livro a cada <b>{s.everyDays} dias</b>.
          {s.reading.length > 0 && <> E ainda {s.reading.length === 1 ? 'tem 1 em andamento' : `tem ${s.reading.length} em andamento`}.</>}</p>
      </>
    ),
  })
  if (s.pages > 0) slides.push({
    scheme: 'blue', key: 'pages',
    body: (
      <>
        <p className="w-kicker">foram</p>
        <p className="w-huge">{n(s.pages)}</p>
        <p className="w-big">páginas</p>
        <p className="w-text">Uma média de <b>{n(s.perDay)} páginas por dia</b>.
          {s.pileCm >= 2 && <> Empilhadas, as folhas fariam uma torre de <b>{n(s.pileCm)} cm</b>.</>}</p>
      </>
    ),
  })
  if (s.genres.length) slides.push({
    scheme: 'black', key: 'genres',
    body: (
      <>
        <p className="w-kicker">o gênero do ano</p>
        <h1 className="w-display w-fit">{s.topGenre.name}</h1>
        <p className="w-script">{s.topGenre.pct}% da estante</p>
        <div className="w-genres">
          <div className="w-donut" style={{
            background: `conic-gradient(${s.genres.reduce((acc, g, i) => {
              const start = acc.at; const end = start + (g.count / s.read.length) * 360
              acc.parts.push(`${DONUT[i % DONUT.length]} ${start}deg ${end}deg`); acc.at = end; return acc
            }, { parts: [], at: 0 }).parts.join(',')})`,
          }}><span>{s.genres.length}<small>{s.genres.length === 1 ? 'gênero' : 'gêneros'}</small></span></div>
          <ul className="w-legend">
            {s.genres.slice(0, 7).map((g, i) => (
              <li key={g.name}><i style={{ background: DONUT[i % DONUT.length] }} />{g.name}<b>{g.pct}%</b></li>
            ))}
          </ul>
        </div>
      </>
    ),
  })
  const maxP = Math.max(1, ...s.months.map((m) => m.pages))
  slides.push({
    scheme: 'pink', key: 'month',
    body: (
      <>
        <p className="w-kicker">o mês mais intenso foi</p>
        <h1 className="w-script w-month">{s.topMonth.name}</h1>
        <p className="w-text"><b>{s.topMonth.books} {s.topMonth.books === 1 ? 'livro' : 'livros'}</b> e <b>{n(s.topMonth.pages)} páginas</b> num mês só.</p>
        <div className="w-bars">
          {s.months.map((m) => (
            <div key={m.name} className={m === s.topMonth ? 'top' : ''}>
              <span style={{ height: `${Math.max(2, (m.pages / maxP) * 100)}%` }} />
              <em>{m.name[0]}</em>
            </div>
          ))}
        </div>
      </>
    ),
  })
  if (s.longest && s.shortest && s.longest !== s.shortest) slides.push({
    scheme: 'green', key: 'extremes',
    body: (
      <>
        <p className="w-kicker">do maior ao menor</p>
        <div className="w-extremes">
          <div><MiniShelf books={[s.longest]} maxH={260} /><b>{s.longest.title}</b><span>{n(s.longest.pages)} páginas</span></div>
          <div><MiniShelf books={[s.shortest]} maxH={160} /><b>{s.shortest.title}</b><span>{n(s.shortest.pages)} páginas</span></div>
        </div>
      </>
    ),
  })
  if (s.rated.length) slides.push({
    scheme: 'red', key: 'ratings',
    body: (
      <>
        <p className="w-kicker">nota média</p>
        <p className="w-huge">{s.avg.toFixed(1).replace('.', ',')}</p>
        <p className="w-stars">{'★'.repeat(Math.round(s.avg))}<span>{'★'.repeat(5 - Math.round(s.avg))}</span></p>
        {s.fives.length > 0 && <p className="w-text"><b>{s.fives.length} {s.fives.length === 1 ? 'livro levou' : 'livros levaram'} 5 estrelas.</b></p>}
        {s.favorite && <p className="w-text">O favorito: <b className="w-title">{s.favorite.title}</b>{s.favorite.author && <> de {s.favorite.author}</>}</p>}
      </>
    ),
  })
  if (s.authors.length) {
    const [author, count] = s.authors[0]
    slides.push({
      scheme: 'yellow', key: 'author',
      body: count > 1 ? (
        <>
          <p className="w-kicker">autor(a) mais lido(a)</p>
          <h1 className="w-display w-fit">{author}</h1>
          <p className="w-script">{count} livros</p>
          <p className="w-text">Ao todo foram <b>{s.authors.length} autores</b> diferentes na estante.</p>
        </>
      ) : (
        <>
          <p className="w-kicker">{who === 'você' ? 'você leu' : `${who} leu`}</p>
          <p className="w-huge">{s.authors.length}</p>
          <p className="w-big">{s.authors.length === 1 ? 'autor' : 'autores diferentes'}</p>
          <p className="w-text">Nenhum se repetiu: cada livro, uma voz nova.</p>
        </>
      ),
    })
  }
  slides.push({
    scheme: 'blue', key: 'persona',
    body: (
      <>
        <p className="w-kicker">perfil de leitura</p>
        <h1 className="w-display w-fit">{s.archetype[0]}</h1>
        <p className="w-text">{self ? s.archetype[1] : s.archetype[1].replace(/^Você/, who)}</p>
      </>
    ),
  })
  slides.push({
    scheme: 'pink', key: 'summary', summary: true,
    body: (
      <div className="w-summary">
        <h1 className="w-display">{s.year}</h1>
        <p className="w-script">{self ? 'meu ano em livros' : `o ano de ${who}`}</p>
        <div className="w-grid">
          <div><b>{s.read.length}</b><span>livros</span></div>
          <div><b>{n(s.pages)}</b><span>páginas</span></div>
          <div><b>{s.topGenre?.name || '—'}</b><span>gênero favorito</span></div>
          <div><b>{s.rated.length ? s.avg.toFixed(1).replace('.', ',') + ' ★' : '—'}</b><span>nota média</span></div>
        </div>
        <MiniShelf books={s.read} max={16} maxH={104} />
        <p className="w-persona">{s.archetype[0]}</p>
      </div>
    ),
  })
  return slides
}

export default function Wrapped({ books, year, name, self = true, onClose }) {
  const s = useMemo(() => computeWrapped(books, year), [books, year])
  const who = self ? 'você' : name
  const Who = self ? 'Você' : name
  const slides = useMemo(() => buildSlides(s, who, Who, self), [s, who, Who, self])
  const [idx, setIdx] = useState(0)
  const [t, setT] = useState(0)
  const [paused, setPaused] = useState(false)
  const [sharing, setSharing] = useState(false)
  const slideRef = useRef(null)
  const press = useRef(0)

  const slide = slides[idx]
  const go = useCallback((d) => {
    setT(0)
    setIdx((i) => {
      const j = i + d
      if (j >= slides.length) return i
      return Math.max(0, j)
    })
  }, [slides.length])

  useEffect(() => {
    if (paused || slide.summary) return
    const id = setInterval(() => setT((x) => {
      if (x + 50 >= DURATION) { go(1); return 0 }
      return x + 50
    }), 50)
    return () => clearInterval(id)
  }, [paused, slide, go])

  useEffect(() => {
    const k = (e) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [go, onClose])

  function down() { press.current = Date.now(); setPaused(true) }
  function up(e) {
    setPaused(false)
    if (Date.now() - press.current > 300) return // segurou: só pausou
    const r = e.currentTarget.getBoundingClientRect()
    go(e.clientX - r.left < r.width * 0.3 ? -1 : 1)
  }

  async function share() {
    setSharing(true); setPaused(true)
    try {
      const { toBlob } = await import('html-to-image')
      const node = slideRef.current
      const blob = await toBlob(node, {
        pixelRatio: 2, cacheBust: true,
        filter: (el) => !(el.classList && el.classList.contains('w-ui')),
        backgroundColor: SCHEMES[slide.scheme].bg,
      })
      const file = new File([blob], `retrospectiva-${year}-${slide.key}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Retrospectiva ${year}` }).catch(() => {})
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click()
      }
    } catch (e) {
      alert('Não foi possível gerar a imagem: ' + e.message)
    }
    setSharing(false); setPaused(false)
  }

  const sc = SCHEMES[slide.scheme]
  return (
    <div className="wrapped-overlay" role="dialog" aria-modal="true" aria-label={`Retrospectiva ${year}`}>
      <div className="wrapped" ref={slideRef} style={{ '--wbg': sc.bg, '--wfg': sc.fg, '--wac': sc.ac }}>
        <div className="w-progress w-ui">
          {slides.map((_, i) => (
            <span key={i}><i style={{ width: i < idx ? '100%' : i === idx ? `${slide.summary ? 100 : (t / DURATION) * 100}%` : 0 }} /></span>
          ))}
        </div>
        <div className="w-top w-ui">
          <span className="w-brand">estante · {year}</span>
          <button onClick={share} disabled={sharing} aria-label="Compartilhar">{sharing ? '…' : 'Compartilhar'}</button>
          <button onClick={onClose} aria-label="Fechar">✕</button>
        </div>
        <div className="w-stage" onPointerDown={down} onPointerUp={up} onPointerLeave={() => setPaused(false)}>
          <div className="w-body" key={slide.key}>{slide.body}</div>
        </div>
        {slide.summary && (
          <div className="w-end w-ui">
            <button className="w-btn" onClick={share} disabled={sharing}>{sharing ? 'Gerando imagem…' : 'Compartilhar com amigos'}</button>
            <button className="w-link" onClick={() => { setIdx(0); setT(0) }}>Ver de novo</button>
          </div>
        )}
        <p className="w-footer">estante · retrospectiva {year}</p>
      </div>
    </div>
  )
}
