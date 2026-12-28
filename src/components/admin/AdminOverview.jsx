import { Flag } from 'lucide-react';
import { ArrowUpRight, BookOpen, Building2, ChevronRight, Globe, Layers, Mail, Users } from 'lucide-react';

const format = value => value == null ? '—' : Number(value).toLocaleString('fr-FR');
const panel = 'rounded-2xl border border-white/10 bg-[#141c2e]';

function Row({ title, value, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`flex w-full items-center justify-between gap-3 py-3 text-left text-sm ${onClick ? 'group hover:text-blue-200' : ''}`}>
      <span className="text-slate-300 group-hover:text-blue-200">{title}</span>
      <span className="flex items-center gap-2 font-bold tabular-nums">
        {value}{onClick && <ChevronRight size={15} className="text-slate-400" />}
      </span>
    </Tag>
  );
}

export default function AdminOverview({ stats, waitlist, tabs, onChange, failed }) {
  const go = id => tabs.some(([key]) => key === id) ? () => onChange(id) : undefined;
  const metrics = [
    ['Utilisateurs', stats?.totalUsers, Users, 'users', 'bg-sky-400/15 text-sky-300'],
    ['Ressources actives', stats?.publishedResources, BookOpen, 'resources', 'bg-teal-400/15 text-teal-300'],
    ['Modules', stats?.totalModules, Layers, 'academic-structure', 'bg-violet-400/15 text-violet-300'],
    ['Établissements', stats?.totalInstitutions, Building2, 'institutions', 'bg-amber-400/15 text-amber-200'],
  ];
  const rate = stats?.totalInstitutions > 0 && stats.publishedInstitutions != null
    ? Math.round(100 * stats.publishedInstitutions / stats.totalInstitutions) : null;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Vue d’ensemble</h2>
        <a href="/learn" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-500">
          Espace étudiant <ArrowUpRight size={16} />
        </a>
      </div>
      {!stats && <p role="status" className="text-sm text-slate-300">{failed ? 'Données indisponibles. Réessaie avec Actualiser.' : 'Chargement des indicateurs…'}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(([title, value, Icon, id, color]) => (
          <button key={id} onClick={go(id)} disabled={!go(id)}
            className={`${panel} group min-w-0 p-4 text-left transition hover:border-blue-400/60 sm:p-5`}>
            <div className="flex items-center justify-between">
              <span className={`rounded-xl p-2 ${color}`}><Icon size={19} /></span>
              <ArrowUpRight size={16} className="text-slate-500 group-hover:text-white" />
            </div>
            <div className="mt-4 text-3xl font-bold tabular-nums">{format(value)}</div>
            <div className="mt-1 text-sm text-slate-300">{title}</div>
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <section className={`${panel} p-5 lg:col-span-3`}>
          <h2 className="text-lg font-bold">Catalogue pédagogique</h2>
          <div className="mb-3 mt-5 flex flex-wrap justify-between gap-2 text-sm text-slate-300">
            <span>Établissements publiés</span>
            <strong className="text-white">{format(stats?.publishedInstitutions)} / {format(stats?.totalInstitutions)}{rate != null && ' · ' + rate + ' %'}</strong>
          </div>
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <div className="h-full rounded-full bg-teal-400" style={{ width: (rate ?? 0) + '%' }} />
          </div>
          <div className="divide-y divide-white/10">
            <Row title="Filières" value={format(stats?.totalPrograms)} onClick={go('academic-structure')} />
            <Row title="Ressources en corbeille" value={format(stats?.trashedResources)} />
            {go('emails') && <Row title="Liste d’attente" value={format(waitlist)} onClick={go('emails')} />}
          </div>
        </section>
        <section className={`${panel} p-5 lg:col-span-2`}>
          <h2 className="mb-3 text-lg font-bold">Accès rapide</h2>
          <div className="grid gap-2">
            {[
              ['reports', 'Traiter les signalements', Flag],
      ['resources', 'Gérer les ressources', BookOpen],
              ['academic-structure', 'Organiser les modules', Layers],
              ['analytics-live', 'Suivre les visites', Globe],
              ['emails', 'Consulter les contacts', Mail],
              ['users', 'Gérer les utilisateurs', Users],
            ].filter(([id]) => go(id)).map(([id, title, Icon]) => (
              <button key={id} onClick={go(id)} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-3 text-left text-sm font-semibold hover:bg-blue-500/20">
                <Icon size={17} className="shrink-0 text-blue-300" />{title}
                <ChevronRight size={15} className="ml-auto shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        </section>
      </div>
      <section className={`${panel} p-5`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Concours</h2>
          <a href="/admin/concours" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-300 hover:underline">Ouvrir <ArrowUpRight size={16} /></a>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ['Concours', format(stats?.totalConcours)], ['Questions', format(stats?.totalQuestions)],
            ['Tentatives', format(stats?.totalAttempts)], ['Score moyen', stats?.averageScore == null ? '—' : format(stats.averageScore) + ' %'],
          ].map(([name, value]) => (
            <div key={name}><dt className="text-sm text-slate-300">{name}</dt><dd className="mt-1 text-2xl font-bold">{value}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  );
}
