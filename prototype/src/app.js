/* Хвостун, мобильный прототип v2: логика экранов.
   Прототип изображает сервис: данные живут в переменной st, пока открыта страница, сервер имитируется задержками later().
   Все места, которые в продукте заменяет сервер, помечены комментарием «СЕРВЕР:» с запросом из api/openapi.yaml. */
(function(){
const T=window.__T, ICON=window.__ICON;
const app=document.getElementById('app'), frame=document.getElementById('frame'), toastEl=document.getElementById('toast');
const V=window.__PLAN, RC=V.recs, CATS=V.cats, KB=V.kb, DOM=V.dom;

const LS_KEY='hvostun_pilot_v2_state';
const _urlVar=(new URLSearchParams(location.search).get('variant')||'').trim();
const INIT_VARIANT=(_urlVar==='open_top10'||_urlVar==='focused_2')?_urlVar:null;
const normTrainer=v=>v==='да, регулярно'?'regular':v==='разово'?'once':v==='нет'?'no':v;
const blank=()=>({
  email:'', loggedIn:false, onbDone:false,
  profile:'none', survey:'none', recheck:'none',
  draft:{}, pos:'aq:vv', ans:{}, vv:{}, free:{},
  rv:{w:'',neutered:'',trainer:'no',external_sources_bucket:null,conflicting_advice:null,note:''}, rans:{}, rfree:{},
  chat:[], greeted:false, chatPrefill:'', chatBack:false,
  kbCat:'all', kbQ:'', kbId:'kb-3-3-3',
  planVariant:INIT_VARIANT||'focused_2',
  plan:newPlan(INIT_VARIANT||'focused_2'), planFlt:'all', passedOpen:false, homeSlot:0, recI:null, recFrom:'plan',
  recheckKind:'s8d', recheckRows:null,
  uxLiteStatus:'none', uxLite:{q1:null,q2:null}, uxLiteEntry:'post_recheck', events:[]
});
function saveSt(){
  try{
    if(!st.loggedIn){localStorage.removeItem(LS_KEY);return}
    localStorage.setItem(LS_KEY,JSON.stringify({...st,chat:st.chat.filter(m=>m.t!=='typing')}));
  }catch(e){}
}
function loadSt(){
  try{
    const raw=localStorage.getItem(LS_KEY); if(!raw)return null;
    const d=JSON.parse(raw); if(!d||typeof d!=='object')return null;
    const b=blank();
    const s=Object.assign(b,d);
    s.rv=Object.assign(b.rv,d.rv||{});
    s.rv.trainer=normTrainer(s.rv.trainer);
    if(!s.uxLite||typeof s.uxLite!=='object')s.uxLite={q1:null,q2:null};
    if(!Array.isArray(s.events))s.events=[];
    const pv=INIT_VARIANT||(s.planVariant==='open_top10'?'open_top10':'focused_2');
    s.planVariant=pv;
    if(!s.plan||!Array.isArray(s.plan.recs)||s.plan.recs.length!==RC.length)s.plan=newPlan(pv);
    else {
      s.plan.variant=INIT_VARIANT||(s.plan.variant==='open_top10'?'open_top10':'focused_2');
      if(typeof s.plan.recsIssued!=='number')s.plan.recsIssued=RC.length;
      s.plan.recs.forEach(r=>{if(r&&r.ck)Object.keys(r.ck).forEach(k=>{if(k.includes('.'))delete r.ck[k]})});
    }
    return s;
  }catch(e){return null}
}
let st=loadSt()||blank(), cur='s1', stack=[], busy=false, timers=[], otpTimer=0;
const later=(fn,ms)=>{const t=setTimeout(fn,ms);timers.push(t);return t};
const clearTimers=()=>{timers.forEach(clearTimeout);timers=[];clearInterval(otpTimer)};
const $=(s,r=app)=>r.querySelector(s), $$=(s,r=app)=>[...r.querySelectorAll(s)];
function toast(m){toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>toastEl.classList.remove('on'),2300)}
/* СЕРВЕР: POST /events */
function track(name,payload={}){
  if(!Array.isArray(st.events))st.events=[];
  st.events.push({name,screen:cur||null,payload,ts:new Date().toISOString()});
  saveSt();
}

function homeKey(){
  if(st.profile==='none')return 'a';
  if(st.profile==='partial')return 'a2';
  if(st.survey==='none')return 'b';
  if(st.survey==='started')return 'c';
  if(!st.plan.ready)return 'd';
  if(st.plan.preparing)return 'd2';
  if(st.recheck==='due'||st.recheck==='started')return 'em';
  return st.plan.done&&retIdx()<0?'f':'e';
}

/* 5 вкладок нижнего меню: Главная · Профиль · План · Полезное · Чат. Полезное открыто сразу после входа! */
function navHTML(active){
  const ready=st.profile==='done', plan=ready&&(st.survey==='started'||st.plan.ready);
  const items=[
    ['home','Главная',true],
    ['profile','Профиль',ready||active==='profile'],
    ['plan','План',plan||active==='plan'],
    ['kb','Полезное',true],
    ['chat','Чат',ready]
  ];
  return '<nav class="nv" aria-label="Меню">'+items.map(([r,l,ok])=>{
    if(r===active)return `<a class="on" data-r="${r}" aria-current="page">${l}</a>`;
    return ok?`<a data-r="${r}">${l}</a>`:`<a class="off" data-off="${r}" aria-disabled="true">${l}</a>`;
  }).join('')+'</nav>';
}

const wide=()=>window.matchMedia('(min-width:500px) and (min-height:500px)').matches;
function reveal(el){const sc=el.parentElement&&el.parentElement.closest('.mn,.ms,.ce,.r-scr');if(!sc)return;const r=el.getBoundingClientRect(),s=sc.getBoundingClientRect();sc.scrollTop+=(r.top+r.height/2)-(s.top+s.height/2)}

const CSS=window.__CSS, sheet=document.getElementById('board'); let sheetKey='';
function useSheet(key){
  const k=/^(h_|s8|s14|pl_)/.test(key)?'route'
    :key==='s5r'?'s5'
    :key==='vv_r'?'vv'
    :/^onb\d$/.test(key)?'onb'
    :key==='s2c'?'s2'
    :key.startsWith('aq_')?'anq'
    :/^pb\d$/.test(key)?'pb':key;
  if(k===sheetKey)return; sheetKey=k;
  sheet.textContent=CSS.screens[k].map(i=>CSS.pool[i]).join('');
}
function mount(key,cls){
  useSheet(key);
  const box=document.createElement('div'); box.innerHTML=T[key]; const ph=box.firstElementChild;
  app.querySelector('.ph')?.remove(); app.prepend(ph); nameIn(ph);
  const nv=ph.querySelector(':scope>.nv'); if(nv)nv.outerHTML=navHTML(cls);
  const top=ph.classList.contains('g')?'#3352a3':'#ffffff', bot=nv?'#ffffff':top;
  document.documentElement.style.background=wide()?'':`linear-gradient(${top} 50%,${bot} 50%)`;
  return ph;
}

/* СЕРВЕР: PUT /profile/draft — черновик профиля (status=partial) */
function saveDraft(){
  const f=$('form.mn'); if(!f||!$('#f-name',f))return;
  const d={}; d.name=$('#f-name').value.trim(); d.date=$('#f-date').value.trim();
  $$('input[type=radio]:checked',f).forEach(r=>d[r.name]=r.value);
  st.draft=d;
  if(st.profile!=='done')st.profile=Object.values(d).some(Boolean)?'partial':'none';
}

function back(fb='home'){const r=stack.pop();go(r||fb,{back:true})}
function go(r,o={}){
  if(cur==='s4'&&r!=='s4'&&!o.keep)saveDraft();
  clearTimers(); busy=false;
  if(r==='plan')r=st.survey==='none'?'s5':st.survey==='started'?(st.pos||'aq:vv'):st.plan.ready?'pl':'s8';
  if(r==='rec'&&cur!=='rec'){if(!o.keep&&!o.back)st.recFrom=cur==='s3'?'home':'plan';if(o.i==null&&(st.recI==null||!o.back))st.recI=activeIdx()}
  if(r==='profile')r=st.profile==='done'?'s4b':'s4';
  if(r==='home')r='s3';
  if(r==='chat'){if(o.tab||o.preset)st.chatBack=false;else if(!o.back)st.chatBack=!!cur&&cur!=='chat'}
  if(!o.back&&cur!==r&&cur!=='s8'&&cur!=='s14'&&cur!=='uxlite'){stack.push(cur);try{history.pushState({n:stack.length},'')}catch(e){}}
  cur=r;
  saveSt();
  if(r.startsWith('aq:')){
    if(r==='aq:rv'){rvForm();paintPanel();return}
    if(!st.pos||ord(r)>ord(st.pos))st.pos=r;
    anketa(r);
  } else if(r.startsWith('onb:')){
    onb(+r.split(':')[1]);
  } else {
    ({s1,s2,s2c,s3,s4,s4b,s5,s5r,s8,s8d,s8c,uxlite,pay,wip,pl:plan,rec,s14,kb,kba,chat,e6})[r](o);
  }
  paintPanel();
}

function s1(){mount('s1')}

/* ===== Вход и регистрация по Email OTP (S2a -> S2b -> Онбординг поддержки для новых) ===== */
/* СЕРВЕР: POST /auth/otp/request {email, consent, consent_version, attribution} */
function s2(o={}){
  const p=mount('s2');
  const inp=$('#l1',p), ch=$('#c1',p), b=$('.b1,.b0',p);
  if(st.email)inp.value=st.email;
  if(o.exp){$('.eslot',p).innerHTML=T.e5;ch.checked=true}
  if(o.rate){$('.eslot',p).innerHTML=T.e3;ch.checked=true}
  const validEmail=v=>{
    const x=v.trim().toLowerCase();
    if(['сбой','лимит','ошибка','сессия'].includes(x))return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x);
  };
  const sync=()=>{
    if(busy)return;
    const on=ch.checked&&validEmail(inp.value);
    b.className=(on?'b1':'b0')+' w'; b.disabled=!on;
  };
  const showFormatErr=on=>{
    inp.classList.toggle('er',on);
    inp.setAttribute('aria-invalid',on?'true':'false');
    $('.eslot',p).innerHTML=on?'<p class="r-otp-err" role="alert">Неверный формат почты</p>':'';
  };
  inp.addEventListener('input',()=>{showFormatErr(false);sync()});
  inp.addEventListener('blur',()=>{const v=inp.value.trim();if(v&&!validEmail(v))showFormatErr(true)});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!b.disabled)b.click();else if(!ch.checked)ch.focus()}});
  ch.addEventListener('change',sync);
  sync();
  b.addEventListener('click',()=>{
    if(busy||b.disabled)return;
    const v=inp.value.trim(), low=v.toLowerCase();
    if(low==='сбой'){go('e6');return}
    if(low==='лимит'){$('.eslot',p).innerHTML=T.e3;return}
    if(low==='сессия'){$('.eslot',p).innerHTML=T.e5;return}
    if(low==='ошибка'){showFormatErr(true);return}
    if(!st.loggedIn&&st.email&&st.email.toLowerCase()!==low)st=blank();
    st.email=v;
    $('.eslot',p).innerHTML=''; b.setAttribute('aria-busy','true'); b.innerHTML=ICON.spin+'Отправляем код…';
    inp.disabled=true; ch.disabled=true; busy=true;
    later(()=>{busy=false;go('s2c')},650);
  });
}

/* СЕРВЕР: POST /auth/otp/verify {email, code} -> {is_new_user, me} */
function s2c(o={}){
  const p=mount('s2c');
  const em=$('#otp-em',p); if(em)em.textContent=st.email||'anna@mail.ru';
  const boxes=$$('.r-otp-c',p), b=$('.b1,.b0',p), tm=$('.r-otp-tm',p);
  let hasErr=false;
  const setErr=on=>{hasErr=on;boxes.forEach(c=>c.classList.toggle('er',on))};
  if(o.err){
    boxes.forEach((c,i)=>c.value='482910'[i]);
    setErr(true);
    $('.eslot',p).innerHTML=T.e2;
  }
  const code=()=>boxes.map(c=>c.value).join('');
  const sync=()=>{
    if(busy)return;
    const ok=/^\d{6}$/.test(code())&&!hasErr;
    b.className=(ok?'b1':'b0')+' w'; b.disabled=!ok;
  };
  const submit=()=>{
    if(busy)return;
    const c=code();
    if(!/^\d{6}$/.test(c))return;
    if(c==='000000'){
      $('.eslot',p).innerHTML=T.e2; setErr(true); sync();
      boxes[0].focus(); boxes[0].select&&boxes[0].select();
      return;
    }
    $('.eslot',p).innerHTML=''; setErr(false);
    b.setAttribute('aria-busy','true'); b.innerHTML=ICON.spin+'Проверяем…';
    boxes.forEach(x=>x.disabled=true); b.disabled=true; busy=true;
    later(()=>{
      busy=false;
      st.loggedIn=true;
      const returning=/^old@/i.test(st.email||'')||st.profile!=='none'||st.onbDone;
      if(/^old@/i.test(st.email||'')&&st.profile==='none'){
        st={...st,loggedIn:true,profile:'done',survey:'done',onbDone:true,draft:{...SAMPLE},vv:{...SAMPLE_VV},plan:mkPlan(st.planVariant==='open_top10'?'top10':'work',st.planVariant)};
      }
      saveSt();
      stack=[];
      if(!returning)go('onb:1',{back:true}); else go('s3',{back:true});
    },600);
  };
  boxes.forEach((box,idx)=>{
    box.addEventListener('input',()=>{
      $('.eslot',p).innerHTML=''; setErr(false);
      const d=box.value.replace(/\D/g,'');
      box.value=d.slice(-1);
      if(box.value&&idx<5)boxes[idx+1].focus();
      sync();
      if(/^\d{6}$/.test(code()))later(submit,180);
    });
    box.addEventListener('keydown',e=>{
      if(e.key==='Backspace'&&!box.value&&idx>0){boxes[idx-1].value='';$('.eslot',p).innerHTML='';setErr(false);boxes[idx-1].focus();sync()}
      if(e.key==='Enter')submit();
    });
    box.addEventListener('paste',e=>{
      const txt=(e.clipboardData?.getData('text')||'').replace(/\D/g,'').slice(0,6);
      if(!txt)return; e.preventDefault();
      $('.eslot',p).innerHTML=''; setErr(false);
      txt.split('').forEach((ch,k)=>{if(boxes[k])boxes[k].value=ch});
      boxes[Math.min(txt.length,5)].focus(); sync();
      if(txt.length===6)later(submit,180);
    });
  });
  b.addEventListener('click',submit);
  $('[data-a="edit-mail"]',p)?.addEventListener('click',e=>{e.preventDefault();go('s2',{back:true})});

  let left=o.err?0:45;
  const drawTm=()=>{
    if(!tm)return;
    if(left>0){tm.disabled=true;tm.textContent=`Отправить код повторно через 0:${String(left).padStart(2,'0')}`}
    else{tm.disabled=false;tm.textContent='Отправить код ещё раз'}
  };
  drawTm();
  otpTimer=setInterval(()=>{if(left>0){left--;drawTm()}},1000);
  tm?.addEventListener('click',()=>{if(tm.disabled)return;left=45;drawTm();toast('Отправили новый код на '+(st.email||'почту'))});
  sync();
}

/* ===== 3 стартовых экрана поддержки «Вы взяли собаку» (только при первой регистрации) ===== */
/* СЕРВЕР: POST /onboarding/complete */
function onb(n){
  const p=mount('onb'+n);
  $('.r-skip',p)?.addEventListener('click',()=>{st.onbDone=true;stack=[];go('s3',{back:true})});
  $('.hd .ic',p)?.addEventListener('click',()=>{if(n>1)go('onb:'+(n-1),{back:true})});
  $('.ft .b1',p)?.addEventListener('click',()=>{
    if(n<3)go('onb:'+(n+1));
    else{st.onbDone=true;stack=[];go('s3',{back:true})}
  });
  sbar(p);
}

/* ===== Главная (S3) ===== */
/* СЕРВЕР: GET /me (+ GET /plan в состояниях E, E-месяц и F) */
function s3(){
  const k=homeKey();
  const tpl='h_'+(k==='d2'?'d':k);
  const p=mount(tpl,'home');
  paintHome(k,p);
}

const FIT_STEPS=[36,28,24,20];
function fitName(){
  const el=$('.hn .nm'); if(!el)return; el.style.fontSize=''; el.style.whiteSpace='nowrap';
  for(const fs of FIT_STEPS){
    el.style.fontSize=fs===36?'':fs+'px';
    if(el.scrollWidth<=el.clientWidth+1)break;
  }
  el.style.whiteSpace='';
}
function fitBig(el,max=36){
  if(!el)return; el.dataset.fit=max; el.style.whiteSpace='nowrap';
  const steps=FIT_STEPS.filter(x=>x<=max);
  for(const fs of (steps.length?steps:[max])){
    el.style.fontSize=fs===36?'':fs+'px';
    if(el.scrollWidth<=el.clientWidth+1)break;
  }
  el.style.whiteSpace='';
}
function fitErr(el){
  const et=el.querySelector(':scope>.et'), lb=el.querySelector(':scope>label,:scope>legend'); if(!et||!lb)return;
  const nx=[...el.children].find(c=>c!==lb&&c!==et&&getComputedStyle(c).position!=='absolute');
  et.style.whiteSpace=''; et.style.maxWidth=''; et.style.textAlign=''; lb.style.maxWidth=''; if(nx)nx.style.marginTop='';
  const W=el.clientWidth; if(!W)return;
  if(et.getBoundingClientRect().width>W*.6){et.style.whiteSpace='normal';et.style.maxWidth=Math.floor(W*.6)+'px';et.style.textAlign='right'}
  lb.style.maxWidth=Math.max(60,W-Math.ceil(et.getBoundingClientRect().width)-10)+'px';
  if(nx){const ov=et.getBoundingClientRect().bottom+4-nx.getBoundingClientRect().top;if(ov>0)nx.style.marginTop=Math.ceil(parseFloat(getComputedStyle(nx).marginTop)+ov)+'px'}
}
new ResizeObserver(()=>{fitName();$$('#app [data-fit]').forEach(e=>fitBig(e,+e.dataset.fit));$$('.miss').forEach(fitErr)}).observe(app);
new ResizeObserver(()=>viewport()).observe(document.documentElement);

/* СЕРВЕР: POST /survey/start */
function s5(){
  const p=mount('s5','plan');
  const bk=$('.hd .ic',p); if(bk){bk.removeAttribute('data-r');bk.addEventListener('click',()=>back('home'))}
  $('.b1',p).addEventListener('click',e=>{e.preventDefault();if(st.survey==='none'){st.survey='started';st.pos='aq:vv'}go('plan')});
}

/* ===== Повторный замер через 30 дней: мотивация (по эталону S5) и короткая сверка (по эталону Введения) ===== */
/* СЕРВЕР: POST /survey/recheck/start */
function s5r(){
  const p=mount('s5r','plan');
  const h=$('.hero',p); if(h)h.textContent='Повторный замер';
  const bk=$('.hd .ic',p); if(bk){bk.removeAttribute('data-r');bk.addEventListener('click',()=>back('home'))}
  $('.mn .b1',p)?.addEventListener('click',e=>{
    e.preventDefault();
    st.recheck='started'; st.pos='aq:rv';
    go('aq:rv');
  });
}

/* СЕРВЕР: PUT /survey/recheck/intake {weight_kg, neutered, trainer, external_sources_bucket, conflicting_advice, note} */
function rvForm(){
  const p=mount('vv_r');
  const vst=$('.vst',p); if(vst)vst.textContent='Повторный замер · сверка';
  const f=$('form.mn',p); f.addEventListener('submit',e=>e.preventDefault());
  const w=$('#rv-w',f), n=$('#rv-n',f), nx=$('.ft .b1,.ft .b0',p);
  st.rv.trainer=normTrainer(st.rv.trainer);
  if(!st.rv.w)st.rv.w=st.vv.t1||'25,5';
  if(!st.rv.neutered)st.rv.neutered=st.vv.f1||'да';
  w.value=st.rv.w;
  n.value=st.rv.note||'';
  n.maxLength=2000;
  const validW=()=>parseFloat((w.value||'').replace(',','.'))>0;
  const allFilled=()=>{
    const r=st.rv;
    return validW()
      &&(r.neutered==='да'||r.neutered==='нет')
      &&['no','once','regular'].includes(r.trainer)
      &&['none','1','2','3','4_6','7_plus'].includes(r.external_sources_bucket)
      &&['often','sometimes','no','single_or_none'].includes(r.conflicting_advice);
  };
  const syncRv=()=>{
    if(!nx)return;
    const ok=allFilled();
    nx.className=ok?'b1':'b0';
    nx.disabled=!ok;
    nx.setAttribute('aria-disabled',String(!ok));
  };
  w.addEventListener('input',()=>{
    let v=w.value.replace(/\./g,',').replace(/[^\d,]/g,'').replace(/^,+/,'');
    const i=v.indexOf(','); if(i>=0)v=v.slice(0,i+1)+v.slice(i+1).replace(/,/g,'').slice(0,1);
    w.value=v; st.rv.w=v; saveSt(); syncRv();
  });
  n.addEventListener('input',()=>{st.rv.note=n.value;saveSt()});
  $$('fieldset[data-f]',f).forEach(fs=>{
    const key=fs.dataset.f;
    const paintC=()=>$$('label.cx',fs).forEach(lb=>{
      const val=lb.dataset.v!=null?lb.dataset.v:lb.textContent.trim();
      const on=st.rv[key]===val;
      lb.classList.toggle('on',on);
      const inp=lb.querySelector('input'); if(inp)inp.checked=on;
      const s=lb.querySelector('svg');
      if(on&&!s)inp?.insertAdjacentHTML('afterend',ICON.check);
      if(!on&&s)s.remove();
    });
    paintC();
    fs.addEventListener('click',e=>{
      const lb=e.target.closest('label.cx'); if(!lb)return;
      e.preventDefault();
      st.rv[key]=lb.dataset.v!=null?lb.dataset.v:lb.textContent.trim();
      paintC(); saveSt(); syncRv();
    });
  });
  $('.ft .b2',p)?.removeAttribute('data-r');
  $('.ft .b2',p)?.addEventListener('click',e=>{e.preventDefault();go('s5r',{back:true})});
  syncRv();
  nx?.addEventListener('click',()=>{if(allFilled())go('aq:in:2')});
  sbar(p);
}

/* ===== Анкета C-BARQ (первичная и повторная через 30 дней) ===== */
const Q=window.__Q, SEC=Q.s, START=[]; {let n=1;SEC.forEach((s,i)=>{START[i]=n;n+=s.q.length})}
const secOf=n=>{for(let i=SEC.length-1;i>=0;i--)if(n>=START[i])return i;return 0};
const plural=n=>n%10===1&&n%100!==11?'вопрос':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'вопроса':'вопросов';
const isRecheck=()=>st.recheck==='started';
const ansBag=()=>isRecheck()?st.rans:st.ans;
const freeBag=()=>isRecheck()?st.rfree:st.free;

function where(){
  const[,k,v]=(st.pos||'aq:vv').split(':'), n=+v;
  if(k==='q')return `Вопрос ${n} из 42`;
  if(k==='vv'||k==='rv')return isRecheck()?'Сверка за месяц':'Раздел 1 из 8';
  if(k==='pb')return `Раздел ${Math.min(n+1,8)} из 8`;
  return `Раздел ${n} из 8`;
}
function prevOf(r){
  const[,k,v]=r.split(':'), n=+v;
  if(k==='vv')return 's5';
  if(k==='rv')return 's5r';
  if(k==='pb')return n===1?(isRecheck()?'aq:rv':'aq:vv'):`aq:fr:${n}`;
  if(k==='in')return n===2?(isRecheck()?'aq:rv':'aq:vv'):`aq:fr:${n-1}`;
  if(k==='q'){const i=secOf(n);return n===START[i]?`aq:in:${i+2}`:`aq:q:${n-1}`}
  if(k==='fr'){const i=n-2;return `aq:q:${START[i]+SEC[i].q.length-1}`}
  return null;
}
function nextOf(r){
  const[,k,v]=r.split(':'), n=+v;
  if(k==='vv')return 'aq:pb:1';
  if(k==='rv')return 'aq:in:2';
  if(k==='pb')return n<8?`aq:in:${n+1}`:null;
  if(k==='in')return `aq:q:${START[n-2]}`;
  if(k==='q'){const i=secOf(n);return n<START[i]+SEC[i].q.length-1?`aq:q:${n+1}`:`aq:fr:${i+2}`}
  if(k==='fr')return `aq:pb:${n}`;
  return null;
}
const ROUTE=['aq:rv']; {let r='aq:vv';while(r){ROUTE.push(r);r=nextOf(r)}}
const ord=r=>ROUTE.indexOf(r);

function ft(p,r,ok){
  const b=$('.ft .b2',p), n=$('.ft .b1,.ft .b0',p);
  if(b){b.removeAttribute('data-r');b.removeAttribute('href');b.setAttribute('role','button');b.tabIndex=0;b.addEventListener('click',e=>{e.preventDefault();const pr=prevOf(r);if(pr)go(pr,{back:true})})}
  const set=v=>{if(!n)return;n.className=v?'b1':'b0';n.disabled=!v}; set(ok);
  return {next:n,set};
}
function sbar(p){
  const mn=$('.mn.anq,.mn.vv,.sup',p); if(!mn)return;
  const sb=document.createElement('i'); sb.className='sb'; sb.setAttribute('aria-hidden','true'); p.append(sb);
  const upd=()=>{
    const ch=mn.clientHeight, sh=mn.scrollHeight;
    if(sh<=ch+2){sb.style.display='none';return}
    sb.style.display='';
    const tr=ch-12, h=Math.max(28,Math.round(tr*ch/sh)), y=mn.offsetTop+6+Math.round((tr-h)*mn.scrollTop/(sh-ch));
    sb.style.top=y+'px'; sb.style.height=h+'px';
  };
  mn.addEventListener('scroll',upd,{passive:true}); new ResizeObserver(upd).observe(mn); upd();
}

/* СЕРВЕР: GET /survey, PUT /survey/answers/{n}, PUT /survey/free/{section}, PUT /survey/position; POST /survey/finish */
const PICK=260;
function anketa(r){
  const[,k,v]=r.split(':'), n=+v;
  const A=ansBag(), F=freeBag();
  if(k==='vv')return vvForm(r);
  if(k==='pb'){
    const p=mount('pb'+n);
    const {next:b}=ft(p,r,true);
    if(n===8&&isRecheck()){
      const tx=$('.nx-s,.tx',p); if(tx)tx.textContent='Повторный замер пройден — сравнили ваши ответы с первым месяцем.';
      b.textContent='Посмотреть итоги';
    }
    b.addEventListener('click',()=>{
      if(n<8){go(nextOf(r));return}
      if(isRecheck()){
        st.recheck='done'; st.pos=null;
        st.plan.used=0;
        st.plan.done=activeIdxs().length===0;
        const fmt=x=>x.toFixed(1).replace('.',',');
        const isMale=st.draft&&st.draft.sex==='мальчик';
        const diffs=[];
        (DOM.domains||[]).forEach(dom=>{
          const inv=new Set(dom.inverted_questions||[]);
          const a1=[], a2=[];
          dom.questions.forEach(qn=>{
            const v1=st.ans[qn], v2=st.rans[qn];
            if(v1!=null&&v1!=='X'&&!isNaN(+v1))a1.push(inv.has(qn)?4-(+v1):+v1);
            if(v2!=null&&v2!=='X'&&!isNaN(+v2))a2.push(inv.has(qn)?4-(+v2):+v2);
          });
          if(a1.length&&a2.length){
            const m1=a1.reduce((s,x)=>s+x,0)/a1.length, m2=a2.reduce((s,x)=>s+x,0)/a2.length;
            const delta=m2-m1;
            if(Math.abs(delta)>=0.6){
              const dir=delta<0?'improved':'attention';
              const d1=dom.display_inverted?4-m1:m1;
              const d2=dom.display_inverted?4-m2:m2;
              const title=isMale&&dom.title_male?dom.title_male:dom.title;
              diffs.push({t:title,b:fmt(d1),a:fmt(d2),dir,d:Math.abs(delta)});
            }
          }
        });
        diffs.sort((x,y)=>y.d-x.d);
        const noteCalm=/спокойн|без измен/i.test(st.rv.note||'');
        const hasAns=Object.keys(st.ans).length>0&&Object.keys(st.rans).length>0;
        if(noteCalm||(hasAns&&!diffs.length)){
          st.recheckKind='s8c'; st.recheckRows=[];
        }else{
          st.recheckKind='s8d';
          st.recheckRows=diffs.length?diffs.slice(0,3).map(x=>[x.t,x.b,x.a,x.dir]):null;
        }
        stack=[];
        if(st.uxLiteStatus==='none'||st.uxLiteStatus==='pending'){
          st.uxLiteStatus='pending';
          st.uxLiteEntry='post_recheck';
          st.uxLite={q1:null,q2:null};
          go('uxlite',{back:true});
        }else{
          go(st.recheckKind,{back:true});
        }
      } else {
        st.survey='done'; st.pos=null; stack=[]; go('s8',{back:true});
      }
    });
    sbar(p); return;
  }
  if(k==='in'){
    const s=SEC[n-2], p=mount('aq_in'), m=$('.mn.anq',p);
    m.innerHTML=`<p class="st">Раздел ${n} из 8 · ${s.q.length} ${plural(s.q.length)}</p><h1 class="sec-t">${s.t}</h1>${s.in}`;
    ft(p,r,true).next.addEventListener('click',()=>go(nextOf(r))); sbar(p); return;
  }
  if(k==='fr'){
    const s=SEC[n-2], p=mount('aq_fr'), m=$('.mn.anq',p);
    m.innerHTML=`<p class="st">Раздел ${n} из 8 · ${s.t}</p><label class="fl-h" for="fr${n}">${s.fl}</label><p class="fl-c">${s.fh}</p><textarea class="free" id="fr${n}" maxlength="2000"></textarea>`;
    const ta=$('textarea',m); ta.value=F[n]||''; ta.addEventListener('input',()=>{F[n]=ta.value;saveSt()});
    ft(p,r,true).next.addEventListener('click',()=>go(nextOf(r))); sbar(p); return;
  }
  if(k==='q'){
    const i=secOf(n), s=SEC[i], q=s.q[n-START[i]], p=mount('aq_q'), m=$('.mn.anq',p);
    const ops=s.sc.map((o,j)=>[String(j),o]).concat([['X',Q.x]]);
    m.innerHTML=`<p class="st">Вопрос ${n} из 42 · ${s.t}</p><div class="pg" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="42" aria-label="Прогресс анкеты"><i style="width: ${(n/42*100).toFixed(1)}%"></i></div>`+
      `<div class="qc plain" role="group" aria-labelledby="q${n}"><p class="q${q.length>110?' long':''}" id="q${n}">${q}</p><div class="ops" role="radiogroup" aria-labelledby="q${n}">`+
      ops.map(([c,o])=>`<label class="op${c==='X'?' x':''}" role="radio" tabindex="0" aria-checked="false" data-v="${c}"><span class="n" aria-hidden="true">${c}</span><span>${o}</span></label>`).join('')+'</div></div>';
    const fw=ft(p,r,false).next||$('.ft',p).appendChild(Object.assign(document.createElement('button'),{type:'button'}));
    fw.className='b2 fw'; fw.disabled=false; fw.textContent='Вперёд'; fw.hidden=A[n]==null;
    fw.addEventListener('click',()=>go(nextOf(r)));
    const paint=()=>{$$('.op',m).forEach(o=>{const on=o.dataset.v===A[n];o.classList.toggle('on',on);o.setAttribute('aria-checked',on)})};
    let t=0;
    $$('.op',m).forEach(o=>{
      const pick=()=>{A[n]=o.dataset.v;saveSt();paint();clearTimeout(t);t=later(()=>go(nextOf(r)),PICK)};
      o.addEventListener('click',pick);
      o.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();pick()}});
    });
    paint(); sbar(p); return;
  }
}

/* СЕРВЕР: PUT /survey/intake */
function vvForm(r){
  const p=mount('vv'), f=$('form.mn',p); f.addEventListener('submit',e=>e.preventDefault());
  const shelter=!st.draft.from||st.draft.from==='из приюта';
  $$('fieldset',f).forEach((fs,i)=>{fs.dataset.k='f'+i;if(!shelter&&/в приюте/.test($('legend',fs).textContent))fs.remove()});
  $$('.fl',f).forEach((fl,i)=>{fl.dataset.k='t'+i});
  $$('input.in,textarea',f).forEach(el=>{const k=el.closest('.fl').dataset.k;if(st.vv[k])el.value=st.vv[k];if(el.tagName==='TEXTAREA')el.maxLength=2000;
    el.addEventListener('input',()=>{st.vv[k]=el.value;saveSt();clr(el.closest('.fl'))})});
  const ppl=$$('input.in',f)[0]; ppl.setAttribute('inputmode','numeric'); ppl.maxLength=2;
  ppl.addEventListener('input',()=>{const v=ppl.value.replace(/\D/g,'');if(v!==ppl.value){ppl.value=v;st.vv[ppl.closest('.fl').dataset.k]=v;saveSt()}});
  $$('.fl',f).forEach(fl=>{const lb=fl.querySelector('label')?.textContent||'', el=fl.querySelector('input.in'); if(!el)return;
    const kg=/вес/i.test(lb), cm=/рост/i.test(lb); if(!kg&&!cm)return;
    el.setAttribute('inputmode',kg?'decimal':'numeric'); el.maxLength=kg?5:3; el.autocomplete='off';
    el.addEventListener('input',()=>{let v=el.value.replace(/\./g,',');
      if(kg){v=v.replace(/[^\d,]/g,'').replace(/^,+/,'');const i=v.indexOf(',');if(i>=0)v=v.slice(0,i+1)+v.slice(i+1).replace(/,/g,'').slice(0,1)}else v=v.replace(/\D/g,'');
      if(v!==el.value){el.value=v;st.vv[fl.dataset.k]=v;saveSt()}})});
  $$('fieldset',f).forEach(fs=>{const k=fs.dataset.k;$$('input[type=radio]',fs).forEach(rd=>{rd.name=k;rd.value=rd.parentElement.textContent.trim();
    if(st.vv[k]===rd.value){rd.checked=true}rd.addEventListener('change',()=>{st.vv[k]=rd.value;saveSt();mark(fs);clr(fs)})});mark(fs)});
  function mark(fs){$$('.cx',fs).forEach(l=>{const on=l.querySelector('input').checked;l.classList.toggle('on',on);const s=l.querySelector('svg');if(on&&!s)l.querySelector('input').insertAdjacentHTML('afterend',ICON.check);if(!on&&s)s.remove()})}
  function clr(el){el.classList.remove('miss');el.querySelector(':scope>.et')?.remove();$('.in.er,.cs.er',el)?.classList.remove('er')}
  const fb=ft(p,r,false);
  const need=()=>$$('fieldset',f).every(fs=>$('input:checked',fs))&&$$('input.in',f).every(el=>parseFloat(el.value.replace(',','.'))>0);
  const sync=()=>fb.set(need());
  f.addEventListener('input',sync); f.addEventListener('change',sync); sync();
  fb.next.addEventListener('click',()=>{if(need())go(nextOf(r))});
  sbar(p);
}

function e6(){const p=mount('e6');$('.ce .b1',p).addEventListener('click',()=>back(st.loggedIn?'s3':'s1'))}

/* ===== Профиль: форма (S4) ===== */
/* СЕРВЕР: GET /profile, POST /profile */
function s4(){
  const p=mount('s4','profile'), f=$('form.mn',p);
  f.addEventListener('submit',e=>e.preventDefault());
  const name=$('.fl input.in',f), date=$('.iw .in',f);
  name.id='f-name'; name.maxLength=30; name.autocomplete='off'; date.id='f-date';
  name.value=st.draft.name||''; date.value=st.draft.date||'';
  const groups={};
  $$('fieldset',f).forEach(fs=>{const leg=$('legend',fs).textContent.trim();const key={'Возраст':'age','Пол':'sex','Откуда собака':'from','Это ваша первая собака?':'first'}[leg];groups[key]=fs;
    $$('input[type=radio]',fs).forEach(r=>{r.name=key;r.value=r.parentElement.textContent.trim();if(st.draft[key]===r.value){r.checked=true;mark(r)}})});
  $$('input[type=radio]',f).forEach(r=>r.addEventListener('change',()=>{mark(r);clear(r.closest('fieldset'))}));
  function mark(r){$$('.cx',r.closest('.cs')).forEach(l=>{const on=l.contains(r)&&r.checked||l.querySelector('input').checked;l.classList.toggle('on',on);const s=l.querySelector('svg');if(on&&!s)l.querySelector('input').insertAdjacentHTML('afterend',ICON.check);if(!on&&s)s.remove()})}
  function clear(el){el.classList.remove('miss');el.querySelector(':scope>.et')?.remove();$('.in',el)?.classList.remove('er')}
  function err(el,txt){clear(el);el.classList.add('miss');$('.in',el)?.classList.add('er');el.insertAdjacentHTML('beforeend',`<div class="et" role="alert">${ICON.warn}<span>${txt}</span></div>`);fitErr(el)}
  name.addEventListener('input',()=>clear(name.closest('.fl')));
  name.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!btn.disabled)btn.click()}});
  const btn=$('.b1.w',f); btn.removeAttribute('data-r');
  const dateOf=()=>{const m=date.value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);if(!m)return null;const dt=new Date(+m[3],+m[2]-1,+m[1]);return dt.getMonth()===+m[2]-1?dt:null};
  const sync=()=>{if(busy)return;const ok=!!name.value.trim()&&Object.values(groups).every(g=>$('input:checked',g))&&!!dateOf();btn.disabled=!ok;btn.setAttribute('aria-disabled',!ok)};
  f.addEventListener('input',sync); f.addEventListener('change',sync);
  picker(date,()=>{clear(date.closest('.fl'));sync()});
  sync();
  btn.addEventListener('click',()=>{
    if(busy||btn.disabled)return;
    if(dateOf()>new Date()){err(date.closest('.fl'),'Дата в будущем');reveal(date.closest('.fl'));return}
    saveDraft(); busy=true;
    btn.setAttribute('aria-busy','true'); btn.innerHTML=ICON.spin+'Готово';
    $$('input',f).forEach(i=>i.disabled=true); $$('.cx',f).forEach(c=>c.classList.add('dis'));
    later(()=>{busy=false;st.profile='done';go('s3',{keep:true})},900);
  });
}

/* СЕРВЕР: PUT /chat/messages/{id}/feedback */
function feedback(i){
  const p=$('.ph'); if(!p||$('.bs',p))return;
  p.insertAdjacentHTML('beforeend',`<div class="ov"></div><div class="bs" role="dialog" aria-modal="true" aria-labelledby="bs-t"><div class="bs-h"><b id="bs-t">Что не так?</b><button class="x" type="button" aria-label="Закрыть">${ICON.close}</button></div><textarea aria-labelledby="bs-t" maxlength="500"></textarea><button class="b0" type="button" disabled>Отправить</button></div>`);
  const ov=$('.ov',p), s=$('.bs',p), ta=$('textarea',s), btn=$('.bs>button',s);
  ta.addEventListener('input',()=>{const ok=!!ta.value.trim();btn.disabled=!ok;btn.className=ok?'b1':'b0'});
  const esc=e=>{if(e.key==='Escape')close()};
  function close(){ov.remove();s.remove();document.removeEventListener('keydown',esc)}
  document.addEventListener('keydown',esc); ov.addEventListener('click',close);
  [btn,$('.x',s)].forEach(b=>b.addEventListener('pointerdown',e=>e.preventDefault()));
  $('.x',s).addEventListener('click',close);
  btn.addEventListener('click',()=>{if(btn.disabled)return;st.chat[i].cm=ta.value.trim();st.chat[i].sent=true;saveSt();close();toast('Спасибо, передали отзыв команде')});
}

/* Календарь */
const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
function picker(input,onPick){
  const wrap=input.closest('.iw'), field=input.closest('.fl');
  input.readOnly=true; input.setAttribute('inputmode','none'); input.setAttribute('aria-haspopup','dialog'); input.setAttribute('aria-expanded','false');
  const p2=n=>String(n).padStart(2,'0');
  const parse=v=>{const m=v.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);return m?new Date(+m[3],+m[2]-1,+m[1]):null};
  let view=null, box=null;
  function draw(){
    const today=new Date(), sel=parse(input.value), y=view.getFullYear(), m=view.getMonth();
    const first=(new Date(y,m,1).getDay()+6)%7, days=new Date(y,m+1,0).getDate();
    const same=(a,b)=>a&&b&&a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
    const atNow=y===today.getFullYear()&&m===today.getMonth();
    let g=''; for(let i=0;i<first;i++)g+='<span></span>';
    for(let d=1;d<=days;d++){const dt=new Date(y,m,d);
      g+=`<button type="button" class="dp-d${same(dt,sel)?' on':''}${same(dt,today)?' td':''}" data-d="${d}"${dt>today?' disabled':''} aria-label="${d} ${MONTHS[m].toLowerCase()}">${d}</button>`}
    box.innerHTML=`<div class="dp-h"><button type="button" class="dp-n" data-m="-1" aria-label="Предыдущий месяц">${ICON.chev}</button><b aria-live="polite">${MONTHS[m]} ${y}</b><button type="button" class="dp-n" data-m="1" aria-label="Следующий месяц"${atNow?' disabled':''}>${ICON.chev}</button></div>
<div class="dp-w" aria-hidden="true"><span>пн</span><span>вт</span><span>ср</span><span>чт</span><span>пт</span><span>сб</span><span>вс</span></div><div class="dp-g">${g}</div>`;
  }
  function open(){
    if(box||input.disabled)return; const now=new Date(); view=parse(input.value)||now; view=new Date(view.getFullYear(),view.getMonth(),1);
    box=document.createElement('div'); box.className='dp'; box.setAttribute('role','dialog'); box.setAttribute('aria-label','Выбор даты');
    field.append(box); wrap.classList.add('open'); input.setAttribute('aria-expanded','true'); draw();
    box.addEventListener('click',e=>{const n=e.target.closest('.dp-n'), d=e.target.closest('.dp-d');
      if(n&&!n.disabled){view=new Date(view.getFullYear(),view.getMonth()+ +n.dataset.m,1);draw()}
      if(d&&!d.disabled){input.value=`${p2(d.dataset.d)}.${p2(view.getMonth()+1)}.${view.getFullYear()}`;close();onPick()}});
    setTimeout(()=>{document.addEventListener('pointerdown',outside,true);const sc=field.closest('.mn'),r=field.getBoundingClientRect(),s=sc.getBoundingClientRect(),bx=box.getBoundingClientRect();if(bx.bottom>s.bottom||r.top<s.top)sc.scrollTop+=Math.min(r.top-s.top-8,bx.bottom-s.bottom+12)},0);
  }
  function close(){if(!box)return;box.remove();box=null;wrap.classList.remove('open');input.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outside,true)}
  function outside(e){if(box&&!box.contains(e.target)&&!wrap.contains(e.target))close()}
  wrap.addEventListener('click',()=>box?close():open());
  input.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();box?close():open()}if(e.key==='Escape')close()});
  box=null;
}

/* ===== Улучшенный ИИ-чат (S10) ===== */
const A={
  ai:ICON.ai,
  greet:nm=>`<div class="r-md"><p>Привет! Я ИИ-помощник «Хвостуна». Учитываю историю ${nm} — помогу разобрать бытовой вопрос или шаг из вашего плана.</p></div>`,
  structured:q=>{
    const low=q.toLowerCase();
    if(/одна|скулит|лает/.test(low))return `<div class="r-md"><p>В первый месяц тревога разлуки — частая реакция: собака ещё не уверена, что вы точно вернётесь.</p><p><b>С чего начать бережно:</b></p><ul><li>За 30–40 минут до ухода предложите спокойное вылизывание (конг или коврик), чтобы нервная система переключилась в сон.</li><li>Уходите и возвращайтесь буднично, без долгих эмоциональных прощаний у двери.</li><li>Проверьте, есть ли у собаки укромное место вдали от сквозняка и входной двери.</li></ul></div>`;
    if(/улиц|гуля|поводок/.test(low))return `<div class="r-md"><p>На улице сейчас слишком много новых запахов и звуков сразу — натяжение поводка часто идёт от перегрузки, а не от упрямства.</p><p><b>Что поможет снизить напряжение:</b></p><ul><li>Возьмите обычный поводок 3–5 метров (не рулетку) и анатомическую шлейку.</li><li>Ходите первые недели одним тихим знакомым маршрутом.</li><li>Видите встречную собаку — заранее спокойно уйдите по дуге на другую сторону.</li></ul></div>`;
    return `<div class="r-md"><p>По материалам библиотеки «Хвостуна»: в период адаптации любое новое поведение сначала проверяем через базовый комфорт и уровень стресса.</p><p><b>Три шага для проверки:</b></p><ul><li>Достаточно ли собака спит днём (ориентир — 14–16 часов спокойного отдыха).</li><li>Не было ли накануне слишком долгой прогулки, гостей или поездки.</li><li>Есть ли возможность спокойно погрызть или полизать что-то безопасное дома.</li></ul></div>`;
  },
  off:'<div class="r-md"><p>Кажется, этот вопрос не про собаку. Я помогаю только с уходом, бытом и адаптацией питомца.</p></div>',
  none:'<div class="r-md"><p>В моих проверенных книгах нет точного ответа на этот вопрос. Лучше уточнить его очно у ветеринарного врача или кинолога.</p></div>',
  urgent:`<div class="r-md"><div class="r-ur-h">${ICON.warn}<span>Нужна очная помощь врача</span></div><p>Это состояние требует осмотра специалиста — пожалуйста, обратитесь в ветеринарную клинику, не откладывая.</p></div>`
};
const aiBadge=()=>`<span class="ai" role="img" aria-label="ИИ-помощник">${A.ai}</span>`;

function msgHTML(m,i){
  if(m.t==='u')return `<div class="mu">${m.x}</div>`;
  if(m.t==='uf')return `<div class="mu fl">${m.x}</div><div class="mt"><span class="et" role="alert">${ICON.warn}Не отправлено</span><button class="tb" type="button" data-c="resend" data-i="${i}">Повторить</button><button class="tb" type="button" data-c="del" data-i="${i}">Удалить</button></div>`;
  if(m.t==='typing')return `<div class="ma" role="status">${aiBadge()}<span class="dt" aria-hidden="true"><i></i><i style="background: var(--sub)"></i><i style="background: var(--off)"></i></span><span>Печатает…</span></div>`;
  if(m.t==='fail')return `<div class="ma" role="alert" style="border-style: dashed"><span class="et">${ICON.warn}<span>Не удалось получить ответ</span></span><button class="b2" type="button" data-c="retry" data-i="${i}" style="align-self: flex-start">Повторить</button></div>`;
  if(m.t==='ur')return `<div class="ma ur" role="alert">${m.x}</div>`;
  const inner=m.x.startsWith('<div class="r-md')?m.x:`<span>${m.x}</span>`;
  let h=`<div class="ma">${aiBadge()}${inner}</div>`;
  if(m.rate){
    const up=m.v==='up', dn=m.v==='down';
    h+=`<div class="ac"><button class="r-ico${up?' on':''}" type="button" aria-pressed="${up}" aria-label="Полезно" data-c="up" data-i="${i}">${ICON.thumbUp}</button><button class="r-ico${dn?' on':''}" type="button" aria-pressed="${dn}" aria-label="Неполезно" data-c="down" data-i="${i}">${ICON.thumbDown}</button><button class="r-ico" type="button" aria-label="Скопировать ответ" data-c="copy" data-i="${i}">${ICON.copy}</button></div>`;
  }
  return h;
}
function drawChat(){
  const ms=$('.ms'); if(!ms)return;
  ms.innerHTML=st.chat.map(msgHTML).join('');
  ms.scrollTop=st.chat.length>1?ms.scrollHeight:0;
}
/* СЕРВЕР: GET /chat/messages, POST /chat/messages {text, client_id, context}, DELETE /chat/messages/{id} */
function reply(q){
  const low=q.toLowerCase();
  st.chat.push({t:'typing'}); drawChat(); syncSend();
  later(()=>{
    st.chat=st.chat.filter(m=>m.t!=='typing');
    if(/таймаут/.test(low))st.chat.push({t:'fail',q});
    else if(/укус|кров|отрав|судорог|срочно/.test(low))st.chat.push({t:'ur',x:A.urgent});
    else if(/(^|[^а-яё])кот(а|у|ом|е|ы|ик|ёнок|енок)?([^а-яё]|$)|кошк|погод/.test(low))st.chat.push({t:'a',x:A.off});
    else if(/нет ответа/.test(low))st.chat.push({t:'a',x:A.none});
    else st.chat.push({t:'a',x:A.structured(q),rate:true});
    saveSt(); drawChat(); syncSend();
  },950);
}
function send(text){
  const esc=text.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  if(/сбой/.test(text.toLowerCase())){st.chat.push({t:'uf',x:esc,q:text});saveSt();drawChat();return}
  st.chat.push({t:'u',x:esc}); saveSt(); reply(text);
}
const typing=()=>st.chat.some(m=>m.t==='typing');
function syncSend(){const ta=$('.ta'), b=$('.sn'); if(ta&&b)b.disabled=!ta.value.trim()||typing()}
function chat(){
  const p=mount('chat','chat');
  if(st.chatBack){
    const hd=$('.hd',p);
    if(hd){
      const bk=document.createElement('button');
      bk.className='ic'; bk.type='button'; bk.setAttribute('aria-label','Назад'); bk.style.cssText='flex:none;margin-right:8px';
      bk.innerHTML=IC('back',20);
      bk.addEventListener('click',()=>back());
      hd.prepend(bk);
    }
  }
  const dogN=(st.draft&&st.draft.name||'Джесси').trim();
  const sub=$('.r-ch-ttl span',p);
  if(sub)sub.textContent=st.plan.ready?`Учитываю профиль и портрет ${genName(dogN,st.draft.sex)}`:`Учитываю профиль ${genName(dogN,st.draft.sex)}`;
  if(!st.greeted&&!st.chat.length){st.greeted=true;st.chat.unshift({t:'a',x:A.greet(genName(dogN,st.draft.sex))});saveSt()}
  drawChat();
  const ta=$('.ta',p), b=$('.sn',p);
  if(ta){
    ta.placeholder='Напишите вопрос…';
    if(st.chatPrefill){ta.value=st.chatPrefill;st.chatPrefill=''}
  }
  const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,128)+'px';syncSend()};
  ta.addEventListener('input',grow);
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();b.click()}});
  grow();
  if(ta.value)later(()=>ta.focus(),120);
  b.addEventListener('pointerdown',e=>e.preventDefault());
  b.addEventListener('click',()=>{const v=ta.value.trim();if(!v||typing())return;ta.value='';grow();send(v);ta.focus()});
  p.addEventListener('click',e=>{
    const t=e.target.closest('[data-c]'); if(!t)return;
    const c=t.dataset.c, i=+t.dataset.i, m=st.chat[i];
    if(c==='up'){m.v=m.v==='up'?null:'up';m.sent=false;saveSt()}
    if(c==='down'){if(m.v==='down')m.v=null;else{m.v='down';m.sent=false;feedback(i)}saveSt()}
    if(c==='copy'){const tmp=document.createElement('div');tmp.innerHTML=m.x;const txt=tmp.textContent.trim();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).catch(()=>{});toast('Ответ скопирован');return}
    if(c==='del'){st.chat.splice(i,1);saveSt()}
    if(c==='resend'){const q=m.q;st.chat[i]={t:'u',x:m.x};saveSt();reply(q);return}
    if(c==='retry'){const q=m.q;st.chat.splice(i,1);saveSt();reply(q);return}
    const top=$('.ms').scrollTop; drawChat(); $('.ms').scrollTop=top;
  });
}

/* ===== Портрет, Динамика по 15 доменам, План, Рекомендации, «Полезное» ===== */
const IC=(n,s)=>V.ic[n+':'+(s<=17?16:20)];
function genName(n,sex){
  n=String(n).trim(); if(!/^[а-яё]+$/i.test(n))return n;
  const up=n.length>1&&n===n.toUpperCase(), e=x=>up?x.toUpperCase():x, last=n.slice(-1).toLowerCase(), pre=n.slice(0,-1);
  if(n.length>4&&/[ая]я$/i.test(n))return n.slice(0,-2)+e(/[жчшщ]ая$|яя$/i.test(n)?'ей':'ой');
  if(last==='я')return pre+e('и');
  if(last==='а')return pre+e(/[гкхжчшщ]$/i.test(pre)?'и':'ы');
  if(sex!=='мальчик')return n;
  if(/ый$|[гкх]ий$/i.test(n))return n.slice(0,-2)+e('ого');
  if(/[жчшщ]ий$/i.test(n))return n.slice(0,-2)+e('его');
  if(/ёк$/i.test(n))return n.slice(0,-2)+e('ька');
  if(/[^аеёиоуыэюя]ок$/i.test(n))return n.slice(0,-2)+e('ка');
  if(last==='й'||last==='ь')return pre+e('я');
  if(/[бвгджзклмнпрстфхцчшщ]/.test(last))return n+e('а');
  return n;
}
function nameIn(root){
  const n=(st.draft&&st.draft.name||'').trim(); if(!n||n==='Джесси')return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT), list=[];
  while(w.nextNode())if(w.currentNode.nodeValue.includes('Джесси'))list.push(w.currentNode);
  list.forEach(t=>{t.nodeValue=t.nodeValue.replace(/([Пп]ортрет |[Дд]инамика |[Ии]зменилась |[Уу] |[Дд]ля )Джесси/g,(m,a)=>a+genName(n,st.draft.sex)).replace(/Джесси/g,n)});
}
const escH=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const STAT={new:['Новая','dot'],work:['В работе','dot'],helped:['Помогла','check'],partial:['Помогла частично','half'],notfit:['Не подошла','pause']};
const RES=['helped','partial','notfit'];
const RSUB={helped:'стало заметно лучше',partial:'что-то изменилось, но трудность осталась',notfit:'нам это не подходит или не получилось применить'};
const LIMIT='В этом месяце вы уже отложили две рекомендации — это максимум на этап';

const maxQueueIdx=(P=st.plan)=>P.variant==='open_top10'||P.stage2?RC.length-1:Math.min(4,RC.length-1);
function newPlan(variant){
  const v=(variant==='open_top10'||variant==='focused_2')?variant:(INIT_VARIANT||'focused_2');
  return {variant:v,recsIssued:RC.length,recs:RC.map(()=>({s:'none',ck:{},cm:'',ret:false,snap:null})),cur:-1,used:0,done:false,ready:false,preparing:false,stage2:false,results:0};
}
function fillActiveSlots(P,fromResult){
  const maxI=maxQueueIdx(P);
  const baseActCount=()=>P.recs.filter(x=>!x.ret&&(x.s==='new'||x.s==='work')).length;
  if(P.variant==='open_top10'){
    if(fromResult&&baseActCount()>0)return -1;
    let opened=0, firstOpened=-1;
    while(baseActCount()<10){
      const next=P.recs.findIndex((x,idx)=>idx<=maxI&&x.s==='none');
      if(next<0)break;
      P.recs[next].s='new';
      if(firstOpened<0)firstOpened=next;
      P.cur=next;
      opened++;
    }
    return opened>0?(fromResult?-2:firstOpened):-1;
  }
  let opened=-1;
  while(baseActCount()<2){
    const next=P.recs.findIndex((x,idx)=>idx<=maxI&&x.s==='none');
    if(next<0)break;
    P.recs[next].s='new';
    P.cur=next;
    opened=next;
  }
  return opened;
}
function mkPlan(code,variant){
  const isTop10=code==='top10'||code==='top10_fresh'||variant==='open_top10';
  const P=newPlan(isTop10?'open_top10':'focused_2');
  const set=(i,s,n)=>{
    P.recs[i].s=s;
    let left=n||0;
    RC[i].cl.forEach(([id])=>{if(left>0){P.recs[i].ck[id]=1;left--}});
  };
  P.ready=true;
  if(code==='top10'||code==='top10_fresh'){
    P.cur=0;
    for(let i=0;i<Math.min(10,RC.length);i++)set(i,'new');
    if(code==='top10'){set(0,'work',3);set(1,'work',1)}
    return P;
  }
  P.cur=0; set(0,'new'); set(1,'new');
  if(code==='prep'){P.preparing=true;P.cur=-1;P.recs[0].s='none';P.recs[1].s='none';return P}
  if(code==='work'){set(0,'work',4);set(1,'new')}
  if(code==='work2'){set(0,'work',4);set(1,'work',2)}
  if(code==='mid'){set(0,'helped',6);set(1,'notfit');P.cur=2;set(2,'work',1);set(3,'new');P.used=1;P.results=2}
  if(code==='limit'){set(0,'notfit');set(1,'notfit');P.cur=2;set(2,'new');set(3,'new');P.used=2;P.results=2}
  if(code==='ret'){set(0,'notfit');P.cur=1;set(1,'new');set(2,'new');set(0,'work',2);P.recs[0].ret=true;P.used=1;P.results=1}
  if(code==='last'){[['helped',6],['notfit',0],['helped',4],['partial',2]].forEach(([s,n],i)=>set(i,s,n));P.cur=4;set(4,'work',2);P.used=1;P.results=4}
  if(code==='done'){[['helped',6],['notfit',0],['helped',4],['partial',2],['helped',4]].forEach(([s,n],i)=>set(i,s,n));P.cur=4;P.used=1;P.done=true;P.results=5}
  if(code==='stage2'){[['helped',6],['notfit',0],['helped',4],['partial',2],['helped',4]].forEach(([s,n],i)=>set(i,s,n));P.stage2=false;P.cur=4;P.used=1;P.done=true;P.results=5}
  return P;
}
const ST_ICO={new:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="5"/></svg>',work:'<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="5"/></svg>',helped:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',partial:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/></svg>',notfit:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>'};
const chip=s=>`<span class="r-st ${s}">${ST_ICO[s]||''}${STAT[s][0]}</span>`;
const recIll=r=>(CATS[r.cat]&&CATS[r.cat].ill)||r.ill;
const recCol=r=>(CATS[r.cat]&&CATS[r.cat].color)||r.c;

const totalOf=i=>RC[i].cl.length;
const doneOf=i=>RC[i].cl.filter(([id])=>st.plan.recs[i].ck[id]).length;
const progress=(n,m)=>`<div class="r-pr"><b>Отмечено ${n} из ${m}</b><div class="r-bar" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${m}"><i style="width:${m?(n/m*100).toFixed(1):0}%"></i></div></div>`;
const retIdx=()=>st.plan.recs.findIndex(x=>x.ret&&x.s==='work');
const activeIdxs=()=>{
  const lim=st.plan.variant==='open_top10'?10:2;
  const list=[];
  const r=retIdx(); if(r>=0)list.push(r);
  let base=0;
  st.plan.recs.forEach((x,i)=>{
    if(i!==r&&(x.s==='new'||x.s==='work')&&base<lim){list.push(i);base++}
  });
  return list;
};
const activeIdx=()=>{const a=activeIdxs();return a.length?a[0]:st.plan.cur};
const counts=()=>RES.map(s=>st.plan.recs.filter(x=>x.s===s).length);
const totalCompleted=()=>st.plan.recs.filter(x=>RES.includes(x.s)).length;
const pluralRec=n=>n%10===1&&n%100!==11?'рекомендацию':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'рекомендации':'рекомендаций';
const canReturn=()=>retIdx()<0;
const CHAT_ICO='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M19.21 7.08C19.21 7.31 19.28 7.59 19.29 7.83C19.3 8.07 19.29 8.29 19.29 8.53C19.3 8.77 19.3 9.01 19.3 9.26C19.29 9.52 19.29 9.78 19.29 10.04C19.29 10.3 19.29 10.57 19.29 10.83C19.29 11.09 19.29 11.35 19.3 11.61C19.3 11.87 19.31 12.12 19.31 12.37C19.31 12.61 19.31 12.85 19.29 13.08C19.27 13.31 19.25 13.53 19.2 13.74C19.15 13.94 19.09 14.14 19.01 14.33C18.93 14.51 18.82 14.68 18.7 14.84C18.58 15 18.44 15.15 18.28 15.28C18.12 15.41 17.94 15.53 17.75 15.62C17.56 15.71 17.35 15.78 17.13 15.84C16.91 15.9 16.67 15.93 16.44 15.96C16.21 15.99 15.96 15.99 15.72 16C15.48 16.01 15.23 16.01 14.98 16.01C14.73 16.01 14.48 16 14.23 16C13.98 15.99 13.73 15.98 13.48 15.97C13.23 15.96 12.98 15.95 12.72 15.93C12.47 15.92 12.22 15.9 11.96 15.89C11.69 15.88 11.41 15.84 11.11 15.87C10.81 15.89 10.46 15.92 10.15 16.02C9.84 16.12 9.53 16.29 9.27 16.45C9.01 16.62 8.79 16.81 8.57 16.98C8.35 17.16 8.16 17.33 7.96 17.5C7.75 17.67 7.56 17.84 7.36 18.01C7.17 18.18 6.91 18.39 6.78 18.52C6.65 18.66 6.46 18.67 6.57 18.82C6.67 18.96 7.24 19.35 7.41 19.39C7.57 19.44 7.49 19.25 7.55 19.07C7.61 18.88 7.71 18.58 7.77 18.28C7.83 17.98 7.97 17.63 7.91 17.27C7.86 16.92 7.64 16.44 7.42 16.17C7.19 15.9 6.79 15.8 6.54 15.66C6.29 15.52 6.08 15.45 5.89 15.33C5.7 15.21 5.56 15.09 5.42 14.95C5.28 14.8 5.15 14.64 5.05 14.47C4.94 14.3 4.86 14.11 4.79 13.91C4.72 13.71 4.67 13.49 4.64 13.27C4.6 13.05 4.58 12.81 4.56 12.57C4.55 12.34 4.54 12.09 4.54 11.84C4.53 11.59 4.53 11.33 4.53 11.07C4.52 10.82 4.52 10.56 4.52 10.3C4.52 10.05 4.51 9.79 4.51 9.54C4.51 9.29 4.51 9.04 4.52 8.8C4.53 8.56 4.54 8.32 4.57 8.09C4.61 7.86 4.65 7.64 4.71 7.43C4.78 7.23 4.86 7.03 4.96 6.85C5.07 6.67 5.19 6.5 5.33 6.35C5.47 6.2 5.64 6.07 5.81 5.96C5.99 5.84 6.18 5.75 6.39 5.68C6.59 5.61 6.82 5.57 7.04 5.54C7.26 5.51 7.49 5.5 7.73 5.5C7.96 5.5 8.2 5.51 8.44 5.52C8.69 5.54 8.94 5.56 9.19 5.57C9.44 5.59 9.7 5.61 9.95 5.63C10.2 5.64 10.46 5.66 10.71 5.68C10.97 5.69 11.23 5.71 11.48 5.72C11.74 5.73 12 5.74 12.26 5.75C12.52 5.76 12.78 5.76 13.03 5.76C13.29 5.76 13.55 5.75 13.81 5.74C14.07 5.73 14.32 5.72 14.58 5.71C14.83 5.69 15.09 5.68 15.34 5.66C15.58 5.64 15.83 5.62 16.06 5.61C16.3 5.6 16.52 5.58 16.75 5.59C16.97 5.6 17.19 5.61 17.41 5.65C17.62 5.69 17.82 5.75 18.01 5.83C18.21 5.91 18.39 6.02 18.55 6.15C18.71 6.28 18.86 6.43 18.99 6.6C19.12 6.76 19.24 6.94 19.35 7.14C19.45 7.35 19.52 7.65 19.63 7.84C19.74 8.03 19.83 8.19 19.98 8.28C20.13 8.36 20.37 8.39 20.54 8.34C20.71 8.29 20.9 8.14 20.98 7.99C21.07 7.84 21.06 7.67 21.04 7.43C21.03 7.18 20.97 6.83 20.87 6.52C20.76 6.21 20.61 5.87 20.41 5.58C20.22 5.29 19.98 5.02 19.72 4.78C19.46 4.55 19.15 4.34 18.84 4.17C18.54 4 18.19 3.88 17.87 3.79C17.55 3.69 17.22 3.65 16.91 3.61C16.6 3.58 16.31 3.58 16.03 3.57C15.75 3.57 15.49 3.58 15.23 3.59C14.97 3.6 14.73 3.61 14.48 3.62C14.22 3.63 13.98 3.65 13.73 3.66C13.48 3.67 13.23 3.68 12.99 3.69C12.74 3.7 12.49 3.71 12.25 3.72C12 3.73 11.75 3.73 11.51 3.74C11.26 3.75 11.01 3.75 10.76 3.75C10.51 3.76 10.26 3.76 10.01 3.76C9.76 3.76 9.51 3.76 9.25 3.76C9 3.76 8.74 3.76 8.48 3.76C8.22 3.76 7.95 3.76 7.67 3.77C7.39 3.79 7.09 3.8 6.79 3.85C6.48 3.89 6.16 3.95 5.85 4.06C5.54 4.16 5.21 4.29 4.92 4.46C4.63 4.63 4.34 4.84 4.09 5.07C3.84 5.3 3.61 5.57 3.41 5.86C3.22 6.14 3.05 6.46 2.92 6.77C2.8 7.08 2.71 7.41 2.64 7.72C2.57 8.03 2.53 8.34 2.5 8.64C2.47 8.93 2.46 9.21 2.45 9.49C2.44 9.77 2.43 10.04 2.43 10.31C2.43 10.58 2.43 10.84 2.44 11.11C2.45 11.39 2.45 11.65 2.47 11.93C2.49 12.21 2.51 12.49 2.55 12.79C2.58 13.08 2.63 13.39 2.71 13.7C2.79 14 2.88 14.33 3.02 14.63C3.15 14.93 3.32 15.24 3.52 15.51C3.71 15.78 3.94 16.03 4.19 16.25C4.43 16.47 4.72 16.67 4.98 16.82C5.24 16.98 5.56 17.1 5.77 17.19C5.97 17.28 6.12 17.32 6.19 17.36C6.26 17.4 6.22 17.35 6.2 17.43C6.19 17.51 6.14 17.67 6.08 17.86C6.02 18.05 5.92 18.27 5.84 18.57C5.76 18.86 5.39 19.29 5.59 19.63C5.79 19.97 6.65 20.55 7.05 20.61C7.45 20.68 7.72 20.2 7.97 20.02C8.23 19.85 8.4 19.71 8.61 19.55C8.82 19.39 9.02 19.23 9.23 19.08C9.43 18.93 9.64 18.76 9.83 18.62C10.02 18.48 10.21 18.33 10.37 18.23C10.53 18.12 10.65 18.05 10.79 18.01C10.94 17.96 11.07 17.95 11.26 17.93C11.44 17.92 11.68 17.93 11.92 17.93C12.16 17.93 12.43 17.93 12.68 17.92C12.94 17.92 13.21 17.92 13.47 17.91C13.73 17.9 13.99 17.89 14.25 17.87C14.51 17.86 14.77 17.84 15.04 17.82C15.3 17.81 15.56 17.79 15.83 17.77C16.11 17.74 16.39 17.72 16.68 17.67C16.97 17.63 17.27 17.58 17.58 17.49C17.88 17.41 18.2 17.3 18.49 17.17C18.79 17.03 19.08 16.85 19.34 16.66C19.61 16.46 19.86 16.23 20.07 15.98C20.29 15.73 20.48 15.45 20.64 15.16C20.8 14.87 20.92 14.55 21.02 14.25C21.12 13.94 21.18 13.63 21.23 13.33C21.28 13.03 21.3 12.74 21.32 12.45C21.34 12.17 21.35 11.9 21.35 11.63C21.36 11.36 21.37 11.1 21.37 10.84C21.37 10.57 21.38 10.31 21.38 10.04C21.38 9.78 21.38 9.52 21.37 9.24C21.36 8.97 21.37 8.68 21.33 8.39C21.3 8.1 21.25 7.77 21.16 7.48C21.08 7.19 20.94 6.88 20.82 6.65C20.7 6.43 20.6 6.25 20.43 6.15C20.26 6.05 19.99 6.01 19.8 6.06C19.61 6.12 19.39 6.28 19.3 6.45C19.2 6.62 19.21 6.85 19.21 7.08Z"/><path d="M9.16 11.55C8.98 11.69 8.7 11.96 8.67 12.04C8.65 12.12 8.97 12.04 8.99 12.02C9.02 11.99 8.86 11.93 8.82 11.88C8.78 11.82 8.79 11.76 8.77 11.67C8.75 11.58 8.7 11.44 8.67 11.34C8.65 11.23 8.66 11.08 8.62 11.05C8.59 11.02 8.4 11.09 8.47 11.15C8.54 11.22 8.78 11.37 9.04 11.46C9.31 11.56 9.73 11.71 10.06 11.73C10.39 11.75 10.75 11.64 11.04 11.58C11.33 11.52 11.57 11.44 11.82 11.37C12.07 11.31 12.3 11.25 12.55 11.18C12.8 11.12 13.04 11.07 13.32 10.99C13.59 10.9 13.95 10.82 14.22 10.66C14.5 10.49 14.78 10.17 14.95 9.98C15.13 9.78 15.21 9.56 15.27 9.48C15.33 9.4 15.33 9.49 15.3 9.49C15.27 9.49 15.11 9.42 15.1 9.47C15.09 9.52 15.19 9.67 15.23 9.79C15.27 9.92 15.32 10.1 15.34 10.21C15.37 10.32 15.36 10.41 15.38 10.44C15.41 10.47 15.46 10.42 15.47 10.41C15.49 10.4 15.53 10.42 15.47 10.4C15.42 10.37 15.33 10.34 15.14 10.26C14.94 10.18 14.59 9.97 14.29 9.92C13.99 9.87 13.63 9.92 13.34 9.96C13.05 9.99 12.8 10.08 12.55 10.13C12.3 10.18 12.06 10.22 11.81 10.27C11.57 10.31 11.33 10.34 11.06 10.39C10.79 10.45 10.47 10.45 10.17 10.57C9.87 10.69 9.49 10.89 9.25 11.11C9 11.34 8.82 11.77 8.71 11.93C8.6 12.09 8.64 11.96 8.58 12.08C8.52 12.21 8.34 12.48 8.34 12.68C8.34 12.87 8.45 13.13 8.59 13.26C8.74 13.4 8.99 13.5 9.19 13.5C9.38 13.5 9.63 13.33 9.77 13.25C9.92 13.16 9.93 13.12 10.05 12.99C10.17 12.85 10.37 12.57 10.5 12.44C10.63 12.32 10.67 12.29 10.82 12.23C10.97 12.18 11.18 12.15 11.4 12.1C11.62 12.05 11.88 12 12.13 11.95C12.38 11.9 12.64 11.85 12.88 11.81C13.12 11.76 13.39 11.71 13.56 11.68C13.73 11.66 13.78 11.62 13.92 11.66C14.06 11.7 14.19 11.84 14.41 11.94C14.62 12.04 14.9 12.24 15.24 12.27C15.57 12.29 16.11 12.28 16.44 12.09C16.78 11.9 17.1 11.45 17.26 11.11C17.42 10.77 17.39 10.38 17.38 10.05C17.37 9.72 17.3 9.45 17.2 9.16C17.11 8.86 17.06 8.56 16.81 8.27C16.56 7.99 16.16 7.53 15.72 7.44C15.28 7.36 14.53 7.55 14.14 7.76C13.76 7.97 13.58 8.49 13.41 8.7C13.25 8.91 13.28 8.94 13.16 9.03C13.05 9.11 12.9 9.14 12.72 9.21C12.53 9.28 12.26 9.36 12.03 9.44C11.8 9.52 11.55 9.61 11.32 9.68C11.09 9.76 10.84 9.84 10.64 9.9C10.45 9.96 10.31 10.03 10.15 10.02C9.99 10.02 9.91 9.96 9.67 9.86C9.44 9.76 9.13 9.41 8.73 9.41C8.33 9.41 7.59 9.56 7.27 9.85C6.95 10.15 6.86 10.8 6.8 11.19C6.73 11.57 6.81 11.82 6.89 12.15C6.97 12.48 7.02 12.85 7.29 13.17C7.57 13.48 8.09 13.95 8.53 14.02C8.98 14.09 9.62 13.81 9.96 13.58C10.3 13.35 10.45 12.91 10.58 12.64C10.71 12.37 10.79 12.19 10.76 11.98C10.73 11.77 10.58 11.51 10.42 11.38C10.25 11.25 9.96 11.18 9.75 11.2C9.54 11.23 9.34 11.41 9.16 11.55Z"/></svg>';
const KB_ICO='<svg class="i" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M11.32 6.19C11.26 6.4 11.25 6.7 11.22 6.95C11.19 7.2 11.15 7.44 11.13 7.69C11.1 7.94 11.09 8.19 11.06 8.44C11.04 8.69 11.01 8.94 10.99 9.2C10.96 9.45 10.94 9.71 10.91 9.96C10.89 10.22 10.87 10.48 10.86 10.74C10.84 10.99 10.83 11.26 10.83 11.52C10.82 11.78 10.82 12.04 10.82 12.3C10.83 12.56 10.84 12.82 10.85 13.08C10.86 13.33 10.88 13.59 10.9 13.84C10.92 14.1 10.94 14.35 10.96 14.6C10.98 14.86 11 15.11 11.01 15.36C11.03 15.61 11.05 15.86 11.06 16.11C11.07 16.36 11.08 16.61 11.09 16.87C11.1 17.12 11.1 17.37 11.1 17.63C11.11 17.88 11.11 18.14 11.12 18.39C11.14 18.65 11.18 18.99 11.19 19.16C11.21 19.33 11.17 19.29 11.22 19.42C11.26 19.55 11.32 19.83 11.45 19.95C11.58 20.07 11.82 20.16 12 20.16C12.17 20.16 12.4 20.06 12.53 19.93C12.65 19.8 12.7 19.51 12.74 19.38C12.78 19.25 12.74 19.3 12.75 19.13C12.76 18.97 12.79 18.63 12.8 18.38C12.81 18.12 12.81 17.87 12.81 17.62C12.82 17.37 12.82 17.11 12.82 16.86C12.83 16.6 12.84 16.35 12.84 16.09C12.85 15.83 12.86 15.58 12.87 15.32C12.87 15.06 12.88 14.81 12.88 14.55C12.89 14.29 12.89 14.04 12.9 13.79C12.9 13.53 12.9 13.28 12.9 13.03C12.91 12.78 12.91 12.53 12.91 12.29C12.91 12.04 12.91 11.79 12.91 11.55C12.91 11.3 12.92 11.05 12.92 10.8C12.92 10.55 12.92 10.3 12.92 10.05C12.92 9.8 12.92 9.55 12.92 9.29C12.93 9.04 12.93 8.78 12.93 8.53C12.92 8.27 12.93 8.01 12.92 7.75C12.91 7.49 12.89 7.23 12.87 6.98C12.85 6.72 12.84 6.42 12.79 6.21C12.74 5.99 12.7 5.81 12.58 5.69C12.46 5.56 12.24 5.47 12.06 5.46C11.89 5.46 11.66 5.55 11.54 5.67C11.42 5.79 11.37 5.98 11.32 6.19Z"/><path d="M12.23 5.64C12.02 5.51 11.74 5.41 11.5 5.3C11.26 5.2 11.01 5.11 10.76 5.02C10.51 4.93 10.26 4.86 10 4.78C9.74 4.71 9.48 4.61 9.2 4.55C8.92 4.48 8.61 4.41 8.32 4.38C8.02 4.35 7.71 4.36 7.42 4.37C7.14 4.38 6.87 4.42 6.6 4.45C6.33 4.48 6.08 4.51 5.82 4.54C5.56 4.57 5.31 4.59 5.03 4.63C4.74 4.67 4.43 4.66 4.12 4.78C3.8 4.9 3.37 5.08 3.12 5.35C2.88 5.62 2.75 6.07 2.66 6.39C2.58 6.72 2.62 7.03 2.62 7.31C2.61 7.59 2.62 7.84 2.62 8.1C2.62 8.36 2.62 8.61 2.62 8.86C2.62 9.12 2.62 9.37 2.62 9.62C2.62 9.87 2.62 10.13 2.61 10.38C2.61 10.63 2.6 10.88 2.6 11.13C2.6 11.38 2.59 11.64 2.58 11.89C2.58 12.14 2.57 12.39 2.57 12.64C2.56 12.9 2.56 13.15 2.56 13.4C2.56 13.66 2.56 13.91 2.56 14.17C2.56 14.42 2.57 14.68 2.57 14.93C2.58 15.19 2.59 15.44 2.6 15.7C2.61 15.96 2.62 16.19 2.64 16.47C2.66 16.75 2.61 17 2.72 17.36C2.83 17.71 2.99 18.33 3.31 18.59C3.63 18.84 4.26 18.84 4.62 18.87C4.99 18.9 5.21 18.78 5.48 18.74C5.75 18.7 5.99 18.66 6.24 18.63C6.49 18.59 6.74 18.55 6.97 18.53C7.21 18.51 7.43 18.48 7.64 18.49C7.85 18.49 8.03 18.51 8.22 18.56C8.42 18.62 8.61 18.7 8.82 18.8C9.03 18.89 9.25 19.01 9.48 19.12C9.71 19.24 9.94 19.36 10.18 19.47C10.42 19.58 10.66 19.68 10.9 19.77C11.15 19.87 11.41 19.99 11.64 20.03C11.87 20.07 12.09 20.11 12.27 20.04C12.45 19.97 12.64 19.78 12.72 19.6C12.79 19.43 12.8 19.16 12.73 18.98C12.65 18.8 12.48 18.66 12.29 18.53C12.1 18.4 11.84 18.29 11.61 18.17C11.38 18.06 11.15 17.95 10.92 17.84C10.69 17.74 10.46 17.65 10.22 17.54C9.98 17.43 9.75 17.32 9.48 17.21C9.22 17.11 8.94 16.98 8.65 16.91C8.36 16.83 8.03 16.79 7.73 16.77C7.42 16.75 7.13 16.78 6.85 16.79C6.57 16.8 6.31 16.83 6.04 16.85C5.78 16.87 5.5 16.9 5.26 16.92C5.02 16.94 4.74 16.95 4.62 16.98C4.5 17 4.53 17.08 4.54 17.08C4.55 17.08 4.66 17.1 4.68 16.99C4.7 16.87 4.68 16.61 4.68 16.39C4.68 16.16 4.68 15.89 4.67 15.64C4.67 15.39 4.67 15.14 4.66 14.89C4.66 14.64 4.65 14.39 4.65 14.13C4.64 13.88 4.63 13.63 4.63 13.38C4.62 13.13 4.61 12.87 4.6 12.62C4.59 12.37 4.58 12.11 4.57 11.86C4.56 11.61 4.54 11.35 4.53 11.1C4.52 10.84 4.5 10.59 4.48 10.33C4.47 10.08 4.45 9.82 4.44 9.57C4.42 9.32 4.4 9.06 4.39 8.81C4.38 8.56 4.36 8.31 4.35 8.06C4.34 7.81 4.33 7.55 4.33 7.33C4.33 7.11 4.33 6.88 4.34 6.74C4.35 6.61 4.35 6.56 4.39 6.52C4.44 6.47 4.49 6.48 4.62 6.46C4.76 6.44 4.99 6.42 5.22 6.41C5.44 6.4 5.71 6.39 5.97 6.38C6.22 6.37 6.49 6.36 6.73 6.35C6.98 6.34 7.23 6.33 7.45 6.33C7.67 6.34 7.86 6.34 8.06 6.38C8.27 6.41 8.46 6.47 8.67 6.53C8.89 6.6 9.13 6.69 9.38 6.77C9.62 6.85 9.88 6.94 10.14 7.01C10.4 7.09 10.66 7.15 10.92 7.2C11.19 7.25 11.47 7.31 11.72 7.32C11.96 7.33 12.21 7.36 12.39 7.26C12.57 7.16 12.76 6.94 12.82 6.74C12.88 6.54 12.85 6.25 12.75 6.07C12.65 5.88 12.44 5.76 12.23 5.64Z"/><path d="M12.24 7.14C12.48 7.13 12.77 7.06 13.03 7.01C13.29 6.96 13.55 6.9 13.8 6.83C14.06 6.77 14.31 6.68 14.56 6.6C14.8 6.53 15.04 6.44 15.26 6.38C15.48 6.32 15.68 6.27 15.89 6.24C16.1 6.21 16.29 6.21 16.52 6.21C16.74 6.22 16.98 6.24 17.23 6.26C17.47 6.28 17.74 6.3 17.99 6.33C18.24 6.35 18.51 6.37 18.74 6.4C18.96 6.43 19.2 6.46 19.34 6.48C19.47 6.5 19.5 6.5 19.54 6.54C19.57 6.58 19.56 6.59 19.56 6.72C19.56 6.85 19.55 7.08 19.54 7.3C19.53 7.52 19.51 7.79 19.49 8.04C19.47 8.29 19.45 8.54 19.42 8.8C19.4 9.05 19.38 9.3 19.36 9.56C19.34 9.81 19.32 10.07 19.3 10.33C19.28 10.58 19.27 10.84 19.25 11.1C19.24 11.35 19.23 11.61 19.22 11.87C19.22 12.13 19.22 12.39 19.22 12.64C19.22 12.9 19.22 13.16 19.23 13.42C19.24 13.67 19.25 13.93 19.27 14.18C19.28 14.44 19.3 14.69 19.32 14.95C19.34 15.2 19.36 15.46 19.38 15.71C19.4 15.96 19.42 16.22 19.44 16.46C19.46 16.69 19.46 16.98 19.49 17.11C19.51 17.23 19.61 17.2 19.6 17.22C19.6 17.24 19.56 17.25 19.45 17.25C19.34 17.24 19.15 17.22 18.95 17.19C18.74 17.17 18.45 17.14 18.2 17.1C17.94 17.07 17.69 17.03 17.42 16.99C17.16 16.96 16.89 16.9 16.6 16.89C16.31 16.87 15.99 16.85 15.69 16.89C15.4 16.92 15.09 17 14.81 17.08C14.53 17.16 14.27 17.27 14.02 17.37C13.77 17.47 13.53 17.56 13.3 17.66C13.06 17.75 12.82 17.85 12.59 17.96C12.36 18.08 12.07 18.26 11.92 18.34C11.77 18.42 11.81 18.36 11.69 18.47C11.58 18.57 11.29 18.76 11.21 18.95C11.13 19.15 11.13 19.45 11.21 19.64C11.29 19.84 11.5 20.05 11.7 20.13C11.89 20.21 12.23 20.14 12.39 20.13C12.54 20.11 12.47 20.1 12.64 20.05C12.81 20 13.15 19.92 13.39 19.83C13.63 19.74 13.87 19.63 14.1 19.52C14.34 19.41 14.57 19.29 14.79 19.19C15.01 19.08 15.23 18.97 15.42 18.89C15.62 18.81 15.77 18.75 15.96 18.71C16.14 18.67 16.32 18.67 16.53 18.67C16.74 18.67 16.98 18.7 17.23 18.72C17.47 18.74 17.73 18.77 17.99 18.8C18.25 18.83 18.48 18.87 18.78 18.9C19.07 18.92 19.39 19.04 19.75 18.96C20.11 18.87 20.69 18.66 20.95 18.37C21.21 18.09 21.24 17.58 21.3 17.25C21.37 16.92 21.32 16.67 21.32 16.4C21.33 16.13 21.33 15.89 21.33 15.63C21.33 15.38 21.33 15.12 21.33 14.87C21.33 14.62 21.33 14.37 21.32 14.12C21.32 13.87 21.32 13.62 21.32 13.37C21.31 13.12 21.31 12.87 21.3 12.62C21.3 12.37 21.3 12.13 21.29 11.88C21.29 11.63 21.28 11.38 21.28 11.13C21.28 10.88 21.27 10.63 21.27 10.38C21.27 10.13 21.26 9.88 21.26 9.63C21.26 9.38 21.26 9.13 21.26 8.88C21.26 8.62 21.26 8.37 21.26 8.12C21.27 7.86 21.28 7.61 21.27 7.33C21.27 7.05 21.32 6.76 21.25 6.44C21.17 6.12 21.06 5.69 20.84 5.43C20.61 5.16 20.2 4.98 19.9 4.85C19.6 4.72 19.29 4.71 19.02 4.66C18.74 4.6 18.49 4.57 18.23 4.52C17.97 4.48 17.72 4.43 17.46 4.39C17.19 4.34 16.92 4.29 16.63 4.26C16.34 4.24 16.01 4.21 15.7 4.23C15.4 4.25 15.07 4.31 14.78 4.38C14.49 4.44 14.22 4.53 13.95 4.6C13.69 4.68 13.44 4.75 13.18 4.84C12.93 4.93 12.68 5.03 12.44 5.14C12.19 5.25 11.92 5.36 11.71 5.5C11.51 5.63 11.3 5.74 11.21 5.92C11.11 6.1 11.09 6.39 11.15 6.58C11.21 6.78 11.4 6.99 11.58 7.09C11.76 7.18 12 7.16 12.24 7.14Z"/></svg>';
function mountH(html,cls){T.pl_tmp=html;return mount('pl_tmp',cls)}

/* S8 — портрет собирается, готов, ошибка */
/* СЕРВЕР: GET /portrait, POST /portrait/retry */
function s8(o){
  const P=st.plan;
  if(P.ready){mount('s8r');return}
  if(o&&o.err){const p=mount('s8e');$('.b1',p).addEventListener('click',()=>go('s8',{back:true}));return}
  const p=mount('s8w'); $('.r-emp',p).classList.add('wait');
  later(()=>{P.ready=true;fillActiveSlots(P);saveSt();mount('s8r');paintPanel()},1600);
}

/* S8d / S8c — итоги повторного замера на синем фоне (баллы 0–4, жёсткий лимит показа до 3 доменов «было → стало», явная подпись направления) */
/* СЕРВЕР: GET /dynamics/latest, POST /dynamics/retry */
const SAMPLE_DIFF_ROWS=[
  ['Спокойствие, когда остаётся одна','0,6','1,9','improved','Спокойствие, когда остаётся один'],
  ['Возбудимость','3,1','2,2','improved'],
  ['Реакция на громкие звуки и новое','2,8','1,9','improved']
];
function bindResultExit(p){
  const ic=$('.hd .ic',p); if(!ic)return;
  ic.removeAttribute('data-r');
  const hasBack=stack.length>0;
  ic.setAttribute('aria-label',hasBack?'Назад':'Закрыть');
  ic.innerHTML=hasBack?IC('back',20):IC('close',20);
  ic.addEventListener('click',()=>hasBack?back('plan'):go('plan',{back:true}));
}
function s8d(){
  st.recheckKind='s8d';
  const isMale=st.draft&&st.draft.sex==='мальчик';
  const dogN=escH((st.draft&&st.draft.name||'Джесси').trim());
  const rawList=(st.recheckRows&&st.recheckRows.length?st.recheckRows:SAMPLE_DIFF_ROWS).slice(0,3);
  const list=rawList.map(([nm,b,a,dir,nmM])=>[isMale&&nmM?nmM:nm,b,a,dir||'improved']);
  const hasImp=list.some(x=>x[3]==='improved'), hasAtt=list.some(x=>x[3]==='attention');
  const summary=hasImp&&!hasAtt
    ?`За месяц снизилось напряжение в быту и на прогулках — ${dogN} ${isMale?'стал':'стала'} спокойнее реагировать на привычные ситуации.`
    :!hasImp&&hasAtt
    ?`За месяц появились зоны, где ${dogN} сейчас требуется чуть больше бережной поддержки — это частый этап адаптации.`
    :`За месяц есть заметный прогресс, а в части ситуаций ${dogN} пока требуется дополнительная поддержка.`;
  const rows=list.map(([nm,b,a,dir])=>{
    const lbl=dir==='attention'?'Требует внимания':'Стало спокойнее';
    return `<div class="r-dscore"><div class="r-ds-info"><span class="r-ds-nm">${escH(nm)}</span><span class="r-ds-dir ${dir}">${lbl}</span></div><span class="r-ds-val"><span class="r-ds-old">${escH(b)}</span><span class="r-ds-arr" aria-hidden="true">→</span><b class="r-ds-new">${escH(a)}</b><span class="r-ds-max">/ 4</span></span></div>`;
  }).join('');
  const p=mountH(`<div class="ph g"><div class="hd"><button class="ic" type="button" aria-label="Закрыть">${IC('close',20)}</button><span class="t"></span></div><div class="mn" style="padding-top:16px;gap:16px"><h1 class="hero" style="margin:0;hyphens:none">Итоги месяца</h1><p class="tx" style="margin:0">${summary}</p><div class="r-dlist">${rows}</div></div><div class="r-fb"><button class="b1 w" type="button" data-r="pay">Продолжить поддержку</button><button class="b2 w" type="button" data-r="chat">Спросить в чате</button></div></div>`,'');
  bindResultExit(p);
}
function s8c(){
  st.recheckKind='s8c';
  const p=mount('s8c');
  const h=$('.hero',p); if(h)h.textContent='Нет сильных изменений';
  bindResultExit(p);
  const btns=$$('.r-fb button',p);
  if(btns[0]){btns[0].textContent='Продолжить поддержку';btns[0].addEventListener('click',()=>go('pay'))}
  btns[1]?.addEventListener('click',()=>go('chat'));
}
/* S8u — короткий опрос UX-Lite (Lewis & Sauro, 2024; шкала 1–5 → 0–100, показывается ДО pay) */
/* СЕРВЕР: POST /feedback/ux-lite {cycle_number, status, q1_usefulness, q2_ease} */
const UX_LABELS={
  1:'Полностью не согласен(а)',
  2:'Скорее не согласен(а)',
  3:'Затрудняюсь ответить',
  4:'Скорее согласен(а)',
  5:'Полностью согласен(а)'
};
function uxlite(o={}){
  const entry=o.entry||st.uxLiteEntry||'post_recheck';
  st.uxLiteEntry=entry;
  if(!st.uxLite||typeof st.uxLite!=='object')st.uxLite={q1:null,q2:null};
  if(o.q1!==undefined)st.uxLite.q1=o.q1;
  if(o.q2!==undefined)st.uxLite.q2=o.q2;
  let sending=!!o.sending;
  if(!sending)track('ux_lite_viewed',{cycle_number:2,entry_point:entry});
  const scale=(key,id,text,val)=>{
    const btns=[1,2,3,4,5].map(n=>`<button class="r-uxb${val===n?' on':''}" type="button" data-uxq="${key}" data-uxv="${n}" aria-pressed="${val===n}"${sending?' disabled':''}>${n}</button>`).join('');
    const rd=val?`<p class="r-uxv">${val} — ${UX_LABELS[val]}</p>`:'<p class="r-uxv emp" aria-hidden="true">&nbsp;</p>';
    return `<div class="r-uxg"><p class="r-uxq" id="${id}">${text}</p><div class="r-uxs" role="group" aria-labelledby="${id}">${btns}</div><div class="r-uxa"><span>1 — Полностью не согласен(а)</span><span>5 — Полностью согласен(а)</span></div>${rd}</div>`;
  };
  const leave=()=>{
    if(entry==='home_card')go('s3',{back:true});
    else go(st.recheckKind||'s8d',{back:true});
  };
  const draw=(focusSel)=>{
    const q1=st.uxLite.q1, q2=st.uxLite.q2, ready=!!(q1&&q2);
    const foot=sending
      ?`<button class="b1 w" type="button" disabled aria-busy="true">${ICON.spin}Отправляем…</button>`
      :`<button class="${ready?'b1':'b0'} w" type="button" data-a="ux-send"${ready?'':' disabled'}>Отправить</button><a class="lk" href="#" data-a="ux-skip">Пропустить</a>`;
    const p=mountH(`<div class="ph"><div class="hd"><button class="ic" type="button" aria-label="Назад"${sending?' disabled':''}>${IC('back',20)}</button><span class="t"></span></div><div class="mn r-uxm"><h1 class="r-h1">Как вам месяц с «Хвостуном»?</h1>${scale('q1','ux-q1','Возможности «Хвостуна» отвечают моим потребностям',q1)}<hr class="r-uxdiv">${scale('q2','ux-q2','«Хвостуном» легко пользоваться',q2)}</div><div class="r-fb">${foot}</div></div>`,'');
    $('.hd .ic',p)?.addEventListener('click',()=>{if(!sending&&!busy)leave()});
    p.addEventListener('click',e=>{
      if(sending||busy)return;
      const b=e.target.closest('[data-uxq]');
      if(b){
        const k=b.dataset.uxq, v=+b.dataset.uxv;
        st.uxLite[k]=v; saveSt();
        const sc=$('.mn',p), y=sc?sc.scrollTop:0;
        draw(`[data-uxq="${k}"][data-uxv="${v}"]`);
        const sc2=$('.mn'); if(sc2)sc2.scrollTop=y;
        return;
      }
      if(e.target.closest('[data-a="ux-send"]')){
        if(!st.uxLite.q1||!st.uxLite.q2)return;
        busy=true; sending=true; draw();
        later(()=>{
          const v1=st.uxLite.q1, v2=st.uxLite.q2;
          const score_usefulness=(v1-1)*25;
          const score_ease=(v2-1)*25;
          const score_total=+(((v1+v2-2)/8*100).toFixed(2));
          st.uxLiteStatus='submitted';
          track('ux_lite_submitted',{cycle_number:2,q1_usefulness:v1,q2_ease:v2,score_total,score_usefulness,score_ease});
          busy=false;
          if(entry==='home_card'){go('s3',{back:true});toast('Спасибо за оценку!')}
          else go(st.recheckKind||'s8d',{back:true});
        },500);
        return;
      }
      if(e.target.closest('[data-a="ux-skip"]')){
        e.preventDefault();
        st.uxLiteStatus='skipped';
        st.uxLite={q1:null,q2:null};
        track('ux_lite_skipped',{cycle_number:2,entry_point:entry});
        leave();
      }
    });
    if(focusSel)$(focusSel,p)?.focus({preventScroll:true});
  };
  draw();
}
function pay(){
  const dogGen=escH(genName((st.draft&&st.draft.name||'Джесси').trim(),st.draft&&st.draft.sex));
  const plans=[
    [14,1490,'14 дней','1 490 ₽','Короткий цикл поддержки и рекомендаций'],
    [30,2990,'30 дней','2 990 ₽','Полный месяц плана + повторный замер'],
    [90,6990,'90 дней','6 990 ₽','Три месяца спокойной адаптации']
  ];
  const cards=plans.map(([days,price,t,pr,ds])=>`<button class="r-tariff" type="button" data-days="${days}" data-price="${price}"><span class="lf"><span class="tm">${t}</span><span class="ds">${ds}</span></span><span class="pr">${pr}</span></button>`).join('');
  const p=mountH(`<div class="ph"><div class="hd"><button class="ic" type="button" aria-label="Назад">${IC('back',20)}</button><span class="t"></span></div><div class="mn"><h1 class="r-h1">Продолжить поддержку</h1><p class="r-tx">Выберите период, чтобы открыть новый этап плана и продолжить сопровождение для ${dogGen}.</p><div class="r-plan-list">${cards}</div></div></div>`,'');
  $('.hd .ic',p)?.addEventListener('click',()=>back());
  p.addEventListener('click',e=>{
    const b=e.target.closest('.r-tariff');
    if(!b||busy)return;
    track('tariff_selected',{period_days:+b.dataset.days,price_rub:+b.dataset.price});
    go('wip');
  });
}
function wip(){
  const btnTxt=st.plan.done?'Вернуться к пройденному плану':'Вернуться к плану';
  const subTxt=st.plan.done
    ?'Продление поддержки скоро откроется — пройденные рекомендации уже сохранены'
    :'Продление поддержки скоро откроется — ваш прогресс и рекомендации уже сохранены';
  const p=mountH(`<div class="ph"><div class="hd"><button class="ic" type="button" aria-label="Назад">${IC('back',20)}</button><span class="t"></span></div><div class="mn" style="justify-content:center;align-items:center;text-align:center;gap:16px"><div style="flex:none;width:100%;height:200px;display:flex;align-items:center;justify-content:center"><img class="dg" src="${V.img.leash_b}" alt="" style="max-width:100%;max-height:100%;object-fit:contain"></div><p class="r-h2" role="status">Сервис в разработке</p><p class="r-sub" style="max-width:300px">${subTxt}</p></div><div style="flex:none;padding:16px 16px 16px"><button class="b1 w" type="button" data-r="plan">${btnTxt}</button></div><nav class="nv"></nav></div>`,'plan');
  $('.hd .ic',p)?.addEventListener('click',()=>back());
}

/* S4b — корневая вкладка «Профиль»: параметры, портрет и история динамики по месяцам */
/* СЕРВЕР: GET /profile + GET /portrait + GET /dynamics */
function s4b(){
  const d=st.draft, v=st.vv, ready=st.plan.ready, name=d.name||'Джесси';
  const pr=[['Возраст',d.age],['Пол',d.sex],['Дома с',d.date],['Откуда',d.from],['Первая собака',d.first]];
  const curNeut=(st.recheck==='done'&&st.rv.neutered)||v.f1;
  const curW=(st.recheck==='done'&&st.rv.w)||v.t1;
  if(ready)pr.push(['Порода',v.f3],['Стерилизация',curNeut],['Вес',curW&&(curW+' кг')],['Рост в холке',v.t2&&v.t2+' см']);
  const pm=pr.filter(x=>x[1]).map(([k,x])=>`<div class="r-pi r-sh"${String(x).length>16?' style="grid-column:1/-1"':''}><span class="tt"><span>${k}</span><b>${escH(x)}</b></span></div>`).join('');
  const isCalm=st.recheckKind==='s8c';
  const dynCnt=Math.min(3,(st.recheckRows&&st.recheckRows.length)||3);
  const dynSub=isCalm?'Нет сильных изменений':`Изменения по ${dynCnt} ${dynCnt===1?'сфере':'сферам'}`;
  const dyn=st.recheck==='done'
    ?`<h2 class="r-h2">Итоги по месяцам</h2><a class="r-pd r-sh" href="#" data-r="${isCalm?'s8c':'s8d'}"><span class="bd2"><span class="t">Месяц 1 → Месяц 2</span><span class="r-sub">${dynSub}</span></span><span class="go">${IC('chev',20)}</span></a>`
    :'';
  const por=ready?'<h2 class="r-h2">Портрет</h2>'+(d.sex==='мальчик'?V.portrait_m:V.portrait).map(([t,x])=>`<section class="r-pc r-sh"><div class="hh">${t}</div><p>${escH(x.replace(/\{N\}/g,name))}</p></section>`).join('')+`<p class="r-sub">Портрет составлен по анкете от ${new Date().toLocaleDateString('ru-RU')}</p>`:'';
  const p=mountH(`<div class="ph">\n<div class="r-scr"><div><div class="r-pf"></div>`+
    `<div class="mn" style="flex:none;overflow:visible;padding-top:0"><div class="r-av"><img class="dg" src="${V.img.ava}" alt=""></div><div class="r-nc r-sh"><p class="nm">${escH(name)}</p></div>`+
    `<div class="r-pm">${pm}</div>${dyn}${por}<h2 class="r-h2">Аккаунт</h2><div class="r-acct">${st.email?`<span class="r-sub" style="padding:0 0 8px">${escH(st.email)}</span>`:''}<a href="#" data-x="Здесь откроется Telegram команды">Написать команде</a><button type="button" data-a="logout">Выйти</button></div></div></div></div>\n<nav class="nv"></nav>\n</div>`,'profile');
  fitBig($('.r-nc .nm',p),46);
}

function recheckBannerHTML(){
  const started=st.recheck==='started';
  const dogN=(st.draft&&st.draft.name||'Джесси').trim();
  const verb=st.draft&&st.draft.sex==='мальчик'?'изменился':'изменилась';
  return `<article class="r-recheck"><span class="r-wk">Прошёл месяц</span><h2 class="t">Посмотрим, как ${verb} ${escH(dogN)}?</h2><p>${started?`${where()} — продолжите повторный замер, чтобы увидеть изменения по доменам.`:'Пройдите повторный замер (около 7 минут) — сравним показатели до и после месяца.'}</p><a class="b1" href="#" data-a="go-recheck">${started?'Продолжить повторный замер':'Пройти повторный замер'}</a></article>`;
}

/* На Главной — единая плашка «План адаптации» (только «В работе» и «Новые») */
function homePlanCard(secondary){
  const acts=activeIdxs();
  const w=acts.filter(i=>st.plan.recs[i].s==='work').length;
  const nw=acts.filter(i=>st.plan.recs[i].s==='new').length;
  const actRow=[
    w?`<span class="r-st work">${ST_ICO.work}В работе: ${w}</span>`:'',
    nw?`<span class="r-st new">${ST_ICO.new}Новые: ${nw}</span>`:''
  ].filter(Boolean).join('');
  if(!actRow){
    const cta=st.recheck==='done'?'<a class="b1" data-r="pay">Продолжить поддержку</a>':'<a class="b1" href="#" data-a="go-recheck">Пройти повторный замер</a>';
    return `<article class="r-cur" style="--c:var(--sky)"><h2 class="t" style="max-width:none;min-height:0">План адаптации</h2><p class="r-sb" style="margin:0;max-width:none">Все рекомендации этого этапа завершены</p>${cta}</article>`;
  }
  return `<article class="r-cur" style="--c:var(--sky)"><h2 class="t" style="max-width:none;min-height:0">План адаптации</h2><div class="r-hplan-row">${actRow}</div><a class="${secondary?'b2':'b1'}" data-r="plan">Открыть план</a></article>`;
}
function paintHome(k,p){
  const nm=$('.r-day .big span',p);
  if(nm&&k!=='a'&&k!=='a2'&&st.draft.name){nm.textContent=st.draft.name;nm.style.display='block';nm.style.overflow='hidden';fitBig(nm,46)}
  if(k==='c'){
    const b=$('.r-cur .r-pr b',p), bar=$('.r-cur .r-bar i',p);
    const m=(st.pos||'').match(/^aq:q:(\d+)/);
    if(b)b.textContent=where();
    if(bar)bar.style.width=(m?(+m[1]/42*100):({vv:0,pb:1,in:1,fr:1}[(st.pos||'aq:vv').split(':')[1]]||0)*((+(st.pos||'').split(':')[2]||1)/8*100)).toFixed(1)+'%';
  }
  if(k==='d2'){
    const c=$('.r-cur',p);
    const subTxt=st.plan.variant==='open_top10'?'Подбираем стартовые рекомендации по вашим ответам':'Подбираем первые две рекомендации по вашим ответам';
    if(c)c.outerHTML=`<article class="r-cur" style="--c:#cfe8f8"><span class="now">Портрет готов</span><h2 class="t" style="max-width:none">Готовим рекомендации</h2><p class="r-sb" style="max-width:none">${subTxt}</p><a class="b2" data-r="profile">Посмотреть портрет</a></article>`;
  }
  if(k==='e'){const c=$('.r-cur',p);if(c)c.outerHTML=homePlanCard(false)}
  if(k==='em'){
    const rc=$('.r-recheck',p), curC=$('.r-cur',p);
    if(rc)rc.outerHTML=recheckBannerHTML();
    if(curC)curC.outerHTML=homePlanCard(true);
  }
  if(k==='f'){
    const c=$('.r-cur',p);
    if(c)c.outerHTML=homePlanCard(false);
  }
  const kbTile=$('.r-sc.wide',p);
  if(kbTile){
    if(!$('.r-ti',kbTile))kbTile.insertAdjacentHTML('afterbegin',`<span class="r-ti lil">${KB_ICO}</span>`);
    const kbB=$('.bd2 b',kbTile); if(kbB)kbB.textContent='Полезное';
  }
  if(st.recheck==='done'&&st.uxLiteStatus==='pending'){
    const grid=$('.r-s2',p);
    if(grid&&!$('[data-a="open-uxlite"]',grid)){
      grid.insertAdjacentHTML('afterbegin',`<a class="r-sc wide r-sh" href="#" data-a="open-uxlite"><span class="r-ti lil">${IC('up',20)}</span><span class="bd2"><b>Оцените «Хвостун»</b></span><span class="go">${IC('chev',20)}</span></a>`);
    }
  }
  p.querySelector('[data-a="open-uxlite"]')?.addEventListener('click',e=>{e.preventDefault();st.uxLiteEntry='home_card';st.uxLite={q1:null,q2:null};go('uxlite',{entry:'home_card'})});
  p.querySelector('[data-a="go-recheck"]')?.addEventListener('click',e=>{e.preventDefault();go(st.recheck==='started'?(st.pos||'aq:rv'):'s14')});
}

/* ===== S9 — План адаптации (focused_2: до 2 слотов; open_top10: до 10 слотов в порядке приоритета, без нумерации) ===== */
/* СЕРВЕР: GET /plan */
function curCard(i,anim){
  const r=RC[i], R=st.plan.recs[i];
  return `<article class="r-cur r-cur-sm${anim?' r-anim':''}" style="--c:${recCol(r)}"><div class="pic"><img class="dg" src="${recIll(r)}" alt=""></div><h2 class="t">${escH(r.t)}</h2><div class="r-row">${chip(R.s)}</div>${progress(doneOf(i),totalOf(i))}<a class="b1" data-rec="${i}">${R.s==='new'?'Посмотреть':'Открыть'}</a></article>`;
}
function passedCard(i,can){
  const r=RC[i], s=st.plan.recs[i].s, sub=s==='notfit'&&can?'<span class="r-sub">Можно вернуться</span>':'';
  return `<a class="r-pd ${s}${s==='notfit'?'':' r-sh'}" style="--c:${recCol(r)}" data-rec="${i}" role="button" tabindex="0"><span class="bd2"><span class="t">${escH(r.t)}</span><span class="r-row">${chip(s)}${sub}</span></span><span class="go">${IC('chev',20)}</span></a>`;
}
function finalCard(){
  const [h,p,n]=counts();
  if(st.recheck==='done'){
    return `<article class="r-day" style="min-height:0;gap:12px"><h2 style="margin:0;font-size:20px;line-height:24px;font-weight:600;color:var(--cream)">Месяц завершён</h2><div class="r-sum"><div><b>${h}</b>Помогло</div><div><b>${p}</b>Частично</div><div><b>${n}</b>Не подошло</div></div><p class="ph2" style="margin:0;max-width:none">Все пройденные рекомендации остаются под рукой. Чтобы открыть следующий этап, продлите поддержку</p><button class="b1 w" type="button" data-r="pay" style="background:var(--lime);color:var(--navy)">Продолжить поддержку</button></article>`;
  }
  return `<article class="r-day" style="min-height:0;gap:12px"><h2 style="margin:0;font-size:20px;line-height:24px;font-weight:600;color:var(--cream)">Прошёл месяц</h2><div class="r-sum"><div><b>${h}</b>Помогло</div><div><b>${p}</b>Частично</div><div><b>${n}</b>Не подошло</div></div><p class="ph2" style="margin:0;max-width:none">Вы выполнили ${totalCompleted()} ${pluralRec(totalCompleted())}. Пройдите повторный замер, чтобы увидеть изменения</p><button class="b1 w" type="button" data-a="go-recheck" style="background:var(--lime);color:var(--navy)">Пройти повторный замер</button></article>`;
}
function plan(o){
  const P=st.plan, acts=P.preparing?[]:activeIdxs();
  let body='';
  if(st.recheck==='due'||st.recheck==='started')body+=recheckBannerHTML();
  if(P.preparing)body+=`<article class="r-cur" style="--c:#cfe8f8"><span class="now">Готовим план</span><h2 class="t" style="max-width:none">Подбираем первые рекомендации</h2><p class="why">Сервер ранжирует очередь рекомендаций по профилю и анкете вашей собаки.</p></article>`;
  if(P.used>=2&&acts.length)body+=`<div class="r-hint"><span>${LIMIT}</span></div>`;
  if(acts.length)body+=`<div class="r-cur-stack">${acts.map((i,idx)=>curCard(i,o&&o.anim&&idx===acts.length-1)).join('')}</div>`;
  if(P.done&&!acts.length)body+=finalCard();
  const allPassed=P.recs.map((x,i)=>i).filter(i=>!acts.includes(i)&&RES.includes(P.recs[i].s));
  const hasNotfit=allPassed.some(i=>P.recs[i].s==='notfit');
  const showFlt=(hasNotfit&&allPassed.length>1)||(st.planFlt==='notfit'&&allPassed.length>0);
  if(!showFlt)st.planFlt='all';
  const passed=st.planFlt==='notfit'?allPassed.filter(i=>P.recs[i].s==='notfit'):allPassed;
  if(allPassed.length){
    const open=!!st.passedOpen;
    const flt=showFlt?`<div class="r-flt"><button class="r-chip${st.planFlt==='all'?' on':''}" type="button" data-pflt="all">Все (${allPassed.length})</button><button class="r-chip${st.planFlt==='notfit'?' on':''}" type="button" data-pflt="notfit">Отложенные</button></div>`:'';
    const listHTML=passed.length?passed.map(i=>passedCard(i,canReturn())).join(''):`<div class="r-wait">Сейчас нет отложенных рекомендаций</div>`;
    body+=`<button class="r-passed-tg${open?' open':''}" type="button" data-a="toggle-passed" aria-expanded="${open}"><span class="r-h2">Пройденные (${allPassed.length})</span><span class="cv">${IC('chev',20)}</span></button>${open?flt+listHTML:''}`;
  }
  const p=mountH(`<div class="ph">\n<div class="mn"><div class="r-row" style="justify-content:space-between;align-items:center"><h1 class="r-h1">План адаптации</h1></div>${body}</div>\n<nav class="nv"></nav>\n</div>`,'plan');
  p.addEventListener('click',e=>{
    if(e.target.closest('[data-a="toggle-passed"]')){st.passedOpen=!st.passedOpen;saveSt();plan();return}
    const f=e.target.closest('[data-pflt]'); if(f){st.planFlt=f.dataset.pflt;plan();return}
    if(e.target.closest('[data-a="go-recheck"]')){e.preventDefault();go(st.recheck==='started'?(st.pos||'aq:rv'):'s14')}
  });
}

/* ===== S12 — Экран рекомендации ===== */
function panelHTML(i,fail){
  const P=st.plan, R=P.recs[i], s=R.s;
  const er=fail?`<div class="r-err s" role="alert"><span class="tt">${IC('warn',16)}<span>Не получилось сохранить. Попробуйте ещё раз</span></span></div>`:'';
  const take='<p class="cap">Возьмите в работу, чтобы отмечать пункты</p><button class="b1" type="button" data-a="take">Беру в работу</button>';
  if(s==='new')return P.used>=2?`<div class="r-pn">${er}<div class="r-hint"><span>${LIMIT}</span></div>${take}</div>`
    :`<div class="r-pn">${er}${take}<a class="lk" href="#" data-a="nofit">Не подходит нам</a></div>`;
  if(s==='work'){
    const all=doneOf(i)===totalOf(i);
    return `<div class="r-pn">${all?`<div class="r-ok">Всё отмечено. Можно завершать</div>`:'<p class="cap">Отмечайте шаги по мере выполнения</p>'}<button class="${all?'b1':'b2'}" type="button" data-a="result">Завершить рекомендацию</button>${R.ret?'<a class="lk" href="#" data-a="again">Отложить снова</a>':''}</div>`;
  }
  if(s==='helped'||s==='partial')return `<div class="r-pn"><div class="res"><span>Ваш результат:</span>${chip(s)}<a href="#" data-a="result">Изменить</a></div></div>`;
  const head='<p class="cap" style="color:#1b2440;font-weight:600">Вы отложили эту рекомендацию</p>';
  return canReturn()?`<div class="r-pn">${er}${head}<button class="b1" type="button" data-a="retry">Попробовать ещё раз</button></div>`
    :`<div class="r-pn">${head}<button class="b0" type="button" disabled>Попробовать ещё раз</button><p class="cap">Сначала завершите другую возвращённую рекомендацию</p></div>`;
}
/* СЕРВЕР: GET /recommendations/{id}; POST …/take, PUT …/items/{item_id}, POST …/retry, POST …/postpone */
function rec(o){
  const P=st.plan, i=(o&&o.i!=null)?o.i:(st.recI!=null?st.recI:activeIdx()); st.recI=i;
  const r=RC[i], R=P.recs[i], m=totalOf(i), done=doneOf(i);
  const hd=`<div class="hd r-hd-col" style="--c:${recCol(r)}"><button class="ic" type="button" aria-label="Назад" data-r="${st.recFrom||'plan'}">${IC('back',20)}</button><span class="t"></span><button class="ic" type="button" data-a="ask-chat" aria-label="Спросить в чате по этой рекомендации" title="Спросить в чате по этой рекомендации">${CHAT_ICO}</button></div>`;
  const top=`<div class="r-top" style="--c:${recCol(r)}"><div class="pic"><img class="dg" src="${recIll(r)}" alt=""></div><div class="r-row"><span id="rc-chip">${chip(R.s)}</span></div><h1 class="t">${escH(r.t)}</h1><div style="margin-top:8px" id="rc-pr">${progress(done,m)}</div></div>`;
  const why=`<section class="r-b"><h2 class="r-bt">Почему важно</h2><p>${escH(r.why)}</p></section>`;
  const desc=`<section class="r-b"><h2 class="r-bt">Описание</h2><p>${escH(r.desc)}</p></section>`;
  const clRows=r.cl.map(([id,txt])=>{
    const on=!!R.ck[id];
    return `<label class="r-it${on?' on':''}" data-k="${id}"><span class="r-bx" role="checkbox" tabindex="0" aria-checked="${on}">${on?IC('check',16):''}</span><span>${escH(txt)}</span></label>`;
  }).join('');
  const todo=`<section class="r-g r-sh open" id="rc-todo"><div class="r-gh"><h2 class="r-bt" style="flex:1;min-width:0">Чек-лист</h2><span class="r-ct${done===m?' all':''}">${done} из ${m}</span></div><div class="r-gb">${clRows}</div></section>`;
  const terms=r.terms?`<section class="r-b sky"><h2 class="r-bt">Ориентиры по срокам</h2><p>${escH(r.terms)}</p></section>`:'';
  const crit=`<section class="r-b"><h2 class="r-bt">Критерии выполнения</h2><ul class="r-ul plain">${r.crit.map(x=>`<li>${escH(x)}</li>`).join('')}</ul></section>`;
  const p=mountH(`<div class="ph">\n${hd}<div class="r-scr"><div>${top}<div class="r-sheet"><span class="r-hdl"></span>${why}${desc}${todo}${terms}${crit}</div></div></div>\n<div id="rc-pn">${panelHTML(i)}</div>\n</div>`);
  const sc=$('.r-scr',p); if(o&&o.top)sc.scrollTop=o.top;
  const dotsLocked=()=>R.s==='new'||R.s==='notfit';
  const canCheck=()=>R.s==='work';
  const lock=()=>{
    const dl=dotsLocked(), ro=!canCheck();
    p.classList.toggle('r-lock',dl);
    p.classList.toggle('r-ro',!dl&&ro);
    p.querySelectorAll('.r-bx').forEach(b=>{b.setAttribute('aria-disabled',String(ro));b.tabIndex=ro?-1:0});
  };
  const nudge=()=>{p.querySelectorAll('#rc-pn .b1,#rc-pn .cap').forEach(b=>{b.classList.remove('r-nudge');void b.offsetWidth;b.classList.add('r-nudge')})};
  const unlock=()=>{p.classList.add('r-unl');later(()=>p.classList.remove('r-unl'),400);
    const h=p.querySelector('#rc-todo').getBoundingClientRect(), b=sc.getBoundingClientRect(), pn=p.querySelector('#rc-pn').getBoundingClientRect();
    if(h.top<b.top||h.top>pn.top-140)sc.scrollTo({top:sc.scrollTop+h.top-b.top-16,behavior:'smooth'})};
  const repaint=()=>{$('#rc-chip',p).innerHTML=chip(R.s);$('#rc-pn',p).innerHTML=panelHTML(i);lock()};
  const count=()=>{const n=doneOf(i);$('#rc-pr b',p).textContent=`Отмечено ${n} из ${m}`;$('#rc-pr .r-bar i',p).style.width=(m?(n/m*100):0).toFixed(1)+'%';$('#rc-pr .r-bar',p).setAttribute('aria-valuenow',n)};
  const toggle=lab=>{
    const k=lab.dataset.k, on=!R.ck[k];
    if(on)R.ck[k]=1; else delete R.ck[k];
    saveSt();
    lab.classList.toggle('on',on);
    const bx=lab.querySelector('.r-bx'); bx.setAttribute('aria-checked',on); bx.innerHTML=on?IC('check',16):'';
    const n=doneOf(i), ct=p.querySelector('#rc-todo .r-ct');
    if(ct){ct.textContent=`${n} из ${m}`;ct.classList.toggle('all',n===m)}
    count(); if(R.s==='work')$('#rc-pn',p).innerHTML=panelHTML(i);
  };
  p.addEventListener('click',e=>{
    const lab=e.target.closest('label.r-it[data-k]'); if(lab){e.preventDefault();if(dotsLocked())nudge();else if(canCheck())toggle(lab);return}
    const a=e.target.closest('[data-a]'); if(!a)return; e.preventDefault(); const act=a.dataset.a;
    if(act==='take'){R.s='work';saveSt();repaint();unlock()}
    if(act==='nofit')resSheet(i,'notfit',true);
    if(act==='ask-chat'){st.chatPrefill=`Вопрос по рекомендации «${r.t}»: `;go('chat')}
    if(act==='result')resSheet(i,RES.includes(R.s)?R.s:null);
    if(act==='retry'){R.s='work';R.ret=true;P.done=false;saveSt();repaint();unlock()}
    if(act==='again'){R.s='notfit';R.ret=false;if(activeIdxs().length===0)P.done=true;saveSt();go('plan')}
  });
  p.addEventListener('keydown',e=>{if(e.key!==' '&&e.key!=='Enter')return;const t=e.target.closest('.r-bx');if(t){e.preventDefault();t.click()}});
  lock(); sbarRec(p);
}
function sbarRec(p){
  const mn=$('.r-scr',p); if(!mn)return; const sb=document.createElement('i'); sb.className='sb'; sb.setAttribute('aria-hidden','true'); p.append(sb);
  const upd=()=>{const ch=mn.clientHeight,sh=mn.scrollHeight;if(sh<=ch+2){sb.style.display='none';return}sb.style.display='';
    const tr=ch-12,h=Math.max(28,Math.round(tr*ch/sh)),y=mn.offsetTop+6+Math.round((tr-h)*mn.scrollTop/(sh-ch));sb.style.top=y+'px';sb.style.height=h+'px'};
  mn.addEventListener('scroll',upd,{passive:true}); new ResizeObserver(upd).observe(mn); new ResizeObserver(upd).observe(mn.firstElementChild); upd();
}

/* ===== База знаний ===== */
/* СЕРВЕР: GET /knowledge/articles, GET /knowledge/articles/{id} */
function kb(){
  const cards=KB.articles.slice(0,3).map(a=>{
    const col=a.category_color||(CATS[a.category]||CATS.general).color;
    return `<a class="r-artc r-sh" href="#" data-art="${a.id}"><div class="r-meta"><span class="r-cat" style="--cat:${col}">${escH(a.category_title)}</span><span>${escH(a.read_time)}</span></div><h2 class="t">${escH(a.title)}</h2><p class="d">${escH(a.subtitle)}</p></a>`;
  }).join('');
  const p=mountH(`<div class="ph">\n<div class="mn"><h1 class="r-h1">Полезное</h1><div id="kb-list" style="display:flex;flex-direction:column;gap:12px">${cards}</div></div>\n<nav class="nv"></nav>\n</div>`,'kb');
  p.addEventListener('click',e=>{
    const ar=e.target.closest('[data-art]');
    if(ar){e.preventDefault();st.kbId=ar.dataset.art;go('kba')}
  });
}
function kba(){
  const a=KB.articles.find(x=>x.id===st.kbId)||KB.articles[0];
  const col=a.category_color||(CATS[a.category]||CATS.general).color;
  const secs=a.sections.map(s=>`<section class="r-art-sec"><h2>${escH(s.title)}</h2><p>${escH(s.body)}</p></section>`).join('');
  const p=mountH(`<div class="ph">\n<div class="hd"><button class="ic" type="button" aria-label="Назад" data-r="kb">${IC('back',20)}</button><span class="t"></span></div><div class="mn"><article class="r-art-p"><div class="r-meta"><span class="r-cat" style="--cat:${col}">${escH(a.category_title)}</span><span>${escH(a.read_time)} чтения</span></div><h1 class="r-art-h1">${escH(a.title)}</h1><p class="r-art-lead">${escH(a.lead)}</p>${secs}<div class="r-art-note" style="--cat:${col}">${escH(a.takeaway)}</div></article></div>\n</div>`);
  sbar(p);
}

/* ===== S13 — Шторка результата и подтверждение (без лишних иконок) ===== */
function closeSheet(){$$('.r-ov,.r-bs').forEach(x=>x.remove());document.removeEventListener('keydown',closeSheet.esc)}
function dragClose(s,done){
  let y0=null;
  const h=e=>{if(e.target.closest('.r-x,button,a,input,textarea,label'))return;if(e.target.closest('.r-hdl')||e.clientY-s.getBoundingClientRect().top<44){y0=e.clientY;s.setPointerCapture&&s.setPointerCapture(e.pointerId);s.style.transition='none'}};
  s.addEventListener('pointerdown',h);
  s.addEventListener('pointermove',e=>{if(y0===null)return;s.style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});
  const up=e=>{if(y0===null)return;const d=e.clientY-y0;y0=null;s.style.transition='';if(d>90)done();else s.style.transform=''};
  s.addEventListener('pointerup',up); s.addEventListener('pointercancel',up);
}
function resSheet(i,pre,only){
  const p=$('.ph'), P=st.plan, R=P.recs[i], r=RC[i]; closeSheet();
  const S={sel:pre||null,cm:RES.includes(R.s)?R.cm:'',crit:false,busy:false};
  const hideNotfit=!!R.ret;
  const lim=P.used>=2&&R.s!=='notfit'; if((lim||hideNotfit)&&S.sel==='notfit')S.sel=null;
  only=!!only&&!lim&&!hideNotfit; const ttl=only?'Не подходит нам':'Как прошло?';
  p.insertAdjacentHTML('beforeend',`<div class="r-ov"></div><div class="r-bs" role="dialog" aria-modal="true" aria-label="${ttl}"></div>`);
  const ov=$('.r-ov',p), s=$('.r-bs',p);
  const draw=()=>{
    const cards=RES.map(k=>{
      if(only&&k!=='notfit')return '';
      if(hideNotfit&&k==='notfit')return '';
      const dis=lim&&k==='notfit', on=S.sel===k;
      let h=`<label class="r-rc${on?' on':''}${dis?' dis':''}" data-s="${k}" role="radio" tabindex="${dis?-1:0}" aria-checked="${on}" aria-disabled="${dis}"><span class="tt"><b>${STAT[k][0]}</b><span class="d">${RSUB[k]}</span></span><span class="ck">${on?IC('check',16):''}</span></label>`;
      if(dis)h+=`<div class="r-hint"><span>${LIMIT}</span></div>`;
      else if(k==='notfit'&&on&&R.s!=='notfit')h+=`<div class="r-hint"><span>${P.used===0?'В месяц можно отложить не более двух рекомендаций — это первая':'Это вторая отложенная рекомендация за месяц (максимум две)'}</span></div>`;
      return h;
    }).join('');
    const nf=S.sel==='notfit';
    s.innerHTML=`<span class="r-hdl"></span><button class="r-x" type="button" aria-label="Закрыть">${IC('close',20)}</button><div style="padding-right:48px"><p class="ttl">${ttl}</p><p class="r-sub" style="margin-top:4px">${escH(r.t)}</p></div>`+
      (only?'':`<div class="r-acc${S.crit?' open':''}"><div class="hh" role="button" tabindex="0" aria-expanded="${S.crit}">Критерии выполнения<span class="cv">${IC('chev',20)}</span></div>${S.crit?'<ul class="r-ul plain">'+r.crit.map(x=>`<li>${escH(x)}</li>`).join('')+'</ul>':''}</div>`)+
      `<div role="radiogroup" style="display:flex;flex-direction:column;gap:12px;flex:none">${cards}</div>`+
      `<div class="r-fl"><label for="rs-cm">${nf?'Что не подошло?':'Что получилось и что нет'}</label><textarea id="rs-cm" maxlength="500"${S.busy?' disabled':''}>${escH(S.cm)}</textarea>${nf?'<p class="r-sub">Комментарий увидит команда Хвостуна</p>':''}</div>`+
      (S.busy?`<button class="b1" type="button" aria-busy="true" disabled>${IC('spin',20)}Сохранить</button>`:S.sel?'<button class="b1" type="button" data-a="save">Сохранить</button>':'<button class="b0" type="button" disabled>Сохранить</button>');
  };
  draw();
  closeSheet.esc=e=>{if(e.key==='Escape')closeSheet()}; document.addEventListener('keydown',closeSheet.esc);
  ov.addEventListener('click',()=>{if(!S.busy)closeSheet()}); dragClose(s,closeSheet);
  s.addEventListener('input',e=>{if(e.target.id==='rs-cm')S.cm=e.target.value});
  s.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&e.target.matches('.r-rc,.hh')){e.preventDefault();e.target.click()}});
  s.addEventListener('click',e=>{
    if(S.busy)return;
    if(e.target.closest('.r-x')){closeSheet();return}
    if(e.target.closest('.hh')){S.crit=!S.crit;const y=s.scrollTop;draw();s.scrollTop=y;return}
    const c=e.target.closest('.r-rc'); if(c&&!c.classList.contains('dis')){e.preventDefault();S.sel=c.dataset.s;const y=s.scrollTop;draw();s.scrollTop=y;return}
    if(e.target.closest('[data-a=save]')){S.busy=true;draw();later(()=>applyResult(i,S.sel,S.cm.trim()),700)}
  });
}

/* СЕРВЕР: POST /recommendations/{id}/result {status, comment} */
function applyResult(i,sel,cm){
  const P=st.plan, R=P.recs[i], edit=RES.includes(R.s);
  if(sel==='notfit'&&R.s!=='notfit'&&!R.ret)P.used++;
  R.s=sel; R.cm=cm; R.ret=false;
  const total=totalOf(i), checked=doneOf(i);
  const pct=total===0?null:+((checked*100/total).toFixed(2));
  R.snap={checklist_checked_count:checked,checklist_total_count:total,checklist_progress_pct:pct,verified_completed:(sel==='helped'||sel==='partial')&&(total===0||pct>=50)};
  if(edit){saveSt();closeSheet();const top=$('.r-scr')?$('.r-scr').scrollTop:0;rec({i,top});return}
  P.results++;
  const nxt=fillActiveSlots(P,true);
  if(nxt>=0){saveSt();confirmSheet(nxt,sel==='notfit',!!cm);return}
  if(nxt===-2){saveSt();closeSheet();go('plan',{anim:true});toast('Открыли следующую порцию рекомендаций');return}
  if(activeIdxs().length>0){saveSt();closeSheet();go('plan',{anim:true});toast('Результат сохранён');return}
  P.done=true; if(st.recheck==='none')st.recheck='due';
  saveSt(); closeSheet(); go('s14');
}
function confirmSheet(nxt,notfit,commented){
  const s=$('.r-bs'), r=RC[nxt]; if(!s)return;
  const calm=notfit?`<p class="r-tx" style="color:#48506e">Так бывает: не всё подходит каждой собаке.${commented?' Мы передали ваш комментарий команде':''}</p>`:'';
  s.setAttribute('aria-label','Готово');
  s.innerHTML=`<span class="r-hdl"></span><button class="r-x" type="button" aria-label="Закрыть">${IC('close',20)}</button><div class="r-cen" style="padding:8px 40px 0"><p class="ttl">Готово. Открыли следующую рекомендацию</p>${calm}</div>`+
    `<div class="r-next" style="--c:${recCol(r)}"><span class="t">${escH(r.t)}</span><img class="dg" src="${recIll(r)}" alt=""></div><button class="b1" type="button" data-a="open">Открыть</button><button class="b2" type="button" data-a="plan">К плану</button>`;
  const toPlan=()=>{closeSheet();go('plan',{anim:true})};
  const cl=s.cloneNode(true); s.replaceWith(cl);
  $('.r-ov').replaceWith($('.r-ov').cloneNode(true)); $('.r-ov').addEventListener('click',toPlan); dragClose(cl,toPlan);
  document.removeEventListener('keydown',closeSheet.esc);
  closeSheet.esc=e=>{if(e.key==='Escape')toPlan()}; document.addEventListener('keydown',closeSheet.esc);
  cl.addEventListener('click',e=>{if(e.target.closest('.r-x,[data-a=plan]'))toPlan();if(e.target.closest('[data-a=open]')){closeSheet();st.recFrom='plan';st.recI=nxt;go('rec',{i:nxt,keep:true})}});
}

/* S14m — Прошёл месяц на базе дизайна старого S14 */
function s14(){
  const p=mount('s14'), c=counts(), n=totalCompleted();
  const dogN=(st.draft&&st.draft.name||'Джесси').trim();
  const verb=st.draft&&st.draft.sex==='мальчик'?'изменился':'изменилась';
  const h=$('.hero',p); if(h)h.textContent='Прошёл месяц';
  const tx=$('.tx',p), sum=$('.r-sum',p);
  if(n===0){
    if(sum)sum.style.display='none';
    if(tx)tx.textContent='Прошёл месяц с Хвостуном — пройдите повторный замер.';
  }else{
    if(sum)sum.style.display='';
    if(tx)tx.textContent=`Вы выполнили ${n} ${pluralRec(n)}. Пройдите повторный замер — покажем, как ${verb} ${dogN} за этот месяц.`;
    $$('.r-sum b',p).forEach((b,k)=>{const v=c[k];let t=0;b.textContent='0';const step=()=>{t++;b.textContent=Math.round(v*Math.min(1,t/12));if(t<12)later(step,45)};later(step,300)});
  }
  const lk=$('.r-fb .lk',p); if(lk){lk.textContent='Вернуться к плану';lk.setAttribute('data-r','plan')}
  const rb=$('[data-a="go-recheck"]',p);
  if(rb){
    if(st.recheck==='done'){
      rb.textContent='Посмотреть итоги';
      rb.addEventListener('click',e=>{
        e.preventDefault();
        if(st.uxLiteStatus==='pending'){st.uxLiteEntry='post_recheck';go('uxlite')}
        else go(st.recheckKind==='s8c'?'s8c':'s8d');
      });
    }else{
      rb.textContent=st.recheck==='started'?'Продолжить повторный замер':'Пройти повторный замер';
      if(st.recheck==='none'){st.recheck='due';saveSt()}
      rb.addEventListener('click',e=>{e.preventDefault();go(st.recheck==='started'?(st.pos||'aq:rv'):'s5r')});
    }
  }
}

/* Общие переходы, выход из аккаунта и подсказки недоступных разделов */
/* СЕРВЕР: POST /auth/logout */
app.addEventListener('click',e=>{
  if(e.target.closest('[data-a="logout"]')){
    e.preventDefault();
    const ph=app.querySelector('.ph'); if(!ph)return;
    closeSheet();
    const ov=document.createElement('div'); ov.className='r-ov';
    const bs=document.createElement('div'); bs.className='r-bs'; bs.setAttribute('role','dialog'); bs.setAttribute('aria-modal','true'); bs.setAttribute('aria-labelledby','lo-t');
    bs.innerHTML=`<span class="r-hdl"></span><button class="r-x" type="button" aria-label="Закрыть">${IC('close',20)}</button><div style="padding-right:44px"><p class="ttl" id="lo-t">Выйти из аккаунта?</p></div><p class="r-tx">Все сохранённые ответы и пройденный план останутся в вашем аккаунте — вы сможете вернуться по почте.</p><button class="b1" type="button" data-a="confirm-logout">Выйти</button><button class="b2" type="button" data-a="cancel-logout">Остаться</button>`;
    const close=()=>{closeSheet()};
    closeSheet.esc=ev=>{if(ev.key==='Escape')close()};
    document.addEventListener('keydown',closeSheet.esc);
    ov.addEventListener('click',close);
    dragClose(bs,close);
    bs.addEventListener('click',ev=>{
      if(ev.target.closest('.r-x,[data-a="cancel-logout"]'))close();
      if(ev.target.closest('[data-a="confirm-logout"]')){close();try{localStorage.removeItem(LS_KEY)}catch(err){}st=blank();stack=[];cur='';go('s2',{back:true,keep:true});toast('Вы вышли из аккаунта')}
    });
    ph.append(ov,bs);
    return;
  }
  const off=e.target.closest('[data-off]');
  if(off){
    e.preventDefault();
    toast(st.profile!=='done'?'Сначала заполните профиль собаки'
      :(st.survey==='done'&&!st.plan.ready)?'Дождитесь готовности портрета на главной странице'
      :'Начните анкету на главной странице, чтобы открыть план');
    return;
  }
  if(e.target.closest('.r-sc.lk')){
    e.preventDefault();
    toast('Сначала заполните профиль собаки');
    return;
  }
  const rc=e.target.closest('[data-rec]');
  if(rc){e.preventDefault();if(!busy){st.recFrom=cur==='s3'?'home':'plan';go('rec',{i:+rc.dataset.rec})}return}
  const a=e.target.closest('[data-r]');
  if(a){e.preventDefault();if(!busy)go(a.dataset.r,a.closest('.nv')?{tab:true}:{});return}
  const x=e.target.closest('[data-x]');
  if(x){e.preventDefault();toast(x.dataset.x);return}
  if(e.target.closest('a[href="#"]'))e.preventDefault();
});
window.addEventListener('popstate',()=>{const r=stack.pop();if(r&&!busy)go(r,{back:true})});

/* Клавиатура и видимая область */
let base=0, baseW=0;
function viewport(){
  const v=window.visualViewport; if(!v||frame.classList.contains('kbsim'))return;
  if(wide())return;
  if(Math.abs(v.width-baseW)>1){baseW=v.width;base=0}
  base=Math.max(base,v.height);
  const kbOn=base-v.height>120;
  app.classList.toggle('kb',kbOn);
  const cs=getComputedStyle(document.documentElement), pad=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);
  app.style.height=kbOn?(v.height-pad)+'px':'';
  app.style.transform=kbOn&&v.offsetTop?`translateY(${v.offsetTop}px)`:'';
  if(window.scrollY||window.scrollX)window.scrollTo(0,0);
}
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
window.visualViewport?.addEventListener('resize',viewport);
window.visualViewport?.addEventListener('scroll',viewport);
window.addEventListener('orientationchange',()=>{base=0;setTimeout(viewport,300)});
const typing_=el=>el&&el.matches&&el.matches('input:not([type=checkbox]):not([type=radio]):not([readonly]),textarea');
app.addEventListener('focusout',e=>{
  if(!typing_(e.target))return;
  setTimeout(()=>{const a=document.activeElement;if(typing_(a)&&app.contains(a))return;
    if(wide()){if(kbs){kbs=false;device()}}else viewport()},80);
});
app.addEventListener('focusin',e=>{
  const el=e.target; if(!typing_(el))return;
  if(wide()){if(!kbs){kbs=true;device()}}
  setTimeout(()=>{viewport();if(el.classList.contains('ta')){const m=$('.ms');if(m)m.scrollTop=m.scrollHeight;return}
    reveal(el.closest('.fl,.sub,.fb,.r-otp-row')||el)},320);
});

/* Пульт на широком экране */
const DEV={s:{w:320,h:568,t:20,b:0,k:216,n:'Маленький, 320 × 568'},m:{w:390,h:844,t:47,b:34,k:291,n:'Средний, 390 × 844'},l:{w:430,h:932,t:59,b:34,k:301,n:'Большой, 430 × 932'}};
let dev='m', safe=true, kbs=false;
function device(){
  const d=DEV[dev]; frame.style.setProperty('--fw',d.w+'px'); frame.style.setProperty('--fh',d.h+'px'); frame.style.setProperty('--kh',d.k+'px');
  if(!wide()){app.style.removeProperty('--sat');app.style.removeProperty('--sab');frame.classList.remove('kbsim');kbs=false;paintPanel();return}
  app.style.setProperty('--sat',safe?d.t+'px':'0px'); app.style.setProperty('--sab',safe&&!kbs?d.b+'px':'0px');
  frame.classList.toggle('kbsim',kbs); app.classList.toggle('kb',kbs);
  frame.style.setProperty('--fs',Math.min(1,(window.innerHeight-48)/d.h,(window.innerWidth-(window.innerWidth>=760?368:48))/d.w));
  paintPanel();
}
const PD={profile:'done',onbDone:true}, PS={profile:'done',survey:'started',onbDone:true}, PV={profile:'done',survey:'done',onbDone:true};
const JUMP=[
  ['S1 Приветствие','s1',{}],
  ['S2a Почта (OTP)','s2',{}],
  ['S2b Код из письма','s2c',{email:'anna@mail.ru'}],
  ['E2 Неверный код','s2c',{email:'anna@mail.ru',err:1}],
  ['Онбординг 1/3','onb:1',{}],
  ['Онбординг 2/3','onb:2',{}],
  ['Онбординг 3/3','onb:3',{}],
  ['Главная A','s3',{onbDone:true}],
  ['B Профиль готов','s3',PD],
  ['C Анкета идёт','s3',{...PS,pos:'aq:q:12'}],
  ['D2 Готовим план','s3',{...PV,plan:'prep'}],
  ['E Шаг в работе','s3',{...PV,plan:'work'}],
  ['E Две в работе','s3',{...PV,plan:'work2'}],
  ['E Середина плана','s3',{...PV,plan:'mid'}],
  ['E План Top-10','s3',{...PV,plan:'top10',planVariant:'open_top10'}],
  ['E + Повторный замер','s3',{...PV,plan:'work',recheck:'due'}],
  ['F Месяц завершён','s3',{...PV,plan:'done'}],
  ['F + UX-Lite (pending)','s3',{...PV,plan:'done',recheck:'done',uxLiteStatus:'pending'}],
  ['S4 Форма профиля','s4',{onbDone:true}],
  ['Профиль + динамика','s4b',{...PV,plan:'stage2',recheck:'done'}],
  ['S5 Вход в анкету','s5',PD],
  ['Введение анкеты','aq:vv',PS],
  ['Перебивка с поддержкой','aq:pb:3',PS],
  ['Вопрос C-BARQ','aq:q:1',PS],
  ['Повторный замер','s5r',{...PV,plan:'work',recheck:'due'}],
  ['Сверка за месяц','aq:rv',{...PV,plan:'work',recheck:'started'}],
  ['Сверка Д30 заполнена','aq:rv',{...PV,plan:'work',recheck:'started',rv:{w:'25,5',neutered:'да',trainer:'no',external_sources_bucket:'2',conflicting_advice:'sometimes',note:''}}],
  ['Результат: есть изменения','s8d',{...PV,plan:'stage2',recheck:'done'}],
  ['Результат: без изменений','s8c',{...PV,plan:'stage2',recheck:'done'}],
  ['S8u UX-Lite','uxlite',{...PV,plan:'stage2',recheck:'done',uxLiteStatus:'pending'}],
  ['S8 Портрет готов','s8',{...PV,plan:'new'}],
  ['План (2 активные)','pl',{...PV,plan:'mid'}],
  ['План Top-10 (A/B)','pl',{...PV,plan:'top10',planVariant:'open_top10'}],
  ['План лимит 2/мес','pl',{...PV,plan:'limit'}],
  ['Рекомендация S12','rec',{...PV,plan:'work'}],
  ['Полезное','kb',PD],
  ['Статья (Полезное)','kba',{...PD,kbId:'kb-3-3-3'}],
  ['ИИ-чат','chat',PD],
  ['Прошёл месяц (S14m)','s14',{...PV,plan:'done'}],
  ['Прошёл месяц (0 шагов)','s14',{...PV,plan:'new'}],
  ['Купить план','pay',{...PV,plan:'stage2',recheck:'done'}],
  ['Сервис в разработке','wip',{...PV,plan:'stage2',recheck:'done'}],
  ['E6 Недоступен','e6',{}]
];
const SAMPLE={name:'Джесси',age:'6–12 месяцев',sex:'девочка',date:'05.11.2026',from:'из приюта',first:'нет, раньше были собаки'};
const SAMPLE_VV={t0:'3',f0:'нет',f1:'да',f2:'6–12 мес',f3:'метис',t1:'25',t2:'52',f4:'нет'};

function preset(i){
  const[,r,o]=JUMP[i];
  const keep=st.chat;
  const{from,plan:pc,rv:rvO,err,exp,rate,...oo}=o;
  const b=blank();
  st=Object.assign(b,oo);
  if(rvO)st.rv=Object.assign(b.rv,rvO);
  st.chat=r==='chat'?keep:[];
  st.greeted=false;
  if(o.profile==='done')st.draft={...SAMPLE,...(from?{from}:{})};
  else if(o.profile==='partial')st.draft={name:'Джесси'};
  if(o.survey==='done')st.vv={...SAMPLE_VV};
  if(pc)st.plan=mkPlan(pc,oo.planVariant);
  st.planVariant=st.plan.variant;
  st.recI=null; stack=[]; cur='';
  go(r,{back:true,err,exp,rate,keep:true,preset:true});
}
function setPlanVariant(v){
  const nv=v==='open_top10'?'open_top10':'focused_2';
  st.planVariant=nv;
  st.plan.variant=nv;
  if(st.plan.ready&&!st.plan.preparing&&!st.plan.done){
    if(nv==='open_top10'){
      const maxI=maxQueueIdx(st.plan);
      while(st.plan.recs.filter(x=>!x.ret&&(x.s==='new'||x.s==='work')).length<10){
        const next=st.plan.recs.findIndex((x,idx)=>idx<=maxI&&x.s==='none');
        if(next<0)break;
        st.plan.recs[next].s='new';
      }
    }else{
      let kept=0;
      const r=retIdx();
      st.plan.recs.forEach((x,i)=>{
        if(i===r)return;
        if(x.s==='work'||x.s==='new'){
          if(kept<2)kept++;
          else if(x.s==='new')x.s='none';
        }
      });
    }
  }
  saveSt();
  if(['pl','s3','rec'].includes(cur))go(cur,{back:true,keep:true});
  else paintPanel();
}
function paintPanel(){
  const p=document.getElementById('panel'); if(!p)return;
  p.querySelectorAll('[data-d]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===dev));
  p.querySelectorAll('[data-pv]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pv===(st.plan&&st.plan.variant||'focused_2')));
  p.querySelector('#t-kb').setAttribute('aria-pressed',kbs);
  p.querySelector('#t-safe').setAttribute('aria-pressed',safe);
}
document.getElementById('panel').innerHTML=`<h1>Хвостун</h1><p>Кликабельный прототип Пилот v2 (OpenAPI v2.3.0): OTP по почте, онбординг поддержки, A/B-ветки плана (1–2 слота / Top-10), «Полезное» (3 статьи), сверка Д30 (ЛГ-2), UX-Lite (S8u), итоги 0–4 и продление (1 490 / 2 990 / 6 990 ₽), обновлённый ИИ-чат.</p>
<div><h2>Размер телефона</h2><div class="seg">${Object.entries(DEV).map(([k,d])=>`<button type="button" data-d="${k}">${d.n}</button>`).join('')}</div></div>
<div><h2>План (A/B ЛГ-1)</h2><div class="seg"><button type="button" data-pv="focused_2">1–2 слота (focused_2)</button><button type="button" data-pv="open_top10">Top-10 (open_top10)</button></div></div>
<div><h2>Проверка</h2><div class="seg"><button type="button" id="t-kb" hidden>Клавиатура открыта</button><button type="button" id="t-safe">Безопасные зоны</button></div><p style="margin-top:8px">Клавиатура появляется сама при нажатии на поле. Поддерживается параметр URL <code>?variant=open_top10</code>.</p></div>
<div><h2>Перейти к экрану</h2><div class="list">${JUMP.map((j,i)=>`<button type="button" data-j="${i}">${j[0]}</button>`).join('')}</div></div>
<div><button type="button" id="t-reset">Начать сначала</button></div>
<p>На входе: любые 6 цифр пускают дальше (<code>000000</code> — ошибка кода; почта <code>лимит</code> — E3, <code>сессия</code> — E5, <code>old@mail.ru</code> — вход без онбординга). В чате: <code>кот</code>, <code>нет ответа</code>, <code>укус</code>, <code>сбой</code>, <code>таймаут</code>.</p>`;
document.getElementById('panel').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.d){dev=b.dataset.d;device()}
  if(b.dataset.pv){setPlanVariant(b.dataset.pv)}
  if(b.id==='t-kb'){kbs=!kbs;device()}
  if(b.id==='t-safe'){safe=!safe;device()}
  if(b.dataset.j!==undefined)preset(+b.dataset.j);
  if(b.id==='t-reset'){try{localStorage.removeItem(LS_KEY)}catch(e){}st=blank();stack=[];cur='';go('s1',{back:true,keep:true})}
});
window.addEventListener('resize',()=>{device();viewport()});
window.__p={
  refit:()=>{$$('.miss').forEach(fitErr);$$('#app [data-fit]').forEach(e=>fitBig(e,+e.dataset.fit))},
  viewport,go,preset,JUMP,setPlanVariant,
  get st(){return st},set st(v){st=v;saveSt()},
  send,mkPlan,newPlan,
  device:(d,k,s)=>{dev=d;kbs=!!k;safe=s!==false;device()},
  cur:()=>cur
};
device();
viewport();
if(INIT_VARIANT&&st.plan&&st.plan.ready&&!st.plan.preparing&&!st.plan.done)setPlanVariant(INIT_VARIANT);
const bootRoute=st.loggedIn?'s3':(st.email||st.onbDone?'s2':'s1');
go(bootRoute,{back:true,keep:true});
})();

/* кнопка «Экраны»: в узком окне открывает пульт поверх телефона */
(function(){
  const b=document.createElement('button'); b.id='pbtn'; b.type='button'; b.setAttribute('aria-expanded','false');
  const paint=()=>{const on=document.body.classList.contains('pn');b.textContent=on?'Закрыть':'Экраны';b.setAttribute('aria-expanded',on)};
  document.getElementById('stage').append(b); paint();
  const close=()=>{document.body.classList.remove('pn');paint()};
  b.addEventListener('click',()=>{document.body.classList.toggle('pn');paint()});
  document.getElementById('panel').addEventListener('click',e=>{const t=e.target.closest('button');if(t&&(t.dataset.j!==undefined||t.id==='t-reset'))close()});
  document.addEventListener('click',e=>{if(document.body.classList.contains('pn')&&!e.target.closest('#panel,#pbtn'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})();
