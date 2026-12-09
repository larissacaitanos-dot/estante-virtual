import { useState } from 'react'

const PALETTE = ['#d9cfc1', '#c9d3cb', '#cfd5dd', '#e2d3cf', '#d6d0e0', '#e6dcc3', '#c8d6d6', '#dcd6cc']
const hash = (s) => [...(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

export default function Cover({ book, className = '' }) {
  const [failed, setFailed] = useState(false)
  if (book.cover_url && !failed)
    return (
      <img className={`cover ${className}`} src={book.cover_url} alt={book.title}
        loading="lazy" onError={() => setFailed(true)} />
    )
  return (
    <div className={`cover cover-blank ${className}`} style={{ background: PALETTE[hash(book.title) % PALETTE.length] }}>
      <span className="cb-title">{book.title}</span>
      {book.author && <span className="cb-author">{book.author}</span>}
    </div>
  )
}
