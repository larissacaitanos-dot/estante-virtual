import { useEffect, useRef, useState } from 'react'
import Sheet from './Sheet'
import { enrichBook } from '../lookup'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Confere gênero e páginas de todos os livros e sugere correções. */
export default function Review({ books, onClose, onApply }) {
  const [done, setDone] = useState(0)
  const [changes, setChanges] = useState([])
  const [finished, setFinished] = useState(false)
  const [applying, setApplying] = useState(false)
  const stop = useRef(false)

  useEffect(() => {
    stop.current = false
    ;(async () => {
      for (const b of books) {
        if (stop.current) return
        const e = await enrichBook(b).catch(() => null)
        if (e) {
          const patch = {}
          if (e.genre && e.genre !== b.genre) patch.genre = e.genre
          if (e.pages && (!b.pages || Math.abs(e.pages - b.pages) / e.pages > 0.04)) patch.pages = e.pages
          if (!b.cover_url && e.cover_url) patch.cover_url = e.cover_url
          if (Object.keys(patch).length)
            setChanges((c) => [...c, { book: b, patch, genre: 'genre' in patch, pages: 'pages' in patch, cover: 'cover_url' in patch }])
        }
        setDone((d) => d + 1)
        await wait(250) // não sobrecarregar as APIs
      }
      setFinished(true)
    })()
    return () => { stop.current = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (i, f) => setChanges((c) => c.map((x, j) => (j === i ? { ...x, [f]: !x[f] } : x)))
  const selected = changes.filter((c) => c.genre || c.pages || c.cover)

  async function apply() {
    setApplying(true)
    for (const c of selected) {
      const patch = {}
      if (c.genre) patch.genre = c.patch.genre
      if (c.pages) {
        patch.pages = c.patch.pages
        if (c.book.status === 'read') patch.current_page = c.patch.pages
      }
      if (c.cover) patch.cover_url = c.patch.cover_url
      await onApply(c.book.id, patch)
    }
    setApplying(false)
    onClose()
  }

  return (
    <Sheet title="Revisar gêneros e páginas" onClose={onClose}>
      {!finished ? (
        <div className="review-progress">
          <p className="muted">Conferindo cada livro no Google Books, Open Library e BrasilAPI… {done} de {books.length}</p>
          <div className="bar"><span style={{ width: `${(done / Math.max(1, books.length)) * 100}%` }} /></div>
        </div>
      ) : changes.length === 0 ? (
        <p className="muted">Tudo certo! Não encontrei nada para corrigir.</p>
      ) : (
        <p className="muted">Encontrei {changes.length} livro(s) com sugestões. Desmarque o que quiser manter como está.</p>
      )}

      <ul className="review-list">
        {changes.map((c, i) => (
          <li key={c.book.id}>
            <strong>{c.book.title}</strong>
            {'genre' in c.patch && (
              <label className="check">
                <input type="checkbox" checked={c.genre} onChange={() => toggle(i, 'genre')} />
                Gênero: <s>{c.book.genre || '—'}</s> → <b>{c.patch.genre}</b>
              </label>
            )}
            {'pages' in c.patch && (
              <label className="check">
                <input type="checkbox" checked={c.pages} onChange={() => toggle(i, 'pages')} />
                Páginas: <s>{c.book.pages || '—'}</s> → <b>{c.patch.pages}</b>
              </label>
            )}
            {'cover_url' in c.patch && (
              <label className="check">
                <input type="checkbox" checked={c.cover} onChange={() => toggle(i, 'cover')} />
                Adicionar capa encontrada
              </label>
            )}
          </li>
        ))}
      </ul>

      {finished && changes.length > 0 && (
        <div className="actions">
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn" disabled={applying || !selected.length} onClick={apply}>
            {applying ? 'Aplicando…' : `Aplicar ${selected.length}`}
          </button>
        </div>
      )}
    </Sheet>
  )
}
