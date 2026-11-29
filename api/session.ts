import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { promisify } from 'node:util'

const account = 'Diana'
const salt = 'meal-mood-demo-v1'
const passwordHash = Buffer.from('7fe76e85290093f66c8636817cf10599d28f03e6b203cb98233e71240df6ecfa429d994af80b9a4c7a9caeeed555d1e92c3594180324357f7ce90c06ae61ab85', 'hex')
const derive = promisify(scrypt)
const lifetime = 60 * 60 * 24 * 7
const cookieName = 'mealmood_session'
const localSecret = randomBytes(32)

function equal(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

export default async function session(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  const hosted = Boolean(process.env.VERCEL)
  const secret = process.env.SESSION_SECRET || (!hosted && localSecret)
  function send(code: number, body: object) {
    res.statusCode = code
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end(JSON.stringify(body))
  }
  if (!secret || (hosted && secret.length < 32)) return send(503, { error: 'Вхід тимчасово недоступний.' })

  function signature(value: string) {
    return createHmac('sha256', secret as string | Buffer).update(value).digest('base64url')
  }
  function setCookie(token: string, age: number) {
    res.setHeader('Set-Cookie', cookieName + '=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + (hosted ? '; Secure' : ''))
  }
  const token = req.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
  const [stamp, mac] = token?.split('.') ?? []
  const expiresAt = Number(stamp)
  const valid = Boolean(mac && Number.isSafeInteger(expiresAt) && expiresAt > Date.now() && equal(mac, signature(stamp)))

  if (req.method === 'GET') return send(200, { expiresAt: valid ? expiresAt : null })
  const origin = req.headers.origin
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) return send(403, { error: 'Запит відхилено.' })
    } catch {
      return send(403, { error: 'Запит відхилено.' })
    }
  }
  if (req.method === 'DELETE') {
    setCookie('', 0)
    return send(200, { expiresAt: null })
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, DELETE')
    return send(405, { error: 'Метод недоступний.' })
  }
  if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Некоректний формат запиту.' })

  let input: { username?: unknown; password?: unknown }
  try {
    if (req.body !== undefined) {
      input = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    } else {
      let raw = ''
      for await (const chunk of req) {
        raw += String(chunk)
        if (raw.length > 4096) return send(413, { error: 'Запит завеликий.' })
      }
      input = JSON.parse(raw)
    }
  } catch {
    return send(400, { error: 'Некоректний формат запиту.' })
  }
  if (!input || typeof input.username !== 'string' || typeof input.password !== 'string' ||
      input.username.length > 64 || input.password.length > 128) return send(400, { error: 'Перевірте поля форми.' })

  const hash = await derive(input.password, salt, 64) as Buffer
  if (!equal(input.username.trim(), account) || !timingSafeEqual(hash, passwordHash)) {
    return send(401, { error: 'Неправильний логін або пароль.' })
  }
  const expiry = String(Date.now() + lifetime * 1000)
  setCookie(expiry + '.' + signature(expiry), lifetime)
  return send(200, { expiresAt: Number(expiry) })
}
