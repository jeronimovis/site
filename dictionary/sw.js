/* Page files: newest from the network, saved copy when offline. Dictionary data: saved copy first.
   Word lists, tests and games (vocab/) count as page files.
   If the files in data/ or es/ ever change, raise the number in DATA or ES here and in index.html. */
const SHELL='headword-shell-1',DATA='headword-data-1',ES='headword-es-1';
const FILES=['./','learn.js','learn.css','vocab/grammar.tsv','manifest.webmanifest','icon-192.png','icon-512.png','LICENCES.txt','fonts/oldstandard.woff2','fonts/oldstandard-bold.woff2','fonts/oldstandard-italic.woff2','fonts/garamond.woff2','fonts/garamond-italic.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('headword-')&&n!==SHELL&&n!==DATA&&n!==ES).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.includes('/data/')){
    e.respondWith(caches.open(DATA).then(async c=>{const h=await c.match(e.request.url);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request.url,r.clone());return r}));
  }else if(u.pathname.includes('/es/')){ // optional Spanish part: the page downloads it into its own store
    e.respondWith(caches.open(ES).then(c=>c.match(e.request.url)).then(h=>h||fetch(e.request)));
  }else{
    e.respondWith(caches.open(SHELL).then(async c=>{try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}catch(x){return await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?c.match('./'):Response.error())}}));
  }
});
