import { classifyGenre } from './genres'

const https = (u) => (u ? u.replace(/^http:\/\//, 'https://') : '')
const validPages = (n) => (Number.isFinite(n) && n >= 24 && n <= 5000 ? Math.round(n) : null)
const cleanIsbn = (s) => String(s || '').replace(/[^0-9X]/gi, '')

async function getJSON(url, ms = 7000) {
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
const tryJSON = (url, ms) => getJSON(url, ms).catch(() => null)

function isbnOf(ids = []) {
  return ids.find((i) => i.type === 'ISBN_13')?.identifier || ids.find((i) => i.type === 'ISBN_10')?.identifier || ''
}

function fromGoogle(item) {
  const v = item.volumeInfo || {}
  let cover = https(v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '')
  if (cover) cover = cover.replace('&edge=curl', '').replace('zoom=1', 'zoom=2')
  return {
    title: v.subtitle && v.title.length < 25 ? `${v.title}: ${v.subtitle}` : v.title || '',
    author: (v.authors || []).join(', '),
    isbn: isbnOf(v.industryIdentifiers),
    cover_url: cover,
    pages: validPages(v.printedPageCount) || validPages(v.pageCount),
    genre: classifyGenre([], v.categories || []),
    year: (v.publishedDate || '').slice(0, 4),
    _g: item.id,
  }
}

function fromOpenLibrary(d) {
  return {
    title: d.title || '',
    author: (d.author_name || []).slice(0, 3).join(', '),
    isbn: (d.isbn || []).find((i) => i.length === 13) || (d.isbn || [])[0] || '',
    cover_url: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
    pages: validPages(d.number_of_pages_median),
    genre: classifyGenre(d.subject || []),
    year: d.first_publish_year ? String(d.first_publish_year) : '',
    _ol: d,
  }
}

const OL_FIELDS = 'key,title,author_name,cover_i,number_of_pages_median,isbn,subject,first_publish_year,edition_count'

async function googleSearch(q) {
  const data = await getJSON(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=15&printType=books`)
  return (data.items || []).map(fromGoogle)
}

async function openLibrarySearch(q) {
  const data = await getJSON(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=${OL_FIELDS}`)
  return (data.docs || []).map(fromOpenLibrary)
}

const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '')
const key = (b) => `${norm(b.title)}|${norm(b.author).slice(0, 12)}`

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
      for (const f of ['cover_url', 'pages', 'genre', 'isbn', 'year', '_g', '_ol'])
        if (!prev[f] && b[f]) prev[f] = b[f]
  }
  if (!seen.size && g.status === 'rejected' && o.status === 'rejected')
    throw new Error('Não foi possível buscar agora. Verifique sua conexão.')
  return [...seen.values()]
}

const sameBook = (a, b) => {
  const ta = norm(a.title), tb = norm(b.title)
  return ta && tb && (ta.includes(tb) || tb.includes(ta))
}

/**
 * Completa os dados de um livro consultando várias fontes, para acertar
 * o número de páginas e o gênero. Retorna { pages, genre, cover_url, isbn, title, author }.
 */
export async function enrichBook(book) {
  const isbn = cleanIsbn(book.isbn)
  const titleQ = [book.title && `intitle:${book.title}`, book.author && `inauthor:${book.author.split(',')[0]}`].filter(Boolean).join(' ')

  const [gDetail, gSearch, olSearch, olEdition, brasil] = await Promise.all([
    book._g ? tryJSON(`https://www.googleapis.com/books/v1/volumes/${book._g}`) : null,
    tryJSON(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(isbn ? `isbn:${isbn}` : titleQ)}&maxResults=5&printType=books`),
    book._ol ? { docs: [book._ol] } : tryJSON(`https://openlibrary.org/search.json?${isbn
      ? `isbn=${isbn}` : `title=${encodeURIComponent(book.title || '')}&author=${encodeURIComponent((book.author || '').split(',')[0])}`}&limit=3&fields=${OL_FIELDS}`),
    isbn ? tryJSON(`https://openlibrary.org/isbn/${isbn}.json`) : null,
    isbn ? tryJSON(`https://brasilapi.com.br/api/isbn/v1/${isbn}`) : null,
  ])

  // volumes do Google que são realmente este livro
  const gItems = [gDetail, ...(gSearch?.items || [])].filter(Boolean)
    .filter((it) => isbn ? true : sameBook(book, it.volumeInfo || {}))
  // detalhe completo do primeiro volume (traz categorias detalhadas e páginas impressas)
  const first = gDetail || (gItems[0] ? await tryJSON(`https://www.googleapis.com/books/v1/volumes/${gItems[0].id}`) : null)
  const gv = first?.volumeInfo || {}
  const ol = (olSearch?.docs || []).find((d) => isbn || sameBook(book, d)) || null

  // ---------- páginas ----------
  const median = validPages(ol?.number_of_pages_median)
  const candidates = [
    validPages(brasil?.page_count),                    // edição brasileira exata (ISBN)
    validPages(olEdition?.number_of_pages),            // edição exata (ISBN)
    validPages(gv.printedPageCount),                    // páginas impressas
  ]
  const googleCount = validPages(gv.pageCount)
  let pages = candidates.find(Boolean) || null
  if (!pages) {
    // sem edição exata: prefere a mediana entre edições, a não ser que o Google concorde com ela
    if (median && googleCount) pages = Math.abs(googleCount - median) / median < 0.25 ? googleCount : median
    else pages = median || googleCount || null
  }

  // ---------- gênero ----------
  const weighted = [...(gv.categories || []), ...gItems.flatMap((it) => it.volumeInfo?.categories || [])]
  const subjects = [...(ol?.subject || []), ...(brasil?.subjects || []), ...(olEdition?.subjects || [])]
  const genre = classifyGenre(subjects, weighted)

  let cover = book.cover_url || https(brasil?.cover_url || '') ||
    (gv.imageLinks ? https(gv.imageLinks.thumbnail || gv.imageLinks.smallThumbnail).replace('&edge=curl', '') : '') ||
    (ol?.cover_i ? `https://covers.openlibrary.org/b/id/${ol.cover_i}-L.jpg` : '')

  return {
    title: book.title || brasil?.title || gv.title || ol?.title || '',
    author: book.author || (brasil?.authors || gv.authors || ol?.author_name || []).join(', '),
    isbn: isbn || isbnOf(gv.industryIdentifiers) || '',
    pages,
    genre,
    cover_url: cover || (isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : ''),
    year: book.year || (gv.publishedDate || '').slice(0, 4),
  }
}

/** Procura um livro pelo ISBN (código de barras). */
export async function lookupIsbn(raw) {
  const isbn = cleanIsbn(raw)
  const b = await enrichBook({ isbn })
  return b.title ? b : null
}
