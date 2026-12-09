import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, uploadCover } from './supabase'
import { resizeImage } from './image'
import { parseCSV, rowsToBooks, booksToCSV } from './csv'
import { THEMES, ThemeProvider, useTheme } from './theme'
import Auth from './components/Auth'
import Shelf from './components/Shelf'
import Stats from './components/Stats'
import AddBook from './components/AddBook'
import BookDetail from './components/BookDetail'
import Review from './components/Review'
import Friends from './components/Friends'
import FriendView from './components/FriendView'
import Wrapped from './components/Wrapped'

// convite: ?amigo=usuario (guardado até a pessoa entrar)
const params = new URLSearchParams(location.search)
if (params.get('amigo')) {
  sessionStorage.setItem('estante:invite', params.get('amigo'))
  history.replaceState(null, '', location.pathname)
}

function ThemeSwitch({ themeId, setThemeId }) {
  return (
    <div className="theme-switch" role="radiogroup" aria-label="Cor do app">
      {Object.entries(THEMES).map(([id, t]) => (
        <button key={id} role="radio" aria-checked={id === themeId} className={id === themeId ? 'on' : ''}
          onClick={() => setThemeId(id)} title={t.name} aria-label={t.name} style={{ background: t.color }} />
      ))}
    </div>
  )
}

export default function App() {
  const [themeId, setThemeId] = useTheme()
  return (
    <ThemeProvider value={THEMES[themeId]}>
      <Root themeId={themeId} setThemeId={setThemeId} />
    </ThemeProvider>
  )
}

function Root({ themeId, setThemeId }) {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <div className="loading">estante</div>
  if (!session) return <Auth themeSwitch={<ThemeSwitch themeId={themeId} setThemeId={setThemeId} />} />
  return <Library user={session.user} themeId={themeId} setThemeId={setThemeId} />
}

function Library({ user, themeId, setThemeId }) {
  const [books, setBooks] = useState([])
  const [goals, setGoals] = useState({})
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('shelf')
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState(null)
  const [genre, setGenre] = useState('')
  const [toast, setToast] = useState('')
  const [arrivingId, setArrivingId] = useState(null)
  const [menu, setMenu] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [friend, setFriend] = useState(null)
  const [wrappedYear, setWrappedYear] = useState(null)
  const [invite, setInvite] = useState(() => sessionStorage.getItem('estante:invite'))
  useEffect(() => { if (invite) setView('friends') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const inviteUsed = useCallback(() => { sessionStorage.removeItem('estante:invite'); setInvite(null) }, [])
  const importInput = useRef(null)

  const say = useCallback((t) => { setToast(t); setTimeout(() => setToast(''), 3500) }, [])

  useEffect(() => {
    ;(async () => {
      const [b, g] = await Promise.all([
        supabase.from('books').select('*').order('created_at', { ascending: false }),
        supabase.from('reading_goals').select('*'),
      ])
      if (b.error) say('Erro ao carregar: ' + b.error.message)
      setBooks(b.data || [])
      setGoals(Object.fromEntries((g.data || []).map((x) => [x.year, x.target_books])))
      setLoading(false)
    })()
  }, [])

  const extraGenres = useMemo(() => [...new Set(books.map((b) => b.genre).filter(Boolean))], [books])

  const coverFrom = async (file) => (file ? uploadCover(user.id, await resizeImage(file)) : undefined)

  const addBook = useCallback(async (data, file) => {
    try {
      const cover = await coverFrom(file)
      const { data: row, error } = await supabase.from('books')
        .insert({ ...data, ...(cover && { cover_url: cover }) }).select().single()
      if (error) throw error
      setBooks((bs) => [row, ...bs])
      setView('shelf')
      setArrivingId(row.id)
      setTimeout(() => setArrivingId((id) => (id === row.id ? null : id)), 2600)
      say(`“${row.title}” na estante`)
    } catch (e) { say('Não foi possível salvar: ' + e.message); throw e }
  }, [user.id])

  const updateBook = useCallback(async (id, patch, file) => {
    const cover = await coverFrom(file).catch((e) => { say('Erro ao enviar foto: ' + e.message) })
    const full = { ...patch, ...(cover && { cover_url: cover }) }
    let prev
    setBooks((bs) => bs.map((b) => (b.id === id ? ((prev = b), { ...b, ...full }) : b)))
    const { error } = await supabase.from('books').update(full).eq('id', id)
    if (error) { setBooks((bs) => bs.map((b) => (b.id === id ? prev : b))); say('Não foi possível salvar: ' + error.message) }
  }, [user.id])

  const deleteBook = useCallback(async (id) => {
    const { error } = await supabase.from('books').delete().eq('id', id)
    if (error) return say('Erro: ' + error.message)
    setBooks((bs) => bs.filter((b) => b.id !== id))
    setOpenId(null)
  }, [])

  async function setGoal(year, target) {
    setGoals((g) => ({ ...g, [year]: target }))
    const { error } = await supabase.from('reading_goals').upsert({ user_id: user.id, year, target_books: target })
    if (error) say('Erro ao salvar meta: ' + error.message)
  }

  function exportCSV() {
    const blob = new Blob(['﻿' + booksToCSV(books)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `estante-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setMenu(false)
  }

  async function importCSV(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    setMenu(false)
    if (!f) return
    const rows = rowsToBooks(parseCSV(await f.text()))
    const have = new Set(books.map((b) => `${b.title}|${b.author}`.toLowerCase()))
    const fresh = rows.filter((r) => !have.has(`${r.title}|${r.author}`.toLowerCase()))
    if (!fresh.length) return say('Nenhum livro novo encontrado no arquivo.')
    if (!confirm(`Importar ${fresh.length} livro(s)?`)) return
    const { data, error } = await supabase.from('books').insert(fresh).select()
    if (error) return say('Erro ao importar: ' + error.message)
    setBooks((bs) => [...data, ...bs])
    say(`${data.length} livros importados`)
  }

  const open = books.find((b) => b.id === openId)

  return (
    <div className="app">
      <header className="top">
        <h1 className="logo" onClick={() => { setView('shelf'); setFriend(null) }}>estante</h1>
        <nav className="views">
          <button className={view === 'shelf' ? 'on' : ''} onClick={() => setView('shelf')}>Livros</button>
          <button className={view === 'stats' ? 'on' : ''} onClick={() => setView('stats')}>Meu ano</button>
          <button className={view === 'friends' ? 'on' : ''} onClick={() => { setView('friends'); setFriend(null) }}>Amigos</button>
        </nav>
        <div className="top-right">
          <ThemeSwitch themeId={themeId} setThemeId={setThemeId} />
          <button className="btn add-btn" onClick={() => setAdding(true)}><span>+</span><em> Adicionar</em></button>
          <div className="menu-wrap">
            <button className="icon-btn" onClick={() => setMenu((m) => !m)} aria-label="Menu">⋯</button>
            {menu && (
              <div className="menu" onMouseLeave={() => setMenu(false)}>
                <p className="muted small">{user.email}</p>
                <button onClick={() => { setReviewing(true); setMenu(false) }} disabled={!books.length}>Revisar gêneros e páginas</button>
                <button onClick={exportCSV}>Exportar CSV</button>
                <button onClick={() => importInput.current.click()}>Importar CSV (Goodreads)</button>
                <button onClick={() => supabase.auth.signOut()}>Sair</button>
              </div>
            )}
            <input ref={importInput} type="file" accept=".csv,text/csv" hidden onChange={importCSV} />
          </div>
        </div>
      </header>

      <main className="content">
        {loading ? <p className="muted center pad">Carregando…</p> : view === 'shelf'
          ? <Shelf books={books} onOpen={setOpenId} arrivingId={arrivingId} genre={genre} setGenre={setGenre} onAdd={() => setAdding(true)} />
          : view === 'stats'
            ? <Stats books={books} goals={goals} onSetGoal={setGoal} onOpen={setOpenId} onWrapped={setWrappedYear}
                onGenre={(g) => { setGenre(g); setView('shelf') }} />
            : friend
              ? <FriendView friend={friend} onBack={() => setFriend(null)} />
              : <Friends user={user} invite={invite} onInviteUsed={inviteUsed} onOpenFriend={setFriend} say={say} />}
      </main>

      <button className="fab" onClick={() => setAdding(true)} aria-label="Adicionar livro">+</button>

      {adding && <AddBook onClose={() => setAdding(false)} onSave={addBook} extraGenres={extraGenres} />}
      {open && <BookDetail key={open.id} book={open} onClose={() => setOpenId(null)}
        onUpdate={updateBook} onDelete={deleteBook} extraGenres={extraGenres} />}
      {wrappedYear && <Wrapped books={books} year={wrappedYear} self onClose={() => setWrappedYear(null)} />}
      {reviewing && <Review books={books} onClose={() => setReviewing(false)} onApply={updateBook} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
