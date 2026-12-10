/* Полный прогон фронтенда: размеры экрана × состояния × клавиатура × крупный шрифт.
   Проверяет: наложения текста и элементов, кнопки вне экрана или под другими элементами,
   горизонтальный вылет, обрезанный текст, слишком мелкие цели нажатия.
   __matrix({sizes:[[w,h],...], kb:true|false, font:1|1.3, only:'имя состояния'}) */
(function(){
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=()=>document.getElementById('app');
const vis=e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0.05&&e.getClientRects().length>0};
const anc=e=>{for(let p=e.parentElement;p;p=p.parentElement){if(!vis(p))return false;if(p.id==='app')return true}return true};
const nm=e=>{const c=String(e.className?.baseVal??e.className??'').split(' ')[0];return e.tagName.toLowerCase()+(c?'.'+c:'')+':'+(e.textContent||e.value||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,22)};
const LONG='Барбарисочка Лапушка Длинноим';
const LONGMSG='Собака '+'очень'.repeat(40)+' долго не спит ночью, когда остаётся одна, и скулит под дверью уже вторую неделю подряд';
const P=()=>window.__p;
const filled=()=>({name:'Джесси',age:'6–12 месяцев',sex:'девочка',date:'05.11.2026',from:'из приюта',first:'нет, раньше были собаки'});
function base(o){const s={email:'anna@mail.ru',onbDone:true,profile:'none',survey:'none',recheck:'none',uxLiteStatus:'none',uxLite:{q1:null,q2:null},uxLiteEntry:'post_recheck',events:[],draft:{},pos:'aq:vv',ans:{},vv:{},free:{},rv:{w:'25,5',neutered:'да',trainer:'no',external_sources_bucket:null,conflicting_advice:null,note:''},rans:{},rfree:{},chat:[],greeted:false,chatTopic:null,kbCat:'all',kbQ:'',kbId:'kb-3-3-3',planVariant:'focused_2',plan:P().newPlan(),planFlt:'all',recI:null,recFrom:'plan'};const{plan,...r}=o||{};Object.assign(s,r);if(plan)s.plan=P().mkPlan(plan,r.planVariant);if(s.survey==='done')s.vv={t0:'3',f0:'нет',f1:'да',f2:'6–12 мес',f3:'метис',t1:'25',t2:'52',f4:'нет'};return s}
async function show(r,st){P().st=st;P().go(r,{back:true,keep:true});await wait(60)}
const GREET='Привет! Я ИИ-помощник по вопросам адаптации собаки. Опираюсь на проверенные методики кинологии — помогу разобраться, если что-то пошло не так или хочется уточнить шаг плана.<br><br>О чём поговорим?';
const ANS='<div class="r-md"><p>В первые недели собака часто реагирует так на усталость и новизну. Попробуйте спокойный режим:</p><ul><li><b>Сократите нагрузку:</b> 2–3 спокойные прогулки в знакомых тихих местах.</li><li><b>Организуйте укрытие:</b> лежанка в тихом углу, где собаку не трогают.</li><li><b>Поощряйте спокойствие:</b> тихо хвалите, когда собака сама ложится отдыхать.</li></ul></div>';
const chatAll=()=>[{t:'a',x:GREET},{t:'u',x:'Как приучить собаку спать на месте?'},{t:'a',x:ANS,rate:true,v:'up'},{t:'u',x:'кот'},{t:'a',x:'Кажется, вопрос не про собаку'},
  {t:'u',x:'укус'},{t:'ur',x:`<div class="r-ur-h">${window.__ICON.warn.replace(/width="24"/,'width="18"').replace(/height="24"/,'height="18"')}<span>Нужна очная помощь специалиста</span></div><div class="r-md"><p>Если собака проявила агрессию или есть риск травмы — пожалуйста, обратитесь очно к ветеринару или сертифицированному кинологу.</p></div>`},{t:'u',x:LONGMSG},{t:'a',x:ANS,rate:true,v:'down',sent:true},{t:'uf',x:'сбой',q:'сбой'},{t:'u',x:'таймаут'},{t:'fail',q:'таймаут'},{t:'u',x:'ещё вопрос'},{t:'typing'}];

/* состояния: [имя, есть ли поле ввода, функция подготовки] */
const STATES=[
 ['S1',0,()=>show('s1',base())],
 ['S2a почта',1,()=>show('s2',base())],
 ['S2a лимит E3',1,async()=>{P().st=base();P().go('s2',{back:true,rate:1,keep:true});await wait(40)}],
 ['S2a сессия E5',1,async()=>{P().st=base();P().go('s2',{back:true,exp:1,keep:true});await wait(40)}],
 ['S2b код OTP',1,()=>show('s2c',base())],
 ['S2b ошибка E2',1,async()=>{P().st=base();P().go('s2c',{back:true,err:1,keep:true});await wait(40)}],
 ['Онбординг 1',0,()=>show('onb:1',base({onbDone:false}))],
 ['Онбординг 2',0,()=>show('onb:2',base({onbDone:false}))],
 ['Онбординг 3',0,()=>show('onb:3',base({onbDone:false}))],
 ['Полезное',0,()=>show('kb',base({profile:'done',draft:filled()}))],
 ['Статья Полезного',0,()=>show('kba',base({profile:'done',draft:filled()}))],
 ['Замер за месяц',0,()=>show('s5r',base({profile:'done',survey:'done',draft:filled(),plan:'work',recheck:'due'}))],
 ['Сверка за месяц',1,()=>show('aq:rv',base({profile:'done',survey:'done',draft:filled(),plan:'work',recheck:'started'}))],
 ['Сверка Д30 заполнена',1,()=>show('aq:rv',base({profile:'done',survey:'done',draft:filled(),plan:'work',recheck:'started',rv:{w:'25,5',neutered:'да',trainer:'once',external_sources_bucket:'2',conflicting_advice:'sometimes',note:'Стала спокойнее утром.'}}))],
 ['S8u UX-Lite пустой',0,()=>show('uxlite',base({profile:'done',survey:'done',draft:filled(),plan:'stage2',recheck:'done',uxLiteStatus:'pending',uxLite:{q1:null,q2:null}}))],
 ['S8u UX-Lite 1 ответ',0,()=>show('uxlite',base({profile:'done',survey:'done',draft:filled(),plan:'stage2',recheck:'done',uxLiteStatus:'pending',uxLite:{q1:4,q2:null}}))],
 ['S8u UX-Lite оба ответа',0,()=>show('uxlite',base({profile:'done',survey:'done',draft:filled(),plan:'stage2',recheck:'done',uxLiteStatus:'pending',uxLite:{q1:4,q2:5}}))],
 ['Итоги месяца 0–4',0,()=>show('s8d',base({profile:'done',survey:'done',draft:filled(),plan:'stage2',recheck:'done'}))],
 ['Итоги месяца (смешанные)',0,()=>show('s8d',base({profile:'done',survey:'done',draft:{...filled(),name:'Барсик',sex:'мальчик'},plan:'stage2',recheck:'done',recheckRows:[['Спокойствие, когда остаётся одна','0,6','1,9','improved','Спокойствие, когда остаётся один'],['Возбудимость','2,0','3,1','attention'],['Реакция на громкие звуки и новое','2,8','1,9','improved']]}))],
 ['Нет сильных изменений',0,()=>show('s8c',base({profile:'done',survey:'done',draft:filled(),plan:'stage2',recheck:'done'}))],
 ['Тарифы продления',0,()=>show('pay',base({profile:'done',survey:'done',draft:filled(),plan:'stage2',recheck:'done'}))],
 ['Сервис в разработке',0,()=>show('wip',base({profile:'done',survey:'done',draft:filled(),plan:'stage2',recheck:'done'}))],
 ['Главная E + месяц',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled(),plan:'work',recheck:'due'}))],
 ['E6',0,()=>show('e6',base())],
 ['A',0,()=>show('s3',base())],
 ['A2',0,()=>show('s3',base({profile:'partial',draft:{name:'Васёк'}}))],
 ['B длинная кличка',0,()=>show('s3',base({profile:'done',draft:{...filled(),name:LONG}}))],
 ['C',0,()=>show('s3',base({profile:'done',survey:'started',draft:filled()}))],
 ['S4 пустая',1,()=>show('s4',base())],
 ['S4 заполнена частично',1,()=>show('s4',base({draft:{name:'Джесси',age:'6–12 месяцев'}}))],
 ['S4 дата в будущем',1,async()=>{await show('s4',base({draft:{...filled(),date:'01.01.2031'}}));$('#app form .b1.w').click();await wait(30)}],
 ['S4 календарь',0,async()=>{await show('s4',base({draft:filled()}));$('#app .iw').click();await wait(60)}],
 ['S4 заполнено',1,()=>show('s4',base({draft:{...filled(),name:LONG,from:'от прежних хозяев',first:'нет, сейчас в доме есть и другие собаки'}}))],
 ['S4 сохранение',1,async()=>{await show('s4',base({draft:filled()}));$('#app form .b1.w').click();await wait(30)}],
 ['S5',0,()=>show('s5',base({profile:'done',draft:filled()}))],
 ['Введение',1,()=>show('aq:vv',base({profile:'done',survey:'started',draft:filled()}))],
 ['Введение заполнено',1,()=>show('aq:vv',base({profile:'done',survey:'started',draft:filled(),vv:{t0:'3',f0:'нет',f1:'да',f2:'6–12 мес',f3:'метис',t1:'18,5',t2:'52',t3:'Жил в приюте с другими собаками, гуляли раз в день',f4:'нет'}}))],
 ['Введение не из приюта',1,()=>show('aq:vv',base({profile:'done',survey:'started',draft:{...filled(),from:'от заводчика'}}))],
 ['Перебивка 1',0,()=>show('aq:pb:1',base({profile:'done',survey:'started',draft:filled()}))],
 ['Вступление длинное',0,()=>show('aq:in:4',base({profile:'done',survey:'started',draft:filled()}))],
 ['Вопрос',0,()=>show('aq:q:1',base({profile:'done',survey:'started',draft:filled()}))],
 ['Длинный вопрос, X',0,()=>show('aq:q:16',base({profile:'done',survey:'started',draft:filled(),ans:{16:'X'}}))],
 ['Свободный ответ',1,async()=>{await show('aq:fr:8',base({profile:'done',survey:'started',draft:filled(),free:{8:LONGMSG}}))}],
 ['Перебивка 8',0,()=>show('aq:pb:8',base({profile:'done',survey:'started',draft:filled()}))],
 ['D портрет не собран',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled()}))],
 ['D2 готовим план',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled(),plan:'prep'}))],
 ['E шаг в работе',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled(),plan:'work'}))],
 ['E две в работе',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled(),plan:'work2'}))],
 ['E open_top10',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled(),plan:'top10',planVariant:'open_top10'}))],
 ['E длинная кличка',0,()=>show('s3',base({profile:'done',survey:'done',draft:{...filled(),name:LONG},plan:'mid'}))],
 ['F маршрут пройден',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled(),plan:'done'}))],
 ['Главная F + UX-Lite',0,()=>show('s3',base({profile:'done',survey:'done',draft:filled(),plan:'done',recheck:'done',uxLiteStatus:'pending'}))],
 ['Профиль до анкеты',0,()=>show('s4b',base({profile:'done',draft:{...filled(),name:LONG,first:'нет, сейчас в доме есть и другие собаки'}}))],
 ['Профиль с портретом',0,()=>show('s4b',base({profile:'done',survey:'done',draft:filled(),plan:'new'}))],
 ['S8 ожидание',0,()=>show('s8',base({profile:'done',survey:'done',draft:filled()}))],
 ['S8 ошибка',0,async()=>{P().st=base({profile:'done',survey:'done',draft:filled()});P().go('s8',{back:true,err:1,keep:true});await wait(60)}],
 ['S8 готово',0,()=>show('s8',base({profile:'done',survey:'done',draft:{...filled(),name:'Анатолий',sex:'мальчик'},plan:'new'}))],
 ['S8 готово, длинная кличка',0,()=>show('s8',base({profile:'done',survey:'done',draft:{...filled(),name:'Вельзевулпушистохвостый',sex:'мальчик'},plan:'new'}))],
 ['S8 ожидание, длинная кличка',0,()=>show('s8',base({profile:'done',survey:'done',draft:{...filled(),name:LONG}}))],
 ['D длинная кличка',0,()=>show('s3',base({profile:'done',survey:'done',draft:{...filled(),name:'Вельзевулпушистохвостый',sex:'мальчик'}}))],
 ['План начало (2 новые)',0,()=>show('pl',base({profile:'done',survey:'done',draft:filled(),plan:'new'}))],
 ['План две в работе',0,()=>show('pl',base({profile:'done',survey:'done',draft:filled(),plan:'work2'}))],
 ['План лимит',0,()=>show('pl',base({profile:'done',survey:'done',draft:filled(),plan:'limit',passedOpen:true}))],
 ['План вернули',0,()=>show('pl',base({profile:'done',survey:'done',draft:filled(),plan:'ret'}))],
 ['План пройден',0,()=>show('pl',base({profile:'done',survey:'done',draft:filled(),plan:'done',passedOpen:true}))],
 ['План A/B open_top10',0,()=>show('pl',base({profile:'done',survey:'done',draft:filled(),plan:'top10',planVariant:'open_top10'}))],
 ['План A/B open_top10 лимит',0,()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'top10',planVariant:'open_top10'});s.plan.recs[0].s='notfit';s.plan.recs[1].s='notfit';s.plan.used=2;return show('pl',s)}],
 ['Рекомендация новая',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'new'});s.recI=0;await show('rec',s)}],
 ['Рекомендация лимит',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'limit'});s.recI=2;await show('rec',s)}],
 ['Рекомендация в работе с сроками',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'work2'});s.recI=1;await show('rec',s)}],
 ['Рекомендация всё отмечено',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'work'});s.recI=0;['i1','i2','i3','i4','i5','i6'].forEach(k=>s.plan.recs[0].ck[k]=1);await show('rec',s)}],
 ['Рекомендация возвращённая',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'ret'});s.recI=0;await show('rec',s)}],
 ['Рекомендация отложена, занята',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'ret'});s.plan.recs[1].s='notfit';s.recI=1;await show('rec',s)}],
 ['Рекомендация помогла',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'mid'});s.recI=0;await show('rec',s)}],
 ['Шторка результата',1,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'work'});s.recI=0;await show('rec',s);$('#app [data-a=result]').click();await wait(350)}],
 ['Шторка: не подошла, критерии, комментарий',1,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'work'});s.recI=0;await show('rec',s);$('#app [data-a=result]').click();await wait(350);$('#app .r-acc .hh').click();$('#app .r-rc[data-s=notfit]').click();const ta=$('#app #rs-cm');ta.value=LONGMSG.slice(0,300);ta.dispatchEvent(new Event('input',{bubbles:true}));await wait(40)}],
 ['Шторка: лимит',1,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'limit'});s.recI=2;s.plan.recs[2].s='work';await show('rec',s);$('#app [data-a=result]').click();await wait(350)}],
 ['Шторка: возвращённая',1,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'ret'});s.recI=0;await show('rec',s);$('#app [data-a=result]').click();await wait(350)}],
 ['Подтверждение',0,async()=>{const s=base({profile:'done',survey:'done',draft:filled(),plan:'work'});s.recI=0;await show('rec',s);$('#app [data-a=result]').click();await wait(350);$('#app .r-rc[data-s=notfit]').click();const ta=$('#app #rs-cm');ta.value='не подошло';ta.dispatchEvent(new Event('input',{bubbles:true}));$('#app [data-a=save]').click();await wait(1100)}],
 ['S14',0,async()=>{await show('s14',base({profile:'done',survey:'done',draft:filled(),plan:'done'}));await wait(900)}],
 ['S14 ноль шагов',0,async()=>{await show('s14',base({profile:'done',survey:'done',draft:filled(),plan:'new'}));await wait(200)}],
 ['Профиль шторка выхода',0,async()=>{await show('s4b',base({profile:'done',survey:'done',draft:filled(),plan:'new'}));$('#app [data-a=logout]').click();await wait(80)}],
 ['Чат пустой',1,()=>show('chat',base({profile:'done',draft:filled()}))],
 ['Чат контекст S12',1,async()=>{await show('chat',base({profile:'done',draft:filled(),chatBack:true,chatPrefill:'Вопрос по рекомендации «Обустройте спокойное и безопасное место для отдыха»: '}));await wait(140);document.activeElement?.blur()}],
 ['Чат все сообщения',1,async()=>{await show('chat',base({profile:'done',draft:filled(),greeted:true,chat:chatAll()}));
   const ta=$('#app .ta');ta.value=LONGMSG;ta.dispatchEvent(new Event('input'));await wait(30)}],
 ['Чат отзыв',1,async()=>{await show('chat',base({profile:'done',draft:filled(),greeted:true,chat:chatAll().slice(0,3).map((m,i)=>i===2?{...m,v:null}:m)}));
   $('#app [data-c=down]').click();await wait(30);const ta=$('#app .bs textarea');ta.value=LONGMSG.repeat(3).slice(0,500);ta.dispatchEvent(new Event('input'));await wait(30)}],
];

function scroller(e){for(let p=e.parentElement;p&&p.id!=='app';p=p.parentElement){const s=getComputedStyle(p).overflowY;if((s==='auto'||s==='scroll')&&p.scrollHeight>p.clientHeight)return p}return null}
function clipRect(e){ // видимая часть с учётом прокручиваемых предков
  let r=e.getBoundingClientRect(),x0=r.left,y0=r.top,x1=r.right,y1=r.bottom;
  for(let p=e.parentElement;p&&p.id!=='app';p=p.parentElement){const s=getComputedStyle(p);
    if(s.overflowY!=='visible'||s.overflowX!=='visible'){const q=p.getBoundingClientRect();x0=Math.max(x0,q.left);y0=Math.max(y0,q.top);x1=Math.min(x1,q.right);y1=Math.min(y1,q.bottom)}}
  const a=app().getBoundingClientRect();x0=Math.max(x0,a.left);y0=Math.max(y0,a.top);x1=Math.min(x1,a.right);y1=Math.min(y1,a.bottom);
  return {x0,y0,x1,y1,ok:x1-x0>1&&y1-y0>1};
}
function textRects(root){ // строки текста как отдельные прямоугольники
  const out=[],tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while((n=tw.nextNode())){if(!n.textContent.trim())continue;const el=n.parentElement;if(!vis(el)||!anc(el)||el.closest('svg,#toast,option'))continue;
    const R=document.createRange();R.selectNodeContents(n);for(const r of R.getClientRects())if(r.width>1&&r.height>1)out.push({el,r,kind:'t',txt:n.textContent.trim().slice(0,22)})}
  return out;
}
function inOverlay(e){return e.closest('#app .bs,#app .dp,#app .ov,#app .r-bs,#app .r-ov')}
function issues(){
  const A=app(),a=A.getBoundingClientRect(),bad=[];
  const overlay=$('#app .bs,#app .dp,#app .r-bs');
  const ctrls=$$('#app [data-r],#app a,#app button,#app input:not([type=radio]):not([type=checkbox]),#app textarea,#app label.cx,#app .s11 button,#app .r-it,#app .r-gh[role=button],#app .r-rc:not(.dis),#app [data-rec],#app [data-a]').filter(e=>vis(e)&&anc(e)&&!e.closest('svg'));
  if(!ctrls.length&&!$('#app .r-emp.wait'))bad.push('пустой экран: нет интерактивных элементов');
  // 1. каждую кнопку можно увидеть и нажать, тач-зоны >= 44×44, текст не вылезает из кнопок
  for(const e of ctrls){
    if(overlay&&!inOverlay(e))continue; // под открытым листом или календарём — так задумано
    const sc=scroller(e);
    if(sc){const r=e.getBoundingClientRect(),s=sc.getBoundingClientRect();const st=$('#app form.mn>.b1.w:last-child');const pad=sc.matches('form.mn')&&st&&getComputedStyle(st).position==='sticky'?84:0;
      if(r.top<s.top||r.bottom>s.bottom-pad)sc.scrollTop+=(r.top+r.height/2)-(s.top+(s.height-pad)/2)}
    const r=e.getBoundingClientRect();
    if(r.width<2||r.height<2){bad.push('нулевой размер '+nm(e));continue}
    const c=clipRect(e);
    if(!c.ok){bad.push('не видно '+nm(e));continue}
    const vh=(c.y1-c.y0)/r.height,vw=(c.x1-c.x0)/r.width;
    if(vh<.9||vw<.9)bad.push('обрезано '+Math.round(Math.min(vh,vw)*100)+'% '+nm(e));
    const x=(c.x0+c.x1)/2,y=(c.y0+c.y1)/2,h=document.elementFromPoint(x,y);
    if(!h||!(h===e||e.contains(h)||h.contains(e)||(e.matches('input,textarea')&&h.closest('.iw,.ir')===e.closest('.iw,.ir'))))bad.push('перекрыто '+nm(e)+' ← '+(h?nm(h):'пусто'));
    if(!e.closest('.nv,p,.mt,.ch,.dp')&&!e.matches('input,textarea')&&(r.height<43.5||r.width<43.5))bad.push(`тач-зона <44 (${Math.round(r.width)}×${Math.round(r.height)}) `+nm(e));
    if(e.matches('button,a.b1,a.b2,a.b0')&&getComputedStyle(e).overflowY!=='visible'&&e.scrollHeight>e.clientHeight+2)bad.push('текст вылезает из кнопки '+nm(e));
  }
  // 2. наложения: текст на текст, текст на кнопку/иконку/картинку
  const atoms=textRects(A);
  if(!atoms.length)bad.push('пустой экран: нет видимого текста');
  $$('#app svg,#app img,#app .ti,#app .ar,#app .ic,#app .sn,#app input.in,#app .ta').forEach(e=>{if(vis(e)&&anc(e)&&!e.closest('button svg ~ *')&&e.getBoundingClientRect().width>2)atoms.push({el:e,r:e.getBoundingClientRect(),kind:'b'})});
  const clip=new Map();const cr=x=>{if(!clip.has(x.el))clip.set(x.el,clipRect(x.el));const c=clip.get(x.el);return {x0:Math.max(x.r.left,c.x0),y0:Math.max(x.r.top,c.y0),x1:Math.min(x.r.right,c.x1),y1:Math.min(x.r.bottom,c.y1)}};
  const stickies=$$('#app *').filter(e=>vis(e)&&getComputedStyle(e).position==='sticky');
  const inSticky=e=>stickies.find(s=>s.contains(e));
  for(let i=0;i<atoms.length;i++)for(let j=i+1;j<atoms.length;j++){
    const p=atoms[i],q=atoms[j];if(p.el===q.el||p.el.contains(q.el)||q.el.contains(p.el))continue;
    if(!!inOverlay(p.el)!==!!inOverlay(q.el))continue;
    if(inSticky(p.el)!==inSticky(q.el))continue; // контент прокручивается под закреплённой кнопкой — так задумано, конец проверяется ниже
    if(p.kind==='b'&&q.kind==='b'&&(p.el.closest('.iw,.ir,.ti,.ar,.ic,.sn,.r-srch')===q.el.closest('.iw,.ir,.ti,.ar,.ic,.sn,.r-srch')))continue;
    const A1=cr(p),B1=cr(q);const w=Math.min(A1.x1,B1.x1)-Math.max(A1.x0,B1.x0),h=Math.min(A1.y1,B1.y1)-Math.max(A1.y0,B1.y0);
    if(w>2&&h>2)bad.push('наложение '+(p.txt||nm(p.el))+' × '+(q.txt||nm(q.el)));
  }
  // 3. горизонтальный вылет и обрезанный текст
  if(document.documentElement.scrollWidth>innerWidth+1)bad.push('страница шире экрана');
  for(const t of atoms){if(t.kind!=='t')continue;if(t.r.right>a.right+1||t.r.left<a.left-1)bad.push('текст за краем '+t.txt)}
  $$('#app *').forEach(e=>{if(!vis(e)||!anc(e)||e.closest('svg'))return;const s=getComputedStyle(e);
    if(e.scrollWidth>e.clientWidth+1&&s.overflowX!=='visible'&&!e.matches('input,textarea,.ms,.mn,.ce')){
      bad.push((s.textOverflow==='ellipsis'?'многоточие/обрезка ':'обрезан по ширине ')+nm(e));
    }});
  // 4. закреплённая кнопка не прячет конец содержимого: прокручиваем до конца и смотрим, что над ней
  for(const sticky of stickies){const f=sticky.parentElement;f.scrollTop=f.scrollHeight;
    const prev=[...f.children].filter(c=>c!==sticky&&vis(c)&&getComputedStyle(c).position!=='sticky'&&c.getBoundingClientRect().height>0).pop();
    if(prev&&prev.getBoundingClientRect().bottom>sticky.getBoundingClientRect().top+1)bad.push('конец под закреплённой '+nm(sticky))}
  return [...new Set(bad)];
}
function scaleFonts(f){if(f===1)return;const els=$$('#app *');const fs=els.map(e=>parseFloat(getComputedStyle(e).fontSize));els.forEach((e,i)=>e.style.fontSize=fs[i]*f+'px')}
function checkTitleWrap(bad){
  const h=$('#app .sup .sec-t,#app .r-fest .hero');
  if(!h)return;
  if(getComputedStyle(h).hyphens!=='none')bad.push('автоматические переносы в заголовке');
  const text=h.firstChild, m=text?.textContent.match(/пройден|анатолия/i);
  if(!m||text.nodeType!==Node.TEXT_NODE)return;
  const word=document.createRange();word.setStart(text,m.index);word.setEnd(text,m.index+m[0].length);
  if(word.getClientRects().length>1)bad.push('разорвано слово '+m[0]);
}

window.__issues=issues;window.__states=STATES;
window.__matrix=async function(o={}){
  const A=app(),sizes=o.sizes||[[360,640]],res={};
  const old=A.getAttribute('style')||'';
  const na=document.createElement('style');na.textContent='#app *,#app *::before,#app *::after{animation:none!important;transition:none!important}';document.head.append(na);
  for(const [W,H] of sizes){
    for(const [name,hasInput,prep] of STATES){
      if(o.only&&!name.includes(o.only))continue;
      const modes=o.kb&&hasInput?[false,true]:[false];
      for(const kb of modes){
        const h=kb?Math.round(H-(W>H?H*.55:Math.min(H*.42,330))):H;
        A.style.cssText=old+`;flex:none;width:${W}px;height:${h}px`;
        A.classList.toggle('kb',kb);
        await prep();A.classList.toggle('kb',kb);await wait(40);
        scaleFonts(o.font||1);P().refit&&P().refit();await wait(20);
        const b=issues();
        checkTitleWrap(b);
        if(b.length)res[`${W}×${H}${kb?' клав.'+h:''}${o.font>1?' шрифт×'+o.font:''} · ${name}`]=b;
      }
    }
  }
  A.setAttribute('style',old);A.classList.remove('kb');na.remove();
  return res;
};
})();
