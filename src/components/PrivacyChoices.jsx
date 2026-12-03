import { Link } from 'react-router-dom';
import { setAnalyticsChoice, useAnalyticsChoice } from '../privacyConsent';

export default function PrivacyChoices({ settings = false }) {
  const choice = useAnalyticsChoice();
  if (choice && !settings) return null;
  return (
    <aside aria-label="Choix de confidentialité" className={settings ? 'mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-slate-900' : 'fixed bottom-4 left-4 right-4 z-[90] mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl'}>
      <p className="text-sm leading-6">Les statistiques facultatives nous aident à améliorer Shazaxx. Votre choix ne change pas l’accès gratuit au site. <Link className="underline" to="/privacy">Confidentialité</Link></p>
      {settings && <p className="mt-2 text-sm">Statistiques : {choice === 'accepted' ? 'acceptées' : 'désactivées'}.</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => setAnalyticsChoice('rejected')} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold">Refuser</button>
        <button type="button" onClick={() => setAnalyticsChoice('accepted')} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold">Accepter</button>
      </div>
    </aside>
  );
}
