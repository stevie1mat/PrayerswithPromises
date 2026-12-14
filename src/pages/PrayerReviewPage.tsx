import { useState, type FormEvent } from 'react'
import { Container } from '../components/Container'
import { usePageMeta } from '../lib/meta'
import topics from '../prayerTopics.json'

type Request = { id: string; displayName: string; category: string; text: string; createdAt: number; status: string }
export function PrayerReviewPage() {
  const [token, setToken] = useState('')
  const [requests, setRequests] = useState<Request[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [connected, setConnected] = useState(false)
  usePageMeta({ title: 'Prayer request review', description: 'Private moderation of community prayer requests.', path: '/prayer-review' })
  async function call(action: string, id?: string) {
    const response = await fetch('/api/prayer-requests/review', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action, id }) })
    const data = await response.json() as { error?: string; requests: Request[] }
    if (!response.ok) { if (response.status === 401) { setRequests([]); setConnected(false) }; throw new Error(data.error || 'Review failed.') }
    return data
  }
  async function act(action: string, id?: string) {
    setBusy(true); setMessage('')
    try { if (action !== 'list') await call(action, id); const data = await call('list'); setRequests(data.requests); setConnected(true); if (action !== 'list') setMessage(action === 'approve' ? 'Request approved.' : 'Request deleted.') }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load the queue.') }
    finally { setBusy(false) }
  }
  function unlock(event: FormEvent) { event.preventDefault(); void act('list') }
  return <Container className="max-w-[850px] py-12"><h1 className="font-display text-[36px] text-ink">Prayer request review</h1><p className="mt-4 text-muted">Moderator access only. The access key stays in memory for this page and is not saved in browser storage.</p>
    {!connected ? <form onSubmit={unlock} className="mt-6"><label className="block text-body">Moderator access key<input type="password" required minLength={32} value={token} onChange={event => setToken(event.target.value)} autoComplete="off" className="mt-2 block min-h-11 w-full rounded border border-line-strong bg-card px-3 text-ink" /></label><button disabled={busy} className="mt-4 rounded bg-flame-strong px-5 py-3 text-white disabled:opacity-50">Open review queue</button></form> : <div className="mt-6 flex gap-5"><button disabled={busy} onClick={() => void act('list')} className="min-h-11 text-flame-ink underline">Refresh queue</button><button onClick={() => { setToken(''); setRequests([]); setConnected(false); setMessage('') }} className="min-h-11 text-flame-ink underline">Lock review</button></div>}
    {message && <p role="status" className="mt-5 text-body">{message}</p>}
    {connected && <><p className="mt-5 text-[14px] text-muted">Showing {requests.length} unexpired requests, up to 100; pending requests come first, oldest first. Check for contact details, identifying information, abuse and consent concerns before approval.</p><div className="mt-6 space-y-4">{requests.map(request => <article key={request.id} className="rounded-[12px] border border-line bg-card p-5"><p className="text-[13px] text-muted">{request.status} · {topics.find(t => t.slug === request.category)?.title} · {new Date(request.createdAt).toLocaleDateString()}</p><p className="mt-3 whitespace-pre-line break-words text-body">{request.text}</p><p className="mt-3 break-words text-[14px] text-muted">{request.displayName}</p><div className="mt-4 flex gap-5">{request.status === 'pending' && <button disabled={busy} onClick={() => void act('approve', request.id)} className="min-h-11 text-flame-ink underline">Approve</button>}<button disabled={busy} onClick={() => void act(request.status === 'pending' ? 'reject' : 'remove', request.id)} className="min-h-11 text-flame-ink underline">{request.status === 'pending' ? 'Reject and delete' : 'Remove and delete'}</button></div></article>)}</div></>}
  </Container>
}
