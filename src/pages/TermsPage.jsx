import { termsSections } from '../data/legal';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';

const lastUpdated = '03/12/2026';
const contactUrl = 'https://www.instagram.com/med_shazaxx/';



export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#f0f1fa] px-5 py-10 text-black">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 shadow-sm hover:text-primary"
        >
          <ArrowLeft size={16} />
          Retour
        </Link>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-7 shadow-sm md:p-10">
          <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileText size={28} />
          </div>
          <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-primary">Conditions</p>
          <h1 className="font-heading text-4xl font-black tracking-tight md:text-5xl">Conditions d'utilisation</h1>
          <p className="mt-5 max-w-2xl text-base font-medium leading-7 text-slate-600">
            Ces conditions definissent les regles applicables a l'acces et a l'utilisation de Shazaxx.
          </p>
          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-600">
            Derniere mise a jour: {lastUpdated}
          </div>

          <div className="mt-10 grid gap-5">
            {termsSections.map((section) => (
              <article key={section.title} className="rounded-3xl border border-slate-200 bg-slate-50/70 p-5">
                <h2 className="font-heading text-xl font-black">{section.title}</h2>
                <ul className="mt-4 space-y-3 text-sm font-medium leading-6 text-slate-600">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 rounded-3xl border border-primary/15 bg-primary/5 p-5 text-sm font-medium leading-6 text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/privacy" className="font-black text-primary hover:text-primary/80">
              Voir la Politique de confidentialite
            </Link>
            <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="font-black text-primary hover:text-primary/80">
              Contacter med_shazaxx
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
