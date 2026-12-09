import { useState } from 'react'
import { GENRES } from '../genres'

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
const pad = (n) => String(n).padStart(2, '0')

/** Mês em que terminou a leitura: um toque em Jan…Dez (com troca de ano). */
export function MonthPicker({ value, onChange, label = 'Terminei em' }) {
  const now = new Date()
  const [year, setYear] = useState(() => (value ? Number(value.slice(0, 4)) : now.getFullYear()))
  const selYear = value ? Number(value.slice(0, 4)) : null
  const selMonth = value ? Number(value.slice(5, 7)) : null

  function pick(m) {
    // mantém o dia já salvo (ajustado ao tamanho do mês); se não houver, usa hoje ou o dia 15
    const last = new Date(year, m, 0).getDate()
    const sameMonthNow = year === now.getFullYear() && m === now.getMonth() + 1
    const day = Math.min(value ? Number(value.slice(8, 10)) : sameMonthNow ? now.getDate() : 15, last)
    onChange(`${year}-${pad(m)}-${pad(day)}`)
  }

  return (
    <div className="picker">
      <div className="picker-head">
        <span>{label}</span>
        <span className="year-step">
          <button type="button" onClick={() => setYear((y) => y - 1)} aria-label="Ano anterior">‹</button>
          <b>{year}</b>
          <button type="button" onClick={() => setYear((y) => y + 1)} aria-label="Próximo ano" disabled={year >= now.getFullYear()}>›</button>
        </span>
      </div>
      <div className="month-grid">
        {MONTHS.map((m, i) => {
          const future = year === now.getFullYear() && i > now.getMonth()
          return (
            <button type="button" key={m} disabled={future}
              className={selYear === year && selMonth === i + 1 ? 'on' : ''}
              onClick={() => pick(i + 1)}>{m}</button>
          )
        })}
      </div>
    </div>
  )
}

/** Gênero em botões; "Outro…" permite digitar. */
export function GenrePicker({ value, onChange, extra = [] }) {
  const list = [...new Set([...GENRES.filter((g) => g !== 'Outro'), ...extra])]
  if (value && !list.includes(value)) list.push(value)
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  return (
    <div className="picker">
      <div className="picker-head"><span>Gênero</span></div>
      <div className="genre-chips">
        {list.map((g) => (
          <button type="button" key={g} className={value === g ? 'on' : ''}
            onClick={() => onChange(value === g ? '' : g)}>{g}</button>
        ))}
        {typing ? (
          <form className="genre-new" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onChange(text.trim()); setTyping(false); setText('') } }}>
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Novo gênero" maxLength={30} />
            <button type="submit">OK</button>
          </form>
        ) : (
          <button type="button" className="add" onClick={() => setTyping(true)}>+ Outro</button>
        )}
      </div>
    </div>
  )
}
