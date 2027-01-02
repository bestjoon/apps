'use strict';
const $=s=>document.querySelector(s),app=$('#app'),KEY='study-en-v1';
const load=()=>{try{return Object.assign({w:{},d:{},g:{},t:{},p:{},r:{},q:{}},JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return{w:{},d:{},g:{},t:{},p:{},r:{},q:{}}}};
let S=load();const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const pad=n=>String(n).padStart(2,'0'),ymd=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d)};
const nice=s=>{const[y,m,d]=s.split('-').map(Number);return`${m}월 ${d}일(${'일월화수목금토'[new Date(y,m-1,d).getDay()]})`};
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ALL=DAYS.flatMap((d,i)=>d.words.map(w=>Object.assign(w,{day:i}))),BY=Object.fromEntries(ALL.map(w=>[w.w,w]));
// 품사 표시: 색 동그라미. 두 가지로 쓰이는 단어는 동그라미도 두 개
const POSN={명:'명사',동:'동사',형:'형용사',부:'부사',전:'전치사',접:'접속사'},PI=Object.keys(POSN);
const pos=w=>`<span class="ps">${w.pos.split(' ').map(x=>`<abbr class="p${PI.indexOf(x)}" role="img" aria-label="${POSN[x]}" title="${POSN[x]}">${x}</abbr>`).join('')}</span>`;
const PASS=.8,BOX=[0,1,3,7,14];
const spk='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/></svg>';
const xic='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

// 발음: 기기에 들어 있는 영어 음성을 쓴다
let voice=null;const pick=()=>{const v=speechSynthesis.getVoices();voice=v.find(x=>/en[-_]US/i.test(x.lang)&&/Samantha|Google|Ava|Aria|Jenny/i.test(x.name))||v.find(x=>/en[-_]US/i.test(x.lang))||v.find(x=>/^en/i.test(x.lang))||null};
const canSay='speechSynthesis'in window;if(canSay){pick();speechSynthesis.onvoiceschanged=pick}
function say(t,rate=.9){if(!canSay)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';if(voice)u.voice=voice;u.rate=rate;speechSynthesis.speak(u)}

// 단어 기억 상태: 맞히면 다음 복습이 1, 3, 7, 14일 뒤로 늦춰지고 틀리면 오늘로 돌아온다
function mark(w,ok){const r=S.w[w]||{b:0,n:0,x:0},t=ymd();r.n++;if(!ok){r.x++;r.b=0;r.due=t;r.last=''}else if(r.last!==t){r.b=Math.min(r.b+1,4);r.due=plus(BOX[r.b]);r.last=t}S.w[w]=r;save()}
const due=()=>ALL.filter(w=>S.w[w.w]&&S.w[w.w].due<=ymd());
const passed=(r,n)=>r&&r.best/n>=PASS;
function put(map,k,ok,n){const r=map[k]||{best:0,n,c:0};r.c++;r.n=n;r.best=Math.max(r.best,ok);r.at=ymd();map[k]=r;save()}

// 오늘 할 일: 날짜에 맞는 학습일. 금요일이나 주말에는 그 주 복습
function today(){const t=ymd();let i=0;DAYS.forEach((d,k)=>{if(d.date<=t)i=k});return{i,exact:DAYS[i].date===t,before:t<DAYS[0].date}}
const link=(h,a,b,e='',ok)=>`<a class="it" href="${h}"><div class="g"><b>${a}</b><span>${b}</span></div><div class="e${ok?' ok':''}">${e}</div></a>`;
const res=(r,n)=>r?`${r.best}/${n}${passed(r,n)?' 통과':''}`:'';

function home(){
  const{i,exact,before}=today(),d=DAYS[i],g0=GRAMMAR.findIndex(x=>x.date===ymd()),g=g0>=0?g0:GRAMMAR.findIndex(x=>x.date===d.date),n=due().length,done=DAYS.filter((_,k)=>passed(S.d[k],15)).length,rev=!exact&&!before,pi=podToday(),ti=pi<0?-1:TALKS.findIndex(x=>x.date===PODS[pi].date);
  app.innerHTML=`<h1>${nice(ymd())}</h1><p class="sub">${before?'첫 학습일은 1월 4일(월)입니다. 미리 해 봐도 좋아요.':exact?`${d.week}주차, ${i+1}일차 학습일입니다.`:`${d.week}주차에 배운 것을 복습하는 날입니다.`}</p>
  <div class="bar" role="img" aria-label="29일 중 ${done}일 통과"><i style="width:${done/29*100}%"></i></div><p class="sub">29일 중 ${done}일 통과</p>
  <h2>오늘 할 일</h2><div class="list">
  ${n?link('#/quiz/due','복습할 단어',`틀렸거나 다시 볼 때가 된 단어`,`${n}개`):''}
  ${rev?link(`#/quiz/week/${d.week}`,`${d.week}주차 단어 테스트`,'그 주 단어에서 20문제',res(S.t[d.week],20),passed(S.t[d.week],20)):''}
  ${pi>=0?link(`#/pod/${pi}`,`팟캐스트: ${PODS[pi].title}`,`${mins(PODS[pi].dur)} 듣기, 화면으로 내용 보기`,podRes(pi),podDone(pi)):''}
  ${link(`#/cards/${i}`,`단어 카드: ${d.theme}`,`${i+1}일차 단어 15개 보고 듣기`,S.d[i]&&S.d[i].seen?'봤어요':'')}
  ${link(`#/quiz/day/${i}`,'단어 퀴즈','15문제, 12개 이상 맞으면 통과',res(S.d[i]&&S.d[i].c?S.d[i]:null,15),passed(S.d[i],15))}
  ${QUIZ2[d.date]?link(`#/quiz/two/${i}`,'단어 퀴즈 2','새 문장으로 15문제',res(S.q[d.date],15),passed(S.q[d.date],15)):''}
  ${g>=0?link(`#/g/${g}`,`문법: ${GRAMMAR[g].title}`,`설명 읽고 문제 ${GRAMMAR[g].q.length}개`,res(S.g[g],GRAMMAR[g].q.length),passed(S.g[g],GRAMMAR[g].q.length)):''}
  ${ti>=0?link(`#/talk/${ti}`,`역할 대화: ${TALKS[ti].title}`,`${TALKS[ti].who}와 영어로 말하기, 7문장`,res(S.r[TALKS[ti].date],7),passed(S.r[TALKS[ti].date],7)):''}</div>`;
}
let wk=0;
function words(){
  if(!wk)wk=DAYS[today().i].week;
  app.innerHTML=`<h1>단어</h1><p class="sub">8주 동안 435개, 하루 15개</p><p class="legend">${PI.map((x,i)=>`<span><abbr class="p${i}" aria-hidden="true">${x}</abbr>${POSN[x]}</span>`).join('')}</p><div class="weeks">${[1,2,3,4,5,6,7,8].map(k=>`<button data-w="${k}" class="${k===wk?'on':''}" aria-pressed="${k===wk}">${k}주</button>`).join('')}</div>
  <div class="list">${DAYS.map((d,i)=>d.week===wk?link(`#/day/${i}`,`${i+1}일차 ${d.theme}`,nice(d.date),res(S.d[i]&&S.d[i].c?S.d[i]:null,15),passed(S.d[i],15)):'').join('')}
  ${link(`#/quiz/week/${wk}`,`${wk}주차 단어 테스트`,'그 주 단어에서 20문제',res(S.t[wk],20),passed(S.t[wk],20))}</div>`;
  app.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{wk=+b.dataset.w;words()});
  const on=$('.weeks .on');on.parentNode.scrollLeft=on.offsetLeft-120;
}
function day(i){
  const d=DAYS[i];if(!d)return go('#/words');
  app.innerHTML=`<p class="sub"><a href="#/words" style="color:var(--a)">단어 목록</a></p><h1>${d.theme}</h1><p class="sub">${i+1}일차, ${nice(d.date)}</p><div class="row acts" style="margin:10px 0 18px"><a class="btn" href="#/cards/${i}">카드로 외우기</a><a class="btn pri" href="#/quiz/day/${i}">퀴즈 풀기</a>${QUIZ2[d.date]?`<a class="btn pri" href="#/quiz/two/${i}">퀴즈 풀기 2</a>`:''}</div>
  <div class="list">${d.words.map(w=>`<div class="it word"><div class="g"><b>${w.w}<span class="ipa">[${w.ipa}]</span></b><span>${pos(w)} ${w.m}</span><span class="ex" lang="en">${esc(w.ex)}</span><span>${w.ko}</span></div><button class="ic" data-s="${w.w}" aria-label="${w.w} 발음 듣기">${spk}</button></div>`).join('')}</div>`;
  app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>say(b.dataset.s));
}
const bar=(k,n)=>`<div class="top"><button class="ic" id="quit" aria-label="그만하기">${xic}</button><div class="bar"><i style="width:${k/n*100}%"></i></div><div class="n">${Math.min(k+1,n)}/${n}</div></div>`;
const quit=h=>{$('#quit').onclick=()=>go(h)};

function cards(i){
  const d=DAYS[i];if(!d)return go('#/words');let k=0,open=false;
  const draw=()=>{const w=d.words[k];
    app.innerHTML=bar(k,15)+`<button class="flash" id="f" aria-label="카드 뒤집기"><span class="w">${w.w}</span><span class="ipa">[${w.ipa}]</span>${open?`<span class="m">${pos(w)} ${w.m}</span><span class="ex" lang="en">${esc(w.ex)}</span><span class="ko">${w.ko}</span>`:'<span class="hint">뜻을 떠올린 다음 카드를 누르세요<span class="kb"><kbd>Space</kbd> 뜻 보기, 다음 <kbd>←</kbd> 이전 <kbd>S</kbd> 발음</span></span>'}</button>
    <div class="tools"><button id="s1">${spk.replace('<svg','<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"')}단어</button><button id="s2">천천히</button>${open?'<button id="s3">예문</button>':''}</div>
    <div class="row"><button id="p" ${k?'':'disabled style="opacity:.35"'}>이전</button><button class="pri" id="n">${!open?'뜻 보기':k<14?'다음':'퀴즈 풀기'}</button></div>`;
    quit('#/day/'+i);$('#f').onclick=()=>{open=!open;draw()};$('#s1').onclick=()=>say(w.w);$('#s2').onclick=()=>say(w.w,.5);if(open)$('#s3').onclick=()=>say(w.ex);
    $('#p').onclick=()=>{k--;open=false;draw()};
    $('#n').onclick=()=>{if(!open){open=true;draw()}else if(k<14){k++;open=false;draw();say(d.words[k].w)}else{S.d[i]=Object.assign({best:0,n:15,c:0},S.d[i],{seen:1});save();go('#/quiz/day/'+i)}}};
  draw();
}

// 단어 문제 만들기
const parts=m=>m.replace(/\(.*?\)|\[.*?\]/g,'').split(',').map(x=>x.trim());
function wrongs(w,n=3){const p=parts(w.m),f=x=>x!==w&&!parts(x.m).some(a=>p.includes(a)),same=shuf(ALL.filter(x=>f(x)&&x.pos.split(' ')[0]===w.pos.split(' ')[0])),near=same.filter(x=>Math.abs(x.day-w.day)<5),out=[];
  for(const x of[...near,...same,...shuf(ALL.filter(f))]){if(out.length===n)break;if(!out.includes(x)&&!out.some(o=>parts(o.m).some(a=>parts(x.m).includes(a))))out.push(x)}return out}
function wq(w,kind){
  const re=new RegExp('\\b'+w.w+'\\b','i');if(kind==='blank'&&!re.test(w.ex))kind='en';if(kind==='hear'&&!canSay)kind='ko';
  const o=shuf([w,...wrongs(w)]),base={w,ans:w.w,why:`<b>${w.w} <span class="ipa">[${w.ipa}]</span></b>${pos(w)} ${w.m}<br><span lang="en">${esc(w.ex)}</span><br><span class="sub">${w.ko}</span>`};
  if(kind==='ko')return{...base,t:'c',q:`<small>뜻을 고르세요</small>${w.w}`,say:w.w,o:o.map(x=>x.m),ans:w.m};
  if(kind==='hear')return{...base,t:'c',q:'<small>잘 듣고 뜻을 고르세요</small>',say:w.w,auto:1,o:o.map(x=>x.m),ans:w.m};
  if(kind==='en')return{...base,t:'c',q:`<small>영어로 고르세요</small>${w.m}`,o:o.map(x=>x.w)};
  if(kind==='blank')return{...base,t:'c',q:`<small>${w.ko}</small><i lang="en">${esc(w.ex).replace(re,'_____')}</i>`,o:o.map(x=>x.w)};
  return{...base,t:'s',q:`<small>영어로 쓰세요. ${w.w[0]}로 시작하는 ${w.w.length}글자</small>${w.m}`};
}
const KINDS=['ko','blank','hear','en','spell'];
function quiz(type,id){
  let ws,back='#/',title,fin;
  if(type==='day'){const d=DAYS[id];if(!d)return go('#/words');ws=shuf(d.words);back='#/day/'+id;title=`${+id+1}일차 단어 퀴즈`;fin=(ok,n)=>{const r=S.d[id]||{};put(S.d,id,ok,n);if(r.seen)S.d[id].seen=1;save()}}
  else if(type==='two'){const d=DAYS[id],L=d&&QUIZ2[d.date];if(!L)return go('#/words');
    return run(shuf(L).map(([w,t,a,b,c,e])=>{const x=BY[w],y=`<br>${w} <span class="ipa">[${x.ipa}]</span> ${pos(x)} ${x.m}`;return t==='o'?{t,w:x,q:`<small>단어를 순서대로 누르세요</small>${a}`,o:shuf(b),ans:c,why:`<b lang="en">${c}</b>${e}${y}`}:{t,w:x,q:`<small>${a}</small><i>${b}</i>`,o:shuf(c),ans:c[0],why:`<b>${c[0]}</b>${e}${y}`}}),{back:'#/day/'+id,title:`${+id+1}일차 단어 퀴즈 2`,fin:(ok,n)=>put(S.q,d.date,ok,n)})}
  else if(type==='week'){ws=shuf(DAYS.filter(d=>d.week===+id).flatMap(d=>d.words)).slice(0,20);if(!ws.length)return go('#/words');title=`${id}주차 단어 테스트`;fin=(ok,n)=>put(S.t,id,ok,n)}
  else{ws=shuf(due()).slice(0,20);title='단어 복습';if(!ws.length)return go('#/')}
  const ks=shuf(ws.map((_,i)=>KINDS[i%5]));
  run(ws.map((w,i)=>wq(w,ks[i])),{back,title,fin,words:1});
}
function gram(){
  app.innerHTML=`<h1>문법</h1><p class="sub">설명을 읽고 문제 15개를 풉니다.</p><h2>1주차</h2><div class="list">${GRAMMAR.map((g,i)=>link(`#/g/${i}`,g.title,nice(g.date),res(S.g[i],g.q.length),passed(S.g[i],g.q.length))).join('')}</div><p class="sub" style="margin-top:14px">2주차부터는 교재가 나오는 대로 추가됩니다.</p>`;
}
function gday(i){
  const g=GRAMMAR[i];if(!g)return go('#/grammar');
  app.innerHTML=`<p class="sub"><a href="#/grammar" style="color:var(--a)">문법 목록</a></p><h1>${g.title}</h1><p class="sub" style="margin-bottom:16px">${nice(g.date)}</p><div class="gc">${g.cards.map(c=>`<section class="cardx"><h3>${c[0]}</h3>${c[1]}</section>`).join('')}</div><a class="btn pri full" href="#/gq/${i}">문제 풀기</a>`;
}
function gquiz(i){
  const g=GRAMMAR[i];if(!g)return go('#/grammar');
  run(g.q.map(q=>({t:q[0],q:q[0]==='c'?q[1].replace(/^(.*?)<i>/,'<small>$1</small><i>'):`<small>단어를 순서대로 누르세요</small>${q[1]}`,o:q[1].includes('품사는?')?shuf([q[3],...shuf(q[2].filter(x=>x!==q[3])).slice(0,3)]):q[0]==='o'?shuf(q[2]):q[2],ans:q[3],why:`<b>${q[3]}</b>${q[4]}`})),{back:'#/g/'+i,title:g.title,fin:(ok,n)=>put(S.g,i,ok,n)});
}

// 문제 풀이 화면
function run(Q,opt){
  let k=0,ok=0;const miss=[];document.body.classList.add('run');
  const norm=s=>s.toLowerCase().replace(/[.?!]/g,'').replace(/\s+/g,' ').trim();
  const draw=()=>{
    const q=Q[k];if(!q)return end();let got=[];
    app.innerHTML=bar(k,Q.length)+`<div class="ask">${q.q}${q.say?`<div style="margin-top:10px"><button class="ic" id="say" aria-label="발음 듣기">${spk}</button></div>`:''}</div><div id="a"></div><p class="kb">${q.t==='c'?'<kbd>1</kbd>~<kbd>4</kbd> 고르기 ':''}<kbd>Enter</kbd> ${q.t==='c'?'다음':'확인, 다음'}</p><div class="fb" id="fb" aria-live="polite"></div>`;
    quit(opt.back);scrollTo(0,0);if(q.say){$('#say').onclick=()=>say(q.say);if(q.auto)say(q.say)}
    const A=$('#a'),F=$('#fb');
    const done=good=>{if(good)ok++;else miss.push(q);if(q.w)mark(q.w.w,good);
      F.innerHTML=`<div class="t ${good?'good':'bad'}"><b>${good?'맞았어요':'다시 볼 문제예요'}</b>${q.why}</div><button class="pri full" id="nx">${k<Q.length-1?'다음':'결과 보기'}</button>`;
      const n=$('#nx');n.onclick=()=>{k++;draw()};n.focus({preventScroll:true});n.scrollIntoView({block:'nearest'});if(q.w&&!q.auto)say(q.w.w)};
    if(q.t==='c'){A.className='opts'+(q.o.every(x=>x.length<9)?' two':'');A.innerHTML=q.o.map(x=>`<button>${esc(x)}</button>`).join('');const B=[...A.children];
      B.forEach((b,j)=>b.onclick=()=>{B.forEach((c,m)=>{c.disabled=true;if(q.o[m]===q.ans)c.classList.add('r')});const g=q.o[j]===q.ans;if(!g)b.classList.add('x');done(g)})}
    else if(q.t==='s'){A.innerHTML='<form><input type="text" id="in" aria-label="영어 단어" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="en"><button class="pri full" style="margin-top:12px">확인</button></form>';const f=A.firstChild,I=$('#in');I.focus({preventScroll:true});
      f.onsubmit=e=>{e.preventDefault();if(!I.value.trim())return I.focus();I.disabled=true;f.lastChild.remove();done(norm(I.value)===norm(q.ans))}}
    else{const paint=()=>{A.innerHTML=`<div class="slot" aria-label="만든 문장">${got.map((x,j)=>`<button data-j="${j}">${esc(q.o[x])}</button>`).join('')}</div><div class="chips">${q.o.map((x,j)=>`<button data-i="${j}" ${got.includes(j)?'disabled':''}>${esc(x)}</button>`).join('')}</div>${got.length?'<button class="pri full" id="ck" style="margin-top:20px">확인</button>':''}`;
        A.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{got.push(+b.dataset.i);paint()});A.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{got.splice(+b.dataset.j,1);paint()});
        if(got.length)$('#ck').onclick=()=>{const g=norm(got.map(x=>q.o[x]).join(' '))===norm(q.ans);A.querySelectorAll('button').forEach(b=>b.disabled=true);$('#ck').remove();done(g)}};paint()}
  };
  const end=()=>{const n=Q.length;if(opt.fin){opt.fin(ok,n);opt.fin=null}const p=ok/n>=PASS;
    app.innerHTML=`<div class="score"><p>${opt.title}</p><b>${ok}/${n}</b><p class="sub" style="margin-top:8px">${ok===n?'모두 맞았어요.':p?'통과했어요. 틀린 것만 한 번 더 보세요.':`${Math.ceil(n*PASS)}개 이상 맞으면 통과예요. 틀린 것부터 다시 볼까요?`}</p></div>
    <div class="step">${miss.length?'<button class="pri full" id="re">틀린 문제 다시 풀기</button>':''}<a class="btn full${miss.length?'':' pri'}" href="#/" >오늘 할 일로</a></div>
    ${miss.length?`<h2>틀린 문제</h2><div class="list">${miss.map(q=>`<div class="it"><div class="g">${q.why}</div></div>`).join('')}</div>`:''}`;scrollTo(0,0);
    if(miss.length)$('#re').onclick=()=>run(opt.words?shuf(miss).map(q=>wq(q.w,shuf(KINDS)[0])):shuf(miss),{...opt,title:'틀린 문제 다시 풀기',fin:null})};
  draw();
}

function record(){
  const seen=Object.keys(S.w).length,strong=Object.values(S.w).filter(r=>r.b>=3).length,hard=Object.entries(S.w).filter(([w,r])=>r.x>1&&BY[w]).sort((a,b)=>b[1].x-a[1].x).slice(0,10);
  const rows=DAYS.map((d,i)=>{const g=GRAMMAR.findIndex(x=>x.date===d.date),a=S.d[i]&&S.d[i].c?`단어 ${S.d[i].best}/15`:'',b=g>=0&&S.g[g]?`문법 ${S.g[g].best}/${S.g[g].n}`:'';const c=S.q[d.date]?`단어 2 ${S.q[d.date].best}/15`:'';return a||b||c?{i,d,txt:[a,c,b].filter(Boolean).join(', '),at:(S.d[i]&&S.d[i].at)||(S.q[d.date]||S.g[g]).at}:null}).filter(Boolean);
  const extra=GRAMMAR.map((g,i)=>[g,i]).filter(([g,i])=>S.g[i]&&!DAYS.some(d=>d.date===g.date)),tests=Object.entries(S.t),heard=PODS.filter((_,i)=>podDone(i)).length,spoke=TALKS.filter(x=>S.r[x.date]);
  app.innerHTML=`<h1>기록</h1><p class="sub">퀴즈에 나온 단어 ${seen}개, 오래 기억한 단어 ${strong}개, 끝까지 들은 팟캐스트 ${heard}편, 역할 대화 ${spoke.length}편</p>
  <h2>학습일별 최고 점수</h2>${rows.length||tests.length||extra.length?`<div class="list">${rows.map(r=>link(`#/day/${r.i}`,`${r.i+1}일차 ${r.d.theme}`,r.txt,nice(r.at).replace(/\(.*/,''))).join('')}${extra.map(([g,i])=>link(`#/g/${i}`,`${nice(g.date)} 문법`,`${g.title} ${S.g[i].best}/${S.g[i].n}`,nice(S.g[i].at).replace(/\(.*/,''))).join('')}${tests.map(([w,r])=>link(`#/quiz/week/${w}`,`${w}주차 단어 테스트`,`${r.best}/20`,nice(r.at).replace(/\(.*/,''))).join('')}</div>`:'<p class="sub">아직 푼 퀴즈가 없어요. 오늘 할 일부터 시작해 보세요.</p>'}
  ${hard.length?`<h2>자주 틀리는 단어</h2><div class="list">${hard.map(([w,r])=>`<div class="it"><div class="g"><b>${w}</b><span>${pos(BY[w])} ${BY[w].m}</span></div><div class="e">${r.x}번 틀림</div></div>`).join('')}</div>`:''}
  <h2>기록 보내기와 옮기기</h2><p class="sub">기록은 지금 쓰는 기기에만 저장되어 휴대폰과 PC의 기록은 따로 쌓입니다. 옮기려면 백업을 복사해 다른 기기에서 불러오세요.</p>
  <div class="step"><button id="sh" class="full">부모님께 기록 보내기</button><div class="row"><button id="bk">백업 복사</button><button id="rs">백업 불러오기</button></div><div id="io" aria-live="polite"></div></div>`;
  const io=$('#io'),copy=async(t,msg)=>{try{await navigator.clipboard.writeText(t);io.innerHTML=`<p>${msg}</p>`}catch(e){io.innerHTML='<p>아래 글을 길게 눌러 복사하세요.</p><textarea readonly></textarea>';io.lastChild.value=t;io.lastChild.select()}};
  $('#sh').onclick=async()=>{const t=`영어 학습 기록 (${nice(ymd())})\n`+([...rows.map(r=>`${r.i+1}일차 ${r.d.theme}: ${r.txt}`),...extra.map(([g,i])=>`문법 ${g.title}: ${S.g[i].best}/${S.g[i].n}`),...tests.map(([w,r])=>`${w}주차 단어 테스트: ${r.best}/20`)].join('\n')||'아직 푼 퀴즈가 없습니다.')+`\n끝까지 들은 팟캐스트: ${heard}편`+spoke.map(x=>`\n역할 대화 ${x.title}: ${S.r[x.date].best}/${S.r[x.date].n}`).join('')+(hard.length?`\n자주 틀리는 단어: ${hard.map(x=>x[0]).join(', ')}`:'');
    if(navigator.share){try{await navigator.share({text:t});return}catch(e){if(e.name==='AbortError')return}}copy(t,'기록을 복사했습니다. 메신저에 붙여 넣으세요.')};
  $('#bk').onclick=()=>copy(JSON.stringify(S),'백업을 복사했습니다. 메모장이나 메신저에 붙여 넣어 보관하세요.');
  $('#rs').onclick=()=>{io.innerHTML='<p>복사해 둔 백업을 붙여 넣으세요. 지금 기록은 백업 내용으로 바뀝니다.</p><textarea aria-label="백업 내용"></textarea><button class="pri full" style="margin-top:10px">불러오기</button><p id="er"></p>';io.querySelector('button').onclick=()=>{try{const o=JSON.parse(io.querySelector('textarea').value);if(!['w','d','g','t'].every(k=>o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])))throw 0;S=Object.assign({p:{},r:{},q:{}},o);save();record()}catch(e){$('#er').textContent='백업 내용이 맞지 않습니다. 전체를 복사했는지 확인하세요.'}}};
}

// 팟캐스트: 음성 파일과 화면 자료(podcast.js 목록, audio/*.json 장면과 대본)
const au=new Audio();au.preload='metadata';let cur=-1;
const mins=s=>`${Math.round(s/60)}분`,clock=s=>`${s/60|0}:${pad(s%60|0)}`,pk=i=>PODS[i].date,podDone=i=>!!(S.p[pk(i)]||{}).done;
const podRes=i=>{const r=S.p[pk(i)];return!r?'':r.done?'들었어요':r.t>5?`${clock(r.t)}부터`:''};
function podToday(){const t=ymd();let k=-1;PODS.forEach((p,i)=>{if(p.date<=t)k=i});if(k<0)return 0;const a=new Date(t),b=new Date(pk(k));return(a-b)/864e5<7-((b.getDay()+6)%7)?k:-1}
function pods(){
  app.innerHTML=`<h1>듣기</h1><p class="sub">그날 배울 단어와 문법을 팟캐스트로 듣습니다. 들으면서 화면으로 내용을 볼 수 있어요.</p><h2>1주차</h2><div class="list">${PODS.map((p,i)=>link(`#/pod/${i}`,p.title,`${nice(p.date)}, ${mins(p.dur)}`,podRes(i),podDone(i))).join('')}</div><p class="sub" style="margin-top:14px">2주차부터는 교재가 나오는 대로 추가됩니다. 목소리는 AI로 만들었습니다.</p>`;
}
const ACACHE='study-audio',ico={play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',back:'<path d="M4 5v5h5M4.5 10a8 8 0 111 6"/>',fwd:'<path d="M20 5v5h-5M19.5 10a8 8 0 10-1 6"/>'},svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>`;
async function pod(i){
  const P=PODS[i];if(!P)return go('#/pods');cur=i;
  const top=`<div class="top"><button class="ic" id="quit" aria-label="닫기">${xic}</button><div class="g"><b>${P.title}</b><span class="sub">${nice(P.date)}</span></div><button id="dl" class="sm">저장</button></div>`;
  app.innerHTML=top+'<p class="sub">불러오는 중입니다.</p>';quit('#/pods');
  let D;try{const r=await fetch(P.src.replace('.mp3','.json'));if(!r.ok)throw 0;D=await r.json()}catch(e){if(cur===i){app.innerHTML=top+'<p>불러오지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.</p>';quit('#/pods');$('#dl').remove()}return}
  if(cur!==i)return;
  const L=D.ln,C=D.ch,chOf=t=>{let k=0;C.forEach((c,j)=>{if(c[0]<=t+.05)k=j});return k},NAME={T:'선생님',S:'학생',E:''};
  const veil=L.map(l=>/퀴즈|빠르게/.test(C[chOf(l[0])][1])),dup=L.map((l,j)=>j>1&&l[1]==='E'&&L[j-2][2]===l[2]&&L[j-2][3]===l[3]&&!!D.sc[l[3]].w);
  let html='',pc=-1;L.forEach((l,j)=>{const c=chOf(l[0]);if(c!==pc){html+=`<h3>${C[c][1]}</h3>`;pc=c}if(dup[j])return;html+=`<button class="ln ${l[1]}${veil[j]?' veil':''}" data-j="${j}">${NAME[l[1]]?`<small>${NAME[l[1]]}</small>`:''}<span${l[1]==='E'?' lang="en"':''}>${l[2]}</span></button>`});
  app.innerHTML=top+`<div class="weeks chs">${C.map((c,j)=>`<button data-c="${j}">${c[1].replace(/ 60개.*/,' 60개')}</button>`).join('')}</div><section class="scene" id="sc" aria-live="off"></section><div class="tx" id="tx">${html}</div>
  <div class="pl"><input type="range" id="sk" min="0" max="${P.dur}" step="1" value="0" aria-label="재생 위치"><div class="tm"><span id="t0">0:00</span><span>${clock(P.dur)}</span></div>
  <div class="ct"><button id="sp" class="sm" aria-label="재생 속도">1배속</button><button class="ic" id="b10" aria-label="10초 뒤로">${svg('back')}</button><button class="ic pri big" id="pp" aria-label="재생">${svg('play')}</button><button class="ic" id="f10" aria-label="10초 앞으로">${svg('fwd')}</button><button id="fo" class="sm" aria-pressed="false">크게 보기</button></div><p class="kb"><kbd>Space</kbd> 재생, 멈춤 <kbd>←</kbd> <kbd>→</kbd> 10초 이동</p><p id="pe" class="sub" role="status"></p></div>`;
  quit('#/pods');const tx=$('#tx'),sc=$('#sc');let ls=-2,lk='',lc=-1,far=0,hold=0,drag=false;
  const saved=S.p[pk(i)]||{t:0};if(au.dataset.k!==P.src){au.src=P.src;au.dataset.k=P.src}
  const start=saved.t>5&&saved.t<P.dur-5?saved.t:0;far=start;
  const scene=(k,show)=>{const x=D.sc[k];if(!x)return;if(x.w){const w=BY[x.w],hide=x.of>15&&!show;sc.className='scene wd';sc.innerHTML=`<span class="cnt">${x.n}/${x.of}</span><div class="w" lang="en">${w.w}</div><div class="ipa">[${w.ipa}]</div><div class="m">${hide?'뜻을 말해 보세요':`${pos(w)} ${w.m}`}</div>${x.of>15?'':`<div class="ex" lang="en">${esc(w.ex)}</div><div class="ko">${w.ko}</div>`}`}else{sc.className='scene cardx';sc.innerHTML=`<h3>${x.h}</h3><div>${x.b}</div>`}};
  const tick=()=>{if(cur!==i)return;const t=au.readyState?au.currentTime:start;far=Math.max(far,t);let j=-1;for(let k=0;k<L.length&&L[k][0]<=t+.05;k++)j=k;
    // 판서가 대사보다 먼저 바뀌는 곳: 다음 대사 0.3초 전에 화면을 바꾼다
    let sj=j;if(j+1<L.length&&L[j+1][0]-t<.3)sj=j+1;if(sj<0)sj=0;const show=L[sj][1]==='T',kk=L[sj][3]+(D.sc[L[sj][3]].of>15?'-'+show:'');if(kk!==lk){lk=kk;scene(L[sj][3],show)}
    if(j!==ls){ls=j;let q=j;while(q>0&&dup[q])q-=1;tx.querySelectorAll('.ln').forEach(b=>{const n=+b.dataset.j;b.classList.toggle('on',n===q);if(veil[n])b.classList.toggle('veil',L[n][0]>far+.05)});
      const on=tx.querySelector('.on');if(on&&Date.now()>hold)tx.scrollTo({top:on.offsetTop-tx.offsetTop-tx.clientHeight/3,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
    const c=chOf(t);if(c!==lc){lc=c;app.querySelectorAll('[data-c]').forEach(b=>{const on=+b.dataset.c===c;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(on)b.parentNode.scrollLeft=b.offsetLeft-b.parentNode.offsetLeft-60})}
    if(!drag)$('#sk').value=t;$('#t0').textContent=clock(drag?+$('#sk').value:t)};
  const keep=()=>{const r=S.p[pk(i)]||{};r.t=Math.floor(au.currentTime);r.at=ymd();S.p[pk(i)]=r;save()};
  const seek=t=>{t=Math.max(0,Math.min(P.dur-1,t));hold=0;ls=-2;if(au.readyState){au.currentTime=t;tick()}else au.addEventListener('loadedmetadata',()=>{au.currentTime=t;tick()},{once:true})};
  const play=()=>{$('#pe').textContent='';const q=au.play();if(q)q.catch(e=>{if(e.name!=='AbortError'&&cur===i)$('#pe').textContent='재생하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'})};
  const btn=()=>{const b=$('#pp');if(cur!==i||!b)return;b.innerHTML=svg(au.paused?'play':'pause');b.setAttribute('aria-label',au.paused?'재생':'일시 정지')};
  let last=0;au.ontimeupdate=()=>{tick();if(cur===i&&Math.abs(au.currentTime-last)>5){last=au.currentTime;keep()}};au.onplay=btn;au.onpause=()=>{btn();if(au.currentTime>1)keepFor(i)};
  const keepFor=n=>{const r=S.p[pk(n)]||{};r.t=Math.floor(au.currentTime);r.at=ymd();S.p[pk(n)]=r;save()};
  au.onended=()=>{const r=S.p[pk(i)]||{};r.done=1;r.t=0;r.at=ymd();S.p[pk(i)]=r;save();btn()};
  au.onerror=()=>{if(cur===i)$('#pe').textContent='음성을 불러오지 못했습니다. 인터넷 연결을 확인하세요.'};
  let rate=S.rate||1;const setR=()=>{au.defaultPlaybackRate=au.playbackRate=rate;$('#sp').textContent=`${rate}배속`};setR();$('#sp').onclick=()=>{rate={.8:1,1:1.2,1.2:.8}[rate]||1;S.rate=rate;save();setR()};
  $('#pp').onclick=()=>au.paused?play():au.pause();$('#b10').onclick=()=>seek(au.currentTime-10);$('#f10').onclick=()=>seek(au.currentTime+10);
  $('#sk').oninput=()=>{drag=true;$('#t0').textContent=clock(+$('#sk').value)};$('#sk').onchange=()=>{drag=false;seek(+$('#sk').value)};
  app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{seek(C[+b.dataset.c][0]);play()});
  tx.onclick=e=>{const b=e.target.closest('.ln');if(b){seek(L[+b.dataset.j][0]);play()}};['touchmove','wheel'].forEach(n=>tx.addEventListener(n,()=>{hold=Date.now()+5000},{passive:true}));
  $('#fo').onclick=e=>{const on=app.classList.toggle('focus');e.currentTarget.textContent=on?'대본 보기':'크게 보기';e.currentTarget.setAttribute('aria-pressed',on)};
  const dl=$('#dl');if(!('caches'in window))dl.remove();else{const has=async()=>!!(await(await caches.open(ACACHE)).match(P.src));const st=async()=>{dl.textContent=await has()?'저장됨':'저장';dl.setAttribute('aria-label',dl.textContent==='저장'?'기기에 저장하기':'저장한 파일 지우기')};st();
    dl.onclick=async()=>{const c=await caches.open(ACACHE);if(await has()){await c.delete(P.src);return st()}dl.disabled=true;dl.textContent='저장 중';try{const r=await fetch(P.src);if(r.status!==200)throw 0;await c.put(P.src,r);await c.add(P.src.replace('.mp3','.json'));if(cur===i)$('#pe').textContent='저장했습니다. 인터넷 없이도 들을 수 있어요.'}catch(e){if(cur===i)$('#pe').textContent='저장하지 못했습니다. 인터넷 연결과 저장 공간을 확인하세요.'}dl.disabled=false;st()}}
  if('mediaSession'in navigator){const m=navigator.mediaSession;m.metadata=new MediaMetadata({title:P.title,artist:'영어 학습',album:nice(P.date),artwork:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]});[['play',play],['pause',()=>au.pause()],['seekbackward',()=>seek(au.currentTime-10)],['seekforward',()=>seek(au.currentTime+10)],['previoustrack',()=>seek(au.currentTime-10)],['nexttrack',()=>seek(au.currentTime+10)]].forEach(([a,f])=>{try{m.setActionHandler(a,f)}catch(e){}})}
  seek(start);tick();btn();
}

// 역할 대화: 상대의 말을 듣고 영어로 대답한다. 음성 인식이 없으면 스스로 확인한다
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,ca=new Audio(),standalone=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
let rec=null,trun=0,cdone=null;
function hush(){trun++;stopClip();if(rec){const r=rec;rec=null;try{r.abort()}catch(e){}}}
function stopClip(){ca.pause();if(canSay)speechSynthesis.cancel();if(cdone){const f=cdone;cdone=null;f()}}
// 만들어 둔 음성을 재생하고, 불러오지 못하면 기기 음성으로 읽는다
const clip=(f,text)=>new Promise(ok=>{stopClip();let used=false;const end=()=>{if(cdone===end)cdone=null;ok()},bad=()=>{if(cdone!==end||used)return;used=true;say(text);setTimeout(()=>cdone===end&&end(),text.length*75+600)};cdone=end;ca.onended=()=>cdone===end&&end();ca.onerror=bad;ca.src=`audio/talk/${f}.mp3`;const p=ca.play();if(p)p.catch(e=>{if(e.name==='NotAllowedError'){if(cdone===end)end()}else if(e.name!=='AbortError')bad()})});
const first=x=>x.replace(/\{([^|}]*)[^}]*\}/g,'$1');
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const toks=x=>x.toLowerCase().replace(/[’‘`]/g,"'").replace(/\b(\d{1,2}):00\b( ?[ap]\.?m\.?)?/g,"$1 o'clock").replace(/\bp\.? ?e\b\.?/g,'pe').replace(/\b\d{1,2}\b/g,d=>NUM[+d]||d).replace(/\bcan't\b/g,'can not').replace(/n't\b/g,' not').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/\blet's\b/g,'let us').replace(/\b(he|she|it|that|what|who|where|there)'s\b/g,'$1 is').replace(/o'clock/g,'oclock').replace(/[^a-z ]/g,' ').split(/ +/).filter(Boolean);
const SOFT=new Set('hi hello emma leo yes yeah no too very okay oh so also the a an'.split(' ')),BE=['am','are','is'];
// 예시 답마다 맞은 단어의 비율을 재고 가장 가까운 것을 고른다
function judge(heard,t){
  const C=[];[...t.a.map((a,i)=>[a[0],i]),...(t.alt||[]).map(x=>{const m=/\|(\d)$/.exec(x);return m?[x.slice(0,-2),+m[1]]:[x,0]})].forEach(([x,i])=>{const m=/\{([^}]*)\}/.exec(x);(m?m[1].split('|'):['']).forEach(o=>C.push({text:m?x.replace(m[0],o):x,i,must:m?toks(o):[]}))});
  let best=null;for(const h of heard){const H=toks(h);if(!H.length)continue;for(const c of C){const E=toks(c.text),n=E.length,m=H.length,L=Array.from({length:n+1},()=>Array(m+1).fill(0)),W=w=>SOFT.has(w)?.3:1;
    for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=Math.max(L[i+1][j],L[i][j+1],E[i]===H[j]?L[i+1][j+1]+W(E[i]):0);
    const hit=Array(n).fill(false);for(let i=0,j=0;i<n&&j<m;){if(E[i]===H[j]&&L[i][j]===L[i+1][j+1]+W(E[i])){hit[i]=true;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
    const sc=L[0][0]/E.reduce((a,w)=>a+W(w),0),neg=E.includes('not')===H.includes('not'),be=E.every((w,k)=>!BE.includes(w)||hit[k]),yn=!(E[0]==='yes'&&H[0]==='no'||E[0]==='no'&&H[0]==='yes'),must=c.must.every(w=>H.includes(w)),ok=sc>=.75&&neg&&be&&yn&&must,rank=sc+(ok?2:0);
    if(!best||rank>best.rank)best={ok,rank,i:c.i,text:c.text,E,hit,neg,be,heard:h}}}
  return best}
const micI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11v1a6 6 0 0012 0v-1M12 18v3"/></svg>';
function talks(){
  app.innerHTML=`<h1>말하기</h1><p class="sub">상황 속 친구와 영어로 대화합니다. 그 주에 배운 단어와 문법을 써요. 한 편에 3~5분입니다.</p><h2>1주차</h2><div class="list">${TALKS.map((x,i)=>link(`#/talk/${i}`,x.title,`${nice(x.date)}, ${x.who}와 대화`,res(S.r[x.date],x.t.length),passed(S.r[x.date],x.t.length))).join('')}</div><p class="sub" style="margin-top:14px">2주차부터는 교재가 나오는 대로 추가됩니다. 목소리는 AI로 만들었습니다.</p>`;
}
function talk(i){
  const X=TALKS[i];if(!X)return go('#/talks');const pre=X.date.slice(5),n=X.t.length,me=trun,live=()=>trun===me;
  const head=k=>`<div class="top"><button class="ic" id="quit" aria-label="그만하기">${xic}</button><div class="bar"><i style="width:${k/n*100}%"></i></div><div class="n">${Math.min(k+1,n)}/${n}</div></div>`;
  app.innerHTML=`<div class="top"><button class="ic" id="quit" aria-label="닫기">${xic}</button><div class="g"><b>${X.title}</b><span class="sub">${nice(X.date)}</span></div></div><div class="tl"><section class="cardx"><h3>상황</h3><p>${X.scene}</p></section><section class="cardx"><h3>이렇게 해요</h3><p>1. ${X.who}의 말을 듣습니다.<br>2. 화면의 우리말을 보고 영어로 말합니다.<br>3. 막히면 힌트를 누르세요.</p></section></div>
  <div class="tp">${SR?`<button class="pri full" id="go">마이크로 말하기</button><button class="full" id="go2">마이크 없이 연습하기</button><p class="sub">말한 음성은 글자로 바꾸기 위해 브라우저 회사의 서버로 보내질 수 있습니다. 앱에는 저장하지 않습니다.</p>`:`<button class="pri full" id="go2">시작하기</button><p class="sub">이 브라우저에서는 음성 인식을 쓸 수 없어, 소리 내어 말한 뒤 예시와 비교합니다. 인식을 쓰려면 Chrome이나 Safari에서 열어 주세요.</p>`}</div>`;
  quit('#/talks');if(SR)$('#go').onclick=()=>begin(true);$('#go2').onclick=()=>begin(false);
  function begin(mic){
    let k=0,ok=0,note='';const said=[];
    app.innerHTML=head(0)+`<div class="tl" id="tl"></div><div class="tp" id="tp"></div>`;quit('#/talks');const T=$('#tl'),P=$('#tp');
    const down=()=>T.scrollTo({top:T.scrollHeight,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
    const bub=(w,text,ko,f)=>{const d=document.createElement('div');d.className='bb '+w;d.innerHTML=`<small>${w==='you'?X.who:'나'}</small><p lang="en">${esc(text)}</p><p class="k" hidden>${ko}</p><div class="bt"><button data-a="1" aria-label="다시 듣기">${spk}</button><button data-k="1">해석</button></div>`;d.querySelector('[data-a]').onclick=()=>{if(!rec)clip(f,text)};const kb=d.querySelector('[data-k]');kb.onclick=()=>{const p=d.querySelector('.k');p.hidden=!p.hidden;kb.textContent=p.hidden?'해석':'해석 닫기'};T.append(d);down()};
    const step=()=>{const t=X.t[k];app.querySelector('.bar i').style.width=k/n*100+'%';app.querySelector('.n').textContent=`${k+1}/${n}`;bub('you',t.p,t.k,`${pre}-${k}p`);ask(t);clip(`${pre}-${k}p`,t.p)};
    const next=async(t,a,good,text)=>{if(good)ok++;said.push({g:t.g,text,good,a});const A=t.a[a];
      P.innerHTML='<p class="sub">듣는 중입니다.</p>';const j=k;if(A[2]){bub('you',A[2],A[3],`${pre}-${j}r${a}`);await clip(`${pre}-${j}r${a}`,A[2]);if(!live())return}
      k++;if(k<n)step();else{bub('you',X.end[0],X.end[1],`${pre}-end`);app.querySelector('.bar i').style.width='100%';P.innerHTML='<button class="pri full" id="nx">결과 보기</button>';$('#nx').onclick=fin;clip(`${pre}-end`,X.end[0])}};
    const ex=(t,pick)=>t.a.map((a,j)=>`<div class="exa"><div class="g"><b lang="en">${esc(first(a[0]))}</b><span>${a[1]}</span></div><button class="ic" data-e="${j}" aria-label="예시 듣기">${spk}</button>${pick?`<button class="sm pri" data-y="${j}">이렇게 말했어요</button>`:''}</div>`).join('')+(t.a.some(a=>a[0].includes('{'))?'<p class="sub">예시의 단어는 내 이야기로 바꿔도 됩니다.</p>':'');
    const wire=t=>P.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{if(!rec)clip(`${pre}-${k}a${b.dataset.e}`,first(t.a[+b.dataset.e][0]))});
    const skip=t=>{bub('me',first(t.a[0][0]),t.a[0][1],`${pre}-${k}a0`);next(t,0,false,first(t.a[0][0]))};
    function ask(t,lv=0,msg='',tries=0){
      const goal=`<p class="gl"><small>할 말</small>${t.g}</p>`;
      if(!mic){P.innerHTML=note+goal+(lv===0?'':lv===1?`<p class="hn" lang="en">${esc(t.h)}</p>`:ex(t,true))+`<div class="row">${lv===0?'<button id="hi">힌트</button>':''}${lv<2?'<button class="pri" id="sh">말한 뒤 예시 보기</button>':'<button id="sk">다음에 다시 할래요</button>'}</div>`;
        if($('#hi'))$('#hi').onclick=()=>ask(t,1);if($('#sh'))$('#sh').onclick=()=>{ask(t,2);clip(`${pre}-${k}a0`,first(t.a[0][0]))};if($('#sk'))$('#sk').onclick=()=>skip(t);
        P.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{const j=+b.dataset.y;stopClip();bub('me',first(t.a[j][0]),t.a[j][1],`${pre}-${k}a${j}`);next(t,j,true,first(t.a[j][0]))});note='';wire(t);down();return}
      P.innerHTML=goal+msg+(lv===1?`<p class="hn" lang="en">${esc(t.h)}</p>`:lv===2?ex(t):'')+`<div class="mc"><button id="hi" class="sm" ${lv>1?'disabled':''}>${lv?'예시 보기':'힌트'}</button><button id="mic" class="ic pri big" aria-label="말하기">${micI}</button><button id="sk" class="sm">${tries>1?'넘어가기':'건너뛰기'}</button></div><p class="sub ms" id="ms" role="status">마이크를 누르고 말하세요</p>`;
      $('#hi').onclick=()=>{ask(t,lv+1,msg,tries);if(lv===1)clip(`${pre}-${k}a0`,first(t.a[0][0]))};$('#sk').onclick=()=>{stopMic();skip(t)};wire(t);$('#mic').onclick=()=>rec?rec.stop():listen(t,lv,tries);down()}
    const stopMic=()=>{if(rec){const r=rec;rec=null;try{r.abort()}catch(e){}}};
    const noMic=m=>{mic=false;note=`<p class="nt">${m} 마이크 없이 이어서 연습합니다.</p>`;ask(X.t[k])};
    function listen(t,lv,tries){
      stopClip();let R;try{R=new SR()}catch(e){return noMic('음성 인식을 시작하지 못했습니다.')}
      let fin=[],mid='',err='',tm;rec=R;R.lang='en-US';R.interimResults=true;R.maxAlternatives=5;R.continuous=false;
      const b=$('#mic'),ms=$('#ms');b.classList.add('rec');b.setAttribute('aria-label','말하기 끝내기');ms.textContent='듣고 있어요. 영어로 말하세요';$('#hi').disabled=true;
      const mine=()=>rec===R&&live();
      R.onresult=e=>{if(!mine())return;const r=[...e.results];mid=r.map(x=>x[0].transcript).join(' ');if(r.every(x=>x.isFinal))fin=r.length===1?[...r[0]].map(x=>x.transcript):[mid];ms.textContent=mid};
      R.onerror=e=>{err=e.error};
      R.onend=()=>{clearTimeout(tm);if(!mine())return;rec=null;const H=fin.length?fin:mid?[mid]:[];
        if(!H.length){if(err==='not-allowed')return noMic('마이크를 쓸 수 없습니다. 브라우저 설정에서 마이크를 허용하면 음성 인식을 쓸 수 있습니다.');if(err==='service-not-allowed'||err==='audio-capture'||err==='language-not-supported'||err==='aborted'&&standalone)return noMic(standalone?'홈 화면 앱에서는 음성 인식이 안 될 수 있습니다. 쓰려면 Safari나 Chrome에서 주소를 열어 주세요.':'이 기기에서는 음성 인식을 쓸 수 없습니다.');
          return ask(t,lv,`<p class="nt">${err==='network'?'인터넷 연결이 필요합니다. 연결을 확인하고 다시 눌러 주세요.':'소리가 들리지 않았어요. 조금 더 크게 말해 보세요.'}</p>`,tries)}
        const J=judge(H,t);
        if(J&&J.ok){const a=t.a[J.i];bub('me',J.text,toks(first(a[0])).join()===toks(J.text).join()?a[1]:`예시: ${a[1]}`,`${pre}-${k}a${J.i}`);P.innerHTML=`<div class="t good"><b>잘 전달됐어요</b><span lang="en">${esc(J.heard)}</span></div><button class="pri full" id="nx">다음</button>`;$('#nx').onclick=()=>next(t,J.i,true,J.text);$('#nx').focus({preventScroll:true});return}
        const why=!J?'':!J.neg?(J.E.includes('not')?'not이 들리지 않았어요.':'not이 들어간 것으로 들렸어요.'):!J.be?'am, are, is가 맞는지 확인해 보세요.':'색이 옅은 단어를 다시 말해 보세요.';
        ask(t,Math.max(lv,tries?2:1),`<div class="t bad"><b>이렇게 들렸어요</b><span lang="en">${esc(H[0])}</span>${J?`<p class="wd2" lang="en">${J.E.map((w,q)=>`<span class="${J.hit[q]?'y':'n'}">${w==='i'?'I':w==='oclock'?"o'clock":w}</span>`).join(' ')}</p><small>${why}</small>`:''}</div>`,tries+1)};
      try{R.start();tm=setTimeout(()=>{if(rec===R)R.stop()},12000)}catch(e){rec=null;noMic('음성 인식을 시작하지 못했습니다.')}}
    function fin(){stopClip();put(S.r,X.date,ok,n);
      app.innerHTML=`<div class="top"><button class="ic" id="quit" aria-label="닫기">${xic}</button><div class="g"><b>${X.title}</b></div></div><div class="tl"><div class="score"><b>${ok}/${n}</b><p class="sub" style="margin-top:8px">${ok===n?'모든 말을 영어로 했어요.':`${n}문장 중 ${ok}문장을 말했어요. 건너뛴 문장은 한 번 더 해 보세요.`}</p></div><div class="list">${said.map(s=>`<div class="it"><div class="g"><b lang="en">${esc(s.text)}</b><span>${s.g}</span></div><div class="e${s.good?' ok':''}">${s.good?'말했어요':'건너뜀'}</div></div>`).join('')}</div></div><div class="tp"><div class="row"><button id="al">전체 대화 듣기</button><button class="pri" id="re">다시 하기</button></div><a class="btn full" href="#/">오늘 할 일로</a></div>`;
      quit('#/talks');$('#re').onclick=()=>begin(mic);let on=false;$('#al').onclick=async e=>{const b=e.currentTarget;if(on){on=false;stopClip();return}on=true;b.textContent='멈추기';for(let j=0;j<n&&on&&live();j++){const t=X.t[j],a=said[j].a,A=t.a[a];for(const[f,x]of[[`${j}p`,t.p],[`${j}a${a}`,first(A[0])],...(A[2]?[[`${j}r${a}`,A[2]]]:[])])if(on&&live())await clip(`${pre}-${f}`,x)}if(on&&live())await clip(`${pre}-end`,X.end[0]);on=false;if(live()&&b.isConnected)b.textContent='전체 대화 듣기'}}
    step()}
}

const go=h=>{if(location.hash===h)route();else location.hash=h};
function route(){
  if(canSay)speechSynthesis.cancel();au.pause();cur=-1;hush();
  const p=(location.hash||'#/').slice(2).split('/'),r=p[0];app.classList.remove('focus');app.classList.toggle('player',r==='pod');app.classList.toggle('talk',r==='talk');document.body.classList.toggle('run',['cards','quiz','gq','pod','talk'].includes(r));
  const tab={'':'home',quiz:'words',cards:'words',day:'words',words:'words',grammar:'grammar',g:'grammar',gq:'grammar',pods:'pods',pod:'pods',talks:'talks',talk:'talks',record:'record'}[r]||'home';
  document.querySelectorAll('#tabs a').forEach(a=>{const on=a.dataset.t===tab;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  ({words,record,pods,pod:()=>pod(+p[1]),talks,talk:()=>talk(+p[1]),grammar:gram,day:()=>day(+p[1]),cards:()=>cards(+p[1]),quiz:()=>quiz(p[1],p[2]),g:()=>gday(+p[1]),gq:()=>gquiz(+p[1])}[r]||home)();scrollTo(0,0);
}
// PC 키보드 조작
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;const t=e.target,inp=/INPUT|TEXTAREA/.test(t.tagName),act=/BUTTON|^A$/.test(t.tagName),hit=s=>{const b=$(s);if(b&&!b.disabled){e.preventDefault();b.click()}},k=e.key;
  if(inp)return;
  if(app.classList.contains('player')){if(k===' '&&!act&&!e.repeat)hit('#pp');else if(k==='ArrowLeft')hit('#b10');else if(k==='ArrowRight')hit('#f10');return}
  if(app.classList.contains('talk')){if(k===' '&&!act&&!e.repeat)hit('#mic');else if(k==='Enter'&&!act)hit('#nx');return}
  if($('#f')){if((k===' '||k==='Enter')&&!act&&!e.repeat||k==='ArrowRight')hit('#n');else if(k==='ArrowLeft')hit('#p');else if(k==='s'||k==='S'||k==='ㄴ')hit('#s1');return}
  if($('.opts')&&/^[1-4]$/.test(k))hit(`.opts button:nth-child(${k})`);else if(k==='Enter'&&!act)hit($('#nx')?'#nx':'#ck');
});
addEventListener('hashchange',route);route();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js');
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
