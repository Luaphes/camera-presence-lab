import {readFileSync,writeFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const code=['presence.mjs','example.mjs','review.mjs'].map(name=>read(name).replace(/^import .*;$/gm,'')
  .replace(/^export /gm,'')).join('\n');
writeFileSync(new URL('index.html',import.meta.url),read('page.html.in').replace('/* INLINE */',()=>code));
