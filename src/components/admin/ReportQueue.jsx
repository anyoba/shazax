import { useEffect, useState } from 'react';
import { statuses, reasons } from '../../utils/resourceReports.mjs';
import { reportsRequest, reportMessage } from '../../services/reportsApi';

const button = 'rounded-xl border border-white/20 px-3 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-50';
const actions = { resolved: 'Résoudre', dismissed: 'Classer sans suite', open: 'Rouvrir' };

export default function ReportQueue({ getToken, refreshCount }) {
  const [status, setStatus] = useState('open');
  const [pages, setPages] = useState([null]);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError('');
    setData(null);
    reportsRequest(getToken, { status, cursor: pages.at(-1), signal })
      .then(result => { if (!signal.aborted) setData(result); })
      .catch(err => { if (!signal.aborted) setError(reportMessage(err)); });
    return () => controller.abort();
  }, [getToken, status, pages, refreshCount]);

  async function decide({ id, version }, target) {
    if (saving) return;
    setSaving(true);
    setNotice('');
    setError('');
    try {
      await reportsRequest(getToken, { method: 'PATCH', body: { id, version, status: target } });
      setNotice('Signalement déplacé vers « ' + statuses[target] + ' ».');
      setPages(data.rows.length === 1 && pages.length > 1 ? pages.slice(0, -1) : [...pages]);
    } catch (err) {
      setError(reportMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return <section className="space-y-5 rounded-3xl border border-white/10 bg-slate-900 p-4 text-white sm:p-6">
    <h2 className="text-xl font-bold">Signalements des étudiants</h2>
    <div className="flex flex-wrap gap-2">
      {Object.entries(statuses).map(([key, label]) =>
        <button key={key} className={button + (status === key ? ' bg-indigo-600' : '')} aria-pressed={status === key}
          disabled={saving} onClick={() => { setStatus(key); setPages([null]); setNotice(''); }}>{label}</button>)}
    </div>
    {notice && <p role="status" className="text-emerald-300">{notice}</p>}
    {error && <p role="alert" className="text-rose-300">{error}</p>}
    {!data && !error && <p role="status">Chargement…</p>}
    {data?.rows.length === 0 && <p className="text-slate-300">Aucun signalement dans cette liste.</p>}
    {data?.rows.map(row => <article key={row.id} className="space-y-3 break-words rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-sm text-indigo-200">{reasons[row.reason]} · {new Date(row.createdAt).toLocaleString('fr-FR')}</p>
      <h3 className="font-bold">{row.moduleName}{row.title && ' — ' + row.title}</h3>
      {row.note && <p className="whitespace-pre-wrap text-slate-200">{row.note}</p>}
      <div className="flex flex-wrap gap-2">
        {(status === 'open' ? ['resolved', 'dismissed'] : ['open']).map(key =>
          <button className={button} disabled={saving} key={key} onClick={() => decide(row, key)}>{actions[key]}</button>)}
      </div>
    </article>)}
    <div className="flex items-center gap-3">
      {pages.length > 1 && <button className={button} disabled={saving} onClick={() => setPages(pages.slice(0, -1))}>Précédent</button>}
      {data?.next && <button className={button} disabled={saving} onClick={() => setPages([...pages, data.next])}>Suivant</button>}
    </div>
  </section>;
}
