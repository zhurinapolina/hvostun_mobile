/* Выгрузка эталонных экранов из прототипа (Пилот v2 · ДС v3).
   Запуск: node tools/export_screens.mjs — открывает prototype/index.html в Chrome без окна, подключает этот файл и пишет
   handoff/screens/<id>.html, handoff/screens/index.json и карту в handoff/README.md.
   Каждый экран и состояние — отдельная страница: точная разметка экрана в том виде, как её показывает прототип,
   общие правила адаптива (prototype/src/app.css) и только правила доски этого экрана. */
(function(){
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const P=()=>window.__p;
const filled=()=>({name:'Джесси',age:'6–12 месяцев',sex:'девочка',date:'05.11.2026',from:'из приюта',first:'нет, раньше были собаки'});
const VV=()=>({t0:'3',f0:'нет',f1:'да',f2:'6–12 мес',f3:'метис',t1:'25',t2:'52',f4:'нет'});
const base=o=>Object.assign({email:'anna@mail.ru',loggedIn:true,onbDone:true,profile:'none',survey:'none',recheck:'none',uxLiteStatus:'none',uxLite:{q1:null,q2:null},uxLiteEntry:'post_recheck',events:[],draft:{},pos:'aq:vv',ans:{},vv:{},free:{},rv:{w:'25,5',neutered:'да',trainer:'no',external_sources_bucket:null,conflicting_advice:null,note:''},rans:{},rfree:{},chat:[],greeted:false,chatPrefill:'',chatBack:false,kbCat:'all',kbQ:'',kbId:'kb-3-3-3',planVariant:'focused_2',plan:P().newPlan(),planFlt:'all',passedOpen:false,homeSlot:0,recI:null,recFrom:'plan',recheckKind:'s8d',recheckRows:null},o);
const RV_FILLED=()=>({w:'25,5',neutered:'да',trainer:'once',external_sources_bucket:'2',conflicting_advice:'sometimes',note:'Стала спокойнее оставаться одна утром.'});
/* анкета пройдена; code — состояние маршрута из mkPlan (new, work, work2, mid, limit, ret, last, done, stage2) или null, если портрет ещё не собран */
const pv=(code,x={})=>base({profile:'done',survey:'done',pos:null,draft:filled(),vv:VV(),plan:code?P().mkPlan(code):P().newPlan(),...x});
const recAt=(code,i,x={})=>()=>show('rec',pv(code,{recI:i,...x}));
const tap=async(sel,ms=60)=>{const e=typeof sel==='string'?$('#app '+sel):sel;e.click();await wait(ms)};
const checkAll=async()=>{for(const it of $$('#app label.r-it[data-k]:not(.on)')){it.click();await wait(5)}await wait(40)};
const show=async(r,st)=>{P().st=st;P().go(r,{back:true,keep:true});await wait(80)};
const aq=(pos,x={})=>()=>show(pos,base({profile:'done',survey:'started',draft:filled(),...x}));
const GREET='<div class="r-md"><p>Привет! Я ИИ-помощник «Хвостуна». Учитываю историю Джесси — помогу разобрать бытовой вопрос или шаг из вашего плана.</p></div>';
const ANS='<div class="r-md"><p>По материалам библиотеки «Хвостуна»: спокойное место для отдыха помогает нервной системе сбрасывать напряжение.</p><p><b>С чего начать:</b></p><ul><li>Выберите тихий угол вдали от прохода и входной двери.</li><li>Договоритесь дома не беспокоить собаку, когда она на лежанке.</li></ul></div>';
const URGENT=()=>`<div class="r-md"><div class="r-ur-h">${window.__ICON.warn}<span>Нужна очная помощь врача</span></div><p>Это состояние требует осмотра специалиста — пожалуйста, обратитесь в ветеринарную клинику, не откладывая.</p></div>`;
const chatAll=()=>[{t:'a',x:GREET},{t:'u',x:'Как приучить собаку спать на месте?'},{t:'a',x:ANS,rate:true,v:'up'},{t:'u',x:'кот'},{t:'a',x:'<div class="r-md"><p>Кажется, этот вопрос не про собаку. Я помогаю только с уходом, бытом и адаптацией питомца.</p></div>'},
 {t:'u',x:'нет ответа'},{t:'a',x:'<div class="r-md"><p>В моих проверенных книгах нет точного ответа на этот вопрос. Лучше уточнить его очно у ветеринарного врача или кинолога.</p></div>'},
 {t:'u',x:'укус'},{t:'ur',x:URGENT()},{t:'uf',x:'сбой',q:'сбой'},{t:'u',x:'таймаут'},{t:'fail',q:'таймаут'},{t:'u',x:'ещё вопрос'},{t:'typing'}];
const click=async(s,ms=40)=>{$(s).click();await wait(ms)};
const setv=(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};

/* [id, название, раздел, подготовка] */
const LIST=[
 ['s1-welcome','S1 · Приветствие','Вход и онбординг',()=>show('s1',base({loggedIn:false}))],
 ['s2-login','S2a · Вход и регистрация по эл. почте (OTP)','Вход и онбординг',()=>show('s2',base({email:'',loggedIn:false}))],
 ['s2-login-loading','S2a · Отправка кода на почту','Вход и онбординг',async()=>{await show('s2',base({email:'',loggedIn:false}));setv($('#app #l1'),'anna@mail.ru');$('#app #c1').click();await wait(20);$('#app .b1').click();await wait(60)}],
 ['s2-otp-code','S2b · Ввод 6-значного кода из письма','Вход и онбординг',()=>show('s2c',base({loggedIn:false}))],
 ['s2-login-error','S2b · Ошибка кода (E2)','Вход и онбординг',async()=>{P().st=base({loggedIn:false});P().go('s2c',{back:true,err:1,keep:true});await wait(80)}],
 ['s2-rate-limit','S2a · Слишком много попыток (E3)','Вход и онбординг',async()=>{P().st=base({loggedIn:false});P().go('s2',{back:true,rate:1,keep:true});await wait(80)}],
 ['s2-session-expired','S2a · Сессия закончилась (E5)','Вход и онбординг',async()=>{P().st=base({loggedIn:false});P().go('s2',{back:true,exp:1,keep:true});await wait(80)}],
 ['s2-onb-1','Поддержка 1/3 · У собаки теперь есть дом','Вход и онбординг',()=>show('onb:1',base({onbDone:false}))],
 ['s2-onb-2','Поддержка 2/3 · Тревожиться — нормально','Вход и онбординг',()=>show('onb:2',base({onbDone:false}))],
 ['s2-onb-3','Поддержка 3/3 · Пойдём маленькими шагами','Вход и онбординг',()=>show('onb:3',base({onbDone:false}))],
 ['e6-unavailable','E6 · Сервис временно недоступен','Ошибки',()=>show('e6',base())],
 ['home-a','S3 · Главная A: первый вход («Полезное» уже доступно)','Главная',()=>show('s3',base())],
 ['home-a2','S3 · Главная A2: профиль заполнен частично','Главная',()=>show('s3',base({profile:'partial',draft:{name:'Васёк'}}))],
 ['home-b','S3 · Главная B: профиль готов','Главная',()=>show('s3',base({profile:'done',draft:filled()}))],
 ['home-c','S3 · Главная C: анкета в процессе','Главная',()=>show('s3',base({profile:'done',survey:'started',pos:'aq:q:12',draft:filled()}))],
 ['home-d','S3 · Главная D: анкета пройдена, портрет не собран','Главная',()=>show('s3',pv(null))],
 ['home-d2-preparing','S3 · Главная D2: портрет готов, готовим план','Главная',()=>show('s3',pv('prep'))],
 ['home-e-new','S3 · Главная E: единая плашка плана (2 новые рекомендации)','Главная',()=>show('s3',pv('new'))],
 ['home-e','S3 · Главная E: единая плашка плана (1 в работе · 1 новая)','Главная',()=>show('s3',pv('work'))],
 ['home-e-two-work','S3 · Главная E: единая плашка плана (2 в работе)','Главная',()=>show('s3',pv('work2'))],
 ['home-e-open-top10','S3 · Главная E: единая плашка плана A/B open_top10 (2 в работе · 8 новых)','Главная',()=>show('s3',pv('top10',{planVariant:'open_top10'}))],
 ['home-e-recheck','S3 · Главная E-месяц: подошёл срок повторного замера','Главная',()=>show('s3',pv('work',{recheck:'due'}))],
 ['home-f','S3 · Главная F: месяц завершён','Главная',()=>show('s3',pv('done'))],
 ['home-f-uxlite','S3 · Главная F + карточка «Оцените «Хвостун»» (ux_lite_status = pending)','Главная',()=>show('s3',pv('done',{recheck:'done',uxLiteStatus:'pending'}))],
 ['s4-empty','S4 · Профиль: пустая форма, «Готово» неактивна','Профиль',()=>show('s4',base())],
 ['s4-partial','S4 · Профиль: заполнена часть полей, «Готово» неактивна','Профиль',()=>show('s4',base({draft:{name:'Джесси',age:'6–12 месяцев',sex:'девочка'}}))],
 ['s4-date-future','S4 · Профиль: дата в будущем','Профиль',async()=>{await show('s4',base({draft:{...filled(),date:'01.01.2031'}}));await click('#app form .b1.w')}],
 ['s4-calendar','S4 · Профиль: выбор даты','Профиль',async()=>{await show('s4',base({draft:filled()}));await click('#app .iw',80)}],
 ['s4-filled','S4 · Профиль: заполнено','Профиль',()=>show('s4',base({draft:filled()}))],
 ['s4-saving','S4 · Профиль: сохранение','Профиль',async()=>{await show('s4',base({draft:filled()}));await click('#app form .b1.w')}],
 ['s4b-profile','S4b · Профиль: форма заполнена, анкеты ещё нет (read-only в пилоте)','Профиль',()=>show('s4b',base({profile:'done',draft:filled()}))],
 ['s4b-portrait','S4b · Профиль после анкеты: параметры, 4 рубрики портрета и итоги месяцев','Профиль',async()=>{await show('s4b',pv('stage2',{recheck:'done'}));const e=$$('#app .r-sub').find(x=>/по анкете от/.test(x.textContent));if(e)e.textContent='Портрет составлен по анкете от 14.11.2026'}],
 ['s4b-logout-sheet','S4b · Профиль: шторка подтверждения выхода','Профиль',async()=>{await show('s4b',pv('new'));await tap('[data-a=logout]',80)}],
 ['s5-survey-start','S5 · Анкета: вход','Анкета',()=>show('s5',base({profile:'done',draft:filled()}))],
 ['s7-intro-form','S7 · Раздел 1 «Введение»: форма (собака из приюта)','Анкета',aq('aq:vv')],
 ['s7-intro-form-not-shelter','S7 · «Введение»: собака не из приюта — без вопроса о сроке в приюте','Анкета',aq('aq:vv',{draft:{...filled(),from:'от заводчика'}})],
 ['s7-intro-form-filled','S7 · «Введение»: заполнено, «Далее» активна','Анкета',aq('aq:vv',{vv:{t0:'3',f0:'нет',f1:'да',f2:'6–12 мес',f3:'метис',t1:'18,5',t2:'52',t3:'Жил в приюте с другими собаками, гуляли раз в день',f4:'нет'}})],
 ...[1,2,3,4,5,6,7,8].map(n=>[`s7-break-${n}`,`S7 · Перебивка после раздела ${n}`,'Анкета',aq(`aq:pb:${n}`)]),
 ...[2,3,4,5,6,7,8].map(n=>[`s7-section-${n}-intro`,`S7 · Вступление раздела ${n}`,'Анкета',aq(`aq:in:${n}`)]),
 ['s7-question','S7 · Вопрос: ответа ещё нет — внизу только «Назад», нажатие на вариант ведёт дальше','Анкета',aq('aq:q:1')],
 ['s7-question-selected','S7 · Вопрос, на который уже отвечали: ответ подсвечен, справа «Вперёд»','Анкета',aq('aq:q:2',{ans:{2:'3'}})],
 ['s7-question-long-x','S7 · Длинный вопрос, выбрано «Не наблюдалось»','Анкета',aq('aq:q:16',{ans:{16:'X'}})],
 ['s7-question-frequency','S7 · Вопрос со шкалой частоты','Анкета',aq('aq:q:22')],
 ['s7-free-answer','S7 · Свободный ответ в конце раздела','Анкета',aq('aq:fr:2')],
 ['s7-free-answer-filled','S7 · Свободный ответ: заполнено','Анкета',aq('aq:fr:3',{free:{3:'Лает на курьеров и на звонок в дверь, успокаивается за пару минут.'}})],
 ['s8-building','S8 · Портрет собирается','Портрет, итоги и продление',()=>show('s8',pv(null))],
 ['s8-ready','S8 · Портрет готов','Портрет, итоги и продление',()=>show('s8',pv('new'))],
 ['s8-error','S8 · Портрет не собрался','Портрет, итоги и продление',async()=>{P().st=pv(null);P().go('s8',{back:true,err:1,keep:true});await wait(80)}],
 ['s5-recheck-start','S5r · Повторный замер через месяц: вход и мотивация','Портрет, итоги и продление',()=>show('s5r',pv('work',{recheck:'due'}))],
 ['s7-recheck-intake','S7r · Повторный замер: короткая сверка Д30 (не заполнены 2 поля Д30 ЛГ-2, «Далее» неактивна)','Портрет, итоги и продление',()=>show('aq:rv',pv('work',{recheck:'started'}))],
 ['s7-recheck-intake-filled','S7r · Повторный замер: сверка Д30 заполнена («Далее» активна)','Портрет, итоги и продление',()=>show('aq:rv',pv('work',{recheck:'started',rv:RV_FILLED()}))],
 ['s8u-uxlite-empty','S8u · UX-Lite: пустой, «Отправить» неактивна','Портрет, итоги и продление',()=>show('uxlite',pv('stage2',{recheck:'done',uxLiteStatus:'pending',uxLite:{q1:null,q2:null}}))],
 ['s8u-uxlite-partial','S8u · UX-Lite: выбран 1 ответ (Q1 = 4), «Отправить» неактивна','Портрет, итоги и продление',()=>show('uxlite',pv('stage2',{recheck:'done',uxLiteStatus:'pending',uxLite:{q1:4,q2:null}}))],
 ['s8u-uxlite-filled','S8u · UX-Lite: оба выбраны (Q1 = 4, Q2 = 5), «Отправить» активна','Портрет, итоги и продление',()=>show('uxlite',pv('stage2',{recheck:'done',uxLiteStatus:'pending',uxLite:{q1:4,q2:5}}))],
 ['s8u-uxlite-sending','S8u · UX-Lite: отправка ответа','Портрет, итоги и продление',async()=>{P().st=pv('stage2',{recheck:'done',uxLiteStatus:'pending',uxLite:{q1:4,q2:5}});P().go('uxlite',{back:true,keep:true,sending:true});await wait(80)}],
 ['s8-dynamics-domains','S8d · Итоги месяца (синий экран, шкала 0–4, до 3 доменов)','Портрет, итоги и продление',()=>show('s8d',pv('stage2',{recheck:'done'}))],
 ['s8-dynamics-calm','S8c · Нет сильных изменений (синий экран)','Портрет, итоги и продление',()=>show('s8c',pv('stage2',{recheck:'done'}))],
 ['pay-tariffs','pay · Продолжить поддержку (3 тарифа: 1 490 / 2 990 / 6 990 ₽)','Портрет, итоги и продление',()=>show('pay',pv('stage2',{recheck:'done'}))],
 ['wip-stub','wip · Сервис в разработке (заглушка после выбора периода)','Портрет, итоги и продление',()=>show('wip',pv('stage2',{recheck:'done'}))],
 ['s9-plan-new','S9 · План: выданы первые 2 рекомендации («Новые»)','План',()=>show('pl',pv('new'))],
 ['s9-plan-work','S9 · План: 1 в работе + 1 новая','План',()=>show('pl',pv('work'))],
 ['s9-plan-two-work','S9 · План: 2 рекомендации в работе одновременно','План',()=>show('pl',pv('work2'))],
 ['s9-plan-mid','S9 · План: середина этапа, «Пройденные (2)» раскрыты','План',()=>show('pl',pv('mid',{passedOpen:true}))],
 ['s9-plan-limit','S9 · План: месячный лимит 2 «Не подошла» исчерпан','План',()=>show('pl',pv('limit',{passedOpen:true}))],
 ['s9-plan-returned','S9 · План: вернули отложенную в работу (идёт 1-й в active[])','План',()=>show('pl',pv('ret'))],
 ['s9-plan-done','S9 · План: месяц завершён','План',()=>show('pl',pv('done',{passedOpen:true}))],
 ['s9-plan-done-returned','S9 · План: месяц завершён, вернулись к отложенной','План',()=>{const s=pv('done',{passedOpen:true});s.plan.recs[1].s='work';s.plan.recs[1].ret=true;return show('pl',s)}],
 ['s9-plan-open-top10','S9 · План A/B open_top10 (10 карточек по порядку приоритета, без нумерации)','План',()=>show('pl',pv('top10',{planVariant:'open_top10'}))],
 ['s9-plan-open-top10-limit','S9 · План A/B open_top10 при исчерпанном лимите 2 «Не подошла» (единая плашка сверху)','План',()=>{const s=pv('top10',{planVariant:'open_top10'});s.plan.recs[0].s='notfit';s.plan.recs[1].s='notfit';s.plan.used=2;s.plan.results=2;return show('pl',s)}],
 ['s12-rec-new','S12 · Рекомендация «Новая» (6 блоков, без timeline, чек-лист заблокирован)','Рекомендация',recAt('new',0)],
 ['s12-rec-new-limit','S12 · «Новая», лимит «Не подошла» исчерпан','Рекомендация',recAt('limit',2)],
 ['s12-rec-work','S12 · Рекомендация «В работе»: часть пунктов плоского чек-листа отмечена','Рекомендация',recAt('work',0)],
 ['s12-rec-work-timeline','S12 · «В работе» с опциональным блоком «Ориентиры по срокам»','Рекомендация',recAt('work2',1)],
 ['s12-rec-work-all-checked','S12 · «В работе»: все пункты чек-листа отмечены','Рекомендация',async()=>{await recAt('work',0)();await checkAll()}],
 ['s12-rec-helped','S12 · Пройденная: «Помогла», результат можно изменить','Рекомендация',recAt('mid',0)],
 ['s12-rec-partial','S12 · Пройденная: «Помогла частично»','Рекомендация',recAt('last',3)],
 ['s12-rec-notfit','S12 · Отложенная: можно вернуть («Попробовать ещё раз»)','Рекомендация',recAt('limit',0)],
 ['s12-rec-notfit-blocked','S12 · Отложенная: вернуть нельзя, пока другая возвращённая в работе','Рекомендация',()=>{const s=pv('ret');s.plan.recs[1].s='notfit';s.recI=1;return show('rec',s)}],
 ['s12-rec-returned','S12 · Возвращённая в работу: «Отложить снова» (лимит не тратится)','Рекомендация',recAt('ret',0)],
 ['s12-rec-last','S12 · Последняя активная рекомендация этапа','Рекомендация',recAt('last',4)],
 ['s13-result-only-notfit','S13 · «Не подходит нам» у новой рекомендации: только вариант «Не подошла»','Результат',async()=>{await recAt('new',0)();await tap('[data-a=nofit]')}],
 ['s13-result','S13 · Результат: ничего не выбрано, «Сохранить» неактивна','Результат',async()=>{await recAt('work',0)();await tap('[data-a=result]')}],
 ['s13-result-helped','S13 · Результат: выбрано «Помогла», критерии раскрыты','Результат',async()=>{await recAt('work',0)();await tap('[data-a=result]');await tap('.r-bs .hh');await tap('.r-rc[data-s=helped]')}],
 ['s13-result-notfit','S13 · Результат: «Не подошла», первая отложенная за месяц','Результат',async()=>{await recAt('work',0)();await tap('[data-a=result]');await tap('.r-rc[data-s=notfit]')}],
 ['s13-result-notfit-second','S13 · Результат: «Не подошла», вторая отложенная за месяц','Результат',async()=>{await recAt('mid',2)();await tap('[data-a=result]');await tap('.r-rc[data-s=notfit]')}],
 ['s13-result-limit','S13 · Результат: «Не подошла» недоступна (лимит 2/мес)','Результат',async()=>{await recAt('limit',2)();await tap('[data-a=take]');await tap('[data-a=result]')}],
 ['s13-result-saving','S13 · Результат: сохранение','Результат',async()=>{await recAt('work',0)();await tap('[data-a=result]');await tap('.r-rc[data-s=partial]');await tap('[data-a=save]',40)}],
 ['s13-result-edit','S13 · Изменение результата у пройденной','Результат',async()=>{await recAt('mid',0)();await tap('[data-a=result]')}],
 ['s13-confirm-next','S13 · Подтверждение: открыта следующая рекомендация','Результат',async()=>{await recAt('work',0)();await tap('[data-a=result]');await tap('.r-rc[data-s=helped]');await tap('[data-a=save]',900)}],
 ['s13-confirm-notfit','S13 · Подтверждение после «Не подошла» с комментарием','Результат',async()=>{await recAt('work',0)();await tap('[data-a=result]');await tap('.r-rc[data-s=notfit]');const t=$('#app #rs-cm');setv(t,'Собака не подходит к лежанке');await tap('[data-a=save]',900)}],
 ['s14-final','S14 · Прошёл месяц (со сводкой оценённых рекомендаций)','Результат',async()=>{await show('s14',pv('done'));await wait(1100)}],
 ['s14-final-zero','S14 · Прошёл месяц (0 выполненных — без плиток 0 / 0 / 0)','Результат',async()=>{await show('s14',pv('new'));await wait(200)}],
 ['kb-catalog','Полезное · Каталог (3 статьи пилота)','Полезное',()=>show('kb',base({profile:'done',draft:filled()}))],
 ['kb-article','Полезное · Статья-памятка','Полезное',()=>show('kba',base({profile:'done',draft:filled(),kbId:'kb-3-3-3'}))],
 ['chat-empty','S10 · Чат: первое открытие (корневая вкладка без кнопки «Назад»)','Чат',()=>show('chat',base({profile:'done',draft:filled()}))],
 ['chat-context-pin','S10 · Чат: переход из шапки S12 (кнопка «Назад» и предзаполненный вопрос)','Чат',async()=>{await show('chat',base({profile:'done',draft:filled(),chatBack:true,chatPrefill:'Вопрос по рекомендации «Обустройте спокойное и безопасное место для отдыха»: '}));await wait(150);document.activeElement?.blur()}],
 ['chat-all-states','S10 · Чат: все типы сообщений и ошибок','Чат',async()=>{await show('chat',base({profile:'done',draft:filled(),greeted:true,chat:chatAll()}))}],
 ['chat-feedback','S10 · Чат: шторка «Что не так?» (оценка «Неполезно»)','Чат',async()=>{await show('chat',base({profile:'done',draft:filled(),greeted:true,chat:chatAll().slice(0,3).map((m,i)=>i===2?{...m,v:null}:m)}));await click('#app [data-c=down]')}],
];

function snapshot(){
  const ph=$('#app .ph').cloneNode(true),live=$('#app .ph');
  const a=$$('input,textarea',live),b=$$('input,textarea',ph);
  a.forEach((el,i)=>{const c=b[i];if(el.type==='checkbox'||el.type==='radio'){el.checked?c.setAttribute('checked',''):c.removeAttribute('checked')}
    else if(el.tagName==='TEXTAREA')c.textContent=el.value;else c.setAttribute('value',el.value)});
  $$('*',ph).forEach(e=>{for(const k of [...e.attributes].map(x=>x.name))if(/^data-(r|c|x|i|k|d|m|a|g|s|rec|fit|off|q|kbc|art|pflt|uxq|uxv|days|price|f|v)$/.test(k))e.removeAttribute(k)});
  $$('.r-anim,.r-nudge',ph).forEach(e=>e.classList.remove('r-anim','r-nudge'));ph.classList.remove('r-unl');
  $$('.dp-d.td',ph).forEach(e=>e.classList.remove('td')); /* отметка «сегодня» в календаре зависит от дня выгрузки — в эталон не идёт */
  return ph.outerHTML;
}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
window.__exportScreens=async function(o={}){
  const OUT=window.__screens={};
  const appCss=$$('style').map(s=>s.textContent).find(t=>t.includes('/* Прототип:'));
  const fonts=$('link[href*="fonts.googleapis"]').outerHTML;
  const index=[];
  /* размер и режим: основной эталон 390 × 844; для ключевых экранов ещё маленький телефон, горизонтальное положение и открытая клавиатура */
  const frame=$('#frame'),app=$('#app');
  const SIZES={
    base:{label:'390 × 844',set:()=>P().device('m',false,true)},
    '320x568':{label:'маленький телефон 320 × 568',set:()=>P().device('s',false,true)},
    '667x375':{label:'горизонтально 667 × 375',set:()=>{P().device('m',false,false);frame.style.setProperty('--fw','667px');frame.style.setProperty('--fh','375px')}},
    kb:{label:'390 × 844, открыта клавиатура',set:()=>P().device('m',true,true)},
  };
  const VARIANTS=[['home-b',['320x568','667x375']],['s4-filled',['320x568','667x375','kb']],['s7-intro-form',['320x568','667x375','kb']],
    ['s7-section-4-intro',['320x568','667x375']],['s7-question-long-x',['320x568','667x375']],['s7-free-answer-filled',['320x568','kb']],
    ['s7-break-8',['320x568','667x375']],['chat-all-states',['320x568','667x375','kb']],['s2-login',['320x568','kb']],
    ['home-e',['320x568','667x375']],['home-f',['320x568','667x375']],['home-f-uxlite',['320x568','667x375']],['s4b-portrait',['320x568','667x375']],['s8-ready',['320x568','667x375']],
    ['s8u-uxlite-filled',['320x568','667x375']],['s8-dynamics-domains',['320x568','667x375']],['pay-tariffs',['320x568']],
    ['s7-recheck-intake-filled',['320x568','667x375']],['s9-plan-mid',['320x568','667x375']],['s9-plan-open-top10',['320x568','667x375']],['s12-rec-work',['320x568','667x375']],['s13-result-helped',['320x568','667x375','kb']],
    ['s13-confirm-next',['320x568','667x375']],['s14-final',['320x568','667x375']]];
  const jobs=[];
  for(const e of LIST)jobs.push([e,'base']);
  for(const [id,vs] of VARIANTS){const e=LIST.find(x=>x[0]===id);vs.forEach(v=>jobs.push([e,v]))}
  for(const [[id0,title0,group,prep],v] of jobs){
    SIZES[v].set();await wait(60);
    await prep();await wait(80);
    const id=v==='base'?id0:`${id0}--${v}`,title=v==='base'?title0:`${title0} · ${SIZES[v].label}`;
    const board=$('#board').textContent;
    const fv=['--fw','--fh','--kh'].map(k=>`${k}:${frame.style.getPropertyValue(k)}`).join(';');
    const av=['--sat','--sab'].map(k=>`${k}:${app.style.getPropertyValue(k)||'0px'}`).join(';');
    const kb=frame.classList.contains('kbsim');
    const html=`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${fonts}
<style>/* стили этого экрана — точные правила его доски с макетов (до app.css, как в prototype/index.html) */
${board}</style>
<style>/* база страницы */
html,body{margin:0;padding:0}[hidden]{display:none!important}img{max-width:100%}</style>
<style>/* общие правила адаптива — prototype/src/app.css, одинаковые для всех экранов */
${appCss}</style>
</head>
<body>
<!-- Рамка телефона и значения --sat/--sab ниже — только имитация устройства для эталона (${esc(SIZES[v].label)}).
     В продукте их не переносить: отступы берутся из env(safe-area-inset-*), см. :root в app.css.${kb?'\n     Блок #kbd — место, которое занимает экранная клавиатура; в продукте его нет, режим .kb включается по факту уменьшения видимой области (функция viewport в app.js).':''} -->
<div id="stage"><div id="frame"${kb?' class="kbsim"':''} style="${fv}"><div id="app"${kb?' class="kb"':''} style="${av}">
${snapshot()}
</div>${kb?'<div id="kbd">Клавиатура</div>':''}</div></div>
</body>
</html>
`;
    OUT[id+'.html']=html;
    index.push({id,title,group,size:SIZES[v].label,file:`screens/${id}.html`,route:P().cur()});
  }
  SIZES.base.set();
  OUT['index.json']=JSON.stringify(index,null,1)+'\n';
  return index.length;
};
})();
