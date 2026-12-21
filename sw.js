// Aplicativo: guarda o que já foi aberto para funcionar sem internet.
// Páginas e códigos vêm sempre da internet quando há conexão. Se trocar imagens ou dados do mapa, aumente VERSAO.
const nova=/(\/|\.html|\.js|\.webmanifest|blocos\.json)$/;
const VERSAO='mapa-1',BASE=['./','index.html','app.js','motor.js','rotas.js','idiomas.js','muxer.js','instalar.js','manifest.webmanifest','icone-192.png','mapa.json','blocos.json','cidades.csv','lugares.csv','estradas.json','estados.json','satelite.jpg'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(VERSAO);await Promise.all(BASE.map(u=>c.add(new Request(u,nova.test(u)?{cache:'no-cache'}:{})).catch(()=>{})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!=VERSAO&&k.startsWith('mapa-'))await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET')return;const u=new URL(r.url),fonte=/^fonts\.(googleapis|gstatic)\.com$/.test(u.host);if(u.origin!=location.origin&&!fonte)return;
 const g=r.headers.get('range');if(g)return e.respondWith(pedaco(r,u,g));if(u.pathname.endsWith('.bin'))return;
 e.respondWith(!fonte&&nova.test(u.pathname)?rede(r):guardado(r))});
async function rede(r){const c=await caches.open(VERSAO),k=r.url.split('?')[0];try{const n=await fetch(r.url,{cache:'no-cache',credentials:'same-origin'});if(n.ok&&!n.redirected)c.put(k,n.clone()).catch(()=>{});return n}catch(x){const a=await c.match(k)||(r.mode=='navigate'&&await c.match('index.html'));if(a)return a;throw x}}
async function guardado(r){const c=await caches.open(VERSAO),a=await c.match(r);if(a)return a;const n=await fetch(r);if(n.ok)c.put(r,n.clone()).catch(()=>{});return n}
// pedaços do mapa em alta: cada um é guardado com o próprio endereço
async function pedaco(r,u,g){const c=await caches.open(VERSAO),k=u.pathname+'?'+g.replace('bytes=',''),a=await c.match(k),parte=b=>new Response(b,{status:206,headers:{'Content-Type':'application/octet-stream'}});if(a)return parte(await a.arrayBuffer());const n=await fetch(r);if(n.status!=206)return n;const b=await n.arrayBuffer();c.put(k,new Response(b)).catch(()=>{});return parte(b)}
