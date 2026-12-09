import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Sheet from './Sheet'
import BookForm from './BookForm'
import { searchBooks, lookupIsbn, enrichBook } from '../lookup'
import { resizeImage, readCoverText } from '../image'

const Scanner = lazy(() => import('./Scanner'))

const TABS = [['search', 'Buscar'], ['scan', 'Escanear'], ['photo', 'Foto da capa'], ['manual', 'Manual']]
const isTouch = typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches

export default function AddBook({ onClose, onSave, extraGenres }) {
  const [tab, setTab] = useState(isTouch ? 'scan' : 'search')
  const [draft, setDraft] = useState(null) // livro escolhido -> formulário
  const [photo, setPhoto] = useState(null)
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const [isbn, setIsbn] = useState('')
  const photoInput = useRef(null)
  const seq = useRef(0)
  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : ''), [photo])

  const runSearch = useCallback(async (text) => {
    const term = text.trim()
    if (term.length < 2) return
    const id = ++seq.current
    setStatus('Buscando…'); setResults([])
    try {
      const r = await searchBooks(term)
      if (id !== seq.current) return
      setResults(r)
      setStatus(r.length ? '' : 'Nada encontrado. Tente outro termo ou cadastre manualmente.')
    } catch (e) {
      if (id === seq.current) setStatus(e.message)
    }
  }, [])

  // busca enquanto digita (com pequeno atraso)
  useEffect(() => {
    if (tab !== 'search' && tab !== 'photo') return
    const t = setTimeout(() => runSearch(q), 450)
    return () => clearTimeout(t)
  }, [q, tab, runSearch])

  const onCode = useCallback(async (code) => {
    setStatus(`ISBN ${code} — procurando…`)
    const b = await lookupIsbn(code).catch(() => null)
    setStatus('')
    setDraft(b || { isbn: code, title: '' })
  }, [])

  const [picking, setPicking] = useState(false)
  async function pick(r) {
    setPicking(true)
    const timeout = new Promise((res) => setTimeout(() => res(null), 9000))
    const e = await Promise.race([enrichBook(r).catch(() => null), timeout])
    setPicking(false)
    const { _g, _ol, ...base } = r
    setDraft(e ? {
      ...base,
      pages: e.pages || base.pages,
      genre: e.genre || base.genre,
      isbn: base.isbn || e.isbn,
      cover_url: base.cover_url || e.cover_url,
    } : base)
  }

  async function onPhoto(e) {
    const f = e.target.files?.[0]
    if (!f) return
    const small = await resizeImage(f)
    setPhoto(small)
    setStatus('Lendo o texto da capa… 0%')
    try {
      const text = await readCoverText(small, (p) => setStatus(`Lendo o texto da capa… ${Math.round(p * 100)}%`))
      setStatus(text ? '' : 'Não consegui ler o título. Digite abaixo para buscar.')
      if (text) setQ(text)
    } catch {
      setStatus('Não consegui ler o título. Digite abaixo para buscar.')
    }
  }

  async function save(data, file) {
    await onSave(data, file)
    onClose()
  }

  if (draft)
    return (
      <Sheet title="Adicionar livro" onClose={onClose}>
        <BookForm initial={draft} photo={photo} onSubmit={save} extraGenres={extraGenres}
          onCancel={() => setDraft(null)} submitLabel="Colocar na estante" />
      </Sheet>
    )

  const list = picking ? <p className="muted center pad">Conferindo páginas e gênero…</p> : (
    <ul className="results">
      {results.map((r, i) => (
        <li key={i}>
          <button onClick={() => pick(r)} disabled={picking}>
            {r.cover_url ? <img src={r.cover_url} alt="" loading="lazy" /> : <span className="thumb-blank" />}
            <span className="r-text">
              <strong>{r.title}</strong>
              <span className="muted">{[r.author, r.year, r.pages && `${r.pages} p.`].filter(Boolean).join(' · ')}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <Sheet title="Adicionar livro" onClose={onClose}>
      <nav className="tabs">
        {TABS.map(([k, v]) => (
          <button key={k} className={tab === k ? 'on' : ''}
            onClick={() => { setTab(k); setStatus(''); if (k === 'manual') setDraft({}) }}>{v}</button>
        ))}
      </nav>

      {tab === 'search' && (
        <>
          <input className="search" placeholder="Título, autor ou ISBN" value={q} autoFocus
            onChange={(e) => setQ(e.target.value)} />
          {status && <p className="muted">{status}</p>}
          {list}
        </>
      )}

      {tab === 'scan' && (
        <>
          {!status && <Suspense fallback={<div className="scanner" />}><Scanner onCode={onCode} /></Suspense>}
          {status && <p className="muted center">{status}</p>}
          <form className="isbn-row" onSubmit={(e) => { e.preventDefault(); isbn && onCode(isbn) }}>
            <input placeholder="ou digite o ISBN" inputMode="numeric" value={isbn} onChange={(e) => setIsbn(e.target.value)} />
            <button className="btn" disabled={!isbn}>Buscar</button>
          </form>
        </>
      )}

      {tab === 'photo' && (
        <>
          <div className="photo-pick">
            {photo
              ? <img src={photoUrl} alt="Sua foto" />
              : <p className="muted">Fotografe a capa: eu leio o título e procuro o livro. Sua foto pode virar a capa na estante.</p>}
            <button className="btn" onClick={() => photoInput.current.click()}>{photo ? 'Tirar outra' : 'Tirar foto'}</button>
            <input ref={photoInput} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
          </div>
          {photo && (
            <>
              <input className="search" placeholder="Título ou autor" value={q} onChange={(e) => setQ(e.target.value)} />
              {status && <p className="muted">{status}</p>}
              {list}
              <button className="link-btn" onClick={() => setDraft({})}>Não achei — cadastrar com minha foto</button>
            </>
          )}
        </>
      )}
    </Sheet>
  )
}
