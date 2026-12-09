import { useCallback, useEffect, useState } from 'react'
import Hero from './Hero'
import {
  getMyProfile, saveMyProfile, loadFriends, addFriend, acceptFriend, removeFriendship,
  normalizeUsername, validUsername, inviteLink, displayName,
} from '../social'

function ProfileForm({ userId, profile, onSaved, onCancel }) {
  const [username, setUsername] = useState(profile.username || '')
  const [name, setName] = useState(profile.display_name || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const u = normalizeUsername(username)
  async function submit(e) {
    e.preventDefault()
    if (!validUsername(u)) return setErr('Use de 3 a 20 letras minúsculas, números, ponto ou _.')
    setBusy(true); setErr('')
    try { onSaved(await saveMyProfile(userId, { username: u, display_name: name.trim() })) }
    catch (e2) { setErr(e2.message) }
    setBusy(false)
  }
  return (
    <form className="card profile-form" onSubmit={submit}>
      <h3>{profile.username ? 'Editar perfil' : 'Crie seu perfil para adicionar amigos'}</h3>
      <label>Nome de usuário
        <div className="at-input"><span>@</span><input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="seunome" autoCapitalize="none" autoCorrect="off" /></div>
      </label>
      <label>Seu nome (opcional)<input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Como seus amigos te conhecem" /></label>
      {err && <p className="err">{err}</p>}
      <div className="actions">
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button>}
        <button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </form>
  )
}

export default function Friends({ user, invite, onInviteUsed, onOpenFriend, say }) {
  const [profile, setProfile] = useState(null)
  const [data, setData] = useState({ friends: [], incoming: [], outgoing: [] })
  const [editing, setEditing] = useState(false)
  const [add, setAdd] = useState(invite || '')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    try { setData(await loadFriends(user.id)) } catch (e) { say('Erro: ' + e.message) }
  }, [user.id, say])

  useEffect(() => { getMyProfile(user.id).then(setProfile); reload() }, [user.id, reload])
  useEffect(() => { if (invite) { setAdd(invite); onInviteUsed?.() } }, [invite, onInviteUsed])

  async function submitAdd(e) {
    e?.preventDefault()
    if (!add.trim()) return
    setBusy(true); setMsg('')
    try { setMsg(await addFriend(user.id, add)); setAdd(''); reload() }
    catch (e2) { setMsg(e2.message) }
    setBusy(false)
  }

  async function share() {
    const url = inviteLink(profile.username)
    const text = `Vem ver minha estante de livros! Me adiciona: @${profile.username}`
    if (navigator.share) { try { await navigator.share({ title: 'Estante', text, url }); return } catch { /* cancelado */ } }
    await navigator.clipboard?.writeText(url)
    say('Link copiado!')
  }

  if (!profile) return <p className="muted center pad">Carregando…</p>

  return (
    <section className="friends">
      <Hero lines={['Amigos', 'e estantes']} script="leiam juntos" />

      {!profile.username || editing ? (
        <ProfileForm userId={user.id} profile={profile}
          onSaved={(p) => { setProfile(p); setEditing(false) }}
          onCancel={profile.username ? () => setEditing(false) : null} />
      ) : (
        <>
          <div className="card me-card">
            <div>
              <span className="muted small">Seu usuário</span>
              <strong className="me-user">@{profile.username}</strong>
              {profile.display_name && <span className="muted">{profile.display_name}</span>}
            </div>
            <div className="me-actions">
              <button className="btn" onClick={share}>Convidar amigos</button>
              <button className="link-btn" onClick={() => setEditing(true)}>Editar</button>
            </div>
          </div>

          <form className="add-friend" onSubmit={submitAdd}>
            <div className="at-input"><span>@</span>
              <input placeholder="usuário do seu amigo" value={add} onChange={(e) => setAdd(e.target.value)} autoCapitalize="none" autoCorrect="off" />
            </div>
            <button className="btn" disabled={busy || !add.trim()}>Adicionar</button>
          </form>
          {msg && <p className="msg">{msg}</p>}

          {data.incoming.length > 0 && (
            <div className="card">
              <h3>Pedidos de amizade</h3>
              <ul className="people">
                {data.incoming.map((f) => (
                  <li key={f.id}>
                    <Avatar p={f.other} />
                    <span className="p-name">{displayName(f.other)}{f.other.display_name && <em>@{f.other.username}</em>}</span>
                    <button className="btn" onClick={async () => { await acceptFriend(f.id); reload() }}>Aceitar</button>
                    <button className="btn ghost" onClick={async () => { await removeFriendship(f.id); reload() }}>Recusar</button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card">
            <h3>Seus amigos</h3>
            {data.friends.length === 0 ? (
              <p className="muted">Ainda ninguém por aqui. Mande o convite ou adicione pelo usuário.</p>
            ) : (
              <ul className="people">
                {data.friends.map((f) => (
                  <li key={f.id}>
                    <button className="p-open" onClick={() => onOpenFriend(f.other)}>
                      <Avatar p={f.other} />
                      <span className="p-name">{displayName(f.other)}<em>@{f.other.username} · {f.readCount} lidos</em></span>
                    </button>
                    <button className="btn ghost" onClick={() => onOpenFriend(f.other)}>Ver estante</button>
                    <button className="icon-btn" title="Desfazer amizade" aria-label="Desfazer amizade"
                      onClick={async () => { if (confirm(`Desfazer amizade com ${displayName(f.other)}?`)) { await removeFriendship(f.id); reload() } }}>✕</button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {data.outgoing.length > 0 && (
            <div className="card">
              <h3>Aguardando resposta</h3>
              <ul className="people">
                {data.outgoing.map((f) => (
                  <li key={f.id}>
                    <Avatar p={f.other} />
                    <span className="p-name">{displayName(f.other)}{f.other.display_name && <em>@{f.other.username}</em>}</span>
                    <button className="btn ghost" onClick={async () => { await removeFriendship(f.id); reload() }}>Cancelar</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export function Avatar({ p, size = 42 }) {
  const letter = (p?.display_name || p?.username || '?').trim()[0]?.toUpperCase()
  const hue = [...(p?.username || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return <span className="avatar" style={{ width: size, height: size, background: `hsl(${hue} 70% 62%)`, fontSize: size * 0.45 }}>{letter}</span>
}
