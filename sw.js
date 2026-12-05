/* SCQR offline: caches the app and its libraries so the site opens with no internet.
   Supabase/API calls are never touched here. Bump V to force an update of the cache. */
const V='scqr-offline-v2';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const LIBS=[
 'https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
 'https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js'
];
const HOSTS=['cdnjs.cloudflare.com','cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com','tessdata.projectnaptha.com'];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(V);
    await Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})));
    await Promise.all(LIBS.map(u=>fetch(u,{mode:'cors'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==V)await caches.delete(k);
    await self.clients.claim();
  })());
});
async function nav(req){
  const c=await caches.open(V);
  const net=fetch(req).then(r=>{if(r&&r.ok)c.put('index.html',r.clone());return r});
  try{
    return await Promise.race([net,new Promise((_,no)=>setTimeout(no,2500))]);
  }catch(_){
    net.catch(()=>{});
    return (await c.match('index.html'))||(await c.match('./'))||Response.error();
  }
}
async function swr(req){
  const c=await caches.open(V),hit=await c.match(req);
  const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>null);
  return hit||(await net)||Response.error();
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin===location.origin){
    if(u.pathname.startsWith('/.netlify/'))return;
    e.respondWith(req.mode==='navigate'?nav(req):swr(req));
  }else if(HOSTS.includes(u.hostname)){
    e.respondWith(swr(req));
  }
});
