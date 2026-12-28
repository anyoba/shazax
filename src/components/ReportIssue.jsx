import { useRef, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { Flag } from 'lucide-react';
import { reasons, noteLimit } from '../utils/resourceReports.mjs';
import { reportsRequest, reportMessage } from '../services/reportsApi';

export default function ReportIssue({ moduleItem, resource }) {
  const { getToken } = useAuth();
  const dialog = useRef(null);
  const [reason, setReason] = useState(resource ? 'broken' : 'missing');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const heading = resource ? 'Signaler un problème' : reasons.missing;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const body = { moduleId: moduleItem.id, resourceId: resource?.id ?? null, reason, note };
      const result = await reportsRequest(getToken, { method: 'POST', body });
      setSuccess(result.duplicate ? 'Ton signalement est déjà en attente.' : 'Merci ! Ton signalement a été transmis à l’équipe.');
      setNote('');
    } catch (err) {
      setError(reportMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-white/10"
      aria-label={resource ? 'Signaler ' + resource.title : 'Document manquant ?'}
      onClick={() => { setError(''); setSuccess(''); dialog.current.showModal(); }}>
      <Flag size={15} aria-hidden="true" />{resource ? 'Signaler' : 'Document manquant ?'}
    </button>
    <dialog ref={dialog} aria-label={heading} onCancel={event => { if (busy) event.preventDefault(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-3xl bg-white p-6 text-left text-slate-950 shadow-xl backdrop:bg-slate-950/60">
      <h2 className="text-xl font-bold">{heading}</h2>
      <p className="my-3 break-words text-sm text-slate-600">{resource?.title || moduleItem.name}</p>
      <form onSubmit={submit} className="space-y-4 text-sm">
        {success ? <p role="status" className="text-emerald-800">{success}</p> : <>
          {resource && <label className="block font-semibold">Motif
            <select className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3" value={reason}
              disabled={busy} onChange={event => setReason(event.target.value)}>
              {Object.entries(reasons).filter(([key]) => key !== 'missing').map(([key, text]) =>
                <option key={key} value={key}>{text}</option>)}
            </select>
          </label>}
          <label className="block font-semibold">{resource ? 'Détails' : 'Quel document manque ?'}{reason === 'broken' && ' (facultatif)'}
            <textarea className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 font-normal" value={note}
              rows={4} maxLength={noteLimit} required={reason !== 'broken'} disabled={busy}
              placeholder={resource ? 'Ex. Page 3, exercice 2…' : 'Ex. Corrigé du TD 3, semestre 1…'}
              onChange={event => setNote(event.target.value)} />
          </label>
          <p className="text-xs text-slate-600">Évite les données personnelles. Seule l’équipe administrative peut lire ton message. ({note.length}/{noteLimit})</p>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </>}
        <div className="flex justify-end gap-3">
          <button type="button" disabled={busy} className="rounded-xl px-3 py-2 font-semibold" onClick={() => dialog.current.close()}>{success ? 'Fermer' : 'Annuler'}</button>
          {!success && <button disabled={busy || (reason !== 'broken' && !note.trim())} className="rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Envoi…' : 'Envoyer'}</button>}
        </div>
      </form>
    </dialog>
  </>;
}
