/* Сквозной сценарий полного пути (Пилот v2 · ДС v3):
   Данные и ожидания берутся из api/examples/*.json (переданы через window.__API_EXAMPLES из tools/run_tests.mjs).
   Проверяет каждый шаг, отсутствие горизонтального скролла (особенно в 360×615) и явное падение при расхождении. */
window.__flow=async function(){
  const wait=ms=>new Promise(r=>setTimeout(r,ms)), P=window.__p, log=[];
  const EX=window.__API_EXAMPLES;
  if(!EX||!EX['profile.json']||!EX['recommendation-new.json']||!EX['knowledge-articles.json']||!EX['dynamics-latest.json']||!EX['portrait-ready.json']||!EX['me-states.json']||!EX['ux-lite-request.json']||!EX['ux-lite-response.json']||!EX['event-tariff-selected.json']||!EX['recheck-intake-request.json']||!EX['plan-open-top10.json']){
    return '!! [шаг 0] Не загружены фикстуры window.__API_EXAMPLES из api/examples/*.json';
  }
  const PROF=EX['profile.json'];
  const ME_EX=EX['me-states.json'].E_план_активен_1_в_работе_1_новая;
  const ME_TOP10=EX['me-states.json'].E_open_top10_план_активен;
  const ME_UX=EX['me-states.json'].F_повторный_замер_пройден_ожидает_ux_lite;
  const KB_EX=EX['knowledge-articles.json'].articles;
  const REC1=EX['recommendation-new.json'];
  const REC2=EX['recommendation-not-fit.json'];
  const PLAN_NEW=EX['plan-new.json'];
  const PLAN_TOP10=EX['plan-open-top10.json'];
  const PORT_EX=EX['portrait-ready.json'];
  const DYN_EX=EX['dynamics-latest.json'];
  const RV_EX=EX['recheck-intake-request.json'];
  const UX_REQ=EX['ux-lite-request.json'];
  const UX_RES=EX['ux-lite-response.json'];
  const TARIFF_EX=EX['event-tariff-selected.json'];

  const AGE_UI={under_6m:'до 6 месяцев','6_12m':'6–12 месяцев','1_3y':'1–3 года','3_7y':'3–7 лет',over_7y:'старше 7 лет',unknown:'не знаю точно'};
  const SEX_UI={male:'мальчик',female:'девочка'};
  const ORIGIN_UI={shelter:'из приюта',foster:'с передержки',street:'с улицы',previous_owner:'от прежних хозяев',breeder:'от заводчика',other:'другое'};
  const FIRST_UI={yes:'да',had_before:'нет, раньше были собаки',have_other_dogs:'нет, сейчас в доме есть и другие собаки'};
  const BREED_UI={mixed:'метис',purebred:'породистая'};

  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const txt=t=>$$('#app a,#app button').find(e=>e.textContent.trim().includes(t)&&e.offsetParent);
  let step=0;
  const ok=(c,m)=>{
    step++;
    const hScroll=document.documentElement.scrollWidth>window.innerWidth+1;
    if(!c)log.push(`!! [шаг ${step}] ${m} (route=${P.cur()})`);
    else if(hScroll)log.push(`!! [шаг ${step}] горизонтальный скролл (${document.documentElement.scrollWidth} > ${window.innerWidth}) на ${m}`);
    else log.push(`ok [${step}] ${m}`);
  };
  const click=async(t,ms=60)=>{
    const e=typeof t==='string'?txt(t):t;
    if(!e){step++;log.push(`!! [шаг ${step}] нет кнопки «${t}» (route=${P.cur()})`);return false}
    e.click(); await wait(ms); return true;
  };
  const setv=(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
  const nav=()=>$$('#app .nv a').map(a=>a.textContent.trim()[0]+(a.classList.contains('on')?'*':a.classList.contains('off')?'-':'')).join(' ');
  const all=()=>$('#app').textContent;
  const noFuture=m=>ok(!/шаг \d+ из \d+/i.test(all())&&!/рекомендация \d+ из \d+/i.test(all()),m+': нет номера шага и общего числа шагов');
  const result=async(sel,cm)=>{
    await click($('#app [data-a=result]')||$('#app [data-a=nofit]'),380);
    const c=$(`#app .r-rc[data-s=${sel}]`); if(!c||c.classList.contains('dis'))return false;
    c.click(); await wait(30);
    if(cm)setv($('#app #rs-cm'),cm);
    await click($('#app [data-a=save]'),900);
    return true;
  };
  try{
    // 1. Приветствие -> OTP почта (email из me-states.json) -> OTP код -> ошибка E2 -> 3 экрана поддержки -> Главная
    P.preset(0); await wait(40);
    await click('Войти');
    ok(P.cur()==='s2'&&!!$('#app .hd [aria-label="Назад"]')&&$('#app .b0').disabled,'S2a: есть возврат «Назад» и неактивная кнопка до ввода');
    setv($('#app #l1'),ME_EX.email);
    $('#app #c1').click(); await wait(30);
    ok(!$('#app .b1').disabled,`S2a: почта (${ME_EX.email}) и согласие заполнены — «Получить код» активна`);
    await click('Получить код',800);
    ok(P.cur()==='s2c'&&all().includes(ME_EX.email),'S2b: экран ввода 6-значного кода из письма');
    const boxes=$$('#app .r-otp-c');
    '000000'.split('').forEach((d,i)=>setv(boxes[i],d));
    await wait(250);
    ok(/Код не подошёл/.test(all())&&boxes[0].classList.contains('er'),'S2b: неверный код 000000 показывает ошибку E2 и выделяет ячейки');
    '482910'.split('').forEach((d,i)=>setv(boxes[i],d));
    await wait(900);
    ok(P.cur()==='onb:1'&&/У собаки есть дом/i.test(all()),'после первой регистрации открывается экран поддержки 1/3');
    await click('Далее');
    ok(P.cur()==='onb:2'&&/Тревожиться — нормально/i.test(all()),'экран поддержки 2/3');
    await click('Далее');
    ok(P.cur()==='onb:3'&&/Маленькими шагами/i.test(all())&&/фокусироваться на одном шаге/.test(all())&&/Полезное/.test(all()),'экран поддержки 3/3 содержит обновлённый текст про 1 шаг + длинный слот и «Полезное»');
    await click('Начать');
    ok(P.cur()==='s3'&&/Привет/.test(all())&&$$('#app .nv a').length===5,'кнопка «Начать» ведёт на Главную A с 5 вкладками ['+nav()+']');

    // 2. Раздел «Полезное» — проверка числа и заголовка статьи из api/examples/knowledge-articles.json
    await click('Полезное');
    ok(P.cur()==='kb'&&$$('#app .r-artc').length===KB_EX.length&&all().includes(KB_EX[0].title),`«Полезное» открыто сразу после входа, ровно ${KB_EX.length} статьи из knowledge-articles.json`);
    await click(KB_EX[0].title);
    ok(P.cur()==='kba'&&!/Заполнить профиль/.test(all()),'статья «Полезного» чистая, без лишних кнопок');
    await click($('#app .hd [aria-label="Назад"]'));
    ok(P.cur()==='kb','возврат «Назад» из статьи в «Полезное»');
    await click($$('#app .nv a')[0]);
    await click('Заполнить профиль');
    ok(P.cur()==='s4','переход с Главной к форме профиля S4');

    // 3. Заполнение профиля значениями из api/examples/profile.json
    ok($('#app form .b1.w').disabled&&!$('#app form .et'),'профиль: «Готово» неактивна на пустой форме');
    setv($('#app #f-name'),PROF.name);
    const pick=async v=>{const l=$$('#app form label').find(e=>e.textContent.trim()===v);if(!l){step++;log.push(`!! [шаг ${step}] нет чипа «${v}»`)}else{l.click();await wait(15)}};
    await pick(AGE_UI[PROF.age]); await pick(SEX_UI[PROF.sex]);
    $('#app #f-date').click(); await wait(40); $('#app .dp-n').click(); await wait(30); $$('#app .dp-d:not([disabled])')[4].click(); await wait(30);
    await pick(ORIGIN_UI[PROF.origin]); await pick(FIRST_UI[PROF.first_dog]);
    ok(!$('#app form .b1.w').disabled,'профиль: все 6 полей из profile.json заполнены — «Готово» активна');
    await click('Готово',1100);
    ok(P.cur()==='s3'&&/Получить план/.test(all())&&new RegExp(PROF.name,'i').test($('#app .r-day').textContent),`главная B с кличкой ${PROF.name} и открытыми вкладками [`+nav()+']');

    // 4. Первичная анкета C-BARQ (Введение с данными из profile.json + 42 вопроса)
    await click('Получить план'); await click('Заполнить анкету');
    setv($('#app form input.in'),'3');
    for(const fs of $$('#app form fieldset')){fs.querySelector('label.cx').click();await wait(10)}
    await click($$('#app form label.cx').find(l=>l.textContent.trim()===BREED_UI[PROF.breed]),20);
    const kg=$$('#app .fl').find(f=>/вес/i.test(f.textContent)).querySelector('input'), cm=$$('#app .fl').find(f=>/рост/i.test(f.textContent)).querySelector('input');
    setv(kg,String(PROF.weight_kg)); setv(cm,String(PROF.height_cm));
    await click('Далее');
    ok(P.cur()==='aq:pb:1'&&/Бытовые детали/.test(all())&&!!$('#app .ft .b2'),'перебивка 1 содержит поддерживающий текст и кнопку «Назад»');
    const PICK=310, fw=()=>$('#app .ft .fw'), back=()=>$('#app .ft .b2:not(.fw)');
    let g=0, n=0, backChecked=false;
    while(!/^s8|^s3/.test(P.cur())&&g++<200){
      const c=P.cur();
      if(c==='aq:q:7'&&!backChecked){
        backChecked=true;
        for(let k=0;k<2;k++)await click(back(),20);
        ok(P.cur()==='aq:q:5'&&!fw().hidden&&P.st.pos==='aq:q:7','возврат назад сохраняет дальнюю позицию');
        await click(fw(),20); await click(fw(),20); continue;
      }
      if(c.startsWith('aq:q:')){n++;$$('#app .op')[3].click();await wait(PICK);continue}
      await click($('#app .ft .b1'),15);
    }
    ok(n===42&&P.cur()==='s8','42 вопроса C-BARQ → сборка портрета');
    await wait(1900); ok(/готов/i.test(all()),'портрет готов');

    // Проверка 4 рубрик портрета в S4b против portrait-ready.json
    await click('Перейти к плану');
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===PLAN_NEW.active.length&&!$('#app .r-cur .r-cat'),`план: сразу ${PLAN_NEW.active.length} активные карточки как в plan-new.json (без чипа категории)`); noFuture('план');

    // 5. 6-блочная карточка S12 (проверка по recommendation-new.json)
    await click($$('#app .r-cur button,#app .r-cur a')[0]);
    ok(P.cur()==='rec'&&all().includes(REC1.title)&&/Почему важно/.test(all())&&/Описание/.test(all())&&/Чек-лист/.test(all())&&/Критерии выполнения/.test(all())&&(REC1.timeline===null?!(/Ориентиры по срокам/.test(all())):true)&&all().includes(`Отмечено 0 из ${REC1.total}`),`S12 (${REC1.id}): заголовок, 6 блоков без timeline и плоский чек-лист 0 из ${REC1.total} по recommendation-new.json`);
    await click($('#app [data-a=nofit]'),300);
    ok(!!$('#app .r-bs'),'открыта шторка «Не подходит нам»');
    await click($('#app .r-x'),80);
    ok(!$('#app .r-bs'),'крестик .r-x корректно закрывает шторку');
    await click('Беру в работу');
    $$('#app label.r-it[data-k]')[0].click(); await wait(20);
    ok(all().includes(`Отмечено 1 из ${REC1.total}`),`отметка пункта чек-листа увеличивает счётчик 1 из ${REC1.total}`);

    // Переход в ИИ-чат из шапки S12 (с кнопкой «Назад» и предзаполнением)
    await click($('#app [data-a="ask-chat"]'),80);
    ok(P.cur()==='chat'&&!!$('#app .hd [aria-label="Назад"]')&&$('#app .ta').value.includes(REC1.title),'S12 → Чат: есть кнопка «Назад» и предзаполненный заголовок рекомендации');
    await click($('#app .hd [aria-label="Назад"]'),60);
    ok(P.cur()==='rec','возврат «Назад» из Чата обратно в S12');

    // ИИ-чат через нижнее меню (без кнопки «Назад»)
    P.go('chat',{tab:true}); await wait(40);
    ok(P.cur()==='chat'&&!$('#app .r-ch-q')&&!$('#app .hd [aria-label="Назад"]'),'ИИ-чат через вкладку: нет чипов-стартеров и лишней кнопки «Назад»');
    setv($('#app .ta'),'Собака скулит одна');
    await click($('#app .sn'),1100);
    ok($$('#app .ma .r-md ul li').length>=2&&$$('#app .r-ico').length===3,'ответ ассистента со списком шагов и кнопками оценки 44×44 px');

    // Единая плашка «План адаптации» на Главной (счётчики по me-states.json E)
    await click($$('#app .nv a')[0],60);
    ok(P.cur()==='s3'&&/План адаптации/.test(all())&&all().includes(`В работе: ${ME_EX.plan_active_counts.in_progress}`)&&all().includes(`Новые: ${ME_EX.plan_active_counts.new}`),'Главная E: единая плашка «План адаптации» совпадает с me-states.json');
    await click('Открыть план',60);
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    ok(await result('helped','Убрали лишнее'),'рекомендация 1 завершена «Помогла»');

    // 6. Рекомендация 2 (с опциональным блоком «Ориентиры по срокам» по recommendation-not-fit.json) и лимит not_fit_left
    await click('К плану',60);
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===2&&/Пройденные \(1\)/.test(all()),'после завершения r1 подтянулась следующая и «Пройденные (1)» свёрнуты');
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    ok(P.cur()==='rec'&&all().includes(REC2.title)&&(REC2.timeline?/Ориентиры по срокам/.test(all()):true),`S12 (${REC2.id}): заголовок и опциональный блок «Ориентиры по срокам» по recommendation-not-fit.json`);
    await click($('#app [data-a=nofit]'),380);
    ok(/В месяц можно отложить не более двух/.test(all()),'первый пропуск за месяц: подсказка о месячном лимите');
    await click($('#app [data-a=save]'),900); await click('Открыть',60);
    await click($('#app [data-a=nofit]'),380);
    ok(/вторая отложенная рекомендация за месяц/.test(all()),'второй пропуск за месяц');
    await click($('#app [data-a=save]'),900); await click('К плану',60);
    await click($('#app [data-a="toggle-passed"]'),60);
    ok(P.st.plan.used===PLAN_NEW.not_fit_left&&!!$('#app [data-pflt=notfit]'),`лимит ${PLAN_NEW.not_fit_left}/месяц исчерпан + раскрыт блок «Пройденные» с фильтром «Отложенные»`);
    // Проверка read-only чек-листа у завершённой рекомендации (helped -> .r-ro, aria-disabled="true")
    await click($$('#app .r-pd.helped')[0],60);
    const roCountBefore=$$('#app label.r-it.on').length;
    const roItem=$$('#app label.r-it')[1]||$$('#app label.r-it')[0];
    if(roItem)roItem.click();
    await wait(30);
    ok(P.cur()==='rec'&&!!$('#app .ph.r-ro')&&roItem?.querySelector('.r-bx')?.getAttribute('aria-disabled')==='true'&&$$('#app label.r-it.on').length===roCountBefore,'S12 (helped): чек-лист только для чтения (.r-ro, aria-disabled=true), отметки не меняются по тапу');
    await click($('#app .hd [aria-label="Назад"]'),60);

    // 7. Повторный замер -> S14 -> S5r -> S8u UX-Lite (Вариант А + возврат через Назад и карточка на Главной) -> S8d (0–4) -> pay (6 990 ₽) -> wip
    P.st.recheck='due'; P.go('s3',{back:true}); await wait(40);
    ok(/Прошёл месяц|Месяц вместе/i.test(all()),'главная через 30 дней приглашает пройти повторный замер');
    await click($('#app [data-a="go-recheck"]')||txt('Пройти повторный замер')||txt('Сравнить прогресс'),60);
    if(P.cur()==='s14'){
      ok(/Прошёл месяц/.test(all()),'S14 «Прошёл месяц» открыт со сводкой оценённых рекомендаций');
      await click('Пройти повторный замер',60);
    }
    ok(P.cur()==='s5r'&&/около 7 минут/.test(all()),'S5r: экран входа в повторный замер');
    await click('Начать замер',60);
    ok(P.cur()==='aq:rv'&&/Что изменилось/.test(all())&&$('#app .ft .b0')?.disabled&&!!$('#app fieldset[data-f="external_sources_bucket"] label.cx[data-v="2"]')&&!!$('#app fieldset[data-f="external_sources_bucket"] label.cx[data-v="3"]')&&!$('#app fieldset[data-f="started_recs_count"]')&&!$('#app fieldset[data-f="sustained_recs_count"]'),'aq:rv: сверка Д30 открыта, «Далее» неактивна до выбора 2 полей Д30 (ЛГ-2), раздельные чипы 2 и 3 присутствуют');
    const pickRv=async(f,v)=>{const l=$(`#app fieldset[data-f="${f}"] label.cx[data-v="${v}"]`);if(!l){step++;log.push(`!! [шаг ${step}] нет чипа vv_r ${f}=${v}`)}else{l.click();await wait(20)}};
    setv($('#app #rv-w'),String(RV_EX.weight_kg).replace('.',','));
    await pickRv('trainer',RV_EX.trainer);
    await pickRv('external_sources_bucket',RV_EX.external_sources_bucket);
    ok($('#app .ft .b0')?.disabled,'aq:rv: при выборе только external_sources_bucket кнопка «Далее» ещё неактивна');
    await pickRv('conflicting_advice',RV_EX.conflicting_advice);
    ok(!$('#app .ft .b1')?.disabled,`aq:rv: оба обязательных поля Д30 из recheck-intake-request.json (${RV_EX.external_sources_bucket}/${RV_EX.conflicting_advice}) выбраны — «Далее» активна`);
    await click('Далее',60);
    let g2=0;
    while(P.cur()!=='uxlite'&&P.cur()!=='s8d'&&P.cur()!=='s8c'&&g2++<200){
      if(P.cur().startsWith('aq:q:')){$$('#app .op')[1].click();await wait(PICK);continue}
      if(P.cur()==='aq:pb:8')ok(/Посмотреть итоги/i.test($('#app .ft .b1').textContent),'финал повторной анкеты ведёт к итогам месяца');
      await click($('#app .ft .b1'),15);
    }

    // 7a. UX-Lite (S8u, Вариант А): открывается ДО S8d/pay, есть «Назад», нет подзаголовка, «Отправить» неактивна
    const uxViewed=P.st.events.find(e=>e.name==='ux_lite_viewed'&&e.payload?.entry_point==='post_recheck');
    ok(P.cur()==='uxlite'&&!!$('#app .hd [aria-label="Назад"]')&&/Как вам месяц с\s+«Хвостуном»\?/.test(all())&&!/Два коротких утверждения/.test(all())&&$('#app [data-a="ux-send"]').disabled&&!!uxViewed,'S8u UX-Lite: открыт после pb:8 (Вариант А), есть «Назад», нет подзаголовка, «Отправить» неактивна, событие ux_lite_viewed записано');

    // 7b. Назад с UX-Lite -> S8d (статус остаётся pending), на Главной S3 появляется карточка «Оцените «Хвостун»»
    await click($('#app .hd [aria-label="Назад"]'),60);
    const dRows=$$('#app .r-dscore').length;
    const dDirs=$$('#app .r-ds-dir').map(e=>e.textContent.trim());
    const hasRealDomain=$$('#app .r-ds-nm').some(e=>/Спокойствие, когда остаётся|Возбудимость|Реакция на|Контакт и обучаемость|Отношение к|Беспокойство|Агрессия|Энергичность|Привязанность/.test(e.textContent));
    ok(P.cur()==='s8d'&&P.st.uxLiteStatus===ME_UX.ux_lite_status&&$('#app .ph').classList.contains('g')&&/Итоги месяца/.test(all())&&dRows>=1&&dRows<=DYN_EX.changes.length&&/\/ 4/.test(all())&&P.st.plan.used===0&&hasRealDomain&&dDirs.length===dRows&&dDirs.every(d=>d==='Стало спокойнее'),`S8d после «Назад»: синий экран «Итоги месяца» (<= ${DYN_EX.changes.length} доменов, ${dRows}), настоящие домены C-BARQ с подписью «Стало спокойнее», ux_lite_status=${ME_UX.ux_lite_status}, лимит сброшен в 0`);

    // 7c. Проверяем карточку «Оцените «Хвостун»» на Главной и отправку оценок из api/examples/ux-lite-request.json
    P.go('s3',{back:true}); await wait(40);
    const uxCard=$('#app [data-a="open-uxlite"]');
    ok(!!uxCard&&uxCard.textContent.trim()==='Оцените «Хвостун»','Главная F: при ux_lite_status=pending показана карточка строго «Оцените «Хвостун»» без скобок и подписи');
    await click(uxCard,60);
    ok(P.cur()==='uxlite'&&P.st.uxLiteEntry==='home_card','переход с карточки Главной открывает S8u UX-Lite (entry_point=home_card)');
    await click($(`#app [data-uxq="q1"][data-uxv="${UX_REQ.q1_usefulness}"]`),40);
    ok($('#app [data-a="ux-send"]').disabled&&all().includes(`${UX_REQ.q1_usefulness} — Скорее согласен(а)`),`UX-Lite: выбран только Q1=${UX_REQ.q1_usefulness} — «Отправить» ещё неактивна`);
    await click($(`#app [data-uxq="q2"][data-uxv="${UX_REQ.q2_ease}"]`),40);
    ok(!$('#app [data-a="ux-send"]').disabled&&$('#app [data-a="ux-send"]').classList.contains('b1'),`UX-Lite: выбраны Q1=${UX_REQ.q1_usefulness} и Q2=${UX_REQ.q2_ease} — «Отправить» активна`);
    await click($('#app [data-a="ux-send"]'),650);
    const uxSub=P.st.events.find(e=>e.name==='ux_lite_submitted');
    ok(P.cur()==='s3'&&P.st.uxLiteStatus===UX_RES.ux_lite_status&&!$('#app [data-a="open-uxlite"]')&&uxSub?.payload?.score_total===UX_RES.score_total&&uxSub?.payload?.score_usefulness===UX_RES.score_usefulness&&uxSub?.payload?.score_ease===UX_RES.score_ease,`UX-Lite отправлен: статус ${UX_RES.ux_lite_status}, score_total=${UX_RES.score_total} по ux-lite-response.json, карточка скрыта`);

    // 7d. Продление (pay -> wip): проверка 6 990 ₽ (без устаревшей цены) и события tariff_selected из event-tariff-selected.json
    await click($$('#app .nv a')[1],60);
    await click($('#app [data-r="s8d"]'),60);
    await click('Продолжить поддержку',60);
    ok(P.cur()==='pay'&&$$('#app .r-tariff').length===3&&all().includes('6 990 ₽')&&!all().includes('7 '+'990'),'pay: 3 равнозначных тарифа, 90 дней стоит 6 990 ₽');
    await click($$('#app .r-tariff')[2],60);
    const tEv=P.st.events.find(e=>e.name===TARIFF_EX.name);
    ok(P.cur()==='wip'&&/Сервис в разработке/.test(all())&&tEv?.payload?.period_days===TARIFF_EX.payload.period_days&&tEv?.payload?.price_rub===TARIFF_EX.payload.price_rub,`wip: заглушка открыта и событие tariff_selected (${TARIFF_EX.payload.period_days} дн. / ${TARIFF_EX.payload.price_rub} ₽) совпадает с event-tariff-selected.json`);
    await click('Вернуться к плану',60);
    ok(P.cur()==='pl','возврат из wip к активному плану («Вернуться к плану»)');
    // Проверяем адаптивную кнопку wip при завершённом плане
    P.st.plan.done=true; P.go('wip',{back:true}); await wait(40);
    ok(all().includes('Вернуться к пройденному плану'),'wip при завершённом плане показывает «Вернуться к пройденному плану»');
    P.st.plan.done=false;

    // 8. A/B-ветка open_top10 (ЛГ-1) и снимок verified_completed по api/examples/plan-open-top10.json
    P.preset(P.JUMP.findIndex(j=>j[0]==='E План Top-10')); await wait(40);
    ok(P.cur()==='s3'&&P.st.plan.variant===PLAN_TOP10.plan_layout_variant&&all().includes(`В работе: ${ME_TOP10.plan_active_counts.in_progress}`)&&all().includes(`Новые: ${ME_TOP10.plan_active_counts.new}`),'Главная E (open_top10): счётчики активных карточек совпадают с me-states.json');
    await click('Открыть план',60);
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===PLAN_TOP10.active.length&&$$('#app .r-rank').length===0,`S9 (open_top10): 10 активных карточек по порядку приоритета без нумерации (.r-rank=0) по plan-open-top10.json`);
    // r1: checked/total из plan-open-top10.json (3/6 = 50%) -> helped -> verified_completed=true, без модального подтверждения и без автоподкачки (9 активных)
    const exp1=PLAN_TOP10.active[0], exp1Pct=+(exp1.checked*100/exp1.total).toFixed(2);
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    ok(await result('helped','Сработало на 50% чек-листа'),`open_top10: r1 завершена «Помогла» при ${exp1.checked}/${exp1.total} чек-листа`);
    const s1=P.st.plan.recs[0].snap;
    ok(P.cur()==='pl'&&!$('#app .r-bs')&&$$('#app .r-cur').length===9&&/Пройденные \(1\)/.test(all())&&s1?.checklist_checked_count===exp1.checked&&s1?.checklist_total_count===exp1.total&&s1?.checklist_progress_pct===exp1Pct&&s1?.verified_completed===true,`open_top10: возврат в план без автоподкачки (9 активных), снимок r1 verified_completed=true (${exp1Pct}%)`);
    // r2: checked/total из plan-open-top10.json (1/5 = 20%, fast-skip) -> helped -> verified_completed=false (8 активных)
    const exp2=PLAN_TOP10.active[1], exp2Pct=+(exp2.checked*100/exp2.total).toFixed(2);
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    ok(await result('helped','Пропустили пункты'),`open_top10: r2 завершена «Помогла» при ${exp2.checked}/${exp2.total} чек-листа (fast-skip)`);
    const s2=P.st.plan.recs[1].snap;
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===8&&s2?.checklist_checked_count===exp2.checked&&s2?.checklist_total_count===exp2.total&&s2?.checklist_progress_pct===exp2Pct&&s2?.verified_completed===false,`open_top10: fast-skip r2 (${exp2Pct}%) даёт verified_completed=false, осталось 8 активных`);
    // r3: взять в работу, отметить 100% чек-листа -> not_fit -> verified_completed=false (not_fit всегда false)
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    await click('Беру в работу',40);
    for(const it of $$('#app label.r-it[data-k]:not(.on)')){it.click();await wait(10)}
    ok(await result('notfit','Не подошло даже после всех шагов'),'open_top10: r3 завершена «Не подошла» при 100% чек-листа');
    const s3=P.st.plan.recs[2].snap;
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===7&&s3?.checklist_progress_pct===100&&s3?.verified_completed===false,'open_top10: not_fit при 100% даёт verified_completed=false, осталось 7 активных');
    // r4: второй пропуск (лимит 2/мес исчерпан) -> на S9 плашка лимита .r-hint выводится строго 1 раз над списком (не в каждой из 6 новых карточек)
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    ok(await result('notfit','Вторая отложенная'),'open_top10: r4 отложена — лимит 2/мес исчерпан');
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===6&&$$('#app .r-hint').length===1,'open_top10 при лимите 2/мес: плашка лимита .r-hint показывается ровно 1 раз над списком, не дублируется в 6 карточках');
    // Завершаем оставшиеся r5..r9 программно и r10 через UI -> при active=[] и непустом pending (r11..r12) открывается 2-я порция (2 карточки)
    for(let idx=4;idx<=8;idx++)P.st.plan.recs[idx].s='helped';
    P.go('pl',{back:true,keep:true}); await wait(40);
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    await click('Беру в работу',40);
    ok(await result('helped','Последняя в первой десятке'),'open_top10: завершена последняя карточка первой десятки (r10)');
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===2&&$$('#app .r-rank').length===0,'open_top10: после исчерпания первой десятки открылась следующая порция из pending (2 карточки без нумерации)');
    // Проверяем retry поверх заполненных слотов: возвращаем r3 -> она становится первой в active[] без сокрытия r11..r12 (итого 3 активных), и на Главной счётчик совпадает с Планом
    await click($('#app [data-a="toggle-passed"]'),40);
    await click($$('#app .r-pd.notfit')[0],60);
    await click('Попробовать ещё раз',60);
    // У возвращённой карточки (returned=true) на S13 скрыта «Не подошла», а на S12 есть «Отложить снова»
    await click($('#app [data-a=result]'),360);
    ok(!!$('#app .r-bs')&&!$('#app .r-rc[data-s=notfit]')&&!!$('#app .r-rc[data-s=helped]'),'S13 (возвращённая): карточка «Не подошла» скрыта');
    await click($('#app .r-x'),80);
    ok(!!$('#app [data-a=again]'),'S12 (возвращённая): доступна ссылка «Отложить снова»');
    await click($('#app .hd [aria-label="Назад"]'),60);
    ok(P.cur()==='pl'&&$$('#app .r-cur').length===3,'open_top10 retry: возвращённая карточка добавилась первой, основные карточки не скрыты (3 активных)');
    await click($$('#app .nv a')[0],60);
    ok(P.cur()==='s3'&&all().includes('В работе: 1')&&all().includes('Новые: 2'),'Главная E после retry в open_top10: счётчики (1 в работе · 2 новые) совпадают с экраном Плана');
    // Проверяем «Отложить снова» на возвращённой карточке: не тратит месячный лимит (used остаётся 2)
    await click('Открыть план',60);
    await click($$('#app .r-cur button,#app .r-cur a')[0],60);
    const usedBeforeAgain=P.st.plan.used;
    await click($('#app [data-a=again]'),60);
    ok(P.cur()==='pl'&&P.st.plan.used===usedBeforeAgain&&P.st.plan.recs[2].s==='notfit','«Отложить снова» возвращает карточку в отложенные без расхода месячного лимита');

    // 8b. Крайние случаи: мужской род («Барсик»), S8d (полярность + «Требует внимания»), S8c, UX-Lite skip
    P.st.draft={...P.st.draft,name:'Барсик',sex:'мальчик'};
    P.st.recheck='due'; P.go('s3',{back:true}); await wait(40);
    ok(/изменился Барсик/.test(all()),'мужской род на Главной: «как изменился Барсик»');
    P.st.recheck='done';
    P.st.recheckRows=[
      ['Спокойствие, когда остаётся одна','0,6','1,9','improved','Спокойствие, когда остаётся один'],
      ['Возбудимость','2,0','3,1','attention']
    ];
    P.go('s8d',{back:true}); await wait(40);
    ok(all().includes('Спокойствие, когда остаётся один')&&all().includes('0,6')&&all().includes('1,9')&&all().includes('Стало спокойнее')&&all().includes('Требует внимания')&&/дополнительная поддержка/.test(all()),'S8d (мужской род + смешанные изменения): инверсия позитивного домена (0,6 → 1,9), метки «Стало спокойнее» и «Требует внимания»');
    P.go('pay',{back:true}); await wait(40);
    ok(all().includes('для Барсика'),'pay: родительный падеж мужского рода «для Барсика»');
    P.go('s8c',{back:true}); await wait(40);
    ok(/Нет сильных изменений/.test(all()),'S8c: экран «Нет сильных изменений» отображается корректно');
    P.st.uxLiteStatus='pending'; P.st.uxLite={q1:null,q2:null}; P.st.uxLiteEntry='post_recheck';
    P.go('uxlite',{back:true}); await wait(40);
    await click($('#app [data-a="ux-skip"]'),80);
    const uxSkipEv=P.st.events.find(e=>e.name==='ux_lite_skipped');
    ok(P.st.uxLiteStatus==='skipped'&&!!uxSkipEv,'UX-Lite: «Пропустить» ставит статус skipped и пишет событие ux_lite_skipped');

    // 9. Вкладка Профиль: сверка 4 рубрик портрета с portrait-ready.json + шторка подтверждения выхода и очистка localStorage
    P.st.draft={...P.st.draft,name:PROF.name,sex:'девочка'};
    P.go('s4b',{tab:true}); await wait(60);
    const has4Rubrics=PORT_EX.blocks.every(b=>all().includes(b.title));
    ok(P.cur()==='s4b'&&has4Rubrics,`S4b: все ${PORT_EX.blocks.length} рубрики портрета совпадают с portrait-ready.json`);
    await click($('#app [data-a="logout"]'),80);
    ok(!!$('#app .r-bs')&&/Выйти из аккаунта\?/.test(all()),'S4b: нажатие «Выйти» открывает шторку подтверждения');
    await click($('#app [data-a="confirm-logout"]'),80);
    ok(P.cur()==='s2'&&!P.st.loggedIn&&P.st.profile==='none'&&!P.st.draft.name&&localStorage.getItem('hvostun_pilot_v2_state')===null,'подтверждение выхода очищает состояние и localStorage и возвращает на S2a');
  }catch(e){step++;log.push(`!! [шаг ${step}] EXC ${e.stack.split('\n').slice(0,3).join(' ')}`)}
  return log.join('\n');
};
