import { guessGenre } from './genres'

export function parseCSV(text) {
  const rows = []
  let row = [], field = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') q = false
      else field += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()))
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ''])))
}

const toDate = (s) => {
  if (!s) return null
  const m = s.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/)
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null
}

/** Converte linhas de um export do Goodreads (ou da própria Estante) em livros. */
export function rowsToBooks(rows) {
  return rows
    .map((r) => {
      const shelf = (r['Exclusive Shelf'] || r.status || 'read').toLowerCase()
      const isbn = (r.ISBN13 || r.ISBN || r.isbn || '').replace(/[^0-9X]/gi, '')
      const status = shelf.includes('currently') || shelf === 'reading' ? 'reading'
        : shelf.includes('to-read') || shelf === 'want' ? 'want' : 'read'
      const rating = parseInt(r['My Rating'] ?? r.rating, 10)
      return {
        title: (r.Title || r.title || '').trim(),
        author: (r.Author || r.author || '').trim(),
        isbn: isbn || null,
        pages: parseInt(r['Number of Pages'] ?? r.pages, 10) || null,
        genre: r.genre || guessGenre((r.Bookshelves || '').split(',')) || null,
        rating: rating > 0 ? rating : null,
        status,
        started_at: toDate(r.started_at || ''),
        finished_at: status === 'read' ? toDate(r['Date Read'] || r.finished_at || '') : null,
        cover_url: r.cover_url || (isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : null),
        notes: r['My Review'] || r.notes || null,
      }
    })
    .filter((b) => b.title)
}

const COLS = ['title', 'author', 'isbn', 'pages', 'genre', 'status', 'rating', 'started_at', 'finished_at', 'cover_url', 'notes']

export function booksToCSV(books) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [COLS.join(','), ...books.map((b) => COLS.map((c) => esc(b[c])).join(','))].join('\n')
}
