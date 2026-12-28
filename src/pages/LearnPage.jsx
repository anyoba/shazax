import ReportIssue from '../components/ReportIssue';
import StudentProfile, { SemesterLink } from '../components/StudentProfile';
import { SaveResource, StudentSpace, StudyDashboard, useStudy } from '../components/StudentSpace';
import { useEffect, useMemo, useState } from 'react';
import { buildCatalog, searchCatalog } from '../utils/moduleSearch.mjs';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Atom,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Circle,
  Code2,
  Cpu,
  Download,
  FileText,
  FlaskConical,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useUser } from '@clerk/clerk-react';
import { RESOURCE_CATEGORIES } from '../constants/academic';
import { useAcademicTree } from '../hooks/useAcademicTree';
import {
  getNormalizedResourceCategory,
  getResourceLinkMode,
  isResourceLinkedToModule,
} from '../utils/learnCompatibility';
import { sortByOrder } from '../utils/academicValidation';
import BrandLogo from '../components/BrandLogo';

function getCategoryLabel(categoryId) {
  return RESOURCE_CATEGORIES.find((category) => category.id === categoryId)?.label || 'Non classé';
}

function getInstitutionTypeLabel(type) {
  const labels = {
    faculty: 'Faculté',
    engineering_school: 'Ecole d\'ingénieurs',
    business_school: 'Ecole de commerce',
    medical_school: 'Faculté de médecine',
    university: 'Université',
    institute: 'Institut',
    other: 'Autre',
  };

  return labels[type] || 'Etablissement';
}

function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
      <FileText size={42} className="mx-auto mb-4 text-slate-300" />
      <h2 className="font-heading text-xl font-black text-slate-900">{title}</h2>
      {description ? <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="rounded-3xl border border-slate-200 bg-white px-6 py-5 text-center shadow-sm">
        <Loader2 size={28} className="mx-auto mb-3 animate-spin text-primary" />
        <p className="text-sm font-bold text-slate-600">Chargement des contenus...</p>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-red-700">
      <h2 className="font-heading text-xl font-black">Impossible de charger Learn</h2>
      <p className="mt-2 text-sm">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
      >
        <RefreshCw size={16} />
        Réessayer
      </button>
    </div>
  );
}

function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Fil d'Ariane" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
      <Link to="/learn" className="font-semibold text-primary hover:underline">
        Mon espace
      </Link>
      {items.map((item) => (
        <span key={item.href || item.label} className="flex items-center gap-2">
          <ChevronRight size={14} />
          {item.href ? (
            <Link to={item.href} className="font-semibold text-slate-700 hover:text-primary hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-slate-900">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

function LearnFooter() {
  const { user } = useUser();
  const name = user?.firstName?.trim().split(/[\s_]+/)[0];
  return <footer className="mx-auto w-full max-w-6xl px-5 pb-24">
    <p className="border-t border-slate-200 pt-5 text-sm font-semibold text-slate-600">
      {name ? 'Bonjour ' + name : 'Espace étudiant'}
    </p>
    <ReportIssue general />
  </footer>;
}

function Header({ canGoBack }) {
  const navigate = useNavigate();
  const { user } = useUser();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-3 sm:px-5">
        <div className="flex items-center gap-1 sm:gap-3">
          {canGoBack ? (
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Retour"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
            >
              <ArrowLeft size={16} />
            </button>
          ) : null}
          <Link to="/" className="flex items-center gap-2">
            <BrandLogo className="h-9 w-9" alt="Shyrmex" />
            <span className="hidden min-[370px]:inline font-heading text-base font-black tracking-tight sm:text-lg">Shyrmex<span className="hidden sm:inline"> Learn</span></span>
          </Link>
        </div>

        <Link to="/learn?view=profile" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-blue-50 pl-1.5 pr-3 text-sm font-bold text-blue-800 transition hover:bg-blue-100 focus-visible:ring-2 focus-visible:ring-blue-600">
          {user?.imageUrl
            ? <img src={user.imageUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
            : <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-blue-700 text-white">{user?.firstName?.[0] || 'S'}</span>}
          Mon profil
        </Link>
      </div>
    </header>
  );
}

function InstitutionCard({ institution, programsCount, modulesCount }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
          {institution.logoUrl ? (
            <img src={institution.logoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <Building2 size={28} />
          )}
        </div>
        <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-500">
          {getInstitutionTypeLabel(institution.type)}
        </span>
      </div>
      <h2 className="font-heading text-2xl font-black text-slate-900">{institution.name}</h2>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
        <span className="font-semibold">{institution.shortName}</span>
        <span className="inline-flex items-center gap-1">
          <MapPin size={14} />
          {institution.city}
        </span>
      </div>
      <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-500">
        {modulesCount > 0
            ? <strong className="text-blue-700">{modulesCount} module{modulesCount > 1 ? 's' : ''}</strong>
            : institution.description || 'Modules en préparation'}
      </p>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-sm font-bold text-slate-600">
          {programsCount} filière{programsCount > 1 ? 's' : ''}
        </span>
        <Link
          to={`/learn/${institution.slug}`}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-primary"
        >
          Explorer
          <ChevronRight size={16} />
        </Link>
      </div>
    </motion.div>
  );
}

function ProgramCard({ institution, program }) {
  return (
    <Link
      to={`/learn/${institution.slug}/${program.slug}`}
      className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <GraduationCap size={24} />
      </div>
      <h2 className="font-heading text-xl font-black text-slate-900">{program.name}</h2>
      <p className="mt-2 text-sm font-semibold text-slate-500">{program.shortName}</p>
      <div className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">
        Voir les semestres
        <ChevronRight size={16} className="transition group-hover:translate-x-1" />
      </div>
    </Link>
  );
}

function SemesterCard({ institution, program, semester, modulesCount }) {
  return (
    <Link
      to={`/learn/${institution.slug}/${program.slug}/${semester.slug}`}
      className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md"
    >
      <div>
        <h3 className="font-heading text-lg font-black text-slate-900">{semester.name}</h3>
        <p className="mt-1 text-sm text-slate-500">
          {modulesCount} module{modulesCount > 1 ? 's' : ''} disponible{modulesCount > 1 ? 's' : ''}
        </p>
      </div>
      <div className="rounded-full bg-primary/10 p-2 text-primary">
        <ChevronRight size={18} />
      </div>
    </Link>
  );
}

const MODULE_ICON_COMPONENTS = {
  calculator: Calculator,
  book: BookOpen,
  layers: Layers,
  flask: FlaskConical,
  atom: Atom,
  cpu: Cpu,
  code: Code2,
  graduation: GraduationCap,
};

const MODULE_THEME_STYLES = {
  cyan: {
    card: 'border-cyan-100 bg-white hover:border-cyan-200',
    iconColor: 'text-cyan-700',
    linkColor: 'text-cyan-700',
    titleColor: 'text-slate-950',
    iconBg: 'bg-cyan-50',
  },
  violet: {
    card: 'border-violet-100 bg-white hover:border-violet-200',
    iconColor: 'text-violet-700',
    linkColor: 'text-violet-700',
    titleColor: 'text-slate-950',
    iconBg: 'bg-violet-50',
  },
  sky: {
    card: 'border-sky-100 bg-white hover:border-sky-200',
    iconColor: 'text-sky-700',
    linkColor: 'text-sky-700',
    titleColor: 'text-slate-950',
    iconBg: 'bg-sky-50',
  },
  orange: {
    card: 'border-amber-100 bg-white hover:border-amber-200',
    iconColor: 'text-amber-700',
    linkColor: 'text-amber-700',
    titleColor: 'text-slate-950',
    iconBg: 'bg-amber-50',
  },
  emerald: {
    card: 'border-emerald-100 bg-white hover:border-emerald-200',
    iconColor: 'text-emerald-700',
    linkColor: 'text-emerald-700',
    titleColor: 'text-slate-950',
    iconBg: 'bg-emerald-50',
  },
  white: {
    card: 'border-slate-200 bg-white hover:border-primary/30',
    iconColor: 'text-primary',
    linkColor: 'text-primary',
    titleColor: 'text-slate-950',
    iconBg: 'bg-primary/10',
  },
  rose: {
    card: 'border-rose-100 bg-white hover:border-rose-200',
    iconColor: 'text-rose-700',
    linkColor: 'text-rose-700',
    titleColor: 'text-slate-950',
    iconBg: 'bg-rose-50',
  },
  slate: {
    card: 'border-slate-200 bg-white hover:border-slate-300',
    iconColor: 'text-slate-700',
    linkColor: 'text-slate-700',
    titleColor: 'text-slate-950',
    iconBg: 'bg-slate-100',
  },
};

const MODULE_CARD_THEMES = [
  { match: ['anatomie', 'anatomy'], iconKey: 'book', themeKey: 'rose' },
  { match: ['medecine', 'medicine', 'medical'], iconKey: 'graduation', themeKey: 'rose' },
  { match: ['thermodynamics', 'thermodynamique'], iconKey: 'flask', themeKey: 'orange' },
  { match: ['mechanics', 'mecanique', 'mécanique'], iconKey: 'layers', themeKey: 'sky' },
  { match: ['analysis', 'analyse'], iconKey: 'calculator', themeKey: 'cyan' },
  { match: ['algebra', 'algebre', 'algèbre'], iconKey: 'book', themeKey: 'violet' },
  { match: ['structure of matter', 'structure de la matiere', 'structure de la matière'], iconKey: 'atom', themeKey: 'emerald' },
  { match: ['ia', 'ai', 'intelligence artificielle'], iconKey: 'cpu', themeKey: 'violet' },
];

function normalizeModuleName(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function getModuleCardTheme(moduleItem) {
  if (moduleItem.iconKey || moduleItem.themeKey) {
    const theme = MODULE_THEME_STYLES[moduleItem.themeKey] || MODULE_THEME_STYLES.white;
    return {
      ...theme,
      icon: MODULE_ICON_COMPONENTS[moduleItem.iconKey] || Layers,
    };
  }

  const moduleName = moduleItem.name;
  const normalizedName = normalizeModuleName(moduleName);
  const detectedTheme = MODULE_CARD_THEMES.find((theme) =>
    theme.match.some((keyword) => normalizedName.includes(normalizeModuleName(keyword))),
  );
  const theme = MODULE_THEME_STYLES[detectedTheme?.themeKey] || MODULE_THEME_STYLES.white;

  return {
    ...theme,
    icon: MODULE_ICON_COMPONENTS[detectedTheme?.iconKey] || Layers,
  };
}

function ModuleCard({ institution, program, semester, moduleItem, resources }) {
  const scope = { institution, program, semester };
  const linkedResources = resources.filter((resource) => isResourceLinkedToModule(resource, moduleItem, scope));
  const theme = getModuleCardTheme(moduleItem);
  const Icon = theme.icon;

  return (
    <Link
      to={`/learn/${institution.slug}/${program.slug}/${semester.slug}/${moduleItem.slug}`}
      className={`group min-h-[180px] rounded-[2rem] border p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${theme.card}`}
    >
      <div className={`mb-8 flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${theme.iconBg} ${theme.iconColor}`}>
        <Icon size={25} strokeWidth={2.4} />
      </div>
      <h2 className={`font-heading text-xl font-black tracking-tight ${theme.titleColor}`}>{moduleItem.name}</h2>
      <div className={`mt-3 inline-flex items-center gap-1 text-sm font-bold ${theme.linkColor}`}>
        Open module
        <ChevronRight size={15} className="transition group-hover:translate-x-1" />
      </div>
      <span className="sr-only">{linkedResources.length} resources available</span>
    </Link>
  );
}

function ResourceRow({ resource, moduleItem, scope, completed, onToggle }) {
  const { dispatch } = useStudy();
  const record = () => dispatch({ type: 'open', moduleId: moduleItem.id, resourceId: resource.id });
  const linkMode = getResourceLinkMode(resource, moduleItem, scope);
  const normalizedCategory = getNormalizedResourceCategory(resource.category);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2">
        <button
          type="button"
          onClick={() => onToggle(resource.id)}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-slate-300 hover:text-primary"
          aria-pressed={completed}
          aria-label={`Terminé · ${resource.title}`}
        >
          {completed ? <CheckCircle2 size={24} className="text-primary" /> : <Circle size={24} />}
        </button>
        <div className="min-w-0">
          <h3 className={`break-words font-heading text-lg font-black ${completed ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
            {resource.title}
          </h3>
          <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
              {getCategoryLabel(normalizedCategory)}
            </span>
            {linkMode === 'legacy' ? (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                Legacy
              </span>
            ) : null}
            {resource.fileName ? (
              <span className="max-w-full break-all rounded-xl bg-blue-50 px-3 py-1 text-blue-600">
                {resource.fileName}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:flex-shrink-0">
        <SaveResource moduleId={moduleItem.id} resource={resource} />
        <ReportIssue resource={resource} moduleItem={moduleItem} />
        <a
          onClick={record}
          onAuxClick={event => { if (event.button === 1) record(); }}
          href={resource.fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-primary"
        >
          <Download size={15} />
          Ouvrir
        </a>
      </div>
    </div>
  );
}

function InstitutionsView({ data, resources }) {
  const [search, setSearch] = useState('');
  const catalog = useMemo(() => buildCatalog(data), [data]);
  const { schools, results } = searchCatalog(data.institutions, catalog, search);
  const count = search.trim() ? results.length : catalog.length;
  const clear = () => setSearch('');

  return (
    <>
      <div className="mx-auto mb-6 max-w-2xl text-center">
        <h1 className="font-heading text-3xl font-black text-slate-950 sm:text-4xl">Trouve ton module</h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Recherche un module ou choisis ton établissement.
        </p>
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 shadow-sm focus-within:ring-2 focus-within:ring-blue-600">
          <Search size={19} className="shrink-0 text-blue-700" aria-hidden="true" />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            onKeyDown={event => { if (event.key === 'Escape') clear(); }}
            aria-label="Module, établissement ou ville"
            placeholder="Module, école ou ville"
            className="min-w-0 flex-1 bg-transparent py-4 text-base text-slate-900 outline-none placeholder:text-slate-500"
          />
          {search && (
            <button onClick={clear} className="min-h-11 text-sm font-bold text-blue-700">Effacer</button>
          )}
        </div>
        <p role="status" className="mt-3 text-sm font-semibold text-slate-600">
          {count} module{count !== 1 ? 's' : ''}
          {schools.length > 0 && <> · {schools.length} établissement{schools.length !== 1 ? 's' : ''}</>}
        </p>
      </div>

      {!search.trim() && <SemesterLink catalog={catalog} />}
      {!search.trim() && <StudyDashboard catalog={catalog} resources={resources} />}

      {!schools.length && !results.length && (
        <EmptyState
          title={search.trim() ? 'Aucun résultat' : 'Catalogue en préparation'}
          description={search.trim() ? 'Essaie un autre mot, le nom de ton école ou ta ville.' : 'Les modules seront disponibles ici.'}
          action={search.trim() && <button onClick={clear} className="font-bold text-blue-700">Voir les établissements</button>}
        />
      )}
      {results.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-xl font-black text-slate-900">Modules</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {results.map(({ path, school, program, semester, item }) => (
              <Link key={path} to={path}
                className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-600">
                <div className="min-w-0 break-words">
                  <p className="text-sm font-bold text-blue-700">{school.name} · {semester.name}</p>
                  <h3 className="my-1 text-lg font-black text-slate-950">{item.name}</h3>
                  <p className="text-sm text-slate-600">{program.name}</p>
                </div>
                <ChevronRight className="shrink-0 text-blue-700" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}
      {schools.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-black text-slate-900">Établissements</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {schools.map(institution => (
              <InstitutionCard
                key={institution.id}
                institution={institution}
                programsCount={data.programs.filter(program => program.institutionId === institution.id).length}
                modulesCount={catalog.filter(entry => entry.school.id === institution.id).length}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function InstitutionView({ institution, programs, programYears, semesters, modules }) {
  return (
    <>
      <Breadcrumbs items={[{ label: institution.name }]} />
      <section className="mb-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <MapPin size={13} />
              {institution.city}
            </div>
            <h1 className="font-heading text-4xl font-black text-slate-950">{institution.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500">
              {institution.description || 'Les contenus de cet établissement sont en cours de structuration.'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 px-5 py-4 text-sm font-bold text-slate-600">
            {programs.length} filière{programs.length > 1 ? 's' : ''}
          </div>
        </div>
      </section>

      {programs.length === 0 ? (
        <EmptyState title="Les contenus de cet établissement seront bientôt disponibles." />
      ) : programs.length === 1 ? (
        <ProgramOverview
          institution={institution}
          program={programs[0]}
          programYears={programYears}
          semesters={semesters}
          modules={modules}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {programs.map((program) => (
            <ProgramCard key={program.id} institution={institution} program={program} />
          ))}
        </div>
      )}
    </>
  );
}

function ProgramOverview({ institution, program, programYears, semesters, modules }) {
  const allProgramYears = sortByOrder(programYears || []);
  const allSemesters = semesters || [];
  const allModules = modules || [];

  return (
    <>
      <Breadcrumbs
        items={[
          { label: institution.name, href: `/learn/${institution.slug}` },
          { label: program.name },
        ]}
      />
      <div className="mb-7">
        <h1 className="font-heading text-3xl font-black text-slate-950">{program.name}</h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">{program.shortName}</p>
      </div>

      {allProgramYears.length === 0 ? (
        <EmptyState title="Les semestres de cette filière seront bientôt disponibles." />
      ) : (
        <div className="space-y-6">
          {allProgramYears.map((programYear) => {
            const yearSemesters = sortByOrder(
              allSemesters.filter((semester) => semester.programYearId === programYear.id),
            );

            return (
              <section key={programYear.id} className="rounded-3xl border border-slate-200 bg-slate-50/70 p-5">
                <h2 className="mb-4 font-heading text-xl font-black text-slate-900">{programYear.name}</h2>
                {yearSemesters.length === 0 ? (
                  <p className="text-sm text-slate-500">Aucun semestre publié pour le moment.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {yearSemesters.map((semester) => (
                      <SemesterCard
                        key={semester.id}
                        institution={institution}
                        program={program}
                        semester={semester}
                        modulesCount={allModules.filter((moduleItem) => moduleItem.semesterId === semester.id).length}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

function SemesterView({ institution, program, semester, modules, resources }) {
  return (
    <>
      <Breadcrumbs
        items={[
          { label: institution.name, href: `/learn/${institution.slug}` },
          { label: program.name, href: `/learn/${institution.slug}/${program.slug}` },
          { label: semester.name },
        ]}
      />
      <div className="mb-10 text-center">
        <p className="mb-3 text-sm font-black uppercase tracking-[0.18em] text-primary">{semester.name}</p>
        <h1 className="font-heading text-4xl font-black tracking-tight text-slate-950">Your Modules</h1>
        <p className="mx-auto mt-3 max-w-xl text-base font-medium text-slate-500">
          Select a module to access courses, TDs, TPs, and exams
        </p>
      </div>

      {modules.length === 0 ? (
        <EmptyState title="Les modules de ce semestre seront bientôt disponibles." />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {modules.map((moduleItem) => (
            <ModuleCard
              key={moduleItem.id}
              institution={institution}
              program={program}
              semester={semester}
              moduleItem={moduleItem}
              resources={resources}
            />
          ))}
        </div>
      )}
    </>
  );
}

function ModuleView({ institution, program, semester, moduleItem, resources }) {
  const { dispatch, state } = useStudy();
  useEffect(() => {
    dispatch({ type: 'visit', moduleId: moduleItem.id });
  }, [dispatch, moduleItem.id]);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const completedIds = useMemo(() => new Set(state.done), [state.done]);

  const [filterOverride, setUnfinishedOnly] = useState(null);
  const unfinishedOnly = filterOverride ?? Boolean(state.preferences?.unfinishedOnly);
  const moduleResources = useMemo(() => {
    const scope = { institution, program, semester };
    return resources.filter(resource => isResourceLinkedToModule(resource, moduleItem, scope));
  }, [institution, moduleItem, program, resources, semester]);

  const completedCount = moduleResources.filter(resource => completedIds.has(resource.id)).length;
  const total = moduleResources.length;
  const progressWidth = total ? (completedCount / total) * 100 : 0;
  const available = unfinishedOnly
    ? moduleResources.filter(resource => !completedIds.has(resource.id))
    : moduleResources;
  const categories = [
    { id: null, label: 'Toutes' },
    ...RESOURCE_CATEGORIES.filter(category => !category.adminOnly && !category.disabled),
  ];
  const inCategory = (resource, id) => !id || getNormalizedResourceCategory(resource.category) === id;
  const visibleResources = available.filter(resource => inCategory(resource, selectedCategory));

  function toggleDone(resourceId) {
    dispatch({ type: 'done', resourceId });
  }

  return (
    <>
      <Breadcrumbs
        items={[
          { label: institution.name, href: `/learn/${institution.slug}` },
          { label: program.name, href: `/learn/${institution.slug}/${program.slug}` },
          { label: semester.name, href: `/learn/${institution.slug}/${program.slug}/${semester.slug}` },
          { label: moduleItem.name },
        ]}
      />
      <section className="mb-7 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <BookOpen size={13} />
              {semester.name}
            </div>
            <h1 className="font-heading text-4xl font-black text-slate-950">{moduleItem.name}</h1>
            <p className="mt-2 text-sm text-slate-500">
              Coche chaque ressource terminée. Ta progression est liée à ton compte.
            </p>
            <ReportIssue moduleItem={moduleItem} />
          </div>
          <div className="md:min-w-[245px]">
              <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs font-bold text-slate-600" role="status">
                <span>Progression du module</span>
                <span>{completedCount}/{total} · {Math.round(progressWidth)} %</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar"
                aria-label="Progression du module" aria-valuenow={Math.round(progressWidth)}>
                <motion.div
                className="h-full rounded-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer les ressources">
        {categories.map(({ id, label }) => {
          const count = available.filter(resource => inCategory(resource, id)).length;
          if (id && !count && selectedCategory !== id) return null;
          return (
            <button
              key={id ?? 'all'}
              type="button"
              onClick={() => setSelectedCategory(id)}
              aria-pressed={selectedCategory === id}
              className={`min-h-11 rounded-full px-4 text-sm font-bold transition ${selectedCategory === id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-500'}`}
            >
              {label} <span className="ml-1 tabular-nums">{count}</span>
            </button>
          );
        })}
        <label className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm font-bold text-slate-700 sm:ml-auto">
          <input type="checkbox" checked={unfinishedOnly} onChange={event => setUnfinishedOnly(event.target.checked)}
            className="h-5 w-5 accent-blue-700" />
          À faire
        </label>
      </div>

      {!visibleResources.length ? (
        <EmptyState
          title={!total ? 'Aucune ressource disponible' : 'Tout est terminé dans cette sélection'}
          description={!total ? 'Les ressources de ce module seront publiées ici.' : 'Tu peux revoir les ressources déjà terminées.'}
          action={total > 0 && (
            <button className="font-bold text-blue-700" onClick={() => {
              setSelectedCategory(null);
              setUnfinishedOnly(false);
            }}>Tout afficher</button>
          )}
        />
      ) : (
        <div className="space-y-3">
          {visibleResources.map((resource) => (
            <ResourceRow
              key={resource.id}
              resource={resource}
              moduleItem={moduleItem}
              scope={{ institution, program, semester }}
              completed={completedIds.has(resource.id)}
              onToggle={toggleDone}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function LearnPage({ resources }) {
  const { institutionSlug, programSlug, semesterSlug, moduleSlug } = useParams();
  const [params] = useSearchParams();
  const profile = !institutionSlug && params.get('view') === 'profile';
  useEffect(() => { if (!institutionSlug) window.scrollTo(0, 0); }, [profile, institutionSlug]);
  const { data, loading, error, refetch } = useAcademicTree();
  const institution = data.institutions.find((item) => item.slug === institutionSlug);
  const programs = sortByOrder(data.programs.filter((program) => program.institutionId === institution?.id));
  const selectedProgram =
    programs.find((program) => program.slug === programSlug) ||
    (!programSlug && programs.length === 1 ? programs[0] : null);
  const programYears = sortByOrder(
    data.programYears.filter((programYear) => programYear.programId === selectedProgram?.id),
  );
  const programYearIds = new Set(programYears.map((programYear) => programYear.id));
  const semesters = sortByOrder(
    data.semesters.filter((semester) => programYearIds.has(semester.programYearId)),
  );
  const semester = semesters.find((item) => item.slug === semesterSlug);
  const modules = sortByOrder(data.modules.filter((moduleItem) => moduleItem.semesterId === semester?.id));
  const moduleItem = modules.find((item) => item.slug === moduleSlug);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f4f6fb]">
        <Header canGoBack={Boolean(institutionSlug)} />
        <main className="mx-auto w-full flex-1 max-w-6xl px-5 py-12">
          <LoadingState />
        </main>
      <LearnFooter />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f4f6fb]">
        <Header canGoBack={Boolean(institutionSlug)} />
        <main className="mx-auto w-full flex-1 max-w-6xl px-5 py-12">
          <ErrorState message={error} onRetry={refetch} />
        </main>
      <LearnFooter />
      </div>
    );
  }

  let content = null;

  if (profile) {
    content = <StudentProfile data={data} />;
  } else if (!institutionSlug) {
    content = <InstitutionsView data={data} resources={resources} />;
  } else if (!institution) {
    content = (
      <EmptyState
        title="Etablissement introuvable"
        description="Cet établissement n'est pas publié ou n'existe pas."
        action={
          <Link to="/learn" className="rounded-full bg-primary px-5 py-2 text-sm font-black text-white">
            Retour aux établissements
          </Link>
        }
      />
    );
  } else if (moduleSlug) {
    content =
      selectedProgram && semester && moduleItem ? (
        <ModuleView key={moduleItem.id}
          institution={institution}
          program={selectedProgram}
          semester={semester}
          moduleItem={moduleItem}
          resources={resources}
        />
      ) : (
        <EmptyState title="Module introuvable" description="Le module demandé n'est pas publié." />
      );
  } else if (semesterSlug) {
    content =
      selectedProgram && semester ? (
        <SemesterView
          institution={institution}
          program={selectedProgram}
          semester={semester}
          modules={modules}
          resources={resources}
        />
      ) : (
        <EmptyState title="Semestre introuvable" description="Le semestre demandé n'est pas publié." />
      );
  } else if (programSlug) {
    content = selectedProgram ? (
      <ProgramOverview
        institution={institution}
        program={selectedProgram}
        programYears={programYears}
        semesters={semesters}
        modules={data.modules}
      />
    ) : (
      <EmptyState title="Filière introuvable" description="La filière demandée n'est pas publiée." />
    );
  } else {
    const singleProgram = programs.length === 1 ? programs[0] : null;
    const singleProgramYears = sortByOrder(
      data.programYears.filter((programYear) => programYear.programId === singleProgram?.id),
    );
    const singleProgramYearIds = new Set(singleProgramYears.map((programYear) => programYear.id));
    const singleProgramSemesters = sortByOrder(
      data.semesters.filter((semesterItem) => singleProgramYearIds.has(semesterItem.programYearId)),
    );

    content = (
      <InstitutionView
        institution={institution}
        programs={programs}
        programYears={singleProgramYears}
        semesters={singleProgramSemesters}
        modules={data.modules}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f6fb]">
      <Header canGoBack={Boolean(institutionSlug)} />
      <main className="mx-auto w-full flex-1 max-w-6xl px-5 py-8">
        <StudentSpace>{content}</StudentSpace>
      </main>
      <LearnFooter />
    </div>
  );
}
