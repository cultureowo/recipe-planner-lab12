import { create } from 'zustand'
import { z } from 'zod'

const key = 'mealmood:offline-session'
const logoutKey = 'mealmood:logout-pending'
const endpoint = '/api/session'
const resultSchema = z.object({ expiresAt: z.number().nullable() })

function read(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function remember(expiresAt: number | null, pending = false) {
  try {
    if (expiresAt) localStorage.setItem(key, String(expiresAt))
    else localStorage.removeItem(key)
    if (pending) localStorage.setItem(logoutKey, '1')
    else localStorage.removeItem(logoutKey)
  } catch {
    // A session still works while the tab is open.
  }
}

type Session = { status: 'loading' | 'guest' | 'member'; expiresAt: number | null }
export const useSession = create<Session>(() => ({ status: 'loading', expiresAt: null }))
let revision = 0
let expiration: number | undefined
let signingIn = false
let signingOut: Promise<unknown> | undefined

function setSession(expiresAt: number | null, pending = false) {
  window.clearTimeout(expiration)
  const valid = expiresAt && expiresAt > Date.now() ? expiresAt : null
  remember(valid, pending)
  useSession.setState({ status: valid ? 'member' : 'guest', expiresAt: valid })
  if (valid) expiration = window.setTimeout(() => setSession(null), valid - Date.now())
}

async function request(method: 'GET' | 'POST' | 'DELETE', values?: Credentials) {
  const response = await fetch(endpoint, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(7000),
    ...(values && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) }),
  }).catch(() => { throw new Error('Вхід потребує підключення до мережі. Спробуйте ще раз.') })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(typeof data?.error === 'string' ? data.error : 'Сервіс входу недоступний. Спробуйте ще раз.')
  const result = resultSchema.safeParse(data)
  if (!result.success) throw new Error('Сервіс входу недоступний. Спробуйте ще раз.')
  return result.data.expiresAt
}

export async function refreshSession() {
  if (signingIn || signingOut) return
  const current = ++revision
  const pending = read(logoutKey) === '1'
  try {
    const expiry = await request(pending ? 'DELETE' : 'GET')
    if (current === revision) setSession(expiry)
  } catch {
    if (current !== revision) return
    const saved = Number(read(key))
    setSession(!pending && Number.isFinite(saved) ? saved : null, pending)
  }
}

export const credentialsSchema = z.object({
  username: z.string().trim().min(1, 'Введіть логін.').max(64, 'Логін задовгий.'),
  password: z.string().min(1, 'Введіть пароль.').max(128, 'Пароль задовгий.'),
})
type Credentials = z.infer<typeof credentialsSchema>

export async function logIn(values: Credentials) {
  signingIn = true
  const current = ++revision
  try {
    await signingOut?.catch(() => undefined)
    const expiry = await request('POST', values)
    if (current === revision) setSession(expiry)
  } finally {
    signingIn = false
  }
}

export async function logOut() {
  const current = ++revision
  setSession(null, true)
  signingOut = request('DELETE')
  try {
    await signingOut
    if (current === revision) setSession(null)
  } catch {
    // Retry cookie removal on the next connection.
  } finally {
    signingOut = undefined
  }
}

export function canPlan() {
  return (useSession.getState().expiresAt ?? 0) > Date.now()
}
