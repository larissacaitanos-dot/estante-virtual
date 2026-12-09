import { useMemo, useState } from 'react'
import Cover from './Cover'
import Hero from './Hero'

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const n = (x) => x.toLocaleString('pt-BR')

export default function Stats({ books, goals, onSetGoal, onOpen, onGenre, onWrapped, readOnly, owner }) {
  const now = new Date()
  const thisYear = now.getFullYear()
  const years = useMemo(() => {
    const s = new Set([thisYear])
    books.forEach((b) => b.finished_at && s.add(Number(b.finished_at.slice(0, 4))))
    return [...s].sort((a, b) => b - a)
  }, [books, thisYear])
  const [year, setYear] = useState(thisYear)
  const [editingGoal, setEditingGoal] = useState(false)

  const read = books
    .filter((b) => b.status === 'read' && b.finished_at?.startsWith(String(year)))
    .sort((a, b) => a.finished_at.localeCompare(b.finished_at))

  const months = MONTHS.map((name, i) => {
    const list = read.filter((b) => Number(b.finished_at.slice(5, 7)) === i + 1)
    return { name, list, pages: list.reduce((s, b) => s + (b.pages || 0), 0) }
  })
  const totalPages = months.reduce((s, m) => s + m.pages, 0)
  const maxPages = Math.max(1, ...months.map((m) => m.pages))
  const rated = read.filter((b) => b.rating)
  const avgRating = rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0

  const isCurrent = year === thisYear
  const dayOfYear = isCurrent ? Math.ceil((now - new Date(year, 0, 1)) / 864e5) : (year % 4 === 0 ? 366 : 365)
  const goal = goals[year]
  const expected = goal ? Math.floor((goal * dayOfYear) / (year % 4 === 0 ? 366 : 365)) : 0
  const diff = read.length - expected

  const genres = useMemo(() => {
    const m = new Map()
    read.forEach((b) => { const g = b.genre || 'Sem gênero'; m.set(g, (m.get(g) || 0) + 1) })
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [read])

  const authors = new Map()
  read.forEach((b) => b.author && authors.set(b.author, (authors.get(b.author) || 0) + 1))
  const topAuthor = [...authors.entries()].sort((a, b) => b[1] - a[1])[0]
  const withPages = read.filter((b) => b.pages)
  const longest = withPages.reduce((a, b) => (!a || b.pages > a.pages ? b : a), null)
  const shortest = withPages.reduce((a, b) => (!a || b.pages < a.pages ? b : a), null)
  const best = rated.slice().sort((a, b) => b.rating - a.rating || b.finished_at.localeCompare(a.finished_at))[0]

  function saveGoal(e) {
    e.preventDefault()
    const v = Number(new FormData(e.target).get('goal'))
    if (v > 0) onSetGoal(year, v)
    setEditingGoal(false)
  }

  return (
    <section className="stats">
      <Hero lines={readOnly ? ['O ano de', owner] : ['Meu ano', 'de leitura']} script={`em ${year}`} />
      {onWrapped && (
        <button className="wrapped-cta" onClick={() => onWrapped(year)}>
          <span className="wc-script">{readOnly ? 'a' : 'sua'}</span>
          <span className="wc-title">Retrospectiva {year}</span>
          <span className="wc-sub">{readOnly ? `Veja o ano de ${owner} em livros` : 'Seu ano em livros, pronto para compartilhar'} →</span>
        </button>
      )}
      {years.length > 1 && <div className="year-picker">
        {years.map((y) => <button key={y} className={y === year ? 'on' : ''} onClick={() => setYear(y)}>{y}</button>)}
      </div>}

      <div className="kpis">
        <div><strong>{read.length}</strong><span>livros lidos</span></div>
        <div><strong>{n(totalPages)}</strong><span>páginas lidas</span></div>
        <div><strong>{n(Math.round(totalPages / Math.max(1, dayOfYear)))}</strong><span>páginas por dia</span></div>
        <div><strong>{avgRating ? avgRating.toFixed(1).replace('.', ',') : '–'}</strong><span>nota média ★</span></div>
      </div>

      <div className="card goal">
        <div className="between">
          <h3>Meta de leitura {year}</h3>
          {!readOnly && <button className="link-btn" onClick={() => setEditingGoal((v) => !v)}>{goal ? 'Alterar' : 'Definir meta'}</button>}
        </div>
        {editingGoal && (
          <form className="isbn-row" onSubmit={saveGoal}>
            <input name="goal" type="number" min="1" inputMode="numeric" defaultValue={goal || 12} autoFocus />
            <span className="muted">livros</span>
            <button className="btn">Salvar</button>
          </form>
        )}
        {goal ? (
          <>
            <div className="bar"><span style={{ width: `${Math.min(100, (read.length / goal) * 100)}%` }} /></div>
            <p className="muted">
              {read.length} de {goal} livros · {Math.round((read.length / goal) * 100)}%
              {isCurrent && read.length < goal && (diff === 0 ? ' · no ritmo certo' : diff > 0 ? ` · ${diff} à frente do ritmo` : ` · ${-diff} atrás do ritmo`)}
              {read.length >= goal && ' · meta batida! 🎉'}
            </p>
          </>
        ) : !editingGoal && <p className="muted">{readOnly ? 'Sem meta definida para este ano.' : 'Defina quantos livros quer ler neste ano.'}</p>}
      </div>

      <div className="card">
        <h3>Páginas por mês</h3>
        <div className="chart" role="img" aria-label={`Páginas lidas por mês em ${year}`}>
          {months.map((m, i) => {
            const future = isCurrent && i > now.getMonth()
            return (
              <div key={i} className={`col ${future ? 'future' : ''}`} title={`${m.name}: ${n(m.pages)} páginas, ${m.list.length} livro(s)`}>
                <span className="col-val">{m.pages ? n(m.pages) : ''}</span>
                <span className="col-bar" style={{ height: `${(m.pages / maxPages) * 100}%` }} />
                <span className="col-books">{m.list.length ? '●'.repeat(Math.min(m.list.length, 5)) + (m.list.length > 5 ? '+' : '') : ''}</span>
                <span className="col-label">{m.name.slice(0, 3)}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card">
        <h3>Linha do tempo</h3>
        <ol className="timeline">
          {months.map((m, i) => {
            if (isCurrent && i > now.getMonth() && !m.list.length) return null
            return (
              <li key={i} className={m.list.length ? '' : 'none'}>
                <div className="tl-month">
                  <strong>{m.name}</strong>
                  <span className="muted">{m.list.length ? `${m.list.length} livro${m.list.length > 1 ? 's' : ''} · ${n(m.pages)} p.` : 'nenhum livro'}</span>
                </div>
                <div className="tl-books">
                  {m.list.map((b) => (
                    <button key={b.id} className="tl-book" onClick={() => onOpen(b.id)} title={b.title}>
                      <Cover book={b} />
                    </button>
                  ))}
                </div>
              </li>
            )
          }).reverse()}
        </ol>
      </div>

      {genres.length > 0 && (
        <div className="card">
          <h3>Gêneros</h3>
          <ul className="hbars">
            {genres.map(([g, c]) => (
              <li key={g}>
                <button onClick={() => g !== 'Sem gênero' && onGenre(g)}>
                  <span className="hb-label">{g}</span>
                  <span className="hb-track"><span style={{ width: `${(c / genres[0][1]) * 100}%` }} /></span>
                  <span className="hb-val">{c}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {read.length > 0 && (
        <div className="card highlights">
          <h3>Destaques</h3>
          <dl className="facts">
            {best && <><dt>Melhor avaliado</dt><dd><button className="link-btn" onClick={() => onOpen(best.id)}>{best.title}</button> {'★'.repeat(best.rating)}</dd></>}
            {longest && <><dt>Mais longo</dt><dd><button className="link-btn" onClick={() => onOpen(longest.id)}>{longest.title}</button> · {n(longest.pages)} p.</dd></>}
            {shortest && shortest !== longest && <><dt>Mais curto</dt><dd><button className="link-btn" onClick={() => onOpen(shortest.id)}>{shortest.title}</button> · {n(shortest.pages)} p.</dd></>}
            {topAuthor && topAuthor[1] > 1 && <><dt>Autor mais lido</dt><dd>{topAuthor[0]} · {topAuthor[1]} livros</dd></>}
            {withPages.length > 0 && <><dt>Média por livro</dt><dd>{n(Math.round(totalPages / withPages.length))} páginas</dd></>}
          </dl>
        </div>
      )}
    </section>
  )
}
