/* Vocabulary by level, the two level tests and the games.
   Everything comes from the files in vocab/. To change a list, replace its file: nothing else needs touching. */
'use strict';
const learn=(()=>{
const LV=['a1','a2','b1','b2','c1'];
const NAMES={a1:'Elementary',a2:'Pre-intermediate',b1:'Intermediate',b2:'Upper intermediate',c1:'Advanced'};
/* At these levels the games show the definition from the vocabulary file, because the clues in games-a1.tsv and
   games-a2.tsv are harder than the words. Once those clues are easy enough, take the level out of this list. */
const PLAIN_CLUES=['a1','a2'];
const up=l=>l.toUpperCase();
const low=s=>s.toLowerCase();
const level=()=>{const l=store.get('level',null);return LV.includes(l)?l:null};

/* ---- files ---- */
const files=new Map,ready=new Map;
function load(name){
  if(!files.has(name))files.set(name,fetch('vocab/'+name).then(r=>{if(!r.ok)throw new Error(name);return r.text()}).then(t=>{
    const d=name.endsWith('.json')?JSON.parse(t):t.replace(/^\uFEFF/,'').split(/\r?\n/).slice(1).filter(Boolean).map(l=>l.split('\t'));ready.set(name,d);return d}).catch(e=>{files.delete(name);throw e}));
  return files.get(name);
}
const vocabOf=async l=>(await load(`vocab-${l}.tsv`)).map(([w,pos,cat,def])=>({w,pos,cat,def,lv:l}));
const cats=()=>load('categories.tsv');
const catName=id=>ready.get('categories.tsv')?.find(c=>c[0]===id)?.[1]||id;
async function gamesOf(l){
  const g=await load(`games-${l}.tsv`);if(!PLAIN_CLUES.includes(l))return g.map(([w,cat,clue])=>({w,cat,clue,lv:l}));
  const v=await vocabOf(l);return g.map(([w,cat,clue])=>({w,cat,lv:l,clue:(v.find(x=>low(x.w)===low(w)&&x.cat===cat)||v.find(x=>low(x.w)===low(w)))?.def||clue}));
}
/* a word the big dictionary lacks (selfie, get divorced) has a page of its own */
const href=w=>at.has(low(w))?link(w,'en','dict'):'#~word/'+encodeURIComponent(w);
const anchor=(w,c='')=>`<a${c&&` class="${c}"`} href="${esc(href(w))}"${at.has(low(w))?` data-w="${esc(w)}"`:''}>${esc(w)}</a>`;
function shuffle(a,rnd=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---- pages: only one of the two pages shows on a phone ---- */
let here='',last='';const pos=new Map;
document.addEventListener('scroll',e=>{if(!here)return;const p=pos.get(here)||{};if(e.target===document)p.y=scrollY;else if(e.target.classList?.contains('rp'))p.r=e.target.scrollTop;pos.set(here,p)},true);
function leave(){last=here;here='';G=null}
function page(title,l,r,phone,key){
  const old=main.querySelector('.lpc.learn')?.scrollTop||0,back=!last&&pos.get(key);
  const d=(h,on)=>on?h:`<div class="d-only">${h}</div>`;
  main.innerHTML=spread(d(l,phone!=='r'),d(r,phone!=='l'));
  const L=main.querySelector('.lpc');L.classList.add('learn');main.querySelector('.rp').classList.add('learn');L.scrollTop=old;
  document.title=title+' · aheadword';letter('');
  scrollTo(0,back?.y||0);main.querySelector('.rp').scrollTop=back?.r||0;here=key;
}
const failed=()=>page('Not saved yet','<h1 class="long" style="--n:10">Not saved yet</h1>','<p>This part has not been saved on your device. Connect to the internet and try again.</p>','both','x');
const picker=lv=>`<nav class="lv" aria-label="Level">${LV.map(l=>`<button data-lv="${l}" aria-pressed="${l===lv}" title="${NAMES[l]}">${up(l)}</button>`).join('')}</nav><p class="jump"><a href="#~test">Not sure of your level? Take a test</a></p>`;
function chooseLevel(title,key){
  page(title,`<h1 style="--n:${title.length}">${title}</h1><p>Choose your level. You can change it whenever you like.</p><ul class="levels">${LV.map(l=>`<li><button data-lv="${l}"><b>${up(l)}</b><span>${NAMES[l]}</span></button></li>`).join('')}</ul><div class="m-only"><p class="jump">Not sure, or just curious?</p><div class="acts"><a class="btn" href="#~test">Take a level test</a></div></div>`,
  `<h2>not sure?</h2><p>There are two level tests, with 45 questions each. They are optional: take one if you don’t know your level, or if you want to check it.</p><div class="acts"><a class="btn" href="#~test">Take a level test</a></div>`,'l',key);
}
function setLevel(l){
  store.set('level',l);const p=hash().split('/');
  const to=p[0]==='~games'?['~games',l,p[2]]:['~vocab',l,p[2]];
  const h='#'+to.filter(Boolean).join('/');if(location.hash===h)route();else location.hash=h;
}
const hash=()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return ''}};

/* ---- vocabulary ---- */
async function vocab(p,t,key){
  const lv=LV.includes(p[1])?p[1]:level();if(!lv){chooseLevel('Vocabulary',key);return}
  const [C,V]=await Promise.all([cats(),vocabOf(lv)]);if(t!==turn)return;
  const count=id=>V.filter(x=>x.cat===id).length,cat=C.some(c=>c[0]===p[2])?p[2]:null;
  const own=C.filter(c=>count(c[0])),other=C.filter(c=>!count(c[0]));
  const a=(c,n)=>`<li><a href="#~vocab/${lv}/${c[0]}"${c[0]===cat?' aria-current="page"':''}><span>${esc(c[1])}</span>${n?`<i>${n}</i>`:''}</a></li>`;
  const left=`<h1 style="--n:10">Vocabulary</h1>${picker(lv)}<ul class="cats">${own.map(c=>a(c,count(c[0]))).join('')}</ul>${other.length?`<h2>at other levels</h2><ul class="cats">${other.map(c=>a(c)).join('')}</ul>`:''}`;
  if(!cat){page('Vocabulary '+up(lv),left,`<div class="blank"><p class="keys">Choose a category to see its ${up(lv)} words.</p></div>`,'l',key);const r=main.querySelector('.rp>.d-only');r.classList.add('fill');return}
  /* the words of this level; the lower levels join in when asked for */
  let [lo,hi]=(p[3]||'').split('-').map(x=>LV.indexOf(x));const me=LV.indexOf(lv);
  const words=async i=>(await vocabOf(LV[i])).filter(x=>x.cat===cat);
  if(!(lo>=0&&hi>=lo)){lo=hi=me;
    if(!count(cat)){let f=-1;for(let i=me-1;i>=0&&f<0;i--)if((await words(i)).length)f=i;for(let i=me+1;i<5&&f<0;i++)if((await words(i)).length)f=i;if(f>=0)lo=hi=f}}
  const S=[];for(let i=lo;i<=hi;i++){const w=await words(i);if(w.length)S.push([LV[i],w.sort((a,b)=>a.w.localeCompare(b.w,'en'))])}
  if(t!==turn)return;
  const many=S.length>1,one=S.length===1&&S[0][0]!==lv;
  page(catName(cat)+' '+up(lv),left,`<p class="jump m-only back"><a href="#~vocab/${lv}">All categories</a></p><h1 class="sec">${esc(catName(cat))}</h1>${one?`<p class="jump">There are no ${up(lv)} words here. These are from ${up(S[0][0])}.</p>`:''}
<div class="acts">${lo>0?'<button class="btn" data-more="-1">Show easier words</button>':''}${hi<4?'<button class="btn" data-more="1">Show harder words</button>':''}${many?`<button class="btn" data-more="0">Only ${up(lv)}</button>`:''}</div>
${S.map(([l,w])=>`<section id="l-${l}"><h2>${up(l)}, ${w.length} ${w.length===1?'word':'words'}</h2><ul class="vl">${w.map(x=>`<li><a href="${esc(href(x.w))}"${at.has(low(x.w))?` data-w="${esc(x.w)}"`:''}><b>${esc(x.w)}</b><span>${esc(x.def)}</span></a></li>`).join('')}</ul></section>`).join('')}`,'r',key);
  main.querySelector('.rp').dataset.range=[lv,cat,lo,hi].join();
}
async function more(d){
  const [lv,cat,a,b]=main.querySelector('.rp').dataset.range.split(',');let lo=+a,hi=+b,t=turn,to=-1;
  if(!d){history.replaceState(null,'',`#~vocab/${lv}/${cat}`);route();return}
  try{for(let i=d<0?lo-1:hi+1;i>=0&&i<5&&to<0;i+=d)if((await vocabOf(LV[i])).some(x=>x.cat===cat))to=i}catch{toast('That did not open. Check your connection.');return}
  if(t!==turn)return;
  if(to<0){toast(`There are no ${d<0?'easier':'harder'} words in this category.`);return}
  if(d<0)lo=to;else hi=to;
  history.replaceState(null,'',`#~vocab/${lv}/${cat}/${LV[lo]}-${LV[hi]}`);await route();
  if(d>0)$('l-'+LV[to])?.scrollIntoView();
}

/* ---- the simple definition: at the top of an entry, or as a page of its own ---- */
function rowsFor(w){const o=[];for(const l of LV)for(const [x,pos,cat,def] of ready.get(`vocab-${l}.tsv`)||[])if(low(x)===low(w)&&!o.some(r=>r.def===def))o.push({w:x,pos,cat,def,lv:l});return o}
const where=r=>`<small>${r.pos}, <a href="#~vocab/${r.lv}/${r.cat}">${esc(catName(r.cat))} ${up(r.lv)}</a></small>`;
const simpleHtml=R=>`<ol>${R.map(r=>`<li><span class="big">${esc(r.def)}</span>${where(r)}</li>`).join('')}</ol>`;
async function simple(w){
  const box=$('simple'),l=level();if(!box)return;
  const put=()=>{const R=rowsFor(w);if(R.length&&box.isConnected)box.innerHTML=`<section class="en"><h2>in simple words</h2>${simpleHtml(R)}</section>`;return R.length};
  if(put()||!l)return;try{await Promise.all([cats(),load(`vocab-${l}.tsv`)]);put()}catch{}
}
async function word(w,t,all){
  let R=rowsFor(w);
  if(!R.length||!ready.has('categories.tsv')){const l=level();try{await cats();for(const x of all?LV:l?[l]:[]){await load(`vocab-${x}.tsv`);R=rowsFor(w);if(R.length)break}}catch{}}
  if(t!==turn)return true;if(!R.length)return false;
  w=R[0].w;const i=find(w),parts=i>=0?[words[i]]:[...new Set(w.split(/[ -]/).filter(x=>x.length>2&&!/^(the|and|for|with|your|you|not|from|into|sth)$/i.test(x)).map(find).filter(j=>j>=0).map(j=>words[j]))];
  page(w,`<h1 style="--n:${longest(w)}"${w.length>12?' class="long"':''}>${esc(w)}</h1><p class="ipa"><button class="spk" data-say="${esc(w)}" aria-label="Listen to ${esc(w)}" title="Listen">${ICONS.speaker}</button></p>${parts.length?`<p class="jump">In the big dictionary: ${parts.map(x=>anchor(x)).join(' ')}</p>`:''}`,`<section class="en"><h2>in simple words</h2>${simpleHtml(R)}</section>`,'both','~word/'+w);
  return true;
}

/* ---- level tests: optional, same questions and marking as jeronimov.org/qr/placement ---- */
const KIND={low:['Foundation Test','A1 to B1','Elementary to intermediate'],high:['Advanced Test','B1 to C1','Intermediate to advanced']},PARTS=['Part one','Part two','Part three'];
let T=null;
function testHome(key){
  const card=(k,l)=>`<section class="card"><h2>${KIND[k][0]}</h2><p class="big">${KIND[k][1]}</p><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul><div class="acts"><a class="btn" href="#~test/${k}">${store.get('test',null)?.kind===k?'Carry on with':'Begin'} ${KIND[k][0]}</a></div></section>`;
  page('Level test',`<h1 style="--n:5">Level test</h1><p>You only need to take one of these tests. Choose the one that matches the level you think you have now.</p><p>If you can’t decide, choose the Advanced Test. If it is too difficult, your results will tell you to take the Foundation Test.</p><p>Work alone, without a dictionary or translator. You can change each answer once. Then it is locked.</p><p class="jump"><a href="#~vocab">I know my level</a></p>`,
  card('low',['You are new to English, or you know the basics.','You can talk about yourself, your family and your routine.','Longer conversations are still difficult for you.'])+card('high',['You have studied English for several years.','You can follow conversations, series or videos on familiar topics.','You can express opinions and tell a story, even with mistakes.']),'both',key);
}
async function test(kind,t,key){
  const secs=(await load('tests.json'))[kind];if(t!==turn)return;
  const qs=secs.flatMap((s,sec)=>s.items.map(it=>({...it,sec}))),sv=store.get('test',null);
  T=T?.kind===kind&&T.done?T:{kind,secs,qs,done:false,ans:sv?.kind===kind&&sv.ans?.length===qs.length?sv.ans:qs.map(()=>[-1,0])};
  let n=0;
  page(KIND[kind][0],`<h1 style="--n:10">${KIND[kind][0]}</h1><p class="big">${KIND[kind][1]}</p><div id="tres"></div><div id="tleft"><p>Choose the correct answer for each question. You can change each answer once. After that, it is locked.</p><div class="d-only">${tally()}</div></div>`,
    `${secs.map((s,i)=>`<h2>${PARTS[i].toLowerCase()}</h2>${s.items.map(it=>{const j=n++;return `<div class="tq" data-q="${j}"><p><b>${j+1}</b>${esc(it.stem).replace(/___/g,'<span class="gap"></span>')}</p><div class="opts">${it.opts.map((o,k)=>`<button data-o="${k}"><i>${'ABCD'[k]}</i>${esc(o)}</button>`).join('')}</div><small></small></div>`}).join('')}`).join('')}<div class="m-only tend">${tally()}</div>`,'both',key);
  T.qs.forEach((_,j)=>paintQ(j));count();if(T.done)results();
}
const tally=()=>`<p class="tcount" role="status"></p><progress max="45" value="0" aria-label="Questions answered"></progress><button class="btn tfin" disabled>See my results</button>`;
function paintQ(j){
  const d=main.querySelector(`[data-q="${j}"]`),q=T.qs[j],[c,ch]=T.ans[j];
  d.querySelectorAll('button').forEach((b,k)=>{b.disabled=T.done||ch>0;b.setAttribute('aria-pressed',String(k===c));b.className=T.done?(k===q.a?'right':k===c?'wrong':''):''});
  d.querySelector('small').textContent=T.done?(c===q.a?'Correct.':`Incorrect. The correct answer is ${'ABCD'[q.a]}.`):ch?'Answer changed. It is now locked.':c>=0?'You can change this answer once.':'';
}
function count(){const n=T.ans.filter(a=>a[0]>=0).length,N=T.qs.length;
  main.querySelectorAll('.tcount').forEach(e=>e.textContent=`${n} of ${N} answered`);main.querySelectorAll('.learn progress').forEach(e=>{e.max=N;e.value=n});
  main.querySelectorAll('.tfin').forEach(b=>{b.disabled=!T.done&&n<N;b.textContent=T.done?'Start again':'See my results'})}
function answer(j,k){const a=T.ans[j];if(T.done||a[0]===k||a[1])return;if(a[0]>=0)a[1]=1;a[0]=k;store.set('test',{kind:T.kind,ans:T.ans});paintQ(j);count()}
function finish(){
  if(T.done){T=null;store.set('test',null);pos.clear();route();return}
  sure('Finish the test and see your results? You won’t be able to change your answers.','Finish',()=>{T.done=true;store.set('test',null);T.qs.forEach((_,j)=>paintQ(j));count();results();scrollTo(0,0);main.querySelector('.lpc').scrollTop=0});
}
function grade(kind,sc){ // the placement page's own rule: ten of fifteen to pass a part
  const lv=kind==='low'?['a1','a2','b1']:['b1','b2','c1'],f=sc.findIndex(x=>x<10),o={start:'',lv:null,advice:'',go:null};
  if(kind==='high'&&sc[0]<8)return{start:'Below B1',lv:null,advice:'This test may be too difficult for you right now. Take the Foundation Test to find your starting point.',go:'low'};
  if(f<0){o.lv=lv[2];o.start=`Start at ${up(lv[2])} or above`;if(kind==='low'){o.advice='You did very well. Take the Advanced Test to find out how far above B1 you are.';o.go='high'}else o.advice='Excellent work. You are ready for advanced material.'}
  else{o.lv=lv[f];o.start='Start at '+up(lv[f]);if(sc[f]>=8)o.advice='Your score in one part was close to the line, so a short speaking interview would help to confirm your level.'}
  return o;
}
function results(){
  const sc=[0,0,0];T.qs.forEach((q,j)=>{if(T.ans[j][0]===q.a)sc[q.sec]++});const g=grade(T.kind,sc),sum=sc[0]+sc[1]+sc[2];
  $('tleft').querySelector('p').hidden=true;
  $('tres').innerHTML=`<h2>your result</h2><p class="score">${g.start}</p><p>You answered ${sum} of ${T.qs.length} questions correctly.</p><table><tr><th>Part</th><th>Level tested</th><th>Score</th></tr>${sc.map((x,i)=>`<tr><td>${PARTS[i]}</td><td>${T.secs[i].level}</td><td>${x} / ${T.secs[i].items.length}</td></tr>`).join('')}</table>${g.advice?`<p>${g.advice}</p>`:''}<div class="acts">${g.lv?`<button class="btn" data-use="${g.lv}">Use ${up(g.lv)} as my level</button>`:''}${g.go?`<a class="btn" href="#~test/${g.go}">Take the ${KIND[g.go][0]}</a>`:''}</div><p class="jump">The correct answers are marked in the questions.</p>`;
}
function sure(text,yes,then){
  let d=$('sure');if(!d){d=document.createElement('dialog');d.id='sure';document.body.append(d)}
  d.innerHTML=`<p>${text}</p><div class="acts"><button class="btn" value="1">${yes}</button><button class="btn" value="0">Go back</button></div>`;
  d.onclick=e=>{const b=e.target.closest('button');if(b){d.close();if(b.value==='1')then()}};d.showModal();
}

/* ---- games. Each one: make(level) gets its data and returns {draw, click, key} ---- */
let G=null;
const GAMES={
  hangman:['Hangman','Find the word letter by letter, with or without a clue',hangman],
  daily:['Word of the day','Six tries, and the same word for everyone',daily],
  unscramble:['Unscramble','Put the letters in order',unscramble],
  spell:['Listen and spell','Hear a word and write it',spell],
  match:['Match','Join five words to their meanings',match],
  choose:['Choose the word','One meaning, four words',s=>quiz(s,pickWord)],
  phrase:['Complete the phrase','Find the missing word',s=>quiz(s,pickPhrase)],
  rhyme:['Which doesn’t rhyme?','Three words rhyme and one only looks as if it does',async s=>{await rhymes();return quiz(s,pickRhyme)}]
};
async function games(p,t,key){
  const lv=LV.includes(p[1])?p[1]:level();if(!lv){chooseLevel('Games',key);return}
  const name=GAMES[p[2]]?p[2]:null;
  const left=`<h1 style="--n:6">Games</h1>${picker(lv)}<ul class="cats one">${Object.entries(GAMES).map(([k,[n,d]])=>`<li><a href="#~games/${lv}/${k}"${k===name?' aria-current="page"':''}><span>${n}<small>${d}</small></span></a></li>`).join('')}</ul>`;
  if(!name){page('Games '+up(lv),left,`<div class="blank"><p class="keys">Choose a game to play with ${up(lv)} words.</p></div>`,'l',key);main.querySelector('.rp>.d-only').classList.add('fill');return}
  const s={lv,name};await cats();const g=await GAMES[name][2](s);if(t!==turn)return;
  page(GAMES[name][0]+' '+up(lv),left,`<p class="jump m-only back"><a href="#~games/${lv}">All games</a></p><h1 class="sec">${GAMES[name][0]} <small>${up(lv)}</small></h1><div id="game"></div><p id="gmsg" role="status"></p><div id="gend"></div>`,'r',key);
  G=Object.assign(s,g);G.draw();
}
const msg=t=>{$('gmsg').textContent=t};
function paintGame(h){const f=document.activeElement?.dataset?.k;$('game').innerHTML=h;if(f)$('game').querySelector(`[data-k="${f}"]:not(:disabled)`)?.focus({preventScroll:true,focusVisible:false})}
/* when a word is over: the word, its meaning and the way on */
function end(r,next='Next word',def=false){
  $('gend').innerHTML=r?`<p class="over">${anchor(r.w,'big')}${def?` <span>${esc(r.clue)}</span>`:''}</p>${next?`<div class="acts"><button class="btn" data-next>${next}</button></div>`:''}`:'';
  $('gend').querySelector('[data-next]')?.focus({preventScroll:true,focusVisible:false});
  if(r){const b=$('gend').getBoundingClientRect();if(b.bottom>innerHeight)$('gend').scrollIntoView({block:'nearest'})}
}
/* every list is played in order from a different starting point, so two games don't give the same word one after the other */
async function series(s,share){
  const L=await gamesOf(s.lv),k=s.lv+'.'+s.name,n=()=>(store.get('play',{})[k]||0)%L.length;
  return{get no(){return `<p class="no">${n()+1} of ${L.length}</p>`},get row(){return L[(n()+Math.floor(L.length*share))%L.length]},next(){const p=store.get('play',{});p[k]=n()+1;store.set('play',p)}};
}
const AZ='abcdefghijklmnopqrstuvwxyz';
const keyboard=(cls,more='')=>`<div class="kb">${[...AZ].map(c=>`<button data-k="${c}" class="${cls(c)}"${cls(c)?` aria-label="${c}, ${cls(c)==='yes'?'in the word':cls(c)==='other'?'in another place':'not in the word'}"`:''}${/yes!|no!/.test(cls(c)+'!')&&G?.name==='hangman'?' disabled':''}>${c}</button>`).join('')}${more}</div>`;

/* a candle burns down with every wrong letter */
function candle(n,max){
  const h=Math.round(92*(1-n/max)),y=124-h;
  return `<svg class="candle" viewBox="0 0 90 150" role="img" aria-label="${max-n} wrong letters left"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${h?`<path d="M31 ${y}h28v${h}H31z"/><path d="M38 ${y}v${Math.min(h-3,16)}M52 ${y}v${Math.min(h-3,9)}"/>`:''}<path d="M45 ${y}v-7"/>${n<max?`<path fill="var(--mark)" d="M45 ${y-27}c8 8 9 12 9 15a9 8 0 0 1-18 0c0-4 4-7 9-15z"/>`:`<path d="M45 ${y-14}c-7-7 7-12 0-20s5-11 1-17"/>`}<path d="M14 124h62l-7 13H21z"/></g></svg>`;
}
async function hangman(s){
  const S=await series(s,0),MAX=7;let used,row;
  const start=()=>{row=S.row;used=new Set},W=()=>low(row.w),bad=()=>[...used].filter(c=>!W().includes(c)).length,won=()=>[...W()].every(c=>used.has(c)),over=()=>won()||bad()>=MAX;
  const hard=()=>store.get('hard',false);start();
  const draw=()=>{const o=over();
    paintGame(`<div class="modes"><button data-mode="0" aria-pressed="${!hard()}">With a clue</button><button data-mode="1" aria-pressed="${hard()}">Hard, no clue</button>${S.no}</div><div class="hm">${candle(bad(),MAX)}<div><p class="clue">${hard()&&!o?`${W().length} letters`:esc(row.clue)}</p><p class="no">${bad()} of ${MAX} wrong</p></div></div>
<div class="slots" style="--l:${W().length}" role="img" aria-label="${[...W()].map(c=>used.has(c)||o?c:'blank').join(', ')}">${[...W()].map(c=>`<span${o&&!used.has(c)?' class="miss"':''}>${used.has(c)||o?c:''}</span>`).join('')}</div>${o?'':keyboard(c=>used.has(c)?W().includes(c)?'yes':'no':'')}`);
    if(o){msg(won()?'You found it.':'The candle has gone out. This was the word.');end(row)}};
  const hit=c=>{if(over()||used.has(c))return;used.add(c);if(!over())msg(W().includes(c)?'':`There is no ${c.toUpperCase()}.`);draw()};
  return{draw,click(b){if(b.dataset.k)hit(b.dataset.k);if(b.dataset.mode){store.set('hard',b.dataset.mode==='1');draw()}},key(k){if(/^[a-z]$/.test(k))hit(k);return /^[a-z]$/.test(k)},next(){S.next();start();msg('');end();draw()}};
}
async function daily(s){
  const d=new Date,day=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2027,0,1))/864e5);
  const L=shuffle((await gamesOf(s.lv)).filter(r=>r.w.length<8),seeded(7)),row=L[((day%L.length)+L.length)%L.length],W=low(row.w),n=W.length,k='daily.'+s.lv,sv=store.get(k,null);
  const tries=sv?.day===day&&sv.w===W?sv.tries:[];let now='';
  const marks=g=>{const r=Array(n).fill('no'),left=[...W];[...g].forEach((c,i)=>{if(W[i]===c){r[i]='yes';left[i]=''}});[...g].forEach((c,i)=>{if(r[i]!=='yes'&&left.includes(c)){r[i]='other';left[left.indexOf(c)]=''}});return r};
  const won=()=>tries.at(-1)===W,over=()=>won()||tries.length>5,say={yes:'right place',other:'another place',no:'not in the word'};
  const draw=()=>{const K={};for(const g of tries)marks(g).forEach((m,i)=>{const c=g[i];if(m==='yes'||!K[c]||K[c]==='no'&&m==='other')K[c]=m});
    paintGame(`<p class="clue">${esc(row.clue)}</p><div class="grid" style="--l:${n}">${Array.from({length:6},(_,i)=>{const g=tries[i],c=g||(i===tries.length?now:''),m=g&&marks(g);return `<div role="img" aria-label="${g?[...g].map((x,j)=>x+', '+say[m[j]]).join('; '):c||'empty'}">${Array.from({length:n},(_,j)=>`<span class="${m?m[j]:''}">${c[j]||''}</span>`).join('')}</div>`}).join('')}</div>${over()?'':keyboard(c=>K[c]||'','<button data-k="Backspace" class="wide">Delete</button><button data-k="Enter" class="wide">Enter</button>')}<p class="key"><span class="yes">a</span> right place <span class="other">a</span> in another place</p>`);
    if(over()){msg(won()?`You found it in ${tries.length} ${tries.length===1?'try':'tries'}. There is a new word tomorrow.`:'That was the last try. There is a new word tomorrow.');end(row,'')}};
  const key=k=>{if(over())return /^[a-z]$/.test(k);
    if(/^[a-z]$/.test(k)){if(now.length<n){now+=k;draw()}return true}
    if(k==='Backspace'){now=now.slice(0,-1);draw();return true}
    if(k==='Enter'){if(now.length<n)msg(`The word has ${n} letters.`);else{tries.push(now);now='';store.set(k2,{day,w:W,tries});msg('');draw()}return true}};
  const k2=k;return{draw,click(b){if(b.dataset.k)key(b.dataset.k)},key};
}
async function unscramble(s){
  const S=await series(s,1/3);let row,T,P,over;
  const W=()=>low(row.w),start=()=>{row=S.row;over=false;P=[];let i=0;do T=shuffle([...W()]);while(T.join('')===W()&&i++<20)};start();
  const draw=()=>{paintGame(`${S.no}<p class="clue">${esc(row.clue)}</p><div class="slots" style="--l:${T.length}">${T.map((_,i)=>P[i]===undefined?'<span></span>':`<button data-u="${i}" aria-label="Take back ${T[P[i]]}"${over?' disabled':''}>${T[P[i]]}</button>`).join('')}</div>${over?'':`<div class="tiles">${T.map((c,i)=>`<button data-t="${i}"${P.includes(i)?' disabled':''}>${c}</button>`).join('')}</div><div class="acts"><button class="btn" data-hint>Show a letter</button><button class="btn" data-give>Show the word</button></div>`}`)};
  const check=()=>{if(P.length<T.length){msg('');draw();return}if(P.map(i=>T[i]).join('')===W())stop('That’s it.');else{draw();msg('Not that order. Tap a letter to take it back.')}};
  const stop=m=>{over=true;const u=new Set;P=[...W()].map(c=>{const i=T.findIndex((x,j)=>x===c&&!u.has(j));u.add(i);return i});draw();msg(m);end(row)};
  const put=i=>{if(!over&&P.length<T.length&&!P.includes(i)){P.push(i);check()}};
  return{draw,click(b){if(b.dataset.t)put(+b.dataset.t);if(b.dataset.u&&!over){P.splice(+b.dataset.u,1);msg('');draw()}
      if('hint' in b.dataset){let i=0;while(i<P.length&&T[P[i]]===W()[i])i++;P=P.slice(0,i);if(i<T.length)put(T.findIndex((c,j)=>c===W()[i]&&!P.includes(j)))}
      if('give' in b.dataset)stop('This was the word.')},
    key(k){if(k==='Backspace'){if(!over){P.pop();msg('');draw()}return true}if(/^[a-z]$/.test(k)){const i=T.findIndex((c,j)=>c===k&&!P.includes(j));if(i>=0)put(i);return true}},
    next(){S.next();start();msg('');end();draw()}};
}
async function spell(s){
  const S=await series(s,2/3);let row=S.row,over=false;
  const draw=()=>paintGame(`${S.no}<div class="acts"><button class="btn" data-play>${ICONS.speaker}&nbsp; Listen</button>${over?'':'<button class="btn" data-clue>Show the clue</button>'}</div><p class="clue" hidden>${esc(row.clue)}</p>${over?'':`<form class="spell"><input aria-label="Write the word" placeholder="Write the word" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="btn">Check</button></form><p class="jump"><button class="txtbtn" data-give>Show the word</button></p>`}`);
  const stop=m=>{over=true;draw();msg(m);end(row,'Next word',true)};
  return{draw,submit(v){v=low(v.trim());if(!v)return;if(v===low(row.w))stop('That’s it.');else msg(`Not “${v}”. Listen again and try once more.`)},
    click(b){if('play' in b.dataset){say(row.w);$('game').querySelector('input')?.focus()}if('clue' in b.dataset){$('game').querySelector('.clue').hidden=false;b.remove()}if('give' in b.dataset)stop('This was the word.')},
    next(){S.next();row=S.row;over=false;msg('');end();draw();say(row.w);$('game').querySelector('input').focus()}};
}
const big=d=>new Set(low(d).match(/[a-z]{4,}/g)||[]);
const alike=(a,b)=>{const A=big(a),B=[...big(b)].filter(x=>A.has(x)).length;return B>1||B&&B*2>=Math.min(A.size,big(b).size)};
async function match(s){
  const V=await vocabOf(s.lv);let R,D,sel,done,miss;
  const start=()=>{R=[];for(const x of shuffle(V)){if(R.every(y=>y.cat!==x.cat&&low(y.w)!==low(x.w)&&!alike(x.def,y.def)))R.push(x);if(R.length===5)break}D=shuffle(R);sel=null;done=new Set;miss=0};start();
  const draw=()=>{const b=(x,i,c,t)=>`<button data-${c}="${i}" class="${done.has(x)?'done':''}" aria-pressed="${sel?.x===x&&sel.c===c}"${done.has(x)?' disabled':''}>${esc(t)}</button>`;
    paintGame(`<div class="match">${R.map((x,i)=>b(x,i,'a',x.w)+b(D[i],i,'b',D[i].def)).join('')}</div>`)};
  return{draw,click(b){const c=b.dataset.a?'a':b.dataset.b?'b':'';if(!c)return;const x=(c==='a'?R:D)[+b.dataset[c]];
      if(!sel||sel.c===c){sel=sel?.x===x&&sel.c===c?null:{x,c};msg('')}
      else{if(sel.x===x){done.add(x);msg('Yes.')}else{miss++;msg('Those two don’t go together.')}sel=null}
      draw();if(done.size===5){msg(miss?`All five, with ${miss} ${miss===1?'mistake':'mistakes'}.`:'All five, with no mistakes.');$('gend').innerHTML='<div class="acts"><button class="btn" data-next>Five more</button></div>';$('gend').querySelector('button').focus({preventScroll:true,focusVisible:false})}},
    next(){start();msg('');end();draw()}};
}
/* ten questions with four answers each */
async function quiz(s,make){
  const V=await vocabOf(s.lv);let Q,i,ok,miss,got;
  const start=async()=>{Q=await make(V,s.lv);i=ok=0;miss=[];got=-1};await start();
  const draw=()=>{const q=Q[i];if(!q){const M=miss;paintGame(`<p class="score">${ok} of ${Q.length}</p>${M.length?`<h2>look at these again</h2><ul class="vl">${M.map(x=>`<li><a href="${esc(href(x.w))}"><b>${esc(x.w)}</b><span>${esc(x.def)}</span></a></li>`).join('')}</ul>`:'<p>You got them all.</p>'}<div class="acts"><button class="btn" data-next>Ten more</button></div>`);msg('');end();return}
    paintGame(`<p class="no">${i+1} of ${Q.length}</p>${q.top?`<p class="ask">${q.top}</p>`:''}${q.say?'':`<p class="clue">${esc(q.row.def)}</p>`}<div class="opts">${q.opts.map((o,k)=>`<button data-o="${k}" class="${got<0?'':o===q.a?'right':k===got?'wrong':''}"${got<0?'':' disabled'}><i>${k+1}</i>${esc(o)}</button>`).join('')}</div>`)};
  const pick=k=>{const q=Q[i];if(!q||got>=0||!q.opts[k])return;got=k;draw();if(q.opts[k]===q.a){ok++;msg('That’s right.')}else{miss.push(q.row);msg(`It is “${q.a}”.`)}if(q.say)msg(`“${q.a}” doesn’t rhyme with ${q.say}.`);
    $('gend').innerHTML=`<div class="acts"><button class="btn" data-next>${i<Q.length-1?'Next':'See the score'}</button>${q.say?`<button class="btn" data-say="${esc(q.opts.join(', '))}">Listen to all four</button>`:''}</div>`;const b=$('gend').querySelector('button');b.focus({preventScroll:true,focusVisible:false});if(b.getBoundingClientRect().bottom>innerHeight)b.scrollIntoView({block:'nearest'})};
  return{draw,click(b){if(b.dataset.o)pick(+b.dataset.o)},key(k){if(/^[1-4]$/.test(k)){pick(+k-1);return true}},
    async next(){if(Q[i]){i++;got=-1}else{const g=G;await start();if(G!==g)return}msg('');end();draw()}};
}
async function pickWord(V){
  const out=[];
  for(const row of shuffle(V.filter(x=>x.pos!=='phrase')).slice(0,10)){
    let syn=[];try{if(at.has(low(row.w)))syn=(await entry(at.get(low(row.w))))[1].flatMap(d=>[...(d[3]||[]),...(d[5]||[]),...(d[6]||[])]).map(low)}catch{}
    const o=[row];
    for(const x of [...shuffle(V.filter(x=>x.pos===row.pos&&x.cat===row.cat)),...shuffle(V.filter(x=>x.pos===row.pos)),...shuffle(V)]){if(o.length>3)break;if(syn.includes(low(x.w))||o.some(y=>low(y.w)===low(x.w))||alike(x.def,row.def))continue;o.push(x)}
    out.push({row,a:row.w,opts:shuffle(o.map(x=>x.w))});
  }
  return out;
}
const SMALL=['up','down','in','on','off','out','over','away','back','at','for','with','of','to','about','from','into','by','through','round','along','after'],LOOSE=/^(someone|something|somebody|sb|sth|somewhere|yourself|one|it|or|nor)$/i;
function pickPhrase(V){
  const all=V.filter(x=>/ /.test(x.w)&&!/\.\.\./.test(x.w)).map(x=>{const p=x.w.split(' ');let i=p.length-1;while(i>0&&LOOSE.test(p[i]))i--;return{x,p,i,a:p[i]}}).filter(q=>!LOOSE.test(q.a)&&!big(q.x.def).has(low(q.a)));
  return shuffle(all).slice(0,10).map(q=>{
    const small=SMALL.includes(low(q.a)),fits=w=>low(w)!==low(q.a)&&!V.some(v=>low(v.w)===low([...q.p.slice(0,q.i),w,...q.p.slice(q.i+1)].join(' '))&&alike(v.def,q.x.def));
    const from=small?SMALL:[...new Set([...all.filter(y=>y.x.pos===q.x.pos),...all].map(y=>y.a).filter(w=>!SMALL.includes(low(w))&&/^[A-Z]/.test(w)===/^[A-Z]/.test(q.a)))];
    const o=shuffle(from.filter(fits)).slice(0,3);
    return{row:q.x,a:q.a,opts:shuffle([q.a,...o]),top:q.p.map((w,j)=>j===q.i?'<span class="gap"></span>':esc(w)).join(' ')};
  });
}

/* three words that rhyme and one that doesn't. The lower levels join in, as there are few short words in one level alone */
const TWO=/^(read|lead|live|wind|tear|bow|row|close|use|minute|wound|sow|content|object|present|house|excuse|record|bass|dove|desert|abuse|refuse|import|export|progress|project|been|says|either|neither|bath|path)$/;
async function pickRhyme(V,lv){
  const P=[...V];for(const l of LV.slice(0,LV.indexOf(lv)).reverse())try{P.push(...await vocabOf(l))}catch{}
  const S=new Map,at3=new Map;for(const [k,l] of rhyme.by)for(const x of l){const y=S.get(x.i);if(y)y.two=true;else S.set(x.i,{k,n:x.n,a:x.a})}
  const W=[],had=new Set;for(const row of P){const w=row.w;if(had.has(w)||!/^[a-z]{2,8}$/.test(w)||TWO.test(w))continue;const i=at.get(w),s=i!==undefined&&S.get(i);if(!s||s.two||s.a||s.n>2)continue;had.add(w);W.push({...s,i,w,row})}
  for(const x of W){const g=at3.get(x.k)||at3.set(x.k,[]).get(x.k);if(!g.some(y=>rhyme.same.get(x.i)?.includes(y.i)))g.push(x)}
  const tail=(a,b)=>{let n=0;while(n<4&&a.at(-1-n)&&a.at(-1-n)===b.at(-1-n))n++;return n},out=[],used=new Set;
  const sets=shuffle([...at3.values()].filter(g=>g.length>2)).map(g=>{
    const odd=shuffle(W).filter(x=>!x.k.endsWith(g[0].k)&&!g[0].k.endsWith(x.k)&&loose(x.k)!==loose(g[0].k)).map(x=>({x,t:Math.max(...g.map(y=>y.w===x.w?0:tail(x.w,y.w)))})).sort((a,b)=>b.t-a.t);
    return{g,odd:odd.filter(o=>o.t>=Math.min(3,odd[0].t))}}).sort((a,b)=>Math.min(3,b.odd[0].t)-Math.min(3,a.odd[0].t));
  for(const {g,odd} of shuffle(sets.slice(0,24))){
    const o=shuffle(odd).find(o=>!used.has(o.x.w))?.x;if(!o)continue;
    const like=[...shuffle(g)].sort((a,b)=>tail(b.w,o.w)-tail(a.w,o.w)),three=[like[0],...shuffle(like.slice(1)).slice(0,2)];
    used.add(o.w);out.push({row:o.row,a:o.w,say:three.map(x=>x.w).join(', ').replace(/, ([^,]*)$/,' and $1'),opts:shuffle([o,...three].map(x=>x.w))});if(out.length>9)break;
  }
  return out;
}

/* ---- clicks, keys and the way in from index.html ---- */
document.addEventListener('click',e=>{
  const b=e.target.closest('#main button');if(!b)return;const d=b.dataset;
  if(d.lv)setLevel(d.lv);else if(d.use){store.set('level',d.use);T=null;location.hash='~vocab/'+d.use}
  else if(d.more)more(+d.more);else if(d.say)say(d.say);
  else if(b.classList.contains('tfin'))finish();
  else if(d.o&&b.closest('.tq'))answer(+b.closest('.tq').dataset.q,+d.o);
  else if('next' in d)G?.next?.();else if(b.closest('#game'))G?.click?.(b);
});
document.addEventListener('submit',e=>{if(e.target.matches('.spell')){e.preventDefault();G?.submit?.(e.target.querySelector('input').value)}});
function key(e){ // true when a game has used the key
  if(!G?.key||$('sure')?.open)return false;const k=e.key.length===1?low(e.key):e.key;
  if((k==='Enter'||k===' ')&&e.target.tagName==='BUTTON'&&(k===' '||!e.target.dataset.k)||e.target.tagName==='A')return false;
  if(G.key(k)){e.preventDefault();return true}return false;
}
async function show(h,t){
  const p=h.split('/');last=last&&/^~(vocab|games|test)/.test(last)&&p[0]!=='~word'?last:'';
  try{
    if(p[0]==='~vocab')await vocab(p,t,h);else if(p[0]==='~games')await games(p,t,h);
    else if(p[0]==='~test')KIND[p[1]]?await test(p[1],t,h):testHome(h);
    else if(p[0]==='~word'&&!await word(h.slice(6),t,true))missing(h.slice(6));
  }catch(e){console.error(e);if(t===turn)failed()}
}
/* keep the chosen level for offline use, with the word lists of the easier ones */
async function keep(){const l=level(),c=await caches.open('headword-shell-1');for(const f of ['categories.tsv','tests.json',...(l?[`games-${l}.tsv`,...LV.slice(0,LV.indexOf(l)+1).map(x=>`vocab-${x}.tsv`)]:[])])if(!await c.match('vocab/'+f))await c.add('vocab/'+f)}
return{show,leave,simple,word,key,keep,mode:h=>h.startsWith('~games')?'games':/^~(vocab|test|word)/.test(h)?'vocab':''};
})();
