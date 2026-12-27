import { Link } from 'react-router-dom';
import { ArrowRight, Settings, ShieldCheck } from 'lucide-react';
import { useClerk } from '@clerk/clerk-react';

export default function SettingsPage() {
  const { openUserProfile } = useClerk();
  return (
    <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 text-slate-950">
      <h2 className="flex items-center gap-3 text-2xl font-black"><Settings size={23} /> Paramètres</h2>
      <button onClick={() => openUserProfile()} className="flex w-full items-center gap-3 rounded-2xl bg-slate-50 p-4 text-left font-bold hover:bg-blue-50">
        <ShieldCheck size={20} /> Compte et sécurité <ArrowRight size={17} className="ml-auto" />
      </button>
      <Link to="/learn?view=profile" className="flex items-center justify-between rounded-2xl bg-blue-50 p-4 font-bold text-blue-800">
        Parcours et affichage de Learn <ArrowRight size={17} />
      </Link>
      <p className="text-sm leading-6 text-slate-600">Le chronomètre et la sauvegarde des réponses sont gérés automatiquement pendant chaque concours.</p>
    </section>
  );
}
