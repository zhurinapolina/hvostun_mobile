// Проверки прототипа в браузере без установки зависимостей: нужен Node 22+ и Google Chrome.
//   node tools/run_tests.mjs              — сценарий полного пути (390×844 и 360×615), клавиатура и матрица размеров
//   node tools/run_tests.mjs flow         — только сценарий (390×844 и 360×615) + клавиатура (Tab/Enter/фокус/кнопка)
//   node tools/run_tests.mjs matrix       — только матрица размеров
//   node tools/run_tests.mjs matrix 360x615 — один размер
import {launch, sleep} from './cdp.mjs';
import {readFileSync, readdirSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const what = process.argv[2] || 'all';
// телефоны в портрете от самых узких до самых крупных и горизонтальное положение
const SIZES = [[280, 653], [320, 568], [360, 615], [360, 640], [360, 800], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932], [667, 375], [844, 390], [932, 430]];
const tmpDir = mkdtempSync(join(tmpdir(), 'hvostun-'));
const c = await launch(tmpDir, 1500, 1100);
let bad = 0;
try {
await c.send('Emulation.setDeviceMetricsOverride', {width: 1500, height: 1100, deviceScaleFactor: 1, mobile: false});
await c.send('Page.navigate', {url: 'file://' + encodeURI(join(root, 'prototype/index.html'))});
await sleep(2500);
await c.ev('document.fonts.ready.then(()=>1)');

// Загружаем все 30 JSON-примеров из api/examples/*.json в window.__API_EXAMPLES для flow.js
const exDir = join(root, 'api/examples');
const examples = {};
for (const fn of readdirSync(exDir).filter(f => f.endsWith('.json')).sort()) {
  examples[fn] = JSON.parse(readFileSync(join(exDir, fn), 'utf8'));
}
await c.ev(`window.__API_EXAMPLES = ${JSON.stringify(examples)}; 1`);
for (const f of ['flow.js', 'matrix.js']) await c.ev(readFileSync(join(root, 'tests', f), 'utf8') + ';1');

const only = process.argv[3]; // необязательно: один размер, например 360x615
if (what !== 'matrix') {
  // 1. Полный сквозной сценарий в ОБА мобильных вьюпорта: 390×844 и тесный 360×615
  for (const [vw, vh] of [[390, 844], [360, 615]]) {
    await c.send('Emulation.setDeviceMetricsOverride', {width: vw, height: vh, deviceScaleFactor: 2, mobile: true});
    await c.ev('__p.device("m",false,false);new Promise(r=>setTimeout(()=>r(1),200))');
    const log = await c.ev('__flow()');
    const lines = log.split('\n'), fail = lines.filter(l => !l.startsWith('ok'));
    console.log(`Сценарий (${vw} × ${vh}): шагов ${lines.length}, не прошло ${fail.length}`);
    fail.forEach(l => console.log('  ' + l));
    bad += fail.length;
  }

  // 2. Самопроверка: сценарий должен падать с понятной ошибкой, а не проходить молча при отсутствии фикстур
  const neg = await c.ev('(async()=>{const bk=window.__API_EXAMPLES;window.__API_EXAMPLES=null;const r=await __flow();window.__API_EXAMPLES=bk;return r})()');
  const negOk = neg.startsWith('!! [шаг 0]');
  console.log(`Негативная самопроверка flow.js: ${negOk ? 'падает с явной ошибкой (' + neg.slice(0, 60) + '…)' : 'ОШИБКА: не упал ' + neg}`);
  if (!negOk) bad++;

  // 3. Проверка клавиатуры на 390×844 (510) и тесном 360×615 (330): поле + основная кнопка видны и не перекрыты, фокус сохранён, Tab и Enter работают
  for (const [w, h, k] of [[390, 844, 510], [360, 615, 330]]) {
    await c.send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: 2, mobile: true});
    await c.ev(`(async()=>{__p.device("m",false,false);__p.preset(1);await new Promise(r=>setTimeout(r,200));
      const inp=document.querySelector('#app #l1'), ch=document.querySelector('#app #c1');
      inp.value=window.__API_EXAMPLES['me-states.json'].E_план_активен_1_в_работе_1_новая.email;
      inp.dispatchEvent(new Event('input',{bubbles:true}));
      ch.click(); inp.focus();})()`);
    await c.send('Emulation.setDeviceMetricsOverride', {width: w, height: k, deviceScaleFactor: 2, mobile: true});
    const r = await c.ev(`new Promise(r=>setTimeout(()=>{__p.viewport();
      const a=document.getElementById('app'), b=a.getBoundingClientRect();
      const inp=document.querySelector('#app #l1'), f=inp.getBoundingClientRect();
      const btn=document.querySelector('#app .b1'), br=btn?btn.getBoundingClientRect():null;
      const hit=br?document.elementFromPoint((br.left+br.right)/2,(br.top+br.bottom)/2):null;
      const btnHit=!!(hit&&(hit===btn||btn.contains(hit)));
      const focusKept=document.activeElement===inp;
      const noHScroll=document.documentElement.scrollWidth<=window.innerWidth+1;
      r({kb:a.classList.contains('kb'),w:Math.round(b.width),h:Math.round(b.height),
        fieldVis:f.width>100&&f.top>=b.top-1&&f.bottom<=b.bottom+1,
        btnVis:!!(br&&br.height>=44&&br.top>=b.top-1&&br.bottom<=b.bottom+1&&btnHit),
        focusKept,noHScroll,btnTop:br?Math.round(br.top):null,btnBot:br?Math.round(br.bottom):null,appBot:Math.round(b.bottom)})},300))`);
    // Реальный Tab + Enter через CDP Input.dispatchKeyEvent
    await c.send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9});
    await c.send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9});
    await sleep(60);
    const tabMoved = await c.ev(`document.activeElement && document.activeElement.id !== 'l1'`);
    await c.ev(`document.querySelector('#app #l1').focus()`);
    await c.send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
    await c.send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
    await sleep(800);
    const enterSubmits = await c.ev(`__p.cur() === 's2c'`);

    // Также проверяем чат (S10) с открытой клавиатурой + Enter
    await c.send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: 2, mobile: true});
    await c.ev(`(async()=>{__p.preset(__p.JUMP.findIndex(j=>j[1]==='chat'));await new Promise(r=>setTimeout(r,200));const ta=document.querySelector('#app .ta');ta.value='Тест клавиатуры';ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus()})()`);
    await c.send('Emulation.setDeviceMetricsOverride', {width: w, height: k, deviceScaleFactor: 2, mobile: true});
    const rc = await c.ev(`new Promise(r=>setTimeout(()=>{__p.viewport();
      const a=document.getElementById('app'), b=a.getBoundingClientRect();
      const ta=document.querySelector('#app .ta'), tr=ta.getBoundingClientRect();
      const sn=document.querySelector('#app .sn'), sr=sn.getBoundingClientRect();
      const hit=document.elementFromPoint((sr.left+sr.right)/2,(sr.top+sr.bottom)/2);
      r({focusKept:document.activeElement===ta, taVis:tr.top>=b.top-1&&tr.bottom<=b.bottom+1, snVis:sr.top>=b.top-1&&sr.bottom<=b.bottom+1&&!!(hit&&(hit===sn||sn.contains(hit)))})},300))`);
    await c.send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
    await c.send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
    await sleep(200);
    const chatEnter = await c.ev(`document.querySelector('#app .ms').textContent.includes('Тест клавиатуры')`);

    const ok = r.kb && r.w === w && r.h === k && r.fieldVis && r.btnVis && r.focusKept && r.noHScroll && tabMoved && enterSubmits && rc.focusKept && rc.taVis && rc.snVis && chatEnter;
    console.log(`Клавиатура на ${w} × ${h} (h=${k}): ${ok ? 'поле+кнопка видны, фокус сохранён, Tab/Enter и чат ОК' : 'ОШИБКА ' + JSON.stringify({r, tabMoved, enterSubmits, rc, chatEnter})}`);
    if (!ok) bad++;
    await c.send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: 2, mobile: true});
    await c.ev('new Promise(r=>setTimeout(()=>{__p.viewport();r(1)},200))');
  }
  const zoom = await c.ev(`document.querySelector('meta[name=viewport]').content`);
  if (!/user-scalable=no/.test(zoom) || !/maximum-scale=1/.test(zoom)) { console.log('  !! масштабирование страницы не выключено'); bad++ }
  await c.send('Emulation.setDeviceMetricsOverride', {width: 1500, height: 1100, deviceScaleFactor: 1, mobile: false});
  await c.ev('__p.device("m",false,true);new Promise(r=>setTimeout(()=>r(1),200))');
}
if (what !== 'flow') {
  const totalStates = await c.ev('__states.length');
  for (const [opt, title] of [[{}, 'обычный шрифт'], [{kb: true}, 'с клавиатурой'], [{font: 1.3}, 'шрифт × 1,3']]) {
    for (const s of SIZES.filter(x => !only || x.join('x') === only)) {
      await c.send('Emulation.setDeviceMetricsOverride', {width: s[0], height: s[1], deviceScaleFactor: 2, mobile: true});
      await c.ev('__p.device("m",false,false);new Promise(r=>setTimeout(()=>r(1),300))');
      const res = await c.ev(`__matrix(${JSON.stringify({...opt, sizes: [s]})})`);
      const keys = Object.keys(res);
      const passed = totalStates - keys.length;
      console.log(`${s[0]} × ${s[1]}, ${title}: ${passed}/${totalStates} ок${keys.length ? ' (замечаний ' + keys.length + ')' : ' — чисто'}`);
      keys.forEach(k => console.log('  ' + k + ': ' + res[k].join('; ')));
      bad += keys.length;
    }
  }
}
} finally {
  c.close();
  rmSync(tmpDir, {recursive: true, force: true});
}
process.exit(bad ? 1 : 0);
