import { guessGenre } from './genres'

const https = (u) => (u ? u.replace(/^http:\/\//, 'https://') : '')

async function getJSON(url, ms = 8000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    const r = await fetch(url, { signal: ctrl.signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json()
  } finally {
    clearTimeout(t)
  }
}

function fromGoogle(item) {
  const v = item.volumeInfo || {}
  const ids = v.industryIdentifiers || []
  const isbn =
    ids.find((i) => i.type === 'ISBN_13')?.identifier ||
    ids.find((i) => i.type === 'ISBN_10')?.identifier || ''
  let cover = https(v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '')
  if (cover) cover = cover.replace('&edge=curl', '').replace('zoom=1', 'zoom=2')
  return {
    title: v.subtitle && v.title.length < 25 ? `${v.title}: ${v.subtitle}` : v.title || '',
    author: (v.authors || []).join(', '),
    isbn,
    cover_url: cover,
    pages: v.pageCount || null,
    genre: guessGenre(v.categories),
    year: (v.publishedDate || '').slice(0, 4),
  }
}

function fromOpenLibrary(d) {
  return {
    title: d.title || '',
    author: (d.author_name || []).slice(0, 3).join(', '),
    isbn: (d.isbn || [])[0] || '',
    cover_url: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
    pages: d.number_of_pages_median || null,
    genre: guessGenre((d.subject || []).slice(0, 15)),
    year: d.first_publish_year ? String(d.first_publish_year) : '',
  }
}

async function googleSearch(q) {
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=15&printType=books`
  const data = await getJSON(url)
  return (data.items || []).map(fromGoogle)
}

async function openLibrarySearch(q) {
  const fields = 'title,author_name,cover_i,number_of_pages_median,isbn,subject,first_publish_year'
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=${fields}`
  const data = await getJSON(url)
  return (data.docs || []).map(fromOpenLibrary)
}

const key = (b) => `${b.title}|${b.author}`.toLowerCase().replace(/[^a-z0-9à-ú|]/gi, '')

/** Busca por título/autor em duas fontes e junta os resultados. */
export async function searchBooks(q) {
  const [g, o] = await Promise.allSettled([googleSearch(q), openLibrarySearch(q)])
  const all = [...(g.value || []), ...(o.value || [])].filter((b) => b.title)
  const seen = new Map()
  for (const b of all) {
    const k = key(b)
    const prev = seen.get(k)
    if (!prev) seen.set(k, b)
    else
      for (const f of ['cover_url', 'pages', 'genre', 'isbn', 'year'])
        if (!prev[f] && b[f]) prev[f] = b[f]
  }
  if (!seen.size && g.status === 'rejected' && o.status === 'rejected')
    throw new Error('Não foi possível buscar agora. Verifique sua conexão.')
  return [...seen.values()]
}

/** Procura um livro pelo ISBN (código de barras). */
export async function lookupIsbn(raw) {
  const isbn = String(raw).replace(/[^0-9X]/gi, '')
  const tries = await Promise.allSettled([
    getJSON(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`).then((d) =>
      d.items?.[0] ? fromGoogle(d.items[0]) : null),
    getJSON(`https://brasilapi.com.br/api/isbn/v1/${isbn}`).then((d) => ({
      title: d.subtitle ? `${d.title}: ${d.subtitle}` : d.title,
      author: (d.authors || []).join(', '),
      isbn,
      cover_url: https(d.cover_url || ''),
      pages: d.page_count || null,
      genre: guessGenre(d.subjects || []),
      year: d.year ? String(d.year) : '',
    })),
    getJSON(`https://openlibrary.org/search.json?isbn=${isbn}&limit=1`).then((d) =>
      d.docs?.[0] ? fromOpenLibrary(d.docs[0]) : null),
  ])
  const found = tries.map((t) => t.value).filter((v) => v && v.title)
  if (!found.length) return null
  const out = { ...found[0], isbn }
  for (const f of found.slice(1))
    for (const k of ['cover_url', 'pages', 'genre', 'author', 'year'])
      if (!out[k] && f[k]) out[k] = f[k]
  if (!out.cover_url) out.cover_url = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`
  return out
}
