const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

export function computeWrapped(books, year) {
  const y = String(year)
  const read = books.filter((b) => b.status === 'read' && b.finished_at?.startsWith(y))
    .sort((a, b) => a.finished_at.localeCompare(b.finished_at))
  const reading = books.filter((b) => b.status === 'reading')
  const pages = read.reduce((s, b) => s + (b.pages || 0), 0)

  const now = new Date()
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const days = year === now.getFullYear()
    ? Math.max(1, Math.ceil((now - new Date(year, 0, 1)) / 864e5)) : (isLeap ? 366 : 365)

  const months = MONTHS.map((name, i) => {
    const list = read.filter((b) => Number(b.finished_at.slice(5, 7)) === i + 1)
    return { name, list, books: list.length, pages: list.reduce((s, b) => s + (b.pages || 0), 0) }
  })
  const topMonth = months.reduce((a, m) => (m.pages > a.pages || (m.pages === a.pages && m.books > a.books) ? m : a), months[0])

  const gm = new Map()
  read.forEach((b) => { const g = b.genre || 'Sem gênero'; gm.set(g, (gm.get(g) || 0) + 1) })
  const genres = [...gm.entries()].sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count, pct: Math.round((count / Math.max(1, read.length)) * 100) }))
  const topGenre = genres.find((g) => g.name !== 'Sem gênero') || genres[0]

  const am = new Map()
  read.forEach((b) => (b.author || '').split(',').map((a) => a.trim()).filter(Boolean).forEach((a) => am.set(a, (am.get(a) || 0) + 1)))
  const authors = [...am.entries()].sort((a, b) => b[1] - a[1])

  const withPages = read.filter((b) => b.pages)
  const longest = withPages.reduce((a, b) => (!a || b.pages > a.pages ? b : a), null)
  const shortest = withPages.reduce((a, b) => (!a || b.pages < a.pages ? b : a), null)
  const rated = read.filter((b) => b.rating)
  const avg = rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0
  const fives = rated.filter((b) => b.rating === 5)
  const favorite = rated.slice().sort((a, b) => b.rating - a.rating || (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0) || b.finished_at.localeCompare(a.finished_at))[0]
  const perDay = pages / days

  const archetype = (() => {
    if (perDay >= 40) return ['Maratona literária', 'Você lê como quem corre uma maratona: página atrás de página, sem parar.']
    if (topGenre && topGenre.pct >= 50 && read.length >= 3) return ['Coração fiel', `${topGenre.name} é porto seguro: mais da metade das leituras foi desse gênero.`]
    if (genres.length >= 5) return ['Alma exploradora', `${genres.length} gêneros diferentes num ano só. Nenhuma prateleira te segura.`]
    if (rated.length >= 3 && avg < 3.3) return ['Olhar crítico', 'Estrela por aqui não se ganha fácil. Exigência é sinal de bom gosto.']
    if (rated.length >= 3 && avg >= 4.3) return ['Coração generoso', 'Quase tudo que passou pela estante saiu com nota alta. Que ano bom!']
    return ['Leitura constante', 'Um livro de cada vez, sem pressa e sem parar. Assim se enche uma estante.']
  })()

  return {
    year, read, reading, pages, days, months, topMonth, genres, topGenre, authors,
    longest, shortest, avg, rated, fives, favorite, perDay, archetype,
    everyDays: read.length ? Math.round(days / read.length) : 0,
    pileCm: Math.round(pages * 0.005),
  }
}
