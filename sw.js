// 인터넷이 없을 때도 열리게 하는 파일. 화면은 새 것을 먼저 받고, 안 될 때만 저장본을 씀
const C='bookshelf-5bf42109', PRE=["/", "/index.html", "/list.html", "/calendar.html", "/stats.html", "/board.html", "/sync.html", "/assets/style.css?v=5bf42109", "/assets/app.js?v=5bf42109", "/assets/home.js?v=5bf42109", "/assets/list.js?v=5bf42109", "/assets/pages.js?v=5bf42109"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bookshelf-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')) return;
  const hit=()=>caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'});
  // 친구 링크(?d=)처럼 뒤에 값이 붙은 주소는 저장하지 않음
  const net=()=>fetch(e.request).then(r=>{ if(r.ok&&(!u.search||u.pathname.startsWith('/assets/'))){ const k=r.clone(); caches.open(C).then(c=>c.put(e.request,k)); } return r; });
  e.respondWith(u.pathname.startsWith('/assets/')?hit().then(r=>r||net()):net().catch(()=>hit().then(r=>r||caches.match('/index.html'))));
});
