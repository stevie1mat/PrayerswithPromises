import { Hono } from 'hono'

import { validateEmail } from '../lib/validate'

/*
  The Worker behind the static site. Only the newsletter form posts
  anywhere; everything else (quizzes, reading position, memory verses) is
  kept in the browser. Nothing is stored server-side yet: wire the TODO to
  your mailing list or a D1 table when you are ready.
*/
type Env = { ASSETS: Fetcher }

const app = new Hono<{ Bindings: Env }>()

app.get('/api/health', (c) => c.json({ ok: true }))

app.post('/api/subscribe', async (c) => {
  const body = (await c.req.json<Record<string, unknown>>().catch(() => null)) as Record<string, unknown> | null
  if (!body) return c.json({ error: 'Send a JSON body.' }, 400)
  const email = typeof body.email === 'string' ? body.email : ''
  const error = validateEmail(email)
  if (error) return c.json({ error, errors: { email: error } }, 422)
  // TODO: add the address to your mailing list.
  return c.json({ ok: true })
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app
