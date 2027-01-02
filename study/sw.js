// 인터넷이 되면 최신 파일을, 안 되면 저장해 둔 파일을 쓴다
const C='study-en-6',F=['./','index.html','style.css','words.js','grammar.js','podcast.js','talk.js','quiz2.js','app.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('study-en-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 저장한 팟캐스트는 저장본에서 재생한다. 오디오는 일부분(Range)만 요청하므로 잘라서 돌려준다
const part=async q=>{const h=await(await caches.open('study-audio')).match(q.url);if(!h)return fetch(q);const m=/bytes=(\d+)-(\d*)/.exec(q.headers.get('range')||'');if(!m)return h;const b=await h.arrayBuffer(),n=b.byteLength,s=+m[1],e=Math.min(m[2]?+m[2]:n-1,n-1);if(s>=n)return new Response('',{status:416,headers:{'Content-Range':`bytes */${n}`}});return new Response(b.slice(s,e+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${s}-${e}/${n}`,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}})};
self.addEventListener('fetch',e=>{if(/\.mp3$/.test(new URL(e.request.url).pathname)&&e.request.url.startsWith(self.registration.scope)){e.respondWith(part(e.request));return}if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
