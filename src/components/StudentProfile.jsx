import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useClerk, useUser } from '@clerk/clerk-react';
import { ArrowLeft, ArrowRight, Check, GraduationCap, Settings2, UserRound } from 'lucide-react';
import { useStudy } from './StudentSpace';
import { buildCatalog } from '../utils/moduleSearch.mjs';

const card = 'min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6';
const unique = rows => [...new Map(rows.map(row => [row.id, row])).values()];

function Select({ label, rows, value, onChange }) {
  return (
    <label className="block min-w-0 text-sm font-bold text-slate-800">
      {label}
      <select value={value} onChange={event => onChange(event.target.value)} disabled={!rows.length}
        className="mt-2 block w-full min-w-0 truncate rounded-xl border border-slate-300 bg-white px-3 py-3 text-base font-medium focus:outline-blue-600 disabled:bg-slate-100">
        <option value="">Choisir</option>
        {rows.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select>
    </label>
  );
}

export function SemesterLink({ catalog }) {
  const { state } = useStudy();
  const entry = catalog.find(row => row.semester.id === state.preferences?.semesterId);
  if (!entry) return null;
  return (
    <Link to={entry.path.slice(0, entry.path.lastIndexOf('/'))}
      className="mb-5 flex items-center gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-blue-900 hover:border-blue-500">
      <GraduationCap className="shrink-0" />
      <div className="min-w-0 flex-1 break-words">
        <p className="font-bold">Mon semestre · {entry.school.name} · {entry.semester.name}</p>
        <p className="text-sm">{entry.program.name}</p>
      </div>
      <ArrowRight className="shrink-0" size={18} />
    </Link>
  );
}

export default function StudentProfile({ data }) {
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  const { state, dispatch, status } = useStudy();
  const catalog = buildCatalog(data);
  const prefs = state.preferences || {};
  const current = catalog.find(row => row.semester.id === prefs.semesterId);
  const [draft, setDraft] = useState(null);
  const [message, setMessage] = useState(false);
  const form = draft || {
    school: current?.school.id || '', program: current?.program.id || '',
    semester: current?.semester.id || '', hideResume: Boolean(prefs.hideResume),
    unfinishedOnly: Boolean(prefs.unfinishedOnly),
  };
  const schools = unique(catalog.map(row => row.school));
  const programs = unique(catalog.filter(row => row.school.id === form.school).map(row => row.program));
  const semesters = unique(catalog.filter(row => row.program.id === form.program).map(row => row.semester));
  const change = patch => { setDraft({ ...form, ...patch }); setMessage(false); };
  const incomplete = form.school && !form.semester;
  function save(event) {
    event.preventDefault();
    if (incomplete || !draft) return;
    dispatch({ type: 'settings', patch: {
      semesterId: form.semester || null, hideResume: form.hideResume, unfinishedOnly: form.unfinishedOnly,
    } });
    setDraft(null);
    setMessage(true);
  }
  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/learn" className="inline-flex items-center gap-2 text-sm font-bold text-blue-700"><ArrowLeft size={16} /> Mon espace</Link>
      <h1 className="mb-6 mt-4 font-heading text-3xl font-black text-slate-950">Profil et paramètres</h1>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-20 bg-gradient-to-br from-indigo-900 via-blue-700 to-sky-500" />
          <div className="-mt-10 px-6 pb-6">
            {user?.imageUrl
              ? <img src={user.imageUrl} alt="" className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover" />
              : <UserRound className="h-20 w-20 rounded-full border-4 border-white bg-blue-100 p-4 text-blue-800" />}
            <h2 className="mt-3 break-words text-xl font-bold text-slate-950">{user?.fullName || user?.username || 'Mon compte'}</h2>
            <p className="mt-1 text-sm text-slate-600">{current ? current.school.name + ' · ' + current.semester.name : 'Shyrmex Learn'}</p>
            <dl className="my-5 grid grid-cols-2 gap-2 border-y border-slate-100 py-4">
              {[[state.done.length, 'Terminés'], [state.saved.length, 'Favoris']].map(([count, label]) => (
                <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-slate-600">{label}</dt><dd className="text-2xl font-black text-slate-950">{count}</dd></div>
              ))}
            </dl>
            <button onClick={() => openUserProfile()} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-bold hover:bg-slate-50">
              <UserRound size={16} /> Gérer mon compte
            </button>
            <p className="mt-3 text-xs leading-5 text-slate-500">Photo, nom, adresse e-mail et sécurité du compte.</p>
          </div>
        </section>
        <form onSubmit={save} className={card}>
          <div className="flex items-center gap-2"><GraduationCap className="text-blue-700" /><h2 className="text-lg font-bold">Mon parcours</h2></div>
          <p className="mb-5 mt-1 text-sm text-slate-600">Ajoute un raccourci vers ton semestre dans Mon espace.</p>
          <div className="grid min-w-0 gap-4">
            <Select label="Établissement" rows={schools} value={form.school} onChange={school => change({ school, program: '', semester: '' })} />
            <Select label="Filière" rows={programs} value={form.program} onChange={program => change({ program, semester: '' })} />
            <Select label="Semestre" rows={semesters} value={form.semester} onChange={semester => change({ semester })} />
          </div>
          {form.school && <button type="button" className="mt-3 text-sm font-bold text-blue-700" onClick={() => change({ school: '', program: '', semester: '' })}>Effacer le parcours</button>}
          <div className="mb-3 mt-6 flex items-center gap-2 border-t border-slate-200 pt-5">
            <Settings2 className="text-blue-700" size={20} /><h2 className="text-lg font-bold">Affichage</h2>
          </div>
          {[
            ['hideResume', 'Masquer la carte « Reprendre »'],
            ['unfinishedOnly', 'Afficher uniquement les ressources à faire à l’ouverture d’un module'],
          ].map(([key, label]) => (
            <label key={key} className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-2 text-sm font-medium">
              {label}
              <input type="checkbox" checked={form[key]} onChange={e => change({ [key]: e.target.checked })}
                className="h-5 w-5 shrink-0 accent-blue-700" />
            </label>
          ))}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button disabled={!draft || Boolean(incomplete)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-600">
              <Check size={17} /> Enregistrer
            </button>
            {draft && <button type="button" onClick={() => setDraft(null)} className="min-h-11 px-2 text-sm font-bold text-slate-600">Annuler</button>}
          </div>
          <p role="status" className="mt-3 text-sm text-slate-600">
            {incomplete ? 'Choisis une filière et un semestre pour enregistrer ton parcours.'
              : message && status !== 'storage' ? (state.pending.length ? 'Enregistré sur cet appareil. Synchronisation en attente.' : 'Paramètres enregistrés.')
              : 'Ces préférences sont liées à ton compte.'}
          </p>
        </form>
      </div>
    </div>
  );
}
