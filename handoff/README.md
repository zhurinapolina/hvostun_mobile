# Набор для переноса интерфейса в рабочий код

Здесь всё, чтобы перенести мобильный интерфейс 1:1. Правила переноса — в [`../AGENTS.md`](../AGENTS.md).

## Что где

| Что | Где | Зачем |
|---|---|---|
| Эталоны экранов | `handoff/screens/*.html` | Каждый экран и каждое его состояние — отдельная страница: точная разметка, классы, тексты и стили, как в прототипе. Откройте в браузере — так должно выглядеть в продукте |
| Список эталонов | `handoff/screens/index.json` | id, название, раздел, файл и маршрут в прототипе — для автоматической обработки |
| Логика | `prototype/src/app.js` | Эталонная реализация поведения на чистом JS: переходы, состояния, проверки полей, анкета, портрет, план, рекомендации, результат, чат. Места, которые заменяет сервер, помечены «СЕРВЕР:» |
| Адаптив | `prototype/src/app.css` | Общие правила для всех экранов: размеры телефонов, клавиатура, безопасные зоны, прокрутка |
| Тексты анкеты | `prototype/src/cbarq-questions.json` | Разделы, описания, шкалы, 42 вопроса, свободные ответы |
| Данные и сервер | `docs/handoff.md`, `docs/backend-system-analysis.md` | Статусы пользователя, утверждённая таблица «Фронт vs Бэк», поля и проверки (вкл. 2 обязательных поля Д30 для `ЛГ-2` на `vv_r`), правила `focused_2` и `open_top10`, схема БД, `variant_at`, `verified_completed` и аналитика |
| Запросы к серверу | `api/openapi.yaml`, `api/examples/*.json` | Зафиксированный контракт API v2.3.0 и 30 проверенных примеров JSON-ответов и запросов |
| Примеры данных | `prototype/src/recommendations.json`, `portrait.json`, `knowledge.json`, `domains.json` | 6-блочные рекомендации, 4-блочный портрет, 3 статьи «Полезного», 15 доменов и 8 категорий (`category_color`, `cat-*.svg`) — в продукте приходят с бэкенда |
| Токены и компоненты | `design-system/hvostun-design-system.md` | Цвета, шрифты, отступы, тени; раздел 12 — CSS токенов |
| Прототип целиком | `prototype/index.html` | Пройти весь путь руками и сравнить поведение |

## Как устроен эталон

Внутри каждого файла три блока стилей и разметка экрана:

1. «база страницы» — сброс отступов;
2. «общие правила адаптива» — копия `prototype/src/app.css`, одинаковая во всех эталонах (подключить в продукте один раз глобально; `#panel`, `#frame`, `#kbd` — оболочка прототипа для компьютера, в продукте не нужны);
3. «стили этого экрана» — только правила доски этого экрана, без слияния с другими экранами;
4. разметка экрана внутри `<div id="app">` — корневой блок `.ph`.

Основной эталон — 390 × 844. Для ключевых экранов есть эталоны на маленьком телефоне (`--320x568`), горизонтально (`--667x375`) и с открытой клавиатурой (`--kb`, серый блок внизу — место клавиатуры). Рамка телефона и `--sat`/`--sab` на `#app` — имитация устройства для снимка, в продукте отступы берутся из `env(safe-area-inset-*)`. На телефоне эталон занимает весь экран.

Прокрутка внутри экранов настоящая: длинные формы и тексты можно прокрутить. Ползунок `.sb` в эталоне застыл в начальном положении; в продукте он двигается при прокрутке (функция `sbar` в `app.js`).

## Карта эталонов

### Вход и онбординг

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s1-welcome.html`](screens/s1-welcome.html) | S1 · Приветствие | `s1` |
| [`s2-login.html`](screens/s2-login.html) | S2a · Вход и регистрация по эл. почте (OTP) | `s2` |
| [`s2-login-loading.html`](screens/s2-login-loading.html) | S2a · Отправка кода на почту | `s2` |
| [`s2-otp-code.html`](screens/s2-otp-code.html) | S2b · Ввод 6-значного кода из письма | `s2c` |
| [`s2-login-error.html`](screens/s2-login-error.html) | S2b · Ошибка кода (E2) | `s2c` |
| [`s2-rate-limit.html`](screens/s2-rate-limit.html) | S2a · Слишком много попыток (E3) | `s2` |
| [`s2-session-expired.html`](screens/s2-session-expired.html) | S2a · Сессия закончилась (E5) | `s2` |
| [`s2-onb-1.html`](screens/s2-onb-1.html) | Поддержка 1/3 · У собаки теперь есть дом | `onb:1` |
| [`s2-onb-2.html`](screens/s2-onb-2.html) | Поддержка 2/3 · Уставать и сомневаться — нормально | `onb:2` |
| [`s2-onb-3.html`](screens/s2-onb-3.html) | Поддержка 3/3 · Пойдём маленькими шагами | `onb:3` |

### Ошибки

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`e6-unavailable.html`](screens/e6-unavailable.html) | E6 · Сервис временно недоступен | `e6` |

### Главная

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`home-a.html`](screens/home-a.html) | S3 · Главная A: первый вход («Полезное» уже доступно) | `s3` |
| [`home-a2.html`](screens/home-a2.html) | S3 · Главная A2: профиль заполнен частично | `s3` |
| [`home-b.html`](screens/home-b.html) | S3 · Главная B: профиль готов | `s3` |
| [`home-c.html`](screens/home-c.html) | S3 · Главная C: анкета в процессе | `s3` |
| [`home-d.html`](screens/home-d.html) | S3 · Главная D: анкета пройдена, портрет не собран | `s3` |
| [`home-d2-preparing.html`](screens/home-d2-preparing.html) | S3 · Главная D2: портрет готов, готовим план | `s3` |
| [`home-e-new.html`](screens/home-e-new.html) | S3 · Главная E: единая плашка плана (2 новые рекомендации) | `s3` |
| [`home-e.html`](screens/home-e.html) | S3 · Главная E: единая плашка плана (1 в работе · 1 новая) | `s3` |
| [`home-e-two-work.html`](screens/home-e-two-work.html) | S3 · Главная E: единая плашка плана (2 в работе) | `s3` |
| [`home-e-open-top10.html`](screens/home-e-open-top10.html) | S3 · Главная E: единая плашка плана A/B open_top10 (2 в работе · 8 новых) | `s3` |
| [`home-e-recheck.html`](screens/home-e-recheck.html) | S3 · Главная E-месяц: подошёл срок повторного замера | `s3` |
| [`home-f.html`](screens/home-f.html) | S3 · Главная F: месяц завершён | `s3` |
| [`home-f-uxlite.html`](screens/home-f-uxlite.html) | S3 · Главная F + карточка «Оцените «Хвостун»» (ux_lite_status = pending) | `s3` |

### Профиль

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s4-empty.html`](screens/s4-empty.html) | S4 · Профиль: пустая форма, «Готово» неактивна | `s4` |
| [`s4-partial.html`](screens/s4-partial.html) | S4 · Профиль: заполнена часть полей, «Готово» неактивна | `s4` |
| [`s4-date-future.html`](screens/s4-date-future.html) | S4 · Профиль: дата в будущем | `s4` |
| [`s4-calendar.html`](screens/s4-calendar.html) | S4 · Профиль: выбор даты | `s4` |
| [`s4-filled.html`](screens/s4-filled.html) | S4 · Профиль: заполнено | `s4` |
| [`s4-saving.html`](screens/s4-saving.html) | S4 · Профиль: сохранение | `s4` |
| [`s4b-profile.html`](screens/s4b-profile.html) | S4b · Профиль: форма заполнена, анкеты ещё нет (read-only в пилоте) | `s4b` |
| [`s4b-portrait.html`](screens/s4b-portrait.html) | S4b · Профиль после анкеты: параметры, 4 рубрики портрета и итоги месяцев | `s4b` |
| [`s4b-logout-sheet.html`](screens/s4b-logout-sheet.html) | S4b · Профиль: шторка подтверждения выхода | `s4b` |

### Анкета

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s5-survey-start.html`](screens/s5-survey-start.html) | S5 · Анкета: вход | `s5` |
| [`s7-intro-form.html`](screens/s7-intro-form.html) | S7 · Раздел 1 «Введение»: форма (собака из приюта) | `aq:vv` |
| [`s7-intro-form-not-shelter.html`](screens/s7-intro-form-not-shelter.html) | S7 · «Введение»: собака не из приюта — без вопроса о сроке в приюте | `aq:vv` |
| [`s7-intro-form-filled.html`](screens/s7-intro-form-filled.html) | S7 · «Введение»: заполнено, «Далее» активна | `aq:vv` |
| [`s7-break-1.html`](screens/s7-break-1.html) | S7 · Перебивка после раздела 1 | `aq:pb:1` |
| [`s7-break-2.html`](screens/s7-break-2.html) | S7 · Перебивка после раздела 2 | `aq:pb:2` |
| [`s7-break-3.html`](screens/s7-break-3.html) | S7 · Перебивка после раздела 3 | `aq:pb:3` |
| [`s7-break-4.html`](screens/s7-break-4.html) | S7 · Перебивка после раздела 4 | `aq:pb:4` |
| [`s7-break-5.html`](screens/s7-break-5.html) | S7 · Перебивка после раздела 5 | `aq:pb:5` |
| [`s7-break-6.html`](screens/s7-break-6.html) | S7 · Перебивка после раздела 6 | `aq:pb:6` |
| [`s7-break-7.html`](screens/s7-break-7.html) | S7 · Перебивка после раздела 7 | `aq:pb:7` |
| [`s7-break-8.html`](screens/s7-break-8.html) | S7 · Перебивка после раздела 8 | `aq:pb:8` |
| [`s7-section-2-intro.html`](screens/s7-section-2-intro.html) | S7 · Вступление раздела 2 | `aq:in:2` |
| [`s7-section-3-intro.html`](screens/s7-section-3-intro.html) | S7 · Вступление раздела 3 | `aq:in:3` |
| [`s7-section-4-intro.html`](screens/s7-section-4-intro.html) | S7 · Вступление раздела 4 | `aq:in:4` |
| [`s7-section-5-intro.html`](screens/s7-section-5-intro.html) | S7 · Вступление раздела 5 | `aq:in:5` |
| [`s7-section-6-intro.html`](screens/s7-section-6-intro.html) | S7 · Вступление раздела 6 | `aq:in:6` |
| [`s7-section-7-intro.html`](screens/s7-section-7-intro.html) | S7 · Вступление раздела 7 | `aq:in:7` |
| [`s7-section-8-intro.html`](screens/s7-section-8-intro.html) | S7 · Вступление раздела 8 | `aq:in:8` |
| [`s7-question.html`](screens/s7-question.html) | S7 · Вопрос: ответа ещё нет — внизу только «Назад», нажатие на вариант ведёт дальше | `aq:q:1` |
| [`s7-question-selected.html`](screens/s7-question-selected.html) | S7 · Вопрос, на который уже отвечали: ответ подсвечен, справа «Вперёд» | `aq:q:2` |
| [`s7-question-long-x.html`](screens/s7-question-long-x.html) | S7 · Длинный вопрос, выбрано «Не наблюдалось» | `aq:q:16` |
| [`s7-question-frequency.html`](screens/s7-question-frequency.html) | S7 · Вопрос со шкалой частоты | `aq:q:22` |
| [`s7-free-answer.html`](screens/s7-free-answer.html) | S7 · Свободный ответ в конце раздела | `aq:fr:2` |
| [`s7-free-answer-filled.html`](screens/s7-free-answer-filled.html) | S7 · Свободный ответ: заполнено | `aq:fr:3` |

### Портрет, итоги и продление

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s8-building.html`](screens/s8-building.html) | S8 · Портрет собирается | `s8` |
| [`s8-ready.html`](screens/s8-ready.html) | S8 · Портрет готов | `s8` |
| [`s8-error.html`](screens/s8-error.html) | S8 · Портрет не собрался | `s8` |
| [`s5-recheck-start.html`](screens/s5-recheck-start.html) | S5r · Повторный замер через месяц: вход и мотивация | `s5r` |
| [`s7-recheck-intake.html`](screens/s7-recheck-intake.html) | S7r · Повторный замер: короткая сверка Д30 (не заполнены 2 поля Д30 ЛГ-2, «Далее» неактивна) | `aq:rv` |
| [`s7-recheck-intake-filled.html`](screens/s7-recheck-intake-filled.html) | S7r · Повторный замер: сверка Д30 заполнена («Далее» активна) | `aq:rv` |
| [`s8u-uxlite-empty.html`](screens/s8u-uxlite-empty.html) | S8u · UX-Lite: пустой, «Отправить» неактивна | `uxlite` |
| [`s8u-uxlite-partial.html`](screens/s8u-uxlite-partial.html) | S8u · UX-Lite: выбран 1 ответ (Q1 = 4), «Отправить» неактивна | `uxlite` |
| [`s8u-uxlite-filled.html`](screens/s8u-uxlite-filled.html) | S8u · UX-Lite: оба выбраны (Q1 = 4, Q2 = 5), «Отправить» активна | `uxlite` |
| [`s8u-uxlite-sending.html`](screens/s8u-uxlite-sending.html) | S8u · UX-Lite: отправка ответа | `uxlite` |
| [`s8-dynamics-domains.html`](screens/s8-dynamics-domains.html) | S8d · Итоги месяца (синий экран, шкала 0–4, до 3 доменов) | `s8d` |
| [`s8-dynamics-calm.html`](screens/s8-dynamics-calm.html) | S8c · Нет сильных изменений (синий экран) | `s8c` |
| [`pay-tariffs.html`](screens/pay-tariffs.html) | pay · Продолжить поддержку (3 тарифа: 1 490 / 2 990 / 6 990 ₽) | `pay` |
| [`wip-stub.html`](screens/wip-stub.html) | wip · Сервис в разработке (заглушка после выбора периода) | `wip` |

### План

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s9-plan-new.html`](screens/s9-plan-new.html) | S9 · План: выданы первые 2 рекомендации («Новые») | `pl` |
| [`s9-plan-work.html`](screens/s9-plan-work.html) | S9 · План: 1 в работе + 1 новая | `pl` |
| [`s9-plan-two-work.html`](screens/s9-plan-two-work.html) | S9 · План: 2 рекомендации в работе одновременно | `pl` |
| [`s9-plan-mid.html`](screens/s9-plan-mid.html) | S9 · План: середина этапа, «Пройденные (2)» раскрыты | `pl` |
| [`s9-plan-limit.html`](screens/s9-plan-limit.html) | S9 · План: месячный лимит 2 «Не подошла» исчерпан | `pl` |
| [`s9-plan-returned.html`](screens/s9-plan-returned.html) | S9 · План: вернули отложенную в работу (идёт 1-й в active[]) | `pl` |
| [`s9-plan-done.html`](screens/s9-plan-done.html) | S9 · План: месяц завершён | `pl` |
| [`s9-plan-done-returned.html`](screens/s9-plan-done-returned.html) | S9 · План: месяц завершён, вернулись к отложенной | `pl` |
| [`s9-plan-open-top10.html`](screens/s9-plan-open-top10.html) | S9 · План A/B open_top10 (10 карточек по порядку приоритета, без нумерации) | `pl` |
| [`s9-plan-open-top10-limit.html`](screens/s9-plan-open-top10-limit.html) | S9 · План A/B open_top10 при исчерпанном лимите 2 «Не подошла» (единая плашка сверху) | `pl` |

### Рекомендация

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s12-rec-new.html`](screens/s12-rec-new.html) | S12 · Рекомендация «Новая» (6 блоков, без timeline, чек-лист заблокирован) | `rec` |
| [`s12-rec-new-limit.html`](screens/s12-rec-new-limit.html) | S12 · «Новая», лимит «Не подошла» исчерпан | `rec` |
| [`s12-rec-work.html`](screens/s12-rec-work.html) | S12 · Рекомендация «В работе»: часть пунктов плоского чек-листа отмечена | `rec` |
| [`s12-rec-work-timeline.html`](screens/s12-rec-work-timeline.html) | S12 · «В работе» с опциональным блоком «Ориентиры по срокам» | `rec` |
| [`s12-rec-work-all-checked.html`](screens/s12-rec-work-all-checked.html) | S12 · «В работе»: все пункты чек-листа отмечены | `rec` |
| [`s12-rec-helped.html`](screens/s12-rec-helped.html) | S12 · Пройденная: «Помогла», результат можно изменить | `rec` |
| [`s12-rec-partial.html`](screens/s12-rec-partial.html) | S12 · Пройденная: «Помогла частично» | `rec` |
| [`s12-rec-notfit.html`](screens/s12-rec-notfit.html) | S12 · Отложенная: можно вернуть («Попробовать ещё раз») | `rec` |
| [`s12-rec-notfit-blocked.html`](screens/s12-rec-notfit-blocked.html) | S12 · Отложенная: вернуть нельзя, пока другая возвращённая в работе | `rec` |
| [`s12-rec-returned.html`](screens/s12-rec-returned.html) | S12 · Возвращённая в работу: «Отложить снова» (лимит не тратится) | `rec` |
| [`s12-rec-last.html`](screens/s12-rec-last.html) | S12 · Последняя активная рекомендация этапа | `rec` |

### Результат

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s13-result-only-notfit.html`](screens/s13-result-only-notfit.html) | S13 · «Не подходит нам» у новой рекомендации: только вариант «Не подошла» | `rec` |
| [`s13-result.html`](screens/s13-result.html) | S13 · Результат: ничего не выбрано, «Сохранить» неактивна | `rec` |
| [`s13-result-helped.html`](screens/s13-result-helped.html) | S13 · Результат: выбрано «Помогла», критерии раскрыты | `rec` |
| [`s13-result-notfit.html`](screens/s13-result-notfit.html) | S13 · Результат: «Не подошла», первая отложенная за месяц | `rec` |
| [`s13-result-notfit-second.html`](screens/s13-result-notfit-second.html) | S13 · Результат: «Не подошла», вторая отложенная за месяц | `rec` |
| [`s13-result-limit.html`](screens/s13-result-limit.html) | S13 · Результат: «Не подошла» недоступна (лимит 2/мес) | `rec` |
| [`s13-result-saving.html`](screens/s13-result-saving.html) | S13 · Результат: сохранение | `rec` |
| [`s13-result-edit.html`](screens/s13-result-edit.html) | S13 · Изменение результата у пройденной | `rec` |
| [`s13-confirm-next.html`](screens/s13-confirm-next.html) | S13 · Подтверждение: открыта следующая рекомендация | `rec` |
| [`s13-confirm-notfit.html`](screens/s13-confirm-notfit.html) | S13 · Подтверждение после «Не подошла» с комментарием | `rec` |
| [`s13-confirm-back.html`](screens/s13-confirm-back.html) | S13 · Подтверждение: возвращаемся к активной рекомендации | `rec` |
| [`s14-final.html`](screens/s14-final.html) | S14 · Прошёл месяц (со сводкой оценённых рекомендаций) | `s14` |
| [`s14-final-zero.html`](screens/s14-final-zero.html) | S14 · Прошёл месяц (0 выполненных — без плиток 0 / 0 / 0) | `s14` |

### Полезное

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`kb-catalog.html`](screens/kb-catalog.html) | Полезное · Каталог (3 статьи пилота) | `kb` |
| [`kb-article.html`](screens/kb-article.html) | Полезное · Статья-памятка | `kba` |

### Чат

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`chat-empty.html`](screens/chat-empty.html) | S10 · Чат: первое открытие (корневая вкладка без кнопки «Назад») | `chat` |
| [`chat-context-pin.html`](screens/chat-context-pin.html) | S10 · Чат: переход из шапки S12 (кнопка «Назад» и предзаполненный вопрос) | `chat` |
| [`chat-all-states.html`](screens/chat-all-states.html) | S10 · Чат: все типы сообщений и ошибок | `chat` |
| [`chat-feedback.html`](screens/chat-feedback.html) | S10 · Чат: шторка «Что не так?» (оценка «Неполезно») | `chat` |

## Эталоны на других размерах

### Главная

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`home-b--320x568.html`](screens/home-b--320x568.html) | S3 · Главная B: профиль готов · маленький телефон 320 × 568 | `s3` |
| [`home-b--667x375.html`](screens/home-b--667x375.html) | S3 · Главная B: профиль готов · горизонтально 667 × 375 | `s3` |
| [`home-e--320x568.html`](screens/home-e--320x568.html) | S3 · Главная E: единая плашка плана (1 в работе · 1 новая) · маленький телефон 320 × 568 | `s3` |
| [`home-e--667x375.html`](screens/home-e--667x375.html) | S3 · Главная E: единая плашка плана (1 в работе · 1 новая) · горизонтально 667 × 375 | `s3` |
| [`home-f--320x568.html`](screens/home-f--320x568.html) | S3 · Главная F: месяц завершён · маленький телефон 320 × 568 | `s3` |
| [`home-f--667x375.html`](screens/home-f--667x375.html) | S3 · Главная F: месяц завершён · горизонтально 667 × 375 | `s3` |
| [`home-f-uxlite--320x568.html`](screens/home-f-uxlite--320x568.html) | S3 · Главная F + карточка «Оцените «Хвостун»» (ux_lite_status = pending) · маленький телефон 320 × 568 | `s3` |
| [`home-f-uxlite--667x375.html`](screens/home-f-uxlite--667x375.html) | S3 · Главная F + карточка «Оцените «Хвостун»» (ux_lite_status = pending) · горизонтально 667 × 375 | `s3` |

### Профиль

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s4-filled--320x568.html`](screens/s4-filled--320x568.html) | S4 · Профиль: заполнено · маленький телефон 320 × 568 | `s4` |
| [`s4-filled--667x375.html`](screens/s4-filled--667x375.html) | S4 · Профиль: заполнено · горизонтально 667 × 375 | `s4` |
| [`s4-filled--kb.html`](screens/s4-filled--kb.html) | S4 · Профиль: заполнено · 390 × 844, открыта клавиатура | `s4` |
| [`s4b-portrait--320x568.html`](screens/s4b-portrait--320x568.html) | S4b · Профиль после анкеты: параметры, 4 рубрики портрета и итоги месяцев · маленький телефон 320 × 568 | `s4b` |
| [`s4b-portrait--667x375.html`](screens/s4b-portrait--667x375.html) | S4b · Профиль после анкеты: параметры, 4 рубрики портрета и итоги месяцев · горизонтально 667 × 375 | `s4b` |

### Анкета

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s7-intro-form--320x568.html`](screens/s7-intro-form--320x568.html) | S7 · Раздел 1 «Введение»: форма (собака из приюта) · маленький телефон 320 × 568 | `aq:vv` |
| [`s7-intro-form--667x375.html`](screens/s7-intro-form--667x375.html) | S7 · Раздел 1 «Введение»: форма (собака из приюта) · горизонтально 667 × 375 | `aq:vv` |
| [`s7-intro-form--kb.html`](screens/s7-intro-form--kb.html) | S7 · Раздел 1 «Введение»: форма (собака из приюта) · 390 × 844, открыта клавиатура | `aq:vv` |
| [`s7-section-4-intro--320x568.html`](screens/s7-section-4-intro--320x568.html) | S7 · Вступление раздела 4 · маленький телефон 320 × 568 | `aq:in:4` |
| [`s7-section-4-intro--667x375.html`](screens/s7-section-4-intro--667x375.html) | S7 · Вступление раздела 4 · горизонтально 667 × 375 | `aq:in:4` |
| [`s7-question-long-x--320x568.html`](screens/s7-question-long-x--320x568.html) | S7 · Длинный вопрос, выбрано «Не наблюдалось» · маленький телефон 320 × 568 | `aq:q:16` |
| [`s7-question-long-x--667x375.html`](screens/s7-question-long-x--667x375.html) | S7 · Длинный вопрос, выбрано «Не наблюдалось» · горизонтально 667 × 375 | `aq:q:16` |
| [`s7-free-answer-filled--320x568.html`](screens/s7-free-answer-filled--320x568.html) | S7 · Свободный ответ: заполнено · маленький телефон 320 × 568 | `aq:fr:3` |
| [`s7-free-answer-filled--kb.html`](screens/s7-free-answer-filled--kb.html) | S7 · Свободный ответ: заполнено · 390 × 844, открыта клавиатура | `aq:fr:3` |
| [`s7-break-8--320x568.html`](screens/s7-break-8--320x568.html) | S7 · Перебивка после раздела 8 · маленький телефон 320 × 568 | `aq:pb:8` |
| [`s7-break-8--667x375.html`](screens/s7-break-8--667x375.html) | S7 · Перебивка после раздела 8 · горизонтально 667 × 375 | `aq:pb:8` |

### Чат

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`chat-all-states--320x568.html`](screens/chat-all-states--320x568.html) | S10 · Чат: все типы сообщений и ошибок · маленький телефон 320 × 568 | `chat` |
| [`chat-all-states--667x375.html`](screens/chat-all-states--667x375.html) | S10 · Чат: все типы сообщений и ошибок · горизонтально 667 × 375 | `chat` |
| [`chat-all-states--kb.html`](screens/chat-all-states--kb.html) | S10 · Чат: все типы сообщений и ошибок · 390 × 844, открыта клавиатура | `chat` |

### Вход и онбординг

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s2-login--320x568.html`](screens/s2-login--320x568.html) | S2a · Вход и регистрация по эл. почте (OTP) · маленький телефон 320 × 568 | `s2` |
| [`s2-login--kb.html`](screens/s2-login--kb.html) | S2a · Вход и регистрация по эл. почте (OTP) · 390 × 844, открыта клавиатура | `s2` |

### Портрет, итоги и продление

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s8-ready--320x568.html`](screens/s8-ready--320x568.html) | S8 · Портрет готов · маленький телефон 320 × 568 | `s8` |
| [`s8-ready--667x375.html`](screens/s8-ready--667x375.html) | S8 · Портрет готов · горизонтально 667 × 375 | `s8` |
| [`s8u-uxlite-filled--320x568.html`](screens/s8u-uxlite-filled--320x568.html) | S8u · UX-Lite: оба выбраны (Q1 = 4, Q2 = 5), «Отправить» активна · маленький телефон 320 × 568 | `uxlite` |
| [`s8u-uxlite-filled--667x375.html`](screens/s8u-uxlite-filled--667x375.html) | S8u · UX-Lite: оба выбраны (Q1 = 4, Q2 = 5), «Отправить» активна · горизонтально 667 × 375 | `uxlite` |
| [`s8-dynamics-domains--320x568.html`](screens/s8-dynamics-domains--320x568.html) | S8d · Итоги месяца (синий экран, шкала 0–4, до 3 доменов) · маленький телефон 320 × 568 | `s8d` |
| [`s8-dynamics-domains--667x375.html`](screens/s8-dynamics-domains--667x375.html) | S8d · Итоги месяца (синий экран, шкала 0–4, до 3 доменов) · горизонтально 667 × 375 | `s8d` |
| [`pay-tariffs--320x568.html`](screens/pay-tariffs--320x568.html) | pay · Продолжить поддержку (3 тарифа: 1 490 / 2 990 / 6 990 ₽) · маленький телефон 320 × 568 | `pay` |
| [`s7-recheck-intake-filled--320x568.html`](screens/s7-recheck-intake-filled--320x568.html) | S7r · Повторный замер: сверка Д30 заполнена («Далее» активна) · маленький телефон 320 × 568 | `aq:rv` |
| [`s7-recheck-intake-filled--667x375.html`](screens/s7-recheck-intake-filled--667x375.html) | S7r · Повторный замер: сверка Д30 заполнена («Далее» активна) · горизонтально 667 × 375 | `aq:rv` |

### План

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s9-plan-mid--320x568.html`](screens/s9-plan-mid--320x568.html) | S9 · План: середина этапа, «Пройденные (2)» раскрыты · маленький телефон 320 × 568 | `pl` |
| [`s9-plan-mid--667x375.html`](screens/s9-plan-mid--667x375.html) | S9 · План: середина этапа, «Пройденные (2)» раскрыты · горизонтально 667 × 375 | `pl` |
| [`s9-plan-open-top10--320x568.html`](screens/s9-plan-open-top10--320x568.html) | S9 · План A/B open_top10 (10 карточек по порядку приоритета, без нумерации) · маленький телефон 320 × 568 | `pl` |
| [`s9-plan-open-top10--667x375.html`](screens/s9-plan-open-top10--667x375.html) | S9 · План A/B open_top10 (10 карточек по порядку приоритета, без нумерации) · горизонтально 667 × 375 | `pl` |

### Рекомендация

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s12-rec-work--320x568.html`](screens/s12-rec-work--320x568.html) | S12 · Рекомендация «В работе»: часть пунктов плоского чек-листа отмечена · маленький телефон 320 × 568 | `rec` |
| [`s12-rec-work--667x375.html`](screens/s12-rec-work--667x375.html) | S12 · Рекомендация «В работе»: часть пунктов плоского чек-листа отмечена · горизонтально 667 × 375 | `rec` |

### Результат

| Эталон | Экран и состояние | Маршрут в прототипе |
|---|---|---|
| [`s13-result-helped--320x568.html`](screens/s13-result-helped--320x568.html) | S13 · Результат: выбрано «Помогла», критерии раскрыты · маленький телефон 320 × 568 | `rec` |
| [`s13-result-helped--667x375.html`](screens/s13-result-helped--667x375.html) | S13 · Результат: выбрано «Помогла», критерии раскрыты · горизонтально 667 × 375 | `rec` |
| [`s13-result-helped--kb.html`](screens/s13-result-helped--kb.html) | S13 · Результат: выбрано «Помогла», критерии раскрыты · 390 × 844, открыта клавиатура | `rec` |
| [`s13-confirm-next--320x568.html`](screens/s13-confirm-next--320x568.html) | S13 · Подтверждение: открыта следующая рекомендация · маленький телефон 320 × 568 | `rec` |
| [`s13-confirm-next--667x375.html`](screens/s13-confirm-next--667x375.html) | S13 · Подтверждение: открыта следующая рекомендация · горизонтально 667 × 375 | `rec` |
| [`s14-final--320x568.html`](screens/s14-final--320x568.html) | S14 · Прошёл месяц (со сводкой оценённых рекомендаций) · маленький телефон 320 × 568 | `s14` |
| [`s14-final--667x375.html`](screens/s14-final--667x375.html) | S14 · Прошёл месяц (со сводкой оценённых рекомендаций) · горизонтально 667 × 375 | `s14` |


## Как пересобрать эталоны

Если макеты поменялись: пересобрать прототип (`python3 prototype/src/build_proto.py`), затем `node tools/export_screens.mjs`. Скрипт открывает прототип в Chrome без окна, сохраняет каждый экран и состояние в `handoff/screens` и обновляет карту в этом файле. Нужны Node 22+ и Google Chrome; ничего устанавливать не надо.
