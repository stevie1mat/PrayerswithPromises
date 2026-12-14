import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import topics from '../prayerTopics.json'
import { Link } from '../lib/router'

type Request = { id: string; displayName: string; category: string; text: string; createdAt: number }
async function api(path: string, body?: unknown) {
  const res = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined)
  const data = await res.json() as { error?: string; requests: Request[]; removalCode: string }
  if (!res.ok) throw new Error(data.error || 'Please try again later.')
  return data
}
const inputClass = 'mt-2 block w-full rounded-[8px] border border-flame-tint bg-card px-3 py-2.5 text-[15px] text-ink focus-visible:outline-2 focus-visible:outline-flame-strong'
export function PrayerWall() {
  const [requests, setRequests] = useState<Request[]>([])
  const [loadState, setLoadState] = useState('Loading prayer requests…')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [removalCode, setRemovalCode] = useState('')
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  useEffect(() => {
    let active = true
    const load = async () => { try { const data = await api('/api/prayer-requests'); if (active) { setRequests(data.requests); setLoadState('') } } catch { if (active) setLoadState('The prayer wall is unavailable right now. Please try again later.') } }
    void load()
    const timer = window.setInterval(() => { if (!document.hidden) void load() }, 60_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const fields = new FormData(form)
    setBusy(true); setMessage('')
    try {
      const data = await api('/api/prayer-requests', { displayName: fields.get('displayName'), category: fields.get('category'), text: fields.get('text'), consent: fields.get('consent') === 'on', website: fields.get('website') })
      setRemovalCode(data.removalCode); setMessage('Received for review. Your request will appear only if approved.'); form.reset(); setOpen(false)
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Could not send your request. Please try again.') }
    finally { setBusy(false) }
  }
  async function withdraw(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; setBusy(true); setMessage('')
    try { await api('/api/prayer-requests/withdraw', { code: new FormData(form).get('code') }); setMessage('Your request has been removed.'); setRemovalCode(''); setRequests([]); setLoadState('Refreshing prayer requests…'); const data = await api('/api/prayer-requests'); setRequests(data.requests); setLoadState(''); form.reset() }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Could not remove the request.') }
    finally { setBusy(false) }
  }
  const cards = (duplicate = false) => <div className="prayer-wall-group" aria-hidden={duplicate || undefined}>{requests.map(request => <article key={request.id} className="rounded-[12px] border border-flame-tint bg-card p-5">
    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-flame-ink">{topics.find(t => t.slug === request.category)?.title || 'Prayer'}</p>
    <p className="mt-2 whitespace-pre-line break-words text-[16px] leading-relaxed text-ink">{request.text}</p>
    <p className="mt-3 break-words text-[13px] italic text-muted">{request.displayName}</p>
  </article>)}</div>
  return <aside aria-labelledby="prayer-wall-title" className="self-start rounded-[18px] border border-flame-tint bg-flame-soft p-5 sm:p-6 lg:sticky lg:top-24">
    <h2 id="prayer-wall-title" className="font-display text-[28px] font-medium leading-tight text-flame-ink">Pray for one another</h2>
    <p className="mt-3 text-[15px] leading-relaxed text-body">Share a need with our prayer community.</p>
    <button type="button" aria-expanded={open} aria-controls="prayer-request-form" onClick={() => { setOpen(!open); setWithdrawOpen(false) }} className="mt-5 min-h-11 w-full rounded-[9px] bg-flame-strong px-4 py-3 text-[15px] font-medium text-white hover:bg-flame-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-strong">{open ? 'Close request form' : 'Submit a prayer request'}</button>
    <p className="mt-3 text-[12px] leading-relaxed text-muted">Anonymous is welcome. Requests are reviewed before appearing here.</p>
    {open && <form id="prayer-request-form" onSubmit={submit} className="mt-5 space-y-4 border-t border-flame-tint pt-5">
      <label className="block text-[14px] text-body">Display name <span className="text-muted">(optional)</span><input name="displayName" maxLength={40} placeholder="Anonymous" autoComplete="off" className={inputClass} /></label>
      <label className="block text-[14px] text-body">Prayer topic<select name="category" required className={inputClass}>{topics.map(topic => <option key={topic.slug} value={topic.slug}>{topic.title}</option>)}</select></label>
      <label className="block text-[14px] text-body">Your prayer request<textarea name="text" required minLength={20} maxLength={600} rows={5} className={inputClass} placeholder="Share a short request, without private details…" /></label>
      <p className="text-[12px] leading-relaxed text-muted">20–600 characters. Please leave out contact details, full names, private medical details and information about others that you do not have permission to share.</p>
      <div hidden aria-hidden="true"><label>Leave blank<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-3 text-[13px] leading-relaxed text-body"><input type="checkbox" name="consent" required className="mt-1 size-4 shrink-0 accent-flame-strong" /><span>I agree that my request and display name may be shown publicly for up to 30 days after approval. <Link href="/privacy" className="underline">Privacy policy</Link></span></label>
      <button disabled={busy} className="min-h-11 w-full rounded-[8px] bg-flame-strong px-4 py-3 text-white disabled:opacity-50">{busy ? 'Sending…' : 'Send for review'}</button>
    </form>}
    {message && <p role="status" className="mt-4 rounded-[8px] border border-flame-tint bg-card p-3 text-[14px] leading-relaxed text-body">{message}</p>}
    {removalCode && <div className="mt-4 rounded-[8px] border border-flame-tint bg-card p-3 text-[13px] text-body"><p>Keep this private removal code. It is shown only now and lets you withdraw your request:</p><code className="mt-2 block break-all select-all">{removalCode}</code></div>}
    <div className="mt-6 border-t border-flame-tint pt-5">
      {loadState ? <p role="status" className="py-8 text-[14px] leading-relaxed text-muted">{loadState}</p> : !requests.length ? <div className="py-8"><p className="font-display text-[20px] text-ink">There is room for your prayer.</p><p className="mt-3 text-[15px] leading-relaxed text-muted">No public requests yet. Share a need, or take a quiet moment to pray for someone you know.</p></div> : <div tabIndex={0} role="region" aria-label="Community prayer requests. Focus here to hold the moving list still." className={`prayer-wall-viewport ${requests.length >= 3 ? 'prayer-wall-moving' : ''}`}>
        <div className="prayer-wall-track" style={{ '--prayer-wall-duration': `${Math.max(60, requests.length * 20)}s` } as CSSProperties}>{cards()}{requests.length >= 3 && cards(true)}</div>
      </div>}
    </div>
    <p className="mt-5 text-[12px] leading-relaxed text-muted">Share only what you are comfortable making public. This wall is not an emergency or confidential support service.</p>
    <button type="button" onClick={() => { setWithdrawOpen(!withdrawOpen); setOpen(false) }} aria-expanded={withdrawOpen} className="mt-3 min-h-10 text-left text-[13px] text-flame-ink underline">Remove your request</button>
    {withdrawOpen && <form onSubmit={withdraw} className="mt-3"><label className="block text-[13px] text-body">Private removal code<input name="code" required minLength={30} maxLength={100} className={inputClass} autoComplete="off" /></label><button disabled={busy} className="mt-3 min-h-11 rounded border border-flame-ink px-3 text-[14px] text-flame-ink disabled:opacity-50">Remove request</button></form>}
  </aside>
}
