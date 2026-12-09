import { useState } from 'react'
import { supabase } from '../supabase'

export default function Auth() {
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const redirect = window.location.origin + window.location.pathname

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setMsg('')
    const { error, data } = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : mode === 'up'
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
        : await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } })
    setBusy(false)
    if (error) return setMsg(traduz(error.message))
    if (mode === 'up' && !data.session) setMsg('Conta criada! Confirme pelo link que enviamos para o seu e-mail.')
    if (mode === 'link') setMsg('Enviamos um link de acesso para o seu e-mail.')
  }

  return (
    <main className="auth">
      <h1 className="logo serif">Estante</h1>
      <p className="muted">Todos os livros que você leu, num só lugar.</p>
      <form onSubmit={submit}>
        <input type="email" placeholder="E-mail" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== 'link' && (
          <input type="password" placeholder="Senha (mín. 6 caracteres)" minLength={6} required
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        <button className="btn" disabled={busy}>
          {busy ? '…' : mode === 'in' ? 'Entrar' : mode === 'up' ? 'Criar conta' : 'Enviar link'}
        </button>
      </form>
      {msg && <p className="msg">{msg}</p>}
      <div className="auth-links">
        {mode !== 'in' && <button className="link-btn" onClick={() => setMode('in')}>Já tenho conta</button>}
        {mode !== 'up' && <button className="link-btn" onClick={() => setMode('up')}>Criar conta</button>}
        {mode !== 'link' && <button className="link-btn" onClick={() => setMode('link')}>Entrar sem senha</button>}
      </div>
    </main>
  )
}

function traduz(m) {
  if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.'
  if (/not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).'
  if (/already registered/i.test(m)) return 'Este e-mail já tem conta. Tente entrar.'
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Aguarde alguns minutos.'
  return m
}
