import { useState, type FormEvent } from 'react'
import { api, type User } from '../api'
import Field from '../Field'

export default function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    try {
      onLogin(await api<User>('/auth/login', data))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>Iniciar sesión</h1>
        <Field label="Correo" name="email" type="email" autoComplete="username" />
        <Field label="Contraseña" name="password" type="password" autoComplete="current-password" />
        {error && <p className="error">{error}</p>}
        <button>Ingresar</button>
      </form>
    </main>
  )
}
