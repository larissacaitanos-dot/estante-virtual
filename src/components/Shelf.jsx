import { useEffect, useMemo, useState } from 'react'
import Cover from './Cover'
import Bookcase from './Bookcase'
import Hero from './Hero'
import DemoShelf from './DemoShelf'

const FILTERS = [['read', 'Lidos'], ['reading', 'Lendo'], ['want', 'Quero ler'], ['all', 'Todos']]
const SORTS = {
  recent: ['Recentes', (a, b) => (b.finished_at || b.created_at).localeCompare(a.finished_at || a.created_at)],
  title: ['Título', (a, b) => a.title.localeCompare(b.title, 'pt')],
  author: ['Autor', (a, b) => (a.author || '~').localeCompare(b.author || '~', 'pt')],
  rating: ['Nota', (a, b) => (b.rating || 0) - (a.rating || 0)],
  pages: ['Páginas', (a, b) => (b.pages || 0) - (a.pages || 0)],
}

export default function Shelf({ books, onOpen, genre, setGenre, onAdd, arrivingId, readOnly, heroLines = ['Minha', 'estante'] }) {
  const [status, setStatus] = useState('read')
  const [mode, setMode] = useState(() => localStorage.getItem('estante:view') || 'spines')
  useEffect(() => localStorage.setItem('estante:view', mode), [mode])
  const [sort, setSort] = useState('recent')
  const [q, setQ] = useState('')
  const [favOnly, setFavOnly] = useState(false)

  // livro recém-adicionado: garante que ele apareça na prateleira visível
  useEffect(() => {
    const b = books.find((x) => x.id === arrivingId)
    if (!b) return
    setStatus((s) => (s === 'all' || s === b.status ? s : b.status))
    setQ(''); setFavOnly(false)
    if (genre && b.genre !== genre) setGenre('')
  }, [arrivingId]) // eslint-disable-line react-hooks/exhaustive-deps

  const counts = useMemo(() => {
    const c = { all: books.length, read: 0, reading: 0, want: 0 }
    books.forEach((b) => c[b.status]++)
    return c
  }, [books])

  const byStatus = books.filter((b) => status === 'all' || b.status === status)
  const genres = useMemo(() => {
    const m = new Map()
    byStatus.forEach((b) => b.genre && m.set(b.genre, (m.get(b.genre) || 0) + 1))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [byStatus])

  const term = q.trim().toLowerCase()
  const shown = byStatus
    .filter((b) => !genre || b.genre === genre)
    .filter((b) => !favOnly || b.favorite)
    .filter((b) => !term || `${b.title} ${b.author || ''}`.toLowerCase().includes(term))
    .sort(SORTS[sort][1])

  if (!books.length && readOnly)
    return (
      <div className="empty">
        <Hero lines={heroLines} script="ainda vazia" />
        <DemoShelf count={4} />
      </div>
    )
  if (!books.length)
    return (
      <div className="empty">
        <Hero lines={['Sua estante', 'te espera']} script="vamos começar?" />
        <p className="muted">Adicione o primeiro livro buscando pelo nome, escaneando o código de barras ou fotografando a capa.</p>
        <button className="btn" onClick={onAdd}>Adicionar livro</button>
        <DemoShelf count={5} />
      </div>
    )

  return (
    <section>
      <Hero lines={heroLines}
        script={`${counts.read} ${counts.read === 1 ? 'livro lido' : 'livros lidos'}`} />
      <div className="toolbar">
        <div className="segmented">
          {FILTERS.map(([k, v]) => (
            <button key={k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>
              {v} <span className="count">{counts[k]}</span>
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <input className="search small" placeholder="Procurar na estante" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="segmented small view-toggle" role="radiogroup" aria-label="Visualização">
            <button className={mode === 'spines' ? 'on' : ''} onClick={() => setMode('spines')} title="Lombadas">▥</button>
            <button className={mode === 'covers' ? 'on' : ''} onClick={() => setMode('covers')} title="Capas">▦</button>
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">
            {Object.entries(SORTS).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      <div className="chips">
        <button className={!genre && !favOnly ? 'chip on' : 'chip'} onClick={() => { setGenre(''); setFavOnly(false) }}>Todos os gêneros</button>
        <button className={favOnly ? 'chip on' : 'chip'} onClick={() => setFavOnly((f) => !f)}>♥ Favoritos</button>
        {genres.map(([g, n]) => (
          <button key={g} className={genre === g ? 'chip on' : 'chip'} onClick={() => setGenre(genre === g ? '' : g)}>
            {g} <span className="count">{n}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? <p className="muted center pad">Nenhum livro com esses filtros.</p> : mode === 'spines' ? (
        <Bookcase books={shown} onOpen={onOpen} arrivingId={arrivingId} />
      ) : (
        <div className="shelf">
          {shown.map((b) => (
            <button key={b.id} className={`book ${b.id === arrivingId ? 'arrive' : ''}`} onClick={() => onOpen(b.id)} title={`${b.title}${b.author ? ' — ' + b.author : ''}`}>
              <Cover book={b} />
              <span className="book-cap">
                <strong>{b.title}</strong>
                {b.author && <em>{b.author}</em>}
              </span>
              {b.status === 'reading' && b.pages > 0 && (
                <span className="mini-progress"><span style={{ width: `${Math.min(100, (b.current_page || 0) / b.pages * 100)}%` }} /></span>
              )}
              <span className="book-stars">{b.rating > 0 ? '★'.repeat(b.rating) : ''}</span>
              {b.favorite && <span className="fav">♥</span>}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
