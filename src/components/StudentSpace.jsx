import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, BookOpen } from 'lucide-react';
import { isResourceLinkedToModule } from '../utils/learnCompatibility';
import { readStudy, resolveStudy, storageKey, updateStudy } from '../utils/studentSpace.mjs';

const Study = createContext(null);

export function StudentSpace({ children }) {
  const { user } = useUser();
  const account = storageKey(user?.id);
  return <AccountSpace key={account} account={account}>{children}</AccountSpace>;
}

function load(account) {
  try {
    return readStudy(account && window.localStorage.getItem(account));
  } catch {
    return readStudy(null);
  }
}

function AccountSpace({ account, children }) {
  const [state, setState] = useState(() => load(account));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const refresh = event => {
      if (!event.key || event.key === account) setState(load(account));
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [account]);

  const dispatch = useCallback(action => {
    if (!account) return;
    const previous = load(account);
    const next = updateStudy(previous, action);
    if (previous === next) return;
    try {
      window.localStorage.setItem(account, JSON.stringify(next));
      setState(next);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [account]);

  return (
    <Study.Provider value={{ state, dispatch }}>
      {failed && <p role="alert" className="mb-4 text-amber-900">Enregistrement impossible. Vérifie le stockage de ton navigateur.</p>}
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
  const { last, saved } = resolveStudy(state, catalog, resources, isResourceLinkedToModule);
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
      <p className="mt-2 text-xs text-slate-600">Favoris et dernière activité enregistrés sur ce navigateur pour ton compte.</p>
    </section>
  );
}
