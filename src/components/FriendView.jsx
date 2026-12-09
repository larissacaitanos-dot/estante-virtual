import { useEffect, useState } from 'react'
import Shelf from './Shelf'
import Stats from './Stats'
import BookDetail from './BookDetail'
import Wrapped from './Wrapped'
import { loadUserShelf, displayName } from '../social'

export default function FriendView({ friend, onBack }) {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('shelf')
  const [openId, setOpenId] = useState(null)
  const [genre, setGenre] = useState('')
  const [wrapped, setWrapped] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => { loadUserShelf(friend.id).then(setData).catch((e) => setErr(e.message)) }, [friend.id])
  const name = displayName(friend)
  const open = data?.books.find((b) => b.id === openId)

  return (
    <section className="friend-view">
      <div className="friend-bar">
        <button className="link-btn" onClick={onBack}>← Amigos</button>
        <div className="segmented small">
          <button className={tab === 'shelf' ? 'on' : ''} onClick={() => setTab('shelf')}>Estante</button>
          <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>Ano</button>
        </div>
        <button className="btn" onClick={() => setWrapped(new Date().getFullYear())} disabled={!data}>Retrospectiva</button>
      </div>
      {err && <p className="msg">{err}</p>}
      {!data ? <p className="muted center pad">Carregando a estante…</p> : tab === 'shelf' ? (
        <Shelf books={data.books} onOpen={setOpenId} genre={genre} setGenre={setGenre} readOnly
          heroLines={['Estante de', name]} />
      ) : (
        <Stats books={data.books} goals={data.goals} onOpen={setOpenId} readOnly owner={name}
          onGenre={(g) => { setGenre(g); setTab('shelf') }} onWrapped={setWrapped} />
      )}
      {open && <BookDetail key={open.id} book={open} onClose={() => setOpenId(null)} readOnly />}
      {wrapped && data && <Wrapped books={data.books} year={wrapped} name={name} self={false} onClose={() => setWrapped(null)} />}
    </section>
  )
}
