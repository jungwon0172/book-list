// ===== 책장 :: 공통 로직 (기록은 이 브라우저에만 저장) =====
// 저장 이름(bookshelf.*)과 책 형식은 바꾸지 마세요. 바꾸면 이용자의 기존 기록이 사라집니다.
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));

const STATUS = {
  reading: { label:'읽는 중', class:'reading' },
  done:    { label:'완료', class:'done' },
  want:    { label:'읽고 싶음', class:'want' },
  stopped: { label:'그만 읽음', class:'stopped' },
};
const GENRES = ['소설','에세이·시','인문·역사','사회·경제','과학·기술','자기계발','예술·취미','만화','어린이·청소년','기타'];
const STOP_REASONS = ['지금 내 관심사가 아니에요','너무 어려워요','생각보다 재미가 없어요','시간이 부족해요','다음에 다시 읽을래요'];

const K = { settings:'bookshelf.settings', books:'bookshelf.books', friends:'bookshelf.friends', myid:'bookshelf.myid',
  theme:'bookshelf.theme', log:'bookshelf.log', deleted:'bookshelf.deleted', timer:'bookshelf.timer', backup:'bookshelf.backupAt' };

// 예시 책장은 이 탭의 임시 공간(sessionStorage)만 쓰므로 진짜 기록과 섞이지 않음
const DEMO = (()=>{ try{ return sessionStorage.getItem('bookshelf.demo')==='1'; }catch(e){ return false; } })();
const DB = (()=>{ try{ return DEMO ? sessionStorage : localStorage; }catch(e){ return null; } })();
function getRaw(k){ try{ return DB.getItem(k); }catch(e){ return null; } }
function getJSON(k, fallback){ try{ const v = JSON.parse(getRaw(k)); return v==null ? fallback : v; }catch(e){ return fallback; } }
function put(k, v){ try{ DB.setItem(k, typeof v==='string' ? v : JSON.stringify(v)); return true; }catch(e){ return false; } }

// ----- 날짜 -----
const pad2 = n => String(n).padStart(2,'0');
const ymd = (y,m,d) => y+'-'+pad2(m+1)+'-'+pad2(d);
function dstr(d){ return ymd(d.getFullYear(), d.getMonth(), d.getDate()); }
const todayStr = () => dstr(new Date());
function addDays(s, n){ const [y,m,d]=s.split('-').map(Number); return dstr(new Date(y, m-1, d+n)); }
function diffDays(a, b){ const f=s=>{ const [y,m,d]=s.split('-').map(Number); return Date.UTC(y,m-1,d)/864e5; }; return Math.round(f(b)-f(a)); }
const isDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const THIS_YEAR = () => new Date().getFullYear();

// ----- 외부에서 온 값(친구 링크, 동기화 코드, 백업 파일)은 반드시 아래 정리 함수를 거침 -----
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const str = (v, n) => typeof v==='string' ? v.slice(0, n) : '';
const eul = w => { const c=String(w).trim().slice(-1).charCodeAt(0)-0xAC00; return c>=0&&c<11172 ? (c%28?'을':'를') : '을(를)'; };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const cleanId = v => String(v==null?'':v).replace(/[^\w.\-]/g,'').slice(0,60);
function normBook(b){
  if(!b || typeof b!=='object') return null;
  const title = str(b.title, 200).trim(); if(!title) return null;
  const o = { id: cleanId(b.id) || newId(), title, author: str(b.author,120), status: Object.hasOwn(STATUS, b.status) ? b.status : 'want',
    startDate: isDate(b.startDate)?b.startDate:'', endDate: isDate(b.endDate)?b.endDate:(isDate(b.date)?b.date:''),
    rating: int(b.rating,0,5), review: str(b.review,2000), updatedAt: int(b.updatedAt,0,9e15) };
  if(b.pages) o.pages = int(b.pages,0,20000);
  if(b.page) o.page = int(b.page,0,o.pages||20000);
  if(GENRES.includes(b.genre)) o.genre = b.genre;
  if(Array.isArray(b.tags)) o.tags = b.tags.map(t=>str(t,20).trim()).filter(Boolean).slice(0,10);
  if(isDate(b.due)) o.due = b.due;
  if(Array.isArray(b.quotes)) o.quotes = b.quotes.filter(q=>q && str(q.t,1000).trim()).map(q=>({ t:str(q.t,1000).trim(), p:int(q.p,0,20000)||'' })).slice(0,100);
  ['q1','q2','q3'].forEach(q=>{ if(str(b[q],1000)) o[q]=str(b[q],1000); });
  if(str(b.stopReason,200)) o.stopReason = str(b.stopReason,200);
  if(b.doneYear) o.doneYear = int(b.doneYear,1900,2200);
  // 날짜 없이 완료한 책: 처음 기록한 해의 책장에만 꽂음 (예전에는 매년 다시 세어졌음)
  if(o.status==='done' && !o.endDate && !o.doneYear) o.doneYear = o.updatedAt ? new Date(o.updatedAt).getFullYear() : THIS_YEAR();
  return o;
}
function normFriend(f){
  if(!f || typeof f!=='object' || !f.id) return null;
  return { id: cleanId(f.id)||newId(), n: str(f.n,14)||'친구', g: int(f.g,1,9999), c: int(f.c,0,9999), t: int(f.t,0,9e15) };
}
function normLog(l){
  const o={}; if(!l || typeof l!=='object') return o;
  Object.keys(l).forEach(d=>{ if(isDate(d) && l[d]) o[d]={ r:l[d].r?1:0, m:int(l[d].m,0,1440), t:int(l[d].t,0,9e15) }; });
  return o;
}
function normDeleted(x){ const o={}; if(x && typeof x==='object') Object.keys(x).forEach(k=>{ const id=cleanId(k); if(id) o[id]=int(x[k],0,9e15); }); return o; }
function normSettings(s){
  s = s && typeof s==='object' ? s : {};
  const goals={}; if(s.goals && typeof s.goals==='object') Object.keys(s.goals).forEach(y=>{ if(/^\d{4}$/.test(y)) goals[y]=int(s.goals[y],1,9999); });
  const o = { nickname: str(s.nickname,14), yearGoal: s.yearGoal ? int(s.yearGoal,1,9999) : (getRaw(K.books) ? 50 : 12), goals };
  if(s.look && typeof s.look==='object') o.look = { wood: str(s.look.wood,10), deco: str(s.look.deco,10) };
  return o;
}

// ----- 상태 -----
let state = { filter:'all', genre:'', tag:'', q:'', sort:'recent', viewYear: THIS_YEAR() };
function loadAll(){
  state.settings = normSettings(getJSON(K.settings, {}));
  const raw = getJSON(K.books, []);
  state.books = (Array.isArray(raw)?raw:[]).map(normBook).filter(Boolean);
  state.log = normLog(getJSON(K.log, {}));
  state.deleted = normDeleted(getJSON(K.deleted, {}));
  // 해마다 목표를 따로 보관: 예전 버전의 목표 하나를 기록이 있는 해에 나눠 적어 둠
  const g = state.settings.goals; const had = !!getRaw(K.settings);
  if(had && !Object.keys(g).length){
    const last = state.books.reduce((m,b)=> Math.max(m, bookYear(b)||0, b.updatedAt?new Date(b.updatedAt).getFullYear():0), 0);
    g[last && last<THIS_YEAR() ? last : THIS_YEAR()] = state.settings.yearGoal;
    put(K.settings, state.settings);
  }
  let id = cleanId(getRaw(K.myid)); if(!id){ id='u'+newId(); put(K.myid, id); }
  state.myId = id;
}
function bookYear(b){ return b.status!=='done' ? 0 : b.endDate ? +b.endDate.slice(0,4) : (b.doneYear||0); }
const doneIn = y => state.books.filter(b=> bookYear(b)===y).sort((a,b)=> (a.endDate||'')<(b.endDate||'')?-1:1);
function goalFor(y){
  const g = state.settings.goals; if(g[y]) return g[y];
  const prev = Object.keys(g).map(Number).filter(n=>n<y).sort((a,b)=>b-a)[0];
  return prev ? g[prev] : state.settings.yearGoal;
}
const FAIL = '저장하지 못했어요. 브라우저 저장 공간이 가득 찼거나 시크릿 모드일 수 있어요';
function commitBooks(next){ if(!put(K.books, next)){ toast(FAIL); return false; } state.books = next; return true; }
function commitSettings(patch){ const n = normSettings({ ...state.settings, ...patch }); if(!put(K.settings, n)){ toast(FAIL); return false; } state.settings = n; return true; }
function setGoal(y, v){
  const goals = { ...state.settings.goals };
  // 다른 해의 목표가 함께 바뀌지 않도록 기록이 있는 해의 목표를 먼저 고정
  state.books.forEach(b=>{ const by=bookYear(b); if(by && !goals[by]) goals[by]=goalFor(by); });
  goals[y]=v; const patch={ goals }; if(y===THIS_YEAR()) patch.yearGoal=v;
  return commitSettings(patch);
}
function setLog(d, patch){ const cur = state.log[d]||{r:0,m:0}; const n={ ...state.log, [d]:{ ...cur, ...patch, t:Date.now() } }; if(!put(K.log,n)){ toast(FAIL); return false; } state.log=n; return true; }
function saveBook(b){ const nb = normBook({ ...b, updatedAt: Date.now() }); if(!nb) return false;
  const i = state.books.findIndex(x=>x.id===nb.id);
  return commitBooks(i<0 ? [...state.books, nb] : state.books.map(x=> x.id===nb.id?nb:x)); }
function removeBook(id){
  const b = state.books.find(x=>x.id===id); if(!b) return;
  const del = { ...state.deleted, [id]: Date.now() };
  if(!commitBooks(state.books.filter(x=>x.id!==id))) return;
  if(put(K.deleted, del)) state.deleted = del;
  renderAll();
  toast(`「${b.title}」${eul(b.title)} 지웠어요`, { label:'되돌리기', fn(){ const d={...state.deleted}; delete d[id]; if(put(K.deleted,d)) state.deleted=d; commitBooks([...state.books, { ...b, updatedAt: Date.now() }]); renderAll(); } });
}

// ----- 알림 -----
function toast(msg, action){
  let t = $('#toast');
  if(!t){ t=document.createElement('div'); t.id='toast'; t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t); }
  t.textContent = msg;
  if(action){ const b=document.createElement('button'); b.type='button'; b.textContent=action.label; b.onclick=()=>{ t.classList.remove('show'); action.fn(); }; t.appendChild(b); }
  t.classList.add('show'); clearTimeout(toast.h);
  toast.h = setTimeout(()=> t.classList.remove('show'), action?6500:2800);
}
async function copyText(text, input){
  try{ await navigator.clipboard.writeText(text); return true; }catch(e){}
  try{ input.select(); return document.execCommand('copy'); }catch(e){ return false; }
}

// ----- 밝기: 고른 적이 없으면 기기 설정을 따름 -----
function initTheme(){
  const btn = $('#themeToggle'); if(!btn) return;
  const cur = () => document.documentElement.getAttribute('data-theme')==='light' ? 'light' : 'dark';
  const paint = () => { btn.textContent = cur()==='light' ? '🌙' : '☀️'; btn.setAttribute('aria-label', cur()==='light'?'어두운 화면으로 바꾸기':'밝은 화면으로 바꾸기'); btn.title=btn.getAttribute('aria-label'); };
  paint();
  btn.onclick = ()=>{ const n = cur()==='light'?'dark':'light'; document.documentElement.setAttribute('data-theme', n); try{ localStorage.setItem(K.theme, n); }catch(e){} paint(); };
}

// ----- 쿠키 선택: 동의하기 전과 거부한 경우에는 맞춤형 광고를 요청하지 않음 -----
function initConsent(force){
  let v=null; try{ v=localStorage.getItem('bookshelf.cookieConsent'); }catch(e){}
  if(v!==null && !force) return;
  $('.cookie-banner')?.remove();
  const el=document.createElement('div'); el.className='cookie-banner'; el.setAttribute('role','region'); el.setAttribute('aria-label','쿠키 선택');
  el.innerHTML = `<p>광고 쿠키를 써도 될까요? 거부해도 모든 기능을 똑같이 쓸 수 있고, 맞춤형이 아닌 광고만 요청해요. <a href="/privacy.html#cookie">자세히</a></p>
    <div class="actions"><button class="btn ghost small" data-c="0">거부</button><button class="btn small" data-c="1">동의</button></div>`;
  document.body.appendChild(el);
  $$('[data-c]',el).forEach(b=> b.onclick=()=>{ try{ localStorage.setItem('bookshelf.cookieConsent', b.dataset.c); }catch(e){} 
    (window.adsbygoogle=window.adsbygoogle||[]).requestNonPersonalizedAds = b.dataset.c==='1'?0:1; el.remove(); if(force) toast('선택을 저장했어요'); });
}

// ----- 예시 책장 -----
function demoData(){
  const y=THIS_YEAR(), t=todayStr(); const B=[]; const add=(title,author,genre,pages,s,e,rating,review,extra={})=> B.push({ id:'demo'+B.length, title, author, genre, pages, status:'done', startDate:s, endDate:e, rating, review, updatedAt:Date.now()-B.length*1000, ...extra });
  const end = n => addDays(t, -n);
  const L=[['바닷가 우체국','소설',212,5],['느린 아침의 기술','에세이·시',184,4],['숫자로 읽는 도시','사회·경제',328,3],['별을 세는 법','과학·기술',276,5],['골목의 역사','인문·역사',344,4],['하루 한 줄','자기계발',160,2],['고양이와 사는 집','만화',148,5],['겨울 식탁','예술·취미',196,3],['긴 편지','소설',420,4],['작은 가게의 하루','에세이·시',208,0],['우리 동네 나무','과학·기술',232,4]];
  L.forEach((r,i)=> add(r[0],'예시 저자',r[1],r[2],end(26*i+16),end(26*i+4),r[3], i%2?'':'예시로 적어 둔 한줄평이에요.'));
  add('작년에 읽은 책','예시 저자','소설',250,(y-1)+t.slice(4),(y-1)+t.slice(4),5,'1년 전 오늘 다 읽은 책이에요.');
  B.push({ id:'demoR', title:'천천히 걷는 사람', author:'예시 저자', genre:'에세이·시', pages:320, page:140, status:'reading', startDate:end(6), endDate:'', rating:0, review:'', due:addDays(t,9), quotes:[{t:'예시로 적어 둔 문장이에요.',p:52}], updatedAt:Date.now() });
  B.push({ id:'demoW', title:'여름의 끝', author:'예시 저자', genre:'소설', pages:190, status:'want', startDate:'', endDate:'', rating:0, review:'', updatedAt:1 });
  B.push({ id:'demoW2', title:'생각의 지도 그리기', author:'예시 저자', genre:'인문·역사', pages:410, status:'want', startDate:'', endDate:'', rating:0, review:'', updatedAt:1 });
  const log={}; [1,2,3,5,6,8,9,12].forEach(n=> log[end(n)]={ r:1, m:10+n*3, t:1 });
  return { books:B, log, settings:{ nickname:'예시', yearGoal:12, goals:{ [y-1]:10, [y]:12 } } };
}
function startDemo(){ const d=demoData(); try{ sessionStorage.setItem('bookshelf.demo','1'); sessionStorage.setItem(K.books,JSON.stringify(d.books)); sessionStorage.setItem(K.log,JSON.stringify(d.log)); sessionStorage.setItem(K.settings,JSON.stringify(d.settings)); location.href='/index.html'; }catch(e){ toast('이 브라우저에서는 예시를 열 수 없어요'); } }
function endDemo(){ try{ Object.keys(sessionStorage).filter(k=>k.startsWith('bookshelf.')).forEach(k=>sessionStorage.removeItem(k)); }catch(e){} location.href='/index.html'; }
function initDemoBar(){
  if(!DEMO) return;
  const el=document.createElement('div'); el.className='demo-bar'; el.innerHTML='<span>예시 책장이에요. 여기서 바꾼 내용은 저장되지 않아요.</span><button class="btn small" type="button">내 책장으로 돌아가기</button>';
  $('button',el).onclick=endDemo; document.body.prepend(el);
}

// ----- 창(dialog) -----
function openDialog(html, onOpen){
  const d=document.createElement('dialog'); d.className='sheet'; d.innerHTML=html; document.body.appendChild(d);
  d.addEventListener('close', ()=> d.remove()); d.addEventListener('click', e=>{ if(e.target===d) d.close(); });
  $$('[data-close]',d).forEach(b=> b.onclick=()=>d.close());
  onOpen && onOpen(d); d.showModal(); return d;
}
const starPick = (id, v) => `<div class="star-pick" id="${id}" role="radiogroup" aria-label="평점">${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${v===n}" aria-label="별 ${n}개" data-n="${n}" class="${v>=n?'on':''}">★</button>`).join('')}</div>`;
function bindStars(el, v, fn){ $$('button',el).forEach(b=> b.onclick=()=>{ v = v===+b.dataset.n ? 0 : +b.dataset.n; $$('button',el).forEach(x=>{ x.classList.toggle('on', +x.dataset.n<=v); x.setAttribute('aria-checked', +x.dataset.n===v); }); fn(v); }); }

// ----- 다 읽었어요: 한 번 누르면 바로 완료, 소감은 원할 때만 -----
function finishBook(id){
  const b=state.books.find(x=>x.id===id); if(!b) return;
  const before = doneIn(THIS_YEAR()).length, goal = goalFor(THIS_YEAR());
  if(!saveBook({ ...b, status:'done', endDate: todayStr(), startDate: b.startDate && b.startDate<=todayStr() ? b.startDate : '', page: b.pages||b.page })) return;
  if(!state.log[todayStr()]?.r) setLog(todayStr(), { r:1 });
  try{ sessionStorage.setItem('bookshelf.just', id); }catch(e){}
  renderAll();
  const reached = before<goal && before+1>=goal;
  let rating=b.rating||0;
  openDialog(`<h2>${reached?'🎉 올해 목표를 이뤘어요!':'다 읽었어요!'}</h2><p class="muted">「${esc(b.title)}」${eul(b.title)} 올해 ${before+1}번째 책으로 꽂았어요. 아래는 쓰고 싶은 것만 적으세요.</p>
    ${starPick('fin-stars', rating)}
    <label class="field">가장 기억에 남는 점은?<textarea id="fin1" rows="2">${esc(b.q1)}</textarea></label>
    <label class="field">읽고 나서 바뀐 생각이 있나요?<textarea id="fin2" rows="2">${esc(b.q2)}</textarea></label>
    <label class="field">누구에게 권하고 싶나요?<textarea id="fin3" rows="2">${esc(b.q3)}</textarea></label>
    <label class="field">한 문장으로 줄이면?<textarea id="fin4" rows="2" placeholder="위 답에서 한 문장만 골라도 충분해요">${esc(b.review)}</textarea></label>
    <div class="form-actions"><button class="btn ghost" data-close>나중에 쓸게요</button><button class="btn" id="fin-save">소감 저장</button></div>`, d=>{
      bindStars($('#fin-stars',d), rating, v=> rating=v);
      $('#fin-save',d).onclick=()=>{ const cur=state.books.find(x=>x.id===id); if(!cur) return d.close();
        if(saveBook({ ...cur, rating, q1:$('#fin1',d).value.trim(), q2:$('#fin2',d).value.trim(), q3:$('#fin3',d).value.trim(), review:$('#fin4',d).value.trim() })){ d.close(); renderAll(); toast('소감을 저장했어요'); } };
      if(reached) confetti(d);
    });
}
function confetti(host){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c=document.createElement('div'); c.className='confetti'; c.setAttribute('aria-hidden','true');
  c.innerHTML=Array.from({length:36},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${(i%9)*.09}s;background:var(--sp${i%4+1})"></i>`).join('');
  host.appendChild(c); setTimeout(()=>c.remove(), 3500);
}

// ----- 동기화·백업 (서버 없음) -----
function b64encode(obj){ return btoa(encodeURIComponent(JSON.stringify(obj)).replace(/%([0-9A-F]{2})/g, (m,p)=> String.fromCharCode('0x'+p))); }
function b64decode(s){ s=String(s).trim().replace(/ /g,'+').replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/'); return JSON.parse(decodeURIComponent(Array.from(atob(s)).map(c=>'%'+('00'+c.charCodeAt(0).toString(16)).slice(-2)).join(''))); }
const exportData = () => ({ v:2, settings: state.settings, books: state.books, log: state.log, deleted: state.deleted, exportedAt: Date.now() });
function importData(data){
  if(!data || !Array.isArray(data.books)){ toast('책장에서 만든 코드나 파일이 아니에요'); return false; }
  const inDel=normDeleted(data.deleted), del={ ...state.deleted };
  Object.keys(inDel).forEach(id=> del[id]=Math.max(del[id]||0, inDel[id]));
  const map=new Map(state.books.map(b=>[b.id,b])); let added=0, skipped=0;
  data.books.map(normBook).filter(Boolean).forEach(b=>{
    const cur=map.get(b.id); if(!cur && del[b.id]>=b.updatedAt){ skipped++; return; }
    if(!cur) added++; if(!cur || b.updatedAt>cur.updatedAt) map.set(b.id,b); });
  const next=[...map.values()].filter(b=> !(del[b.id] && del[b.id]>=b.updatedAt));
  if(!commitBooks(next)) return false;
  if(put(K.deleted,del)) state.deleted=del;
  const lg=normLog(data.log), nl={ ...state.log };
  Object.keys(lg).forEach(d=>{ const a=nl[d], b=lg[d]; nl[d]= a ? { r:(b.t>a.t?b:a).r, m:Math.max(a.m,b.m), t:Math.max(a.t,b.t) } : b; });
  if(put(K.log,nl)) state.log=nl;
  if(data.settings){ const s=normSettings(data.settings);
    if(confirm(`목표 권수(${s.yearGoal}권)와 닉네임(${s.nickname||'미설정'})도 가져온 내용으로 바꿀까요?\n취소하면 책과 읽은 날만 합쳐져요.`)) commitSettings({ ...s, goals:{ ...state.settings.goals, ...s.goals } }); }
  toast(`가져왔어요. 새 책 ${added}권`+(skipped?`, 전에 지운 책 ${skipped}권은 제외`:'')); return true;
}
const markBackup = () => { put(K.backup, String(Date.now())); };
function backupDue(){ if(DEMO || state.books.length<3) return false; const t=+getRaw(K.backup)||0; let s=0; try{ s=+localStorage.getItem('bookshelf.backupSnooze')||0; }catch(e){} return Date.now()-t>30*864e5 && Date.now()-s>7*864e5; }
function downloadBackup(){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(exportData())],{type:'application/json'}));
  a.download='책장-백업-'+todayStr()+'.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); markBackup(); toast('백업 파일을 만들었어요. 다운로드 폴더를 확인하세요');
}

const RENDER=[]; function renderAll(){ RENDER.forEach(f=>f()); }
loadAll();
window.addEventListener('storage', e=>{ if(!DEMO && e.key && e.key.startsWith('bookshelf.')){ loadAll(); renderAll(); } });
document.addEventListener('DOMContentLoaded', ()=>{
  initDemoBar(); initTheme(); initConsent();
  $$('[data-demo]').forEach(b=> b.onclick=startDemo);
  $('#cookieReset')?.addEventListener('click', ()=> initConsent(true));
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('/sw.js').catch(()=>{});
});
