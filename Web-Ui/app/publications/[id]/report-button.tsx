'use client';

import { useState } from 'react';
import { Flag } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { publicationReportInput } from '@researchbag/shared';

export function ReportButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('INACCURATE');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = publicationReportInput.safeParse({ reason, details });
    if (!checked.success) { setMessage(checked.error.issues[0]?.message ?? 'Check the report.'); return; }
    setBusy(true); setMessage('');
    try {
      await api(`/publications/${id}/reports`, { method: 'POST', body: JSON.stringify(checked.data) }, true);
      setMessage('Report received. Thank you for flagging this publication.');
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        const next = '/publications/' + id;
        window.location.assign('/signin?next=' + encodeURIComponent(next));
        return;
      }
      setMessage((error as Error).message);
    } finally { setBusy(false); }
  }

  return <div className="publication-report">
    <button type="button" className="publication-report-toggle" onClick={() => { setOpen(value => !value); setMessage(''); }} aria-expanded={open}><Flag size={16} /> Report a concern</button>
    {open && <form onSubmit={submit} className="publication-report-form"><label htmlFor="report-reason">Reason</label><select id="report-reason" value={reason} onChange={event => setReason(event.target.value)}><option value="INACCURATE">Accuracy concern</option><option value="PLAGIARISM">Possible plagiarism</option><option value="HARMFUL">Harmful content</option><option value="OTHER">Other</option></select><label htmlFor="report-details">What should be reviewed?</label><textarea id="report-details" value={details} onChange={event => setDetails(event.target.value)} minLength={10} maxLength={2000} required rows={4} placeholder="Describe the specific concern" /><p>Sign in is required to submit. Reports are stored for review; this does not remove a publication immediately.</p><button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Submit report'}</button></form>}
    {message && <p role="status">{message}</p>}
  </div>;
}
