import { supabase } from './supabase'

export const normalizeUsername = (s) => (s || '').trim().replace(/^@/, '').toLowerCase()
export const validUsername = (s) => /^[a-z0-9_.]{3,20}$/.test(s)
export const inviteLink = (username) =>
  `${location.origin}${location.pathname}?amigo=${encodeURIComponent(username)}`

export async function getMyProfile(userId) {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  return data || { id: userId, username: null, display_name: null }
}

export async function saveMyProfile(userId, { username, display_name }) {
  const { data, error } = await supabase.from('profiles')
    .upsert({ id: userId, username, display_name: display_name || null }).select().single()
  if (error) {
    if (error.code === '23505') throw new Error('Esse nome de usuário já está em uso.')
    throw error
  }
  return data
}

/** Amizades + perfis das outras pessoas. */
export async function loadFriends(userId) {
  const { data: rows, error } = await supabase.from('friendships').select('*')
  if (error) throw error
  const otherIds = rows.map((r) => (r.requester === userId ? r.addressee : r.requester))
  const { data: profiles } = otherIds.length
    ? await supabase.from('profiles').select('id, username, display_name').in('id', otherIds)
    : { data: [] }
  const byId = Object.fromEntries((profiles || []).map((p) => [p.id, p]))
  const friends = [], incoming = [], outgoing = []
  for (const r of rows) {
    const otherId = r.requester === userId ? r.addressee : r.requester
    const item = { ...r, other: byId[otherId] || { id: otherId } }
    if (r.status === 'accepted') friends.push(item)
    else if (r.addressee === userId) incoming.push(item)
    else outgoing.push(item)
  }
  // quantos livros cada amigo já leu
  if (friends.length) {
    const ids = friends.map((f) => f.other.id)
    const { data: bs } = await supabase.from('books').select('user_id').eq('status', 'read').in('user_id', ids)
    const n = {}
    ;(bs || []).forEach((b) => (n[b.user_id] = (n[b.user_id] || 0) + 1))
    friends.forEach((f) => (f.readCount = n[f.other.id] || 0))
  }
  return { friends, incoming, outgoing }
}

export async function addFriend(userId, rawUsername) {
  const username = normalizeUsername(rawUsername)
  if (!validUsername(username)) throw new Error('Nome de usuário inválido.')
  const { data: other } = await supabase.from('profiles').select('id, username').eq('username', username).maybeSingle()
  if (!other) throw new Error(`Não encontrei ninguém com o usuário @${username}.`)
  if (other.id === userId) throw new Error('Esse é você! 🙂')
  const { data: existing } = await supabase.from('friendships').select('*')
    .or(`and(requester.eq.${userId},addressee.eq.${other.id}),and(requester.eq.${other.id},addressee.eq.${userId})`)
    .maybeSingle()
  if (existing) {
    if (existing.status === 'accepted') return `Vocês já são amigos.`
    if (existing.addressee === userId) {
      await acceptFriend(existing.id)
      return `Agora você e @${username} são amigos!`
    }
    return `Pedido para @${username} já enviado.`
  }
  const { error } = await supabase.from('friendships').insert({ addressee: other.id })
  if (error) throw error
  return `Pedido enviado para @${username}.`
}

export async function acceptFriend(id) {
  const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', id)
  if (error) throw error
}

export async function removeFriendship(id) {
  const { error } = await supabase.from('friendships').delete().eq('id', id)
  if (error) throw error
}

export async function loadUserShelf(userId) {
  const [b, g] = await Promise.all([
    supabase.from('books').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('reading_goals').select('*').eq('user_id', userId),
  ])
  if (b.error) throw b.error
  return { books: b.data, goals: Object.fromEntries((g.data || []).map((x) => [x.year, x.target_books])) }
}

export const displayName = (p) => p?.display_name || (p?.username ? `@${p.username}` : 'Alguém')
