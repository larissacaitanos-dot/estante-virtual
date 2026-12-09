import { useEffect, useMemo, useState } from 'react'
import { GENRES } from '../genres'
import Stars from './Stars'
import Cover from './Cover'

const today = () => new Date().toISOString().slice(0, 10)

export const STATUS = { read: 'Lido', reading: 'Lendo', want: 'Quero ler' }

export default function BookForm({ initial = {}, onSubmit, onCancel, submitLabel = 'Salvar', extraGenres = [], photo }) {
  const [b, setB] = useState(() => ({
    title: '', author: '', pages: '', genre: '', status: 'read', rating: 0,
    started_at: '', finished_at: initial.status && initial.status !== 'read' ? '' : today(),
    notes: '', isbn: '', cover_url: '', favorite: false, current_page: 0,
    ...Object.fromEntries(Object.entries(initial).filter(([, v]) => v != null)),
  }))
  const [file, setFile] = useState(photo || null)
  const [usePhoto, setUsePhoto] = useState(!!photo && !initial.cover_url)
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setB((x) => ({ ...x, [k]: e?.target ? e.target.value : e }))

  const fileUrl = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file])
  useEffect(() => () => fileUrl && URL.revokeObjectURL(fileUrl), [fileUrl])

  const genres = [...new Set([...GENRES, ...extraGenres])].sort((a, z) => a.localeCompare(z, 'pt'))

  function setStatus(s) {
    setB((x) => ({
      ...x, status: s,
      finished_at: s === 'read' ? x.finished_at || today() : '',
      started_at: s === 'reading' ? x.started_at || today() : x.started_at,
    }))
  }

  async function submit(e) {
    e.preventDefault()
    if (!b.title.trim()) return
    setSaving(true)
    try {
      await onSubmit({
        title: b.title.trim(),
        author: b.author.trim() || null,
        pages: b.pages ? Number(b.pages) : null,
        genre: b.genre.trim() || null,
        status: b.status,
        rating: b.rating || null,
        started_at: b.started_at || null,
        finished_at: b.status === 'read' ? b.finished_at || null : null,
        notes: b.notes.trim() || null,
        isbn: b.isbn || null,
        cover_url: b.cover_url || null,
        favorite: !!b.favorite,
        current_page: b.status === 'read' ? Number(b.pages) || 0 : Number(b.current_page) || 0,
      }, usePhoto ? file : null)
    } finally {
      setSaving(false)
    }
  }

  const preview = usePhoto && fileUrl ? { ...b, cover_url: fileUrl } : b

  return (
    <form className="book-form" onSubmit={submit}>
      <div className="form-cover">
        <Cover book={preview} />
        <label className="link-btn">
          {file ? 'Trocar foto' : 'Tirar foto da capa'}
          <input type="file" accept="image/*" capture="environment" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setUsePhoto(true) } }} />
        </label>
        {file && b.cover_url && (
          <label className="check small">
            <input type="checkbox" checked={usePhoto} onChange={(e) => setUsePhoto(e.target.checked)} />
            usar minha foto
          </label>
        )}
      </div>

      <div className="form-fields">
        <label>Título<input value={b.title} onChange={set('title')} required autoFocus={!b.title} /></label>
        <label>Autor(a)<input value={b.author || ''} onChange={set('author')} /></label>
        <div className="row2">
          <label>Páginas<input type="number" inputMode="numeric" min="0" value={b.pages || ''} onChange={set('pages')} /></label>
          <label>Gênero
            <input list="genre-list" value={b.genre || ''} onChange={set('genre')} placeholder="Escolha ou digite" />
            <datalist id="genre-list">{genres.map((g) => <option key={g} value={g} />)}</datalist>
          </label>
        </div>

        <div className="segmented" role="radiogroup">
          {Object.entries(STATUS).map(([k, v]) => (
            <button type="button" key={k} className={b.status === k ? 'on' : ''} onClick={() => setStatus(k)}>{v}</button>
          ))}
        </div>

        {b.status !== 'want' && (
          <div className="row2">
            <label>Comecei em<input type="date" value={b.started_at || ''} onChange={set('started_at')} /></label>
            {b.status === 'read'
              ? <label>Terminei em<input type="date" value={b.finished_at || ''} onChange={set('finished_at')} /></label>
              : <label>Estou na página<input type="number" inputMode="numeric" min="0" value={b.current_page || ''} onChange={set('current_page')} /></label>}
          </div>
        )}

        {b.status === 'read' && (
          <div className="field-inline"><span>Avaliação</span><Stars value={b.rating} onChange={set('rating')} /></div>
        )}

        <label>Anotações<textarea rows="3" value={b.notes || ''} onChange={set('notes')} placeholder="O que achou, citações favoritas…" /></label>

        <label className="check">
          <input type="checkbox" checked={!!b.favorite} onChange={(e) => setB((x) => ({ ...x, favorite: e.target.checked }))} />
          Favorito
        </label>

        <div className="actions">
          {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button>}
          <button className="btn" disabled={saving || !b.title.trim()}>{saving ? 'Salvando…' : submitLabel}</button>
        </div>
      </div>
    </form>
  )
}
