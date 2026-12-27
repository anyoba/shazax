import { useStudySync } from '../hooks/useStudySync';
import { createContext, useContext, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, BookOpen } from 'lucide-react';
import { isResourceLinkedToModule } from '../utils/learnCompatibility';
import { resolveStudy, storageKey } from '../utils/studentSpace.mjs';

const Study = createContext(null);

export function StudentSpace({ children }) {
  const { user } = useUser();
  const account = storageKey(user?.id);
  return <AccountSpace key={account} account={account} userId={user?.id}>{children}</AccountSpace>;
}

function AccountSpace({ account, userId, children }) {
  const sync = useStudySync(account, userId);
  const { status, refresh, legacy, importProgress, state } = sync;
  return (
    <Study.Provider value={sync}>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-x-3 text-xs text-slate-600">
        <span role="status">
          {status === 'storage' ? 'Enregistrement impossible sur ce navigateur.'
            : status === 'offline' ? 'Synchronisation indisponible. Nouvel essai automatique.'
            : status === 'loading' || state.pending.length ? 'Synchronisation…'
            : 'Progression et favoris synchronisés'}
        </span>
        <button type="button" onClick={refresh} disabled={status === 'loading'}
          className="min-h-9 font-bold text-blue-700 disabled:opacity-60">Actualiser</button>
      </div>
      {legacy.length > 0 && (
        <details className="mb-5 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm">
          <summary className="cursor-pointer font-bold">Ancienne progression sur ce navigateur ({legacy.length})</summary>
          <p className="my-2">Ces éléments ne sont liés à aucun compte. Importe-les uniquement s’ils sont tous à toi. Ils seront ajoutés à ton compte et retirés du stockage partagé.</p>
          <button type="button" className="min-h-11 font-bold text-blue-800" onClick={importProgress}>Importer ma progression</button>
        </details>
      )}
      {children}
    </Study.Provider>
  );
}

export function useStudy() {
  return useContext(Study);
}

export function SaveResource({ moduleId, resource }) {
  const { state, dispatch } = useStudy();
  const active = state.saved.some(item => item.resourceId === resource.id);
  return (
    <button type="button" aria-pressed={active}
      aria-label={'Favori · ' + resource.title}
      title={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      onClick={() => dispatch({ type: 'toggle', moduleId, resourceId: resource.id })}
      className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold ${active
        ? 'bg-blue-100 text-blue-800' : 'border border-slate-200 bg-white text-slate-600 hover:text-blue-700'}`}>
      <Bookmark size={17} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
      <span className="sm:hidden">{active ? 'Enregistré' : 'Favori'}</span>
    </button>
  );
}

function FileLink({ entry, children, className }) {
  const { dispatch } = useStudy();
  const { item, resource } = entry;
  const record = () => dispatch({ type: 'open', moduleId: item.id, resourceId: resource.id });
  return (
    <a href={resource.fileUrl} target="_blank" rel="noopener noreferrer"
      className={className} onClick={record} onAuxClick={event => { if (event.button === 1) record(); }}>
      {children}
    </a>
  );
}

export function StudyDashboard({ catalog, resources }) {
  const { state } = useStudy();
  const { last: recent, saved } = resolveStudy(state, catalog, resources, isResourceLinkedToModule);
  const last = state.preferences?.hideResume ? null : recent;
  const [expanded, setExpanded] = useState(false);
  return (
    <section aria-label="Mon espace" className="mb-8">
      <div className="grid gap-4 md:grid-cols-2">
        {last ? (
          <div className="min-w-0 rounded-3xl bg-gradient-to-br from-blue-700 to-indigo-900 p-5 text-white">
            <p className="flex items-center gap-2 text-sm font-bold"><BookOpen size={18} /> Reprendre</p>
            <h2 className="mt-3 break-words font-heading text-xl font-black">
              {last.resource?.title || last.item.name}
            </h2>
            <p className="mt-1 text-sm text-blue-100">
              {last.school.name} · {last.semester.name}{last.resource && ' · ' + last.item.name}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-bold">
              {last.resource && (
                <FileLink entry={last} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-white px-4 text-blue-800">
                  Rouvrir le fichier <ArrowUpRight size={16} />
                </FileLink>
              )}
              <Link to={last.path} className="inline-flex min-h-11 items-center underline underline-offset-4">Voir le module</Link>
            </div>
          </div>
        ) : null}
        <div className={`min-w-0 rounded-3xl border border-slate-200 bg-white p-5 ${last ? '' : 'md:col-span-2'}`}>
          <h2 className="flex items-center gap-2 font-heading text-lg font-black text-slate-950">
            <Bookmark className="text-blue-700" size={19} /> Mes favoris
            <span className="rounded-full bg-blue-50 px-2 text-sm text-blue-800">{saved.length}</span>
          </h2>
          {!saved.length && (
            <p className="mt-2 text-sm text-slate-600">Clique sur le marque-page à côté d’un fichier pour le retrouver ici.</p>
          )}
          <ul className="divide-y divide-slate-100">
            {(expanded ? saved : saved.slice(0, 3)).map(entry => (
              <li key={entry.resource.id} className="flex items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <FileLink entry={entry} className="block break-words text-sm font-bold text-slate-900 hover:text-blue-700">
                    {entry.resource.title} <ArrowUpRight className="inline" size={15} />
                  </FileLink>
                  <Link className="text-xs text-blue-700 hover:underline" to={entry.path}>
                    {entry.school.name} · {entry.semester.name} · {entry.item.name}
                  </Link>
                </div>
                <SaveResource moduleId={entry.item.id} resource={entry.resource} />
              </li>
            ))}
          </ul>
          {saved.length > 3 && (
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
              className="min-h-11 text-sm font-bold text-blue-700">{expanded ? 'Voir moins' : 'Voir tous les favoris'}</button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-600">La dernière activité reste sur ce navigateur.</p>
    </section>
  );
}
