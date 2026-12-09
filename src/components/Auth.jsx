import { useState } from 'react'
import { supabase } from '../supabase'
import Hero from './Hero'
import DemoShelf from './DemoShelf'

export default function Auth({ themeSwitch }) {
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
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
    setBusy(false)
    if (error) return setMsg(traduz(error.message))
    if (mode === 'up' && !data.session) setMsg('Conta criada! Confirme pelo link que enviamos para o seu e-mail.')
  }

  return (
    <main className="auth">
      <div className="auth-top"><h1 className="logo">estante</h1>{themeSwitch}</div>
      <Hero lines={['A estante', 'está cheia']} script="de histórias" />
      <p className="muted">Todos os livros que você leu, num só lugar.</p>
      <form onSubmit={submit}>
        <input type="email" placeholder="E-mail" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Senha (mín. 6 caracteres)" minLength={6} required
          autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn" disabled={busy}>
          {busy ? '…' : mode === 'in' ? 'Entrar' : 'Criar conta'}
        </button>
      </form>
      {msg && <p className="msg">{msg}</p>}
      <div className="auth-links">
        {mode === 'up'
          ? <button className="link-btn" onClick={() => { setMode('in'); setMsg('') }}>Já tenho conta</button>
          : <button className="link-btn" onClick={() => { setMode('up'); setMsg('') }}>Criar conta</button>}
      </div>
      <DemoShelf />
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
