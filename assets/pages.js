// ===== 달력 · 통계와 결산 · 친구와 함께 · 동기화 =====
const byId=id=>document.getElementById(id);
const WD=['일','월','화','수','목','금','토'];
function booksOnDate(d){ const t=todayStr(); return state.books.filter(b=>{ const s=b.startDate,e=b.endDate; if(b.status==='want') return false; if(s&&e) return s<=d&&d<=e; if(e) return d===e; if(s) return b.status==='reading'?(s<=d&&d<=t):d===s; return false; }); }
function initCalendar(){
  const grid=byId('calGrid'); if(!grid) return; let now=new Date(), cy=now.getFullYear(), cm=now.getMonth(), sel=todayStr();
  function detail(){ const [y,m,d]=sel.split('-').map(Number), list=booksOnDate(sel), lg=state.log[sel]||{r:0,m:0}, fut=sel>todayStr();
    byId('calDetail').innerHTML=`<h2 class="cal-detail-title">${m}월 ${d}일 (${WD[new Date(y,m-1,d).getDay()]})</h2>${fut?'':`<div class="day-log"><button class="btn small ${lg.r?'on':'ghost'}" id="dayRead" aria-pressed="${!!lg.r}">${lg.r?'✓ 읽은 날':'이 날 읽었어요'}</button>${lg.m?`<span class="muted">${lg.m}분 읽음</span>`:''}</div>`}
      ${list.map(b=>`<div class="card"><div class="card-main"><div class="card-title-row"><a class="card-title" href="/list.html#b=${b.id}">${esc(b.title)}</a><span class="badge ${b.status}">${b.status==='done'&&b.endDate===sel?'✓ 이 날 완독':STATUS[b.status].label}</span></div>${b.author?`<div class="card-author">${esc(b.author)}</div>`:''}${b.review?`<div class="card-review">${esc(b.review)}</div>`:''}</div></div>`).join('')||'<p class="muted">이 날 기록된 책이 없어요. <a href="/list.html">독서리스트</a>에서 읽은 기간을 적어보세요.</p>'}`;
    const r=byId('dayRead'); if(r) r.onclick=()=>{ if(setLog(sel,{r:lg.r?0:1})) render(); }; }
  function render(){
    byId('calTitle').textContent=`${cy}년 ${cm+1}월`; const f=new Date(cy,cm,1).getDay(), n=new Date(cy,cm+1,0).getDate(), t=todayStr(); let days=0,mins=0;
    let h=WD.map((w,i)=>`<div class="cal-wd${i?'':' sun'}">${w}</div>`).join('')+'<div class="cal-cell empty"></div>'.repeat(f);
    for(let d=1;d<=n;d++){ const ds=ymd(cy,cm,d), l=booksOnDate(ds), lg=state.log[ds], fin=l.some(b=>b.status==='done'&&b.endDate===ds); const read=lg?.r; if(read||(l.length&&ds<=t)) days++; mins+=lg?.m||0;
      h+=`<button type="button" class="cal-cell${(f+d-1)%7?'':' sun'}${ds===t?' today':''}${ds===sel?' selected':''}" data-d="${ds}" aria-label="${cm+1}월 ${d}일, 책 ${l.length}권${read?', 읽은 날':''}"><span class="cal-num">${d}${read?'<b class="cal-read">●</b>':''}</span><span class="cal-bottom"><span class="cal-dots">${l.slice(0,4).map(b=>`<span class="cal-dot ${b.status}"></span>`).join('')}</span>${fin?'<span class="cal-check">✓</span>':''}</span></button>`; }
    grid.innerHTML=h; $$('[data-d]',grid).forEach(b=>b.onclick=()=>{ sel=b.dataset.d; render(); });
    const pf=cy+'-'+pad2(cm+1), c=state.books.filter(b=>b.status==='done'&&b.endDate.startsWith(pf)).length;
    byId('calSummary').textContent=`이달의 완독 ${c}권 · 독서한 날 ${days}일`+(mins?` · ${mins>=60?Math.floor(mins/60)+'시간 ':''}${mins%60}분`:''); detail(); }
  byId('calPrev').onclick=()=>{ if(--cm<0){cm=11;cy--;} render(); }; byId('calNext').onclick=()=>{ if(++cm>11){cm=0;cy++;} render(); };
  byId('calToday').onclick=()=>{ const x=new Date(); cy=x.getFullYear(); cm=x.getMonth(); sel=todayStr(); render(); }; RENDER.push(render); render();
}

// ----- 통계와 결산 -----
function yearStats(y){
  const L=doneIn(y), months=Array(12).fill(0), stars=[0,0,0,0,0], genres={}; let durs=[], pages=0;
  L.forEach(b=>{ if(b.endDate) months[+b.endDate.slice(5,7)-1]++; if(b.rating) stars[b.rating-1]++; if(b.genre) genres[b.genre]=(genres[b.genre]||0)+1; if(b.startDate&&b.endDate) durs.push(diffDays(b.startDate,b.endDate)+1); pages+=b.pages||0; });
  const lg=Object.keys(state.log).filter(d=>d.startsWith(y+'-')); const rated=L.filter(b=>b.rating), max=Math.max(...months);
  return { L, months, stars, genres, pages, n:L.length, avg:durs.length?Math.round(durs.reduce((a,b)=>a+b,0)/durs.length):0, rate:rated.length?(rated.reduce((a,b)=>a+b.rating,0)/rated.length).toFixed(1):'', days:lg.filter(d=>state.log[d].r).length, min:lg.reduce((a,d)=>a+state.log[d].m,0), top:rated.filter(b=>b.rating===Math.max(...rated.map(x=>x.rating))).slice(0,3), best:max?months.map((v,i)=>v===max?i+1:0).filter(Boolean):[], goal:goalFor(y) };
}
const bars=(rows,unit)=>{ const mx=Math.max(1,...rows.map(r=>r[1])); return `<div class="hbars">${rows.map(([l,v])=>`<div class="hb" title="${esc(l)}: ${v}${unit}"><span>${esc(l)}</span><div><i style="width:${v/mx*100}%"></i></div><b>${v}${unit}</b></div>`).join('')}</div>`; };
const cols=m=>{ const mx=Math.max(1,...m); return `<div class="cols">${m.map((v,i)=>`<div class="col" title="${i+1}월: ${v}권"><b>${v||''}</b><i style="height:${v/mx*120}px"></i><span>${i+1}<em>월</em></span></div>`).join('')}</div>`; };
function initStats(){
  const el=byId('statsBody'); if(!el) return; const q=parseInt(new URLSearchParams(location.search).get('y')); let y=q>1900&&q<=THIS_YEAR()?q:THIS_YEAR();
  function render(){
    const ys=[...new Set([THIS_YEAR(),y,...state.books.map(bookYear).filter(Boolean)])].sort((a,b)=>b-a); byId('statYear').innerHTML=ys.map(v=>`<option ${v===y?'selected':''}>${v}</option>`).join('');
    const s=yearStats(y); byId('recapBox').hidden=!s.n;
    if(!s.n){ el.innerHTML=`<div class="empty-state"><div class="big">${y}년에 다 읽은 책이 아직 없어요</div>책을 완료로 기록하면 통계가 만들어져요.<p><a class="btn small" href="/list.html?add=done">다 읽은 책 추가</a> <button class="btn ghost small" id="stDemo">예시로 보기</button></p></div>`; byId('stDemo').onclick=startDemo; return; }
    const tile=(l,v,u)=>`<div class="tile"><span>${l}</span><strong>${v}<small>${u}</small></strong></div>`;
    el.innerHTML=`<div class="tiles">${tile('읽은 책',s.n,'권')}${tile('목표 달성',Math.min(100,Math.round(s.n/s.goal*100)),'%')}${s.avg?tile('한 권 평균',s.avg,'일'):''}${s.rate?tile('평균 평점',s.rate,'점'):''}${s.pages?tile('읽은 쪽수',s.pages.toLocaleString(),'쪽'):''}${s.days?tile('읽었다고 표시한 날',s.days,'일'):''}${s.min?tile('타이머 기록',s.min>=60?Math.round(s.min/6)/10:s.min,s.min>=60?'시간':'분'):''}</div>
      <section class="panel"><h2>월별로 읽은 책</h2>${cols(s.months)}</section>
      ${s.rate?`<section class="panel"><h2>평점 분포</h2>${bars([5,4,3,2,1].map(n=>['별 '+n+'개',s.stars[n-1]]),'권')}</section>`:''}
      <section class="panel"><h2>분야별로 읽은 책</h2>${Object.keys(s.genres).length?bars(Object.entries(s.genres).sort((a,b)=>b[1]-a[1]),'권'):'<p class="muted">책에 분야를 적으면 여기에 나타나요.</p>'}</section>
      ${s.avg?'':'<p class="muted small">시작한 날과 다 읽은 날을 모두 적으면 평균 독서 기간도 계산해요.</p>'}`;
    draw(s); }
  async function draw(s){
    const c=byId('recap'), x=c.getContext('2d'); try{ const all='의년책장권을읽었어요목표이뤘가장좋았던별개많은달여러에고르게분야월·0123456789% (),/'+location.host+state.settings.nickname+s.top.map(b=>b.title).join('')+GENRES.join(''); await Promise.all([document.fonts.load('700 80px "Gowun Batang"',all),document.fonts.load('500 30px "IBM Plex Sans KR"',all)]); }catch(e){}
    const T='"Gowun Batang",serif', B='"IBM Plex Sans KR",sans-serif', W=1080,H=1350; c.width=W;c.height=H;
    x.fillStyle='#12182B';x.fillRect(0,0,W,H); const tx=(t,px,py,f,col,al='left')=>{ x.font=f;x.fillStyle=col;x.textAlign=al;x.fillText(t,px,py); }; const cut=(t,w)=>{ if(x.measureText(t).width<=w) return t; while(t&&x.measureText(t+'…').width>w) t=t.slice(0,-1); return t+'…'; };
    const nick=state.settings.nickname; tx(`${nick?nick+'의 ':''}${y}년 책장`,80,140,'700 56px '+T,'#EDEAE0'); tx(String(s.n),80,350,'700 190px '+T,'#E0BC62'); x.font='700 190px '+T; const nw=x.measureText(String(s.n)).width; tx('권을 읽었어요',80+nw+24,345,'500 44px '+B,'#EDEAE0'); tx(s.n>=s.goal?`목표 ${s.goal}권을 이뤘어요`:`목표 ${s.goal}권의 ${Math.round(s.n/s.goal*100)}%`,80,420,'500 34px '+B,'#B4BCD6');
    const col=b=>b.rating>=4?'#C9A24B':b.rating===3?'#4F8A82':b.rating>0?'#B5654F':'#8B7FB0'; const show=s.L.slice(-60), per=show.length>26?30:26, rows=Math.ceil(show.length/per), bw=Math.min(56,(W-160)/Math.min(per,Math.max(show.length,1))-5), rh=rows>1?130:230;
    for(let r=0;r<rows;r++){ const base=480+rh*(r+1)+r*26; show.slice(r*per,(r+1)*per).forEach((b,i)=>{ const h=rh*(.66+((i*7+r*3)%10)/30); x.fillStyle=col(b); x.beginPath(); x.roundRect(80+i*(bw+5),base-h,bw,h,[6,6,0,0]); x.fill(); }); x.fillStyle='#7A5C3A'; x.fillRect(70,base,W-140,12); }
    let py=900; const line=(l,v)=>{ tx(l,80,py,'500 30px '+B,'#B4BCD6'); x.font='500 38px '+B; tx(cut(v,W-160),80,py+50,'500 38px '+B,'#EDEAE0'); py+=120; };
    if(s.top.length) line(`가장 좋았던 책 (별 ${s.top[0].rating}개)`, s.top.map(b=>b.title).join(', ')); if(s.best.length) line('가장 많이 읽은 달', s.best.length>3?'여러 달에 고르게 읽었어요':s.best.map(m=>m+'월').join(', ')+` (${Math.max(...s.months)}권)`); const g=Object.entries(s.genres).sort((a,b)=>b[1]-a[1])[0]; if(g) line('가장 많이 읽은 분야', `${g[0]} (${g[1]}권)`);
    tx('책장 · '+location.host,80,H-60,'500 26px '+B,'#B4BCD6'); c.setAttribute('aria-label',`${y}년 독서 결산: ${s.n}권`); }
  byId('statYear').onchange=e=>{ y=+e.target.value; render(); };
  const blob=()=>new Promise(r=>byId('recap').toBlob(r,'image/png')); const save=async()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(await blob()); a.download=`책장-결산-${y}.png`; a.click(); toast('이미지를 저장했어요'); };
  byId('recapSave').onclick=save; byId('recapShare').onclick=async()=>{ const f=new File([await blob()],`bookshelf-${y}.png`,{type:'image/png'}); if(navigator.canShare?.({files:[f]})) navigator.share({files:[f]}).catch(()=>{}); else save(); };
  RENDER.push(render); render();
}

// ----- 친구와 함께: 링크에는 닉네임과 권수만 담김 -----
function myProgress(){ return { id:state.myId, n:state.settings.nickname||'나', g:goalFor(THIS_YEAR()), c:doneIn(THIS_YEAR()).length, t:Date.now() }; }
const loadFriends=()=>{ const l=getJSON(K.friends,[]); return (Array.isArray(l)?l:[]).map(normFriend).filter(Boolean).filter(f=>f.id!==state.myId); };
function acceptCode(code){
  let f=null; try{ f=normFriend(b64decode(code)); }catch(e){} if(!f){ toast('올바른 공유 링크가 아니에요. 친구에게 링크를 다시 받아보세요'); return false; }
  if(f.id===state.myId){ toast('내 링크예요. 친구에게 보내주세요'); return false; }
  if(!put(K.friends,[...loadFriends().filter(x=>x.id!==f.id),f])){ toast(FAIL); return false; } toast(f.n+'님의 진행 상황을 받았어요'); return true;
}
function initBoard(){
  const inp=byId('shareLinkInput'); if(!inp) return; const nick=byId('nick'); nick.value=state.settings.nickname;
  const link=()=> inp.value=location.origin+'/board.html?d='+encodeURIComponent(b64encode(myProgress()));
  nick.onchange=()=>{ if(commitSettings({nickname:nick.value.trim()})){ render(); toast('닉네임을 저장했어요'); } };
  byId('copyLinkBtn').onclick=async()=>{ link(); toast(await copyText(inp.value,inp)?'링크를 복사했어요. 친구에게 붙여넣어 보내세요':'복사하지 못했어요. 링크를 길게 눌러 복사해주세요'); };
  byId('shareBtn').hidden=!navigator.share; byId('shareBtn').onclick=()=>{ link(); navigator.share({title:'책장',text:'올해 독서 목표를 같이 채워봐요',url:inp.value}).catch(()=>{}); };
  const code=new URLSearchParams(location.search).get('d'); if(code!==null){ acceptCode(code); history.replaceState({},'',location.pathname); }
  byId('pasteAddBtn').onclick=()=>{ const raw=byId('pasteInput').value.trim(); if(!raw) return toast('친구에게 받은 링크를 붙여넣어주세요'); const m=raw.match(/[?&]d=([^&\s]+)/); let c=raw; if(m) try{ c=decodeURIComponent(m[1]); }catch(e){} if(acceptCode(c)){ byId('pasteInput').value=''; render(); } };
  function render(){ link(); const me=myProgress(), fr=loadFriends(), all=[...fr,me].sort((a,b)=>b.c/b.g-a.c/a.g);
    byId('lbList').innerHTML=all.map((e,i)=>{ const p=Math.min(100,Math.round(e.c/e.g*100)), my=e.id===state.myId, d=!my&&e.t?dstr(new Date(e.t)):''; return `<div class="lb-row"><div class="lb-rank">${i+1}</div><div class="lb-name">${esc(e.n)}${my&&e.n!=='나'?' (나)':''}${d?`<small>${+d.slice(5,7)}월 ${+d.slice(8)}일 기준</small>`:''}</div><div class="lb-bar-wrap"><div class="lb-bar" style="width:${p}%"></div></div><div class="lb-num">${e.c}/${e.g}권</div>${my?'<span class="lb-sp"></span>':`<button class="lb-del" data-del="${e.id}" aria-label="${esc(e.n)} 지우기">✕</button>`}</div>`; }).join('')+(fr.length?'':'<div class="empty-state"><div class="big">아직 함께하는 친구가 없어요</div>위의 링크를 친구에게 보내고, 친구의 링크를 받아 열면 여기에 나타나요.</div>');
    $$('.lb-del').forEach(b=>b.onclick=()=>{ put(K.friends,loadFriends().filter(f=>f.id!==b.dataset.del)); render(); }); }
  RENDER.push(render); render();
}
function initSync(){
  const ex=byId('exportCode'); if(!ex) return;
  const render=()=>{ ex.value=b64encode(exportData()); byId('exportInfo').textContent=`책 ${state.books.length}권, 올해 목표 ${goalFor(THIS_YEAR())}권이 담겨 있어요`; const t=+getRaw(K.backup); byId('backupInfo').textContent=t?`마지막 백업: ${dstr(new Date(t))}`:'아직 백업한 적이 없어요'; };
  byId('fileSave').onclick=()=>{ downloadBackup(); render(); };
  byId('fileOpen').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; let d=null; try{ d=JSON.parse(await f.text()); }catch(_){} if(importData(d)) renderAll(); };
  byId('copyExportBtn').onclick=async()=>{ const ok=await copyText(ex.value,ex); if(ok){ markBackup(); render(); } toast(ok?'코드를 복사했어요':'복사하지 못했어요. 파일로 저장해보세요'); };
  byId('importBtn').onclick=()=>{ const raw=byId('importCode').value.trim(); if(!raw) return toast('코드를 붙여넣어주세요'); let d=null; try{ d=b64decode(raw); }catch(e){} if(importData(d)){ byId('importCode').value=''; renderAll(); } };
  byId('wipeBtn').onclick=()=>{ if(!confirm('이 기기의 독서 기록을 모두 지울까요? 백업 파일이 없으면 되살릴 수 없어요.')) return; [K.books,K.settings,K.log,K.deleted,K.friends,K.timer,K.backup,K.myid].forEach(k=>{ try{ DB.removeItem(k); }catch(e){} }); loadAll(); renderAll(); toast('모두 지웠어요'); };
  RENDER.push(render); render();
}
document.addEventListener('DOMContentLoaded',()=>{ initCalendar(); initStats(); initBoard(); initSync(); });
