import { useState } from 'react'

export default function Stars({ value = 0, onChange, size = 22 }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value || 0
  const readOnly = !onChange
  return (
    <div className="stars" role={readOnly ? 'img' : 'radiogroup'} aria-label={`${value || 0} de 5 estrelas`}
      onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={readOnly}
          className={n <= shown ? 'star on' : 'star'} style={{ fontSize: size }}
          aria-label={`${n} estrela${n > 1 ? 's' : ''}`}
          onMouseEnter={() => !readOnly && setHover(n)}
          onClick={() => onChange?.(n === value ? 0 : n)}>
          ★
        </button>
      ))}
    </div>
  )
}
