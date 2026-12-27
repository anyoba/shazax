export const base = 'https://shazax.vercel.app';
export const pages = {
  '/': ['Shyrmex | University courses, TDs and exams in Morocco', 'Find Moroccan university courses, TDs, solutions and past exams by institution, semester and module on Shyrmex.', 'en'],
  '/privacy': ['Politique de confidentialité | Shyrmex', 'Comment Shyrmex traite les données des étudiants et comment gérer vos préférences de confidentialité.', 'fr'],
  '/terms': ["Conditions d’utilisation | Shyrmex", "Consultez les règles d’utilisation de Shyrmex et les conditions d’accès aux ressources pédagogiques.", 'fr'],
};
export const schema = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'WebSite',
  name: 'Shyrmex', url: base + '/', inLanguage: ['fr', 'en'],
});

export function updatePageMetadata(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const page = Object.hasOwn(pages, path) ? pages[path] : null;
  const label = {admin:'Admin', learn:'Learn', concours:'Concours', auth:'Sign in'}[path.split('/')[1]];
  const [title, description, language] = page || [label ? label+' | Shyrmex' : 'Shyrmex', '', 'fr'];
  document.title = title;
  document.documentElement.lang = language;
  function set(tag, key, value, attribute, content) {
    let el = document.head.querySelector(tag+'['+key+'="'+value+'"]');
    if (!content) { el?.remove(); return; }
    if (!el) {
      el = document.createElement(tag);
      el.setAttribute(key,value);
      document.head.appendChild(el);
    }
    el.setAttribute(attribute,content);
  }
  set('meta','name','description','content',description);
  set('meta','name','robots','content',page ? 'index,follow' : 'noindex');
  set('link','rel','canonical','href',page && base+path);
  for (const [field,value] of Object.entries({title,description,url:page && base+path})) {
    set('meta','property','og:'+field,'content',value);
  }
  let data = document.getElementById('website-data');
  if (path !== '/') data?.remove();
  else if (!data) {
    data = document.createElement('script');
    data.type = 'application/ld+json';
    data.id = 'website-data';
    data.textContent = schema;
    document.head.appendChild(data);
  }
}
