// ===== 홈: 책장, 오늘의 독서, 다음 책 =====
const hash = s => { let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619); return (h>>>0)/4294967296; };
const spineClass = b => b.rating>=4?'s1':b.rating===3?'s2':b.rating>0?'s3':'s4';
const WOODS={ walnut:'호두나무', oak:'참나무', white:'하양', navy:'남색' };
const DECOS={ plant:'화분', lamp:'스탠드', cat:'고양이', end:'북엔드', none:'없음' };
const DECO_SVG={
  plant:'<svg viewBox="0 0 50 90"><path d="M25 58C8 50 4 32 9 18c13 5 18 20 16 40ZM25 58c17-6 22-24 18-40C30 24 24 40 25 58ZM25 60C22 40 22 20 26 4c6 16 6 38-1 56Z" fill="#5E9A72"/><path d="M10 60h30l-4 30H14Z" fill="#C27A54"/></svg>',
  lamp:'<svg viewBox="0 0 50 90"><path d="M12 6h26l9 30H3Z" fill="#E0BC62"/><path d="M23 36h4v44h-4z" fill="#8C93A8"/><path d="M10 80h30v10H10z" fill="#8C93A8"/></svg>',
  cat:'<svg viewBox="0 0 60 90"><path d="M14 40 12 20l12 8h12l12-8-2 20c10 14 10 34 4 50H12C4 72 4 54 14 40Z" fill="#7A7F92"/><circle cx="24" cy="39" r="2.4" fill="#12182B"/><circle cx="37" cy="39" r="2.4" fill="#12182B"/><path d="m28 45 2.500 2.500L33 45" stroke="#12182B" stroke-width="2" fill="none"/><path d="M50 88c12-6 8-24 2-26" stroke="#7A7F92" stroke-width="6" fill="none"/></svg>',
  end:'<svg viewBox="0 0 34 90"><path d="M0 0h10v78h24v12H0z" fill="#8C93A8"/></svg>', none:'' };

function buildShelf(el, books, remaining){
  const W=el.clientWidth-20; if(W<=0) return;
  const look=state.settings.look||{}; const deco=DECOS[look.deco]?look.deco:'plant';
  el.dataset.wood = WOODS[look.wood]?look.wood:'walnut';
  let just=''; try{ just=sessionStorage.getItem('bookshelf.just')||''; }catch(e){}
  const rows=[[]]; let used=0; const decoW=deco==='none'?0:54;
  const fit=w=>{ const lim=W-(rows.length===1?decoW:0); if(used+w>lim){ rows.push([]); used=0; } used+=w+3; };
  books.forEach(b=>{ const r=hash(b.id); const w=Math.round(b.pages?Math.min(48,Math.max(28,22+b.pages/20)):30+r*10), h=Math.round(142+hash(b.id+'h')*30);
    fit(w); rows.at(-1).push(`<a class="spine ${spineClass(b)}${b.id===just?' just':''}" style="width:${w}px;height:${h}px" href="/list.html#b=${b.id}" title="${esc(b.title)}"><span>${esc(b.title)}</span></a>`); });
  const start=rows.length; let left=remaining;
  while(left>0){ const lim=W-(rows.length===1?decoW:0); if(used+29>lim){ if(rows.length>start || books.length) break; rows.push([]); used=0; if(rows.length>2) break; }
    used+=29; left--; rows.at(-1).push('<i class="spine placeholder" aria-hidden="true"></i>'); }
  el.innerHTML=rows.map((r,i)=>`<div class="shelf-row">${r.join('')}${i===0&&deco!=='none'?`<span class="deco" aria-hidden="true">${DECO_SVG[deco]}</span>`:''}</div>`).join('');
  $('#remainNote').textContent = remaining>0 ? `목표까지 ${remaining}권 남았어요` : (books.length?'목표를 채웠어요 🎉':'');
  if(just && books.some(b=>b.id===just)) try{ sessionStorage.removeItem('bookshelf.just'); }catch(e){}
}
function paceText(y, done, goal){
  const now=THIS_YEAR(); if(y>now) return '';
  if(y<now) return done>=goal ? `${y}년 목표를 이뤘어요.` : `${y}년에는 ${done}권을 읽었어요.`;
  if(done>=goal) return `올해 목표를 이뤘어요. 이제부터는 덤이에요.`;
  const today=todayStr(), day=diffDays(y+'-01-01',today)+1, total=diffDays(y+'-01-01',(y+1)+'-01-01'), left=total-day, need=goal-done;
  const months=left/30.4; const per = months>=1.5 ? `한 달에 ${Math.ceil(need/months*10)/10}권씩 읽으면 목표를 채워요.` : left>0 && need<=Math.ceil(left/7) ? `올해가 ${left}일 남았어요. ${need}권만 더 읽으면 목표를 채워요.` : left>0 ? `올해가 ${left}일 남았고 목표까지 ${need}권이에요. 새해 목표를 현실적으로 다시 정해도 좋아요.` : '오늘이 올해 마지막 날이에요.';
  const proj = done>0 && day>=21 && left>30 ? `이 속도라면 12월에 ${Math.round(done/day*total)}권이에요. ` : '';
  return proj+per;
}
function renderShelf(){
  const el=$('#shelf'); if(!el) return;
  const y=state.viewYear, done=doneIn(y), goal=goalFor(y), pct=Math.min(100,Math.round(done.length/goal*100));
  $('#doneCount').textContent=done.length; const gi=$('#goalInput'); if(document.activeElement!==gi) gi.value=goal;
  $('#yearLabel').textContent=y; $('#pctStamp').textContent=pct+'% 완료'; $('#pace').textContent=paceText(y,done.length,goal);
  const ys=state.books.map(bookYear).filter(Boolean).concat(Object.keys(state.settings.goals).map(Number)); const min=Math.min(THIS_YEAR(),...ys);
  $('#yearPrev').disabled = y<=min; $('#yearNext').disabled = y>=THIS_YEAR()+1;
  buildShelf(el, done, Math.max(0,goal-done.length));
  $('#shelfCta').hidden = done.length>0 || y!==THIS_YEAR();
  $('#shelfCta').textContent = state.books.length ? '+ 다 읽은 책 꽂기' : '+ 첫 책 추가하기';
}
function initGoal(){
  const gi=$('#goalInput'); if(!gi) return;
  gi.addEventListener('change',()=>{ const v=parseInt(gi.value); if(!(v>0)){ gi.value=goalFor(state.viewYear); toast('목표는 1권 이상으로 적어주세요. 원래 목표로 되돌렸어요'); return; }
    if(setGoal(state.viewYear, Math.min(9999,v))){ gi.blur(); renderAll(); toast(`${state.viewYear}년 목표를 ${goalFor(state.viewYear)}권으로 정했어요`); } });
  $('#yearPrev').onclick=()=>{ state.viewYear--; renderShelf(); }; $('#yearNext').onclick=()=>{ state.viewYear++; renderShelf(); };
  $('#goalHelp').onclick=()=>goalQuiz();
  $('#lookBtn').onclick=openLook;
  let w=0; new ResizeObserver(()=>{ const n=$('#shelf').clientWidth; if(n!==w){ w=n; renderShelf(); } }).observe($('#shelf'));
}
function openLook(){
  const look={ wood:'walnut', deco:'plant', ...(state.settings.look||{}) };
  const opt=(o,k)=>Object.entries(o).map(([v,l])=>`<button type="button" class="chip ${look[k]===v?'active':''}" data-k="${k}" data-v="${v}">${l}</button>`).join('');
  openDialog(`<h2>책장 꾸미기</h2><p class="muted">선반</p><div class="filters">${opt(WOODS,'wood')}</div><p class="muted">장식</p><div class="filters">${opt(DECOS,'deco')}</div><div class="form-actions"><button class="btn" data-close>완료</button></div>`, d=>{
    $$('[data-k]',d).forEach(b=> b.onclick=()=>{ look[b.dataset.k]=b.dataset.v; if(commitSettings({look})){ $$(`[data-k=${b.dataset.k}]`,d).forEach(x=>x.classList.toggle('active',x===b)); renderShelf(); } }); });
}
function goalQuiz(after){
  const y=state.viewYear; let a=null,b=null;
  const q=(n,o)=>o.map((l,i)=>`<button type="button" class="chip" data-q="${n}" data-s="${i}">${l}</button>`).join('');
  openDialog(`<h2>나에게 맞는 목표 찾기</h2><p>지난 1년 동안 몇 권쯤 읽었나요?</p><div class="filters">${q('a',['거의 못 읽었어요','3~9권','10권 이상'])}</div>
    <p>하루에 책 읽을 시간은 얼마나 되나요?</p><div class="filters">${q('b',['10분쯤','20~30분','1시간 이상'])}</div><div id="quizOut" class="quiz-out" aria-live="polite"></div>
    <div class="form-actions"><button class="btn ghost" data-close>직접 정할게요</button><button class="btn" id="quizOk" disabled>이 목표로 시작</button></div>`, d=>{
    let v=0; $$('[data-q]',d).forEach(x=> x.onclick=()=>{ const n=x.dataset.q; $$(`[data-q=${n}]`,d).forEach(z=>z.classList.toggle('active',z===x)); if(n==='a') a=+x.dataset.s; else b=+x.dataset.s;
      if(a!==null&&b!==null){ v=[6,6,12,24,24][a+b]; $('#quizOut',d).innerHTML=`<strong>${v}권</strong>을 추천해요. ${v===6?'두 달에 한 권이에요.':v===12?'한 달에 한 권이에요.':'한 달에 두 권이에요.'} 채우면 언제든 올릴 수 있어요.`; $('#quizOk',d).disabled=false; } });
    $('#quizOk',d).onclick=()=>{ if(setGoal(y,v)){ d.close(); renderAll(); toast(`${y}년 목표를 ${v}권으로 정했어요`); after&&after(); } }; });
}

// ----- 오늘의 독서 -----
function streak(){ let d=todayStr(), n=0; if(!state.log[d]?.r) d=addDays(d,-1); while(state.log[d]?.r){ n++; d=addDays(d,-1); } return n; }
const getTimer=()=>{ const t=getJSON(K.timer,null); return t && Number.isFinite(t.s) ? t : null; };
const mmss=ms=>{ const s=Math.max(0,Math.floor(ms/1000)); return (s>=3600?Math.floor(s/3600)+':':'')+pad2(Math.floor(s/60)%60)+':'+pad2(s%60); };
function renderToday(){
  const el=$('#today'); if(!el) return; const t=todayStr(), on=!!state.log[t]?.r, n=streak(), min=state.log[t]?.m||0, tm=getTimer();
  const days=[6,5,4,3,2,1,0].map(i=>addDays(t,-i)), wd=['일','월','화','수','목','금','토'];
  const reading=state.books.filter(b=>b.status==='reading');
  el.innerHTML=`<div class="today-top"><div><h2>오늘의 독서</h2><p class="muted">${n>1?`${n}일째 이어서 읽고 있어요.`:on?'오늘도 읽었네요.':'한 쪽만 읽어도 읽은 날이에요.'}${min?` 오늘 ${min}분`:''}</p></div>
    <button class="btn ${on?'on':''}" id="readToday" aria-pressed="${on}">${on?'✓ 오늘 읽었어요':'오늘 읽었어요'}</button></div>
    <div class="week">${days.map(d=>{ const [y,m,dd]=d.split('-').map(Number); const r=state.log[d]?.r; return `<span class="${r?'on':''}"><i>${r?'✓':dd}</i>${wd[new Date(y,m-1,dd).getDay()]}</span>`; }).join('')}</div>
    <div class="timer"><span class="muted">독서 타이머</span><strong id="tm">${tm?mmss(Date.now()-tm.s):'00:00'}</strong><button class="btn ghost small" id="tmBtn">${tm?'그만 읽기':'읽기 시작'}</button></div>
    ${reading.map(b=>{ const pct=b.pages?Math.round((b.page||0)/b.pages*100):0; return `<div class="now-book"><div class="now-t"><strong>${esc(b.title)}</strong><button class="btn small" data-fin="${b.id}">다 읽었어요</button></div>
      ${b.pages?`<div class="bar" role="img" aria-label="${pct}% 읽음"><i style="width:${pct}%"></i></div><div class="now-m"><label>지금 <input type="number" inputmode="numeric" min="0" max="${b.pages}" value="${b.page||0}" data-page="${b.id}" aria-label="지금 읽은 쪽"> / ${b.pages}쪽</label><span>${dailyText(b)}</span></div>`:`<p class="muted small"><a href="/list.html#edit=${b.id}">전체 쪽수를 적으면</a> 하루 분량을 알려드려요.</p>`}</div>`; }).join('')
      || '<p class="muted small">지금 읽는 책이 없어요. <a href="/list.html?add=reading">읽는 책 추가하기</a></p>'}`;
  $('#readToday').onclick=()=>{ if(setLog(t,{r:on?0:1})) renderAll(); };
  $('#tmBtn').onclick=()=> tm ? stopTimer(tm) : (put(K.timer,{s:Date.now()})?renderToday():toast(FAIL));
  $$('[data-fin]',el).forEach(b=> b.onclick=()=>finishBook(b.dataset.fin));
  $$('[data-page]',el).forEach(i=> i.onchange=()=>{ const b=state.books.find(x=>x.id===i.dataset.page), v=int(i.value,0,b.pages); if(saveBook({...b,page:v})){ if(v>(b.page||0)) setLog(t,{r:1}); renderAll(); if(v>=b.pages) toast('마지막 쪽이네요',{label:'다 읽었어요',fn:()=>finishBook(b.id)}); } });
}
function dailyText(b){
  const left=b.pages-(b.page||0); if(left<=0) return '마지막 쪽까지 왔어요';
  const t=todayStr(); if(b.due){ const d=diffDays(t,b.due)+1; if(d>0) return `${+b.due.slice(5,7)}월 ${+b.due.slice(8)}일까지 하루 ${Math.ceil(left/d)}쪽`; return `정한 날이 지났어요. ${left}쪽 남음`; }
  return `2주 안에 읽으려면 하루 ${Math.ceil(left/14)}쪽`;
}
function stopTimer(tm){
  const m=Math.max(1,Math.round((Date.now()-tm.s)/60000)), long=m>180;
  openDialog(`<h2>읽은 시간 저장</h2><p class="muted">${long?'타이머를 끄는 걸 잊으셨나요? 실제로 읽은 시간으로 고쳐주세요.':'시간이 맞는지 확인하고 저장하세요.'}</p><label class="field">읽은 시간(분)<input id="tmMin" type="number" min="1" max="1440" value="${long?30:m}"></label>
    <div class="form-actions"><button class="btn ghost" id="tmDrop">기록 안 함</button><button class="btn" id="tmSave">저장</button></div>`, d=>{
    const end=()=>{ try{ DB.removeItem(K.timer); }catch(e){} d.close(); renderAll(); };
    $('#tmDrop',d).onclick=end; $('#tmSave',d).onclick=()=>{ const v=int($('#tmMin',d).value,1,1440), t=todayStr(); if(setLog(t,{r:1,m:Math.min(1440,(state.log[t]?.m||0)+v)})){ end(); toast(`${v}분을 기록했어요`); } }; });
}

// ----- 안내 카드 -----
function renderNotice(){
  const el=$('#notice'); if(!el) return; const y=THIS_YEAR(); let h='';
  if(state.books.length && !state.settings.goals[y] && !DEMO) h=`<div class="note-card"><strong>${y}년 책장이 새로 열렸어요</strong><p>지난 책장은 위쪽 화살표(‹)로 언제든 볼 수 있어요. 올해 목표를 정해볼까요?</p><div class="actions"><button class="btn small" id="ngGo">목표 추천받기</button><button class="btn ghost small" id="ngKeep">작년처럼 ${goalFor(y)}권</button><a class="btn ghost small" href="/stats.html?y=${y-1}">${y-1}년 결산 보기</a></div></div>`;
  else if(new Date().getMonth()===11 && doneIn(y).length) h=`<div class="note-card"><strong>${y}년 독서 결산이 준비됐어요</strong><p>올해 읽은 책을 그림 한 장으로 저장해보세요.</p><div class="actions"><a class="btn small" href="/stats.html">결산 보기</a></div></div>`;
  if(backupDue()) h+=`<div class="note-card"><strong>기록을 백업해두세요</strong><p>기록은 이 브라우저에만 있어요. 파일로 저장해두면 브라우저를 지워도 되살릴 수 있어요.</p><div class="actions"><button class="btn small" id="bkGo">백업 파일 저장</button><button class="btn ghost small" id="bkLater">일주일 뒤에</button></div></div>`;
  el.innerHTML=h;
  $('#ngGo')&&($('#ngGo').onclick=()=>{ state.viewYear=y; goalQuiz(); }); $('#ngKeep')&&($('#ngKeep').onclick=()=>{ if(setGoal(y,goalFor(y))) renderAll(); });
  $('#bkGo')&&($('#bkGo').onclick=()=>{ downloadBackup(); renderNotice(); }); $('#bkLater')&&($('#bkLater').onclick=()=>{ try{ localStorage.setItem('bookshelf.backupSnooze',Date.now()); }catch(e){} renderNotice(); });
}
function renderStart(){
  const el=$('#start'); if(!el) return; const show=!state.books.length; el.hidden=!show; $('#today').hidden=show; if(!show) return;
  const g=!!state.settings.goals[THIS_YEAR()];
  el.innerHTML=`<h2>처음이신가요? 3단계면 돼요</h2><ol class="steps"><li class="${g?'ok':'now'}"><strong>목표 정하기</strong><span>${g?`올해 목표 ${goalFor(THIS_YEAR())}권`:'질문 2개로 추천해드려요'}</span><button class="btn small ${g?'ghost':''}" id="st1">${g?'바꾸기':'시작'}</button></li>
    <li class="${g?'now':''}"><strong>첫 책 넣기</strong><span>제목만 적으면 돼요</span><a class="btn small ${g?'':'ghost'}" href="/list.html?add=done">책 추가</a></li>
    <li><strong>책장 보기</strong><span>먼저 채워진 모습을 구경해보세요</span><button class="btn small ghost" id="st3">예시 보기</button></li></ol>`;
  $('#st1').onclick=()=>goalQuiz(); $('#st3').onclick=startDemo;
}
function renderMemory(){
  const el=$('#memory'); if(!el) return; const t=todayStr(), y=THIS_YEAR(); let best=null;
  state.books.filter(b=>b.status==='done'&&b.endDate&&+b.endDate.slice(0,4)<y).forEach(b=>{ const by=+b.endDate.slice(0,4); const d=Math.abs(diffDays(by+t.slice(4)==by+'-02-29'?by+'-02-28':by+t.slice(4), b.endDate)); if(d<=7 && (!best||d<best.d)) best={b,d,ago:y-by}; });
  el.hidden=!best; if(best) el.innerHTML=`<h2>${best.d===0?`${best.ago}년 전 오늘`:`${best.ago}년 전 이맘때`}</h2><p>「<a href="/list.html#b=${best.b.id}">${esc(best.b.title)}</a>」${eul(best.b.title)} 다 읽었어요.</p>${best.b.review?`<blockquote>${esc(best.b.review)}</blockquote>`:''}`;
}
function initPick(){
  const el=$('#pick'); if(!el) return; let mood='',len='',last='';
  const MOOD={ light:['소설','에세이·시','만화'], deep:['인문·역사','사회·경제','과학·기술','자기계발'] };
  const draw=()=>{ const want=state.books.filter(b=>b.status==='want'); el.hidden=want.length<2; if(el.hidden) return;
    $('#pickBtn').onclick=()=>{ let c=want.filter(b=> (!mood||MOOD[mood].includes(b.genre)) && (!len||(b.pages&&(len==='s'?b.pages<250:b.pages>=250)))); const exact=c.length>0; if(!exact) c=want;
      const pool=c.length>1?c.filter(b=>b.id!==last):c; const b=pool[Math.floor(Math.random()*pool.length)]; last=b.id;
      $('#pickOut').innerHTML=`<p><strong>${esc(b.title)}</strong>${b.author?' · '+esc(b.author):''}${b.pages?` · ${b.pages}쪽`:''}</p><p class="muted small">${exact?'고른 조건에 맞는 책이에요.':'조건에 맞는 책이 없어서 전체 목록에서 골랐어요. 책에 분야와 쪽수를 적으면 더 잘 맞아요.'}</p><button class="btn small" id="pickGo">이 책 읽기 시작</button>`;
      $('#pickGo').onclick=()=>{ if(saveBook({...b,status:'reading',startDate:todayStr()})){ $('#pickOut').innerHTML=''; renderAll(); toast('읽는 중으로 옮겼어요'); } }; }; };
  $$('[data-mood]',el).forEach(b=> b.onclick=()=>{ mood=mood===b.dataset.mood?'':b.dataset.mood; $$('[data-mood]',el).forEach(x=>x.classList.toggle('active',x.dataset.mood===mood)); });
  $$('[data-len]',el).forEach(b=> b.onclick=()=>{ len=len===b.dataset.len?'':b.dataset.len; $$('[data-len]',el).forEach(x=>x.classList.toggle('active',x.dataset.len===len)); });
  RENDER.push(draw); draw();
}
let installEvt=null; window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); installEvt=e; const b=$('#installBtn'); if(b) b.hidden=false; });
document.addEventListener('DOMContentLoaded',()=>{
  initGoal(); initPick(); [renderNotice,renderStart,renderShelf,renderToday,renderMemory].forEach(f=>{ RENDER.push(f); f(); });
  setInterval(()=>{ const t=getTimer(), e=$('#tm'); if(t&&e) e.textContent=mmss(Date.now()-t.s); },1000);
  $('#installBtn').onclick=async()=>{ if(installEvt){ installEvt.prompt(); await installEvt.userChoice; installEvt=null; $('#installBtn').hidden=true; } };
});
