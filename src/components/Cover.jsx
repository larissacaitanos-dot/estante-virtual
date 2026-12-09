import { useState } from 'react'
import { useThemeData } from '../theme'
import { spineLook } from '../spine'

export default function Cover({ book, className = '' }) {
  const [failed, setFailed] = useState(false)
  const theme = useThemeData()
  if (book.cover_url && !failed)
    return (
      <img className={`cover ${className}`} src={book.cover_url} alt={book.title}
        loading="lazy" onError={() => setFailed(true)} />
    )
  const { font, color } = spineLook(book)
  const [bg, fg] = theme.spines[color % theme.spines.length]
  return (
    <div className={`cover cover-blank ${className}`} style={{ background: bg, color: fg }}>
      <span className="cb-title" style={{ fontFamily: `'${font.family}'`, fontStyle: font.italic ? 'italic' : 'normal', textTransform: font.upper ? 'uppercase' : 'none' }}>
        {book.title || 'Sem título'}
      </span>
      {book.author && <span className="cb-author">{book.author}</span>}
    </div>
  )
}
