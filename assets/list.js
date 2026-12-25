// ===== 독서리스트 =====
let form=null; // 열려 있는 입력칸 { id, snapshot }
function fmtRange(b){ const s=b.startDate,e=b.endDate; if(s&&e) return s===e?e:s+' ~ '+e; if(e) return e; if(s) return s+' ~'; return b.status==='done'&&b.doneYear?`날짜 없음 (${b.doneYear}년 책장)`:''; }
function filtered(){
  const q=state.q.trim().toLowerCase();
  let l=state.books.filter(b=>(state.filter==='all'||b.status===state.filter)&&(!state.genre||b.genre===state.genre)&&(!state.tag||(b.tags||[]).includes(state.tag))
    &&(!q||[b.title,b.author,b.review,...(b.tags||[]),...(b.quotes||[]).map(x=>x.t)].join(' ').toLowerCase().includes(q)));
  const s={ recent:(a,b)=>b.updatedAt-a.updatedAt, title:(a,b)=>a.title.localeCompare(b.title,'ko'), rating:(a,b)=>b.rating-a.rating, end:(a,b)=>(b.endDate||'')<(a.endDate||'')?-1:1 };
  return l.sort(s[state.sort]);
}
function renderCards(){
  const wrap=$('#cards'); if(!wrap) return;
  const gs=[...new Set(state.books.map(b=>b.genre).filter(Boolean))], ts=[...new Set(state.books.flatMap(b=>b.tags||[]))];
  if(state.genre&&!gs.includes(state.genre)) state.genre=''; if(state.tag&&!ts.includes(state.tag)) state.tag='';
  const sel=(id,arr,v,l)=>{ const e=$(id); e.hidden=!arr.length; e.innerHTML=`<option value="">${l}</option>`+arr.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join(''); };
  sel('#fGenre',gs,state.genre,'모든 분야'); sel('#fTag',ts,state.tag,'모든 태그'); $('#moreFilters').hidden=state.books.length<3;
  $$('.chip[data-filter]').forEach(c=>{ const f=c.dataset.filter, n=f==='all'?state.books.length:state.books.filter(b=>b.status===f).length; c.classList.toggle('active',f===state.filter); c.setAttribute('aria-pressed',f===state.filter); c.innerHTML=(f==='all'?'전체':STATUS[f].label)+(n?` <small>${n}</small>`:''); });
  const list=filtered();
  if(!list.length){ wrap.innerHTML=state.books.length?'<div class="empty-state"><div class="big">조건에 맞는 책이 없어요</div>검색어나 필터를 바꿔보세요.</div>':'<div class="empty-state"><div class="big">아직 기록이 없어요</div>제목만 적으면 첫 책을 넣을 수 있어요.</div>'; return; }
  wrap.innerHTML=list.map(b=>{ const range=fmtRange(b), pct=b.pages?Math.round((b.page||0)/b.pages*100):0; const more=(b.quotes||[]).length||b.q1||b.q2||b.q3;
    return `<article class="card" id="b-${b.id}"><div class="card-main"><div class="card-title-row"><h2 class="card-title">${esc(b.title)}</h2><span class="badge ${b.status}">${STATUS[b.status].label}</span></div>
      ${b.author||b.genre?`<div class="card-author">${[b.author,b.genre].filter(Boolean).map(esc).join(' · ')}</div>`:''}
      <div class="card-meta">${range?`<span>${range}</span>`:''}${b.rating?`<span class="stars" aria-label="별 ${b.rating}개">${'★'.repeat(b.rating)}${'☆'.repeat(5-b.rating)}</span>`:''}${b.pages?`<span>${b.status==='reading'?`${b.pages}쪽 중 ${b.page||0}쪽`:b.pages+'쪽'}</span>`:''}</div>
      ${b.status==='reading'&&b.pages?`<div class="bar" role="img" aria-label="${pct}% 읽음"><i style="width:${pct}%"></i></div>`:''}
      ${b.review?`<div class="card-review">${esc(b.review)}</div>`:''}${b.status==='stopped'&&b.stopReason?`<div class="card-review muted">멈춘 이유: ${esc(b.stopReason)}</div>`:''}
      ${(b.tags||[]).length?`<div class="tags">${b.tags.map(t=>`<span>#${esc(t)}</span>`).join('')}</div>`:''}
      ${more?`<details><summary>소감과 문장 보기</summary>${b.q1?`<p><b>기억에 남는 점</b> ${esc(b.q1)}</p>`:''}${b.q2?`<p><b>바뀐 생각</b> ${esc(b.q2)}</p>`:''}${b.q3?`<p><b>권하고 싶은 사람</b> ${esc(b.q3)}</p>`:''}${(b.quotes||[]).map(q=>`<blockquote>${esc(q.t)}${q.p?` <cite>${q.p}쪽</cite>`:''}</blockquote>`).join('')}</details>`:''}
      ${b.status==='reading'?`<div class="card-btns"><button class="btn small" data-fin="${b.id}">다 읽었어요</button><button class="btn ghost small" data-quote="${b.id}">문장 적기</button><button class="btn ghost small" data-stop="${b.id}">그만 읽기</button></div>`:b.status==='want'||b.status==='stopped'?`<div class="card-btns"><button class="btn ghost small" data-start="${b.id}">읽기 시작</button></div>`:`<div class="card-btns"><button class="btn ghost small" data-quote="${b.id}">문장 적기</button></div>`}
      </div><div class="card-actions"><button class="icon-btn" data-edit="${b.id}" aria-label="${esc(b.title)} 수정">✎</button><button class="icon-btn" data-del="${b.id}" aria-label="${esc(b.title)} 삭제">✕</button></div></article>`; }).join('');
  const on=(a,f)=>$$(`[data-${a}]`,wrap).forEach(x=> x.onclick=()=>f(x.dataset[a])); const get=id=>state.books.find(x=>x.id===id);
  on('edit',id=>openForm(id)); on('del',removeBook); on('fin',finishBook); on('stop',stopBook); on('quote',addQuote);
  on('start',id=>{ const b=get(id); if(saveBook({...b,status:'reading',startDate:todayStr(),endDate:''})){ renderAll(); toast('읽는 중으로 옮겼어요'); } });
}
function stopBook(id){
  let r=''; openDialog(`<h2>그만 읽어도 괜찮아요</h2><p class="muted">이유를 남기면 다음 책을 고를 때 도움이 돼요. 고르지 않아도 돼요.</p><div class="filters">${STOP_REASONS.map(x=>`<button type="button" class="chip" data-r="${x}">${x}</button>`).join('')}</div><div class="form-actions"><button class="btn ghost" data-close>계속 읽을래요</button><button class="btn" id="stOk">그만 읽기</button></div>`,d=>{
    $$('[data-r]',d).forEach(b=>b.onclick=()=>{ r=b.dataset.r; $$('[data-r]',d).forEach(x=>x.classList.toggle('active',x===b)); });
    $('#stOk',d).onclick=()=>{ const b=state.books.find(x=>x.id===id); if(b&&saveBook({...b,status:'stopped',stopReason:r})){ d.close(); renderAll(); toast('그만 읽음으로 옮겼어요'); } }; });
}
function addQuote(id){
  openDialog(`<h2>마음에 든 문장</h2><label class="field">문장<textarea id="qT" rows="4" maxlength="1000"></textarea></label><label class="field">쪽수(선택)<input id="qP" type="number" min="1" inputmode="numeric"></label><p class="muted small">나만 보는 기록이에요. 친구 링크에는 담기지 않아요.</p><div class="form-actions"><button class="btn ghost" data-close>취소</button><button class="btn" id="qOk">저장</button></div>`,d=>{
    $('#qOk',d).onclick=()=>{ const t=$('#qT',d).value.trim(); if(!t) return toast('문장을 적어주세요'); const b=state.books.find(x=>x.id===id); if(b&&saveBook({...b,quotes:[...(b.quotes||[]),{t,p:$('#qP',d).value}]})){ d.close(); renderAll(); toast('문장을 저장했어요'); } }; });
}

// ----- 입력칸 -----
const formVals=()=>$('#formArea .form-card') ? JSON.stringify($$('#formArea input,#formArea textarea,#formArea select').map(e=>e.value).concat(form.status,form.rating)) : '';
const dirty=()=> form && formVals()!==form.snapshot;
function closeForm(ask){ if(ask&&dirty()&&!confirm('쓰던 내용을 지우고 닫을까요?')) return false; $('#formArea').innerHTML=''; form=null; return true; }
function openForm(id,status){
  if(form && !closeForm(true)) return;
  const b=id?state.books.find(x=>x.id===id):null; if(id&&!b) return;
  form={ id, status:b?b.status:(Object.hasOwn(STATUS,status||'')?status:'reading'), rating:b?b.rating:0 };
  const v=k=>esc(b&&b[k]!=null?b[k]:''), t=todayStr();
  const area=$('#formArea');
  area.innerHTML=`<form class="form-card" novalidate><h2>${b?'책 수정':'책 추가'}</h2>
    <label class="field">책 제목 *<input id="f-title" value="${v('title')}" placeholder="예: 아몬드" maxlength="200" autocomplete="off"></label>
    <button type="button" class="btn ghost small" id="f-search" hidden>제목으로 저자 찾기</button><div id="f-results"></div>
    <div class="field"><span>상태</span><div class="status-pick" role="radiogroup" aria-label="상태">${Object.entries(STATUS).filter(([k])=>k!=='stopped'||b).map(([k,s])=>`<button type="button" role="radio" data-st="${k}">${s.label}</button>`).join('')}</div></div>
    <div class="form-grid" id="f-dates"><label class="field" id="w-start">읽기 시작한 날<input id="f-startdate" type="date" value="${b?v('startDate'):t}"></label><label class="field" id="w-end">다 읽은 날<input id="f-enddate" type="date" value="${b?v('endDate'):t}"></label></div>
    <details class="more-fields" ${b?'open':''}><summary>더 적기 (저자, 쪽수, 평점, 소감)</summary><div class="form-grid">
      <label class="field">저자<input id="f-author" value="${v('author')}" maxlength="120"></label>
      <label class="field">분야<select id="f-genre"><option value="">고르지 않음</option>${GENRES.map(g=>`<option ${b?.genre===g?'selected':''}>${g}</option>`).join('')}</select></label>
      <label class="field">전체 쪽수<input id="f-pages" type="number" min="1" inputmode="numeric" value="${v('pages')}"></label>
      <label class="field">지금 읽은 쪽<input id="f-page" type="number" min="0" inputmode="numeric" value="${v('page')}"></label>
      <label class="field" id="w-due">언제까지 읽을까요?<input id="f-due" type="date" value="${v('due')}"></label>
      <label class="field">태그 (쉼표로 구분)<input id="f-tags" value="${esc((b?.tags||[]).join(', '))}" placeholder="예: 선물받은책, 재독"></label>
      <div class="field full"><span>평점</span>${starPick('f-stars',form.rating)}</div>
      <label class="field full">한줄평<textarea id="f-review" rows="2">${v('review')}</textarea></label>
      ${b?`<label class="field full">기억에 남는 점<textarea id="f-q1" rows="2">${v('q1')}</textarea></label><label class="field full">바뀐 생각<textarea id="f-q2" rows="2">${v('q2')}</textarea></label><label class="field full">권하고 싶은 사람<textarea id="f-q3" rows="2">${v('q3')}</textarea></label>`:''}
      ${(b?.quotes||[]).map((q,i)=>`<label class="field full">문장 ${i+1} (비우면 지워져요)<textarea data-q="${i}" rows="2">${esc(q.t)}</textarea></label>`).join('')}
    </div></details>
    <div class="form-actions"><button type="button" class="btn ghost" id="f-cancel">취소</button><button class="btn" type="submit">${b?'수정 저장':'추가하기'}</button></div></form>`;
  const st=()=>{ $$('[data-st]',area).forEach(x=>{ x.classList.toggle('active',x.dataset.st===form.status); x.setAttribute('aria-checked',x.dataset.st===form.status); }); $('#w-start').hidden=form.status==='want'; $('#w-end').hidden=form.status!=='done'; $('#w-due').hidden=form.status!=='reading';
    if(!b&&form.status==='done'&&$('#f-startdate').value===t) $('#f-startdate').value=''; if(!b&&form.status==='reading'&&!$('#f-startdate').value) $('#f-startdate').value=t; };
  $$('[data-st]',area).forEach(x=>x.onclick=()=>{ form.status=x.dataset.st; if(form.status==='done'&&!$('#f-enddate').value) $('#f-enddate').value=t; st(); }); st();
  bindStars($('#f-stars'),form.rating,n=>form.rating=n); $('#f-cancel').onclick=()=>closeForm(true);
  $('form',area).onsubmit=e=>{ e.preventDefault(); submitForm(b); };
  initSearch(); form.snapshot=formVals(); area.scrollIntoView({block:'start'}); $('#f-title').focus({preventScroll:true});
}
function submitForm(b){
  const title=$('#f-title').value.trim(); if(!title){ toast('책 제목을 적어주세요'); $('#f-title').focus(); return; }
  const s=form.status, sd=s==='want'?'':$('#f-startdate').value, ed=s==='done'?$('#f-enddate').value:'';
  if(sd&&ed&&sd>ed) return toast('시작한 날이 다 읽은 날보다 늦어요. 날짜를 확인해주세요');
  if(ed&&ed>todayStr()) return toast('다 읽은 날이 오늘보다 뒤예요. 날짜를 확인해주세요');
  const pages=+$('#f-pages').value||0, page=+$('#f-page').value||0;
  if(pages&&page>pages) return toast('지금 읽은 쪽이 전체 쪽수보다 커요');
  const quotes=(b?.quotes||[]).map((q,i)=>({...q,t:$(`[data-q="${i}"]`).value}));
  const n={ ...(b||{id:newId()}), title, author:$('#f-author').value.trim(), status:s, startDate:sd, endDate:ed, rating:form.rating, review:$('#f-review').value.trim(), genre:$('#f-genre').value, pages, page, due:s==='reading'?$('#f-due').value:'', tags:$('#f-tags').value.split(',').map(x=>x.trim().replace(/^#/,'')), quotes };
  if(b) ['q1','q2','q3'].forEach(k=> n[k]=$('#f-'+k).value.trim());
  if(!saveBook(n)) return; // 저장에 실패하면 입력칸을 그대로 둠
  if(s==='done'&&(!b||b.status!=='done')) try{ sessionStorage.setItem('bookshelf.just',n.id); }catch(e){}
  closeForm(); renderAll();
  toast(b?'수정했어요':'추가했어요', s==='done'?{label:'책장 보기',fn(){ location.href='/index.html'; }}:null);
}
// 책 검색은 서버에 열쇠가 설정된 경우에만 버튼이 나타남
async function initSearch(){
  let on=sessionStorage.getItem('bookshelf.search'); if(on===null&&location.protocol.startsWith('http')){ try{ on=(await (await fetch('/api/book')).json()).on?'1':'0'; }catch(e){ on='0'; } try{ sessionStorage.setItem('bookshelf.search',on); }catch(e){} }
  const btn=$('#f-search'); if(on!=='1'||!btn) return; btn.hidden=false;
  btn.onclick=async()=>{ const q=$('#f-title').value.trim(), out=$('#f-results'); if(!q) return toast('제목을 먼저 적어주세요'); out.textContent='찾는 중…';
    try{ const d=await (await fetch('/api/book?q='+encodeURIComponent(q))).json(); const it=d.items||[]; if(!it.length){ out.textContent='찾지 못했어요. 직접 적어주세요.'; return; }
      out.innerHTML=it.map((x,i)=>`<button type="button" class="found" data-i="${i}">${/^https:\/\//.test(x.cover)?`<img src="${esc(x.cover)}" alt="" width="40">`:''}<span><b>${esc(x.title)}</b><br>${esc(x.author)} · ${esc(x.publisher)}</span></button>`).join('');
      $$('.found',out).forEach(f=>f.onclick=()=>{ const x=it[+f.dataset.i]; $('#f-title').value=x.title; $('#f-author').value=x.author; $('.more-fields').open=true; out.innerHTML=''; });
    }catch(e){ out.textContent='지금은 검색할 수 없어요. 직접 적어주세요.'; } };
}
function fromHash(){ const m=location.hash.match(/^#(b|edit)=([\w.\-]+)$/); if(!m) return; if(m[1]==='edit') return openForm(m[2]); const c=document.getElementById('b-'+m[2]); if(c){ c.scrollIntoView({block:'center'}); c.classList.add('hit'); } }
document.addEventListener('DOMContentLoaded',()=>{
  $('#addBtn').onclick=()=>{ if(form){ if(dirty()){ $('#formArea').scrollIntoView({block:'start'}); toast('쓰던 내용이 있어요. 먼저 저장하거나 취소해주세요'); } else closeForm(); } else openForm(null, state.filter==='all'?'':state.filter); };
  $$('.chip[data-filter]').forEach(c=>c.onclick=()=>{ state.filter=c.dataset.filter; renderCards(); });
  $('#fSearch').oninput=e=>{ state.q=e.target.value; renderCards(); }; $('#fGenre').onchange=e=>{ state.genre=e.target.value; renderCards(); }; $('#fTag').onchange=e=>{ state.tag=e.target.value; renderCards(); }; $('#fSort').onchange=e=>{ state.sort=e.target.value; renderCards(); };
  RENDER.push(renderCards); renderCards();
  const add=new URLSearchParams(location.search).get('add'); if(add!==null){ history.replaceState({},'',location.pathname); openForm(null,add); } else fromHash();
  window.addEventListener('hashchange',fromHash); window.addEventListener('beforeunload',e=>{ if(dirty()) e.preventDefault(); });
});
