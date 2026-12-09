import { useState } from 'react'
import Sheet from './Sheet'
import Cover from './Cover'
import Stars from './Stars'
import BookForm, { STATUS } from './BookForm'
import { MonthPicker, GenrePicker } from './Pickers'

const fmt = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const days = (a, b) => (a && b ? Math.max(1, Math.round((new Date(b) - new Date(a)) / 864e5) + 1) : null)

export default function BookDetail({ book, onClose, onUpdate, onDelete, extraGenres, readOnly }) {
  const [editing, setEditing] = useState(false)
  const [page, setPage] = useState(book.current_page || 0)

  if (editing)
    return (
      <Sheet title="Editar livro" onClose={onClose}>
        <BookForm initial={book} extraGenres={extraGenres} onCancel={() => setEditing(false)}
          onSubmit={async (data, file) => { await onUpdate(book.id, data, file); setEditing(false) }} />
      </Sheet>
    )

  const pct = book.pages ? Math.min(100, Math.round((page / book.pages) * 100)) : 0
  const took = days(book.started_at, book.finished_at)
  const today = new Date().toISOString().slice(0, 10)

  return (
    <Sheet title="" onClose={onClose}>
      <div className="detail">
        <Cover book={book} className="detail-cover" />
        <div className="detail-info">
          <h2 className="serif">{book.title}</h2>
          {book.author && <p className="muted">{book.author}</p>}

          <div className="detail-stars">
            <Stars value={book.rating || 0} size={30} onChange={readOnly ? undefined : (r) => onUpdate(book.id, { rating: r || null })} />
          </div>

          {!readOnly && book.status === 'read' && (
            <MonthPicker value={book.finished_at} onChange={(d) => onUpdate(book.id, { finished_at: d })} />
          )}
          {!readOnly && (
            <GenrePicker value={book.genre || ''} extra={extraGenres}
              onChange={(g) => onUpdate(book.id, { genre: g || null })} />
          )}

          {readOnly ? <p className="status-label">{STATUS[book.status]}</p> : <div className="segmented small">
            {Object.entries(STATUS).map(([k, v]) => (
              <button key={k} className={book.status === k ? 'on' : ''}
                onClick={() => onUpdate(book.id, {
                  status: k,
                  finished_at: k === 'read' ? book.finished_at || today : null,
                  started_at: k !== 'want' ? book.started_at || today : book.started_at,
                  current_page: k === 'read' ? book.pages || 0 : book.current_page,
                })}>{v}</button>
            ))}
          </div>}

          {readOnly && book.status === 'reading' && book.pages > 0 && (
            <div className="bar"><span style={{ width: `${pct}%` }} /></div>
          )}
          {!readOnly && book.status === 'reading' && book.pages > 0 && (
            <div className="progress-edit">
              <div className="between"><span>Página {page} de {book.pages}</span><span>{pct}%</span></div>
              <input type="range" min="0" max={book.pages} value={page}
                onChange={(e) => setPage(Number(e.target.value))}
                onPointerUp={() => onUpdate(book.id, { current_page: page })}
                onKeyUp={() => onUpdate(book.id, { current_page: page })} />
              <button className="btn" onClick={() => onUpdate(book.id, { status: 'read', finished_at: today, current_page: book.pages })}>
                Terminei!
              </button>
            </div>
          )}

          <dl className="facts">
            {book.pages && <><dt>Páginas</dt><dd>{book.pages}</dd></>}
            {readOnly && book.genre && <><dt>Gênero</dt><dd>{book.genre}</dd></>}
            {book.started_at && <><dt>Comecei</dt><dd>{fmt(book.started_at)}</dd></>}
            {readOnly && book.finished_at && <><dt>Terminei</dt><dd>{fmt(book.finished_at)}</dd></>}
            {took && <><dt>Tempo</dt><dd>{took} dia{took > 1 ? 's' : ''}{book.pages ? ` · ${Math.round(book.pages / took)} p/dia` : ''}</dd></>}
            {book.isbn && <><dt>ISBN</dt><dd>{book.isbn}</dd></>}
          </dl>

          {book.notes && <p className="notes">{book.notes}</p>}

          {!readOnly && <div className="actions">
            <button className="btn ghost" onClick={() => onUpdate(book.id, { favorite: !book.favorite })}>
              {book.favorite ? '♥ Favorito' : '♡ Favoritar'}
            </button>
            <button className="btn ghost" onClick={() => setEditing(true)}>Editar</button>
            <button className="btn ghost danger" onClick={() => confirm(`Remover "${book.title}" da estante?`) && onDelete(book.id)}>Remover</button>
          </div>}
        </div>
      </div>
    </Sheet>
  )
}
