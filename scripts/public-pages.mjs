import { readFileSync, writeFileSync } from 'node:fs';
import { base, pages, schema } from '../src/pageMetadata.js';

const template = readFileSync('dist/index.html', 'utf8');
const save = (name, text) => writeFileSync('dist/'+name, text);
for (const [path, [title, desc, lang]] of Object.entries(pages)) {
  const url = base+path;
  const extra = [
    '<link rel="canonical" href="'+url+'" />',
    '<meta name="robots" content="index,follow" />',
    '<meta property="og:url" content="'+url+'" />',
    '<meta property="og:image" content="'+base+'/shyrmex.png" />',
    '<meta name="twitter:card" content="summary" />',
    path==='/' ? '<script id="website-data" type="application/ld+json">'+schema+'</script>' : '',
  ].join('\n    ');
  const html = template.replace('lang="en"', 'lang="'+lang+'"')
    .replace(/<title>.*?<\/title>/, '<title>'+title+'</title>')
    .replace(/(name="description" content=")[^"]+/, '$1'+desc)
    .replace(/(property="og:description" content=")[^"]+/, '$1'+desc)
    .replace(/(property="og:title" content=")[^"]+/, '$1'+title)
    .replace('</head>', extra+'\n  </head>');
  save(path === '/' ? 'index.html' : path.slice(1)+'.html', html);
}
save('app.html', template.replace('</head>', '<meta name="robots" content="noindex" /></head>'));
save('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /__clerk/\nSitemap: '+base+'/sitemap.xml\n');
save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  Object.keys(pages).map(path=>'  <url><loc>'+base+path+'</loc></url>').join('\n')+'\n</urlset>\n');
