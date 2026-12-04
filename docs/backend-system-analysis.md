# Системный анализ для бэкенд-разработчика: «Хвостун» (Пилот v2 · OpenAPI v2.2.0)

Этот документ описывает **полную серверную логику, модель данных, алгоритмы расчёта и интеграции** мобильного веб-приложения «Хвостун».
Строгий контракт запросов и ответов зафиксирован в [`../api/openapi.yaml`](../api/openapi.yaml), эталонные JSON-ответы лежат в [`../api/examples/`](../api/examples/).

> **Пояснение для продакт-менеджера:** если `openapi.yaml` отвечает на вопрос *«в каком формате фронтенд и бэкенд обмениваются данными»*, то этот документ отвечает на вопрос *«как сервер думает под капотом: как считает баллы анкеты, когда открывает повторный замер, как строит очередь из 30–40 рекомендаций, когда сбрасывает лимит отказов и как защищает пользователя в ИИ-чате»*.

---

## 1. Контекст системы и стыковка с админ-панелью `hvostun.pro`

У проекта уже есть экспертный контур разметки **`https://hvostun.pro`**, в котором хранятся и размечаются реальные данные:
- **Опросник `C-BARQ(S)` (42 вопроса)** с привязкой к **15 скорируемым доменам** (`Health` + 14 поведенческих шкал C-BARQ) и группе `other` (2 вопроса вне скоринга).
- **Шкала перевода ответов в баллы `0..10`:** первичные ответы `0, 1, 2, 3, 4` переводятся в **`0, 3, 5, 7, 10`**, вариант `X` («Не наблюдалось или неприменимо») кодируется как **`-999`** и исключается из знаменателя среднего по домену.
- **Каталог рекомендаций (`/recommendations`):** 57 записей (31 в статусе `active` — «видна всем»), разделённых на **8 категорий (`group`)**: `home`, `rest`, `outside`, `unfamiliar`, `familiar`, `general`, `health`, `other`.
- **Интеграция с LLM (`GigaChat-2` / совместимый провайдер):** используется для генерации текстовой сводки по анкете.

### Контракт контента карточки рекомендации (фиксируем формат для бэкенда)
В текущей админке `hvostun.pro` карточка рекомендации хранит плоские поля (`name`, `slug`, `text`, `description`, `group`, `status`), без разбивки на блоки мобильного экрана `S12`.
Чтобы мобильное приложение рендерило карточку рекомендации (`S12`), **бэкенд отдаёт готовые тексты всех 6 блоков в строгом формате** (`GET /recommendations/{id}`):
1. `title: string` — **Название рекомендации в унифицированном формате** (глагол повелительного наклонения: «Подготовьте…», «Обустройте…», «Дозируйте…»);
2. `why_for_dog: string` — **«Почему важно»** (коротко: 1–2 персонализированных предложения для этой собаки);
3. `description: string` — **«Описание»** (суть и базовый принцип);
4. `checklist: [{id: string, text: string, checked: boolean}]` — **«Чек-лист»** (плоский список конкретных шагов с чекбоксами);
5. `timeline: string | null` — **«Ориентиры по срокам»** (коротко, опционально — при `null` блок на фронтенде не рендерится);
6. `criteria: string[]` — **«Критерии выполнения»** (наблюдаемые признаки результата).

> **Зона ответственности бэкенда:** способ хранения, генерации/миграции контента рекомендаций из `hvostun.pro` и внутренний алгоритм ранжирования очереди бэкенд определяет самостоятельно. Для фронтенда критичен именно зафиксированный выше 6-блочный формат ответа API.

---

## 2. Сквозная карта: где именно в пользовательском пути нужен бэкенд

| Этап пути | Экраны | Запросы к API | Задачи бэкенда |
|---|---|---|---|
| **1. Вход и открытая регистрация по Email OTP** | `S1`, `S2a`, `S2b` | `POST /auth/otp/request`<br>`POST /auth/otp/verify`<br>`POST /auth/logout` | Генерация 6-значного кода, отправка письма, rate-limit (`E3`), создание нового пользователя при первом входе, запись согласия ПДн и first-touch атрибуции (`utm_*`, `partner_code`, `cohort`), выдача сессии на 30 дней. |
| **2. Стартовая поддержка «Вы взяли собаку»** | `onb:1..3` | `POST /onboarding/complete` | Показывается только при `onboarding_completed = false`. По завершении или «Пропустить» ставит `true`. |
| **3. Оркестрация Главной и нижнего меню** | `S3` (`A..F`, `E-месяц`, `F + UX-Lite`), 5 вкладок меню | `GET /me` | Вычисляет все статусы экрана (включая `ux_lite_status` для карточки «Оцените «Хвостун»»), доступность разделов, счётчики активных рекомендаций (`plan_active_counts: {in_progress, new}`) для единой плашки «План адаптации» и отдаёт кличку в именительном и родительном падежах. |
| **4. Раздел «Полезное» (открыт сразу)** | `Полезное` (`kb`, `kba`) | `GET /knowledge/articles`<br>`GET /knowledge/articles/{id}` | Отдаёт 3 курируемые статьи пилота сразу после входа (даже при `profile_status = none`); параметры `category` и `q` опциональны на пост-пилот. |
| **5. Профиль собаки и черновик** | `S4`, `S4b` | `GET /profile`<br>`PUT /profile/draft`<br>`POST /profile` | Хранит черновик (`partial`) между устройствами, валидирует форму (`done`), склоняет кличку в родительный падеж, склеивает анкетные параметры для `S4b`. **В пилоте редактирование сохранённого профиля закрыто** (`409 profile_already_completed`). |
| **6. Первичная и повторная анкета C-BARQ** | `S5`, `S5r`, `S7` | `GET /survey`, `POST /survey/start`, `POST /survey/recheck/start`, `PUT /survey/intake`, `PUT /survey/recheck/intake`, `PUT /survey/answers/{n}`, `PUT /survey/free/{n}`, `PUT /survey/position`, `POST /survey/finish` | Сохраняет каждый ответ на лету, помнит **самую дальнюю позицию**, через 30 дней включает `recheck_status = due` и пускает по короткому сценарию без длинного «Введения». По завершении повторного замера возвращает `next_screen: "uxlite"` (при `ux_lite_status = pending`). |
| **7. Портрет, опрос UX-Lite и «Итоги месяца» (`S8u`, `S8d` / `S8c`)** | `S8`, `S8u`, `S8d`, `S8c`, `S4b` | `GET /portrait`, `POST /portrait/retry`, `POST /feedback/ux-lite`, `GET /dynamics/latest`, `GET /dynamics` | Считает баллы по 15 доменам, генерирует через LLM «Портрет» (4 блока в нужном роде), принимает короткий опрос **UX-Lite** (`S8u`, шкала `1–5` → `0–100` по Lewis & Sauro, 2024) ДО итогов и тарифов, а со 2-го цикла сравнивает домены с прошлым замером и отдаёт **не более 3 доменов** в шкале **`0–4`** (при `changes = []` — экран «Нет сильных изменений»). |
| **8. Очередь 30–40 рекомендаций (2 слота)** | `S9`, `S12`, `S13`, `S14` | `GET /plan`, `GET /recommendations/{id}`, `take`, `items/{item_id}`, `result`, `retry`, `postpone` | Ранжирует 30–40 рекомендаций в 6-блочной структуре, держит **до 2 активных рекомендаций одновременно** (скрывая `pending`), считает галочки плоского `checklist`, контролирует **лимит 2 пропуска в месяц** (сбрасывая его после повторной анкеты) и возвращает отложенные. |
| **9. ИИ-чат, продление (заглушка) и аналитика** | `S10`, `pay`, `wip` | `GET /chat/messages`, `POST /chat/messages`, `DELETE /chat/messages/{id}`, `PUT .../feedback`, `POST /events` | Принимает сообщения с опциональным контекстом рекомендации (`S12`), отдаёт ответы и оценки; внутренние возможности ИИ и формат уведомлений команде определяются бэкендом (см. раздел 6 «Открытые вопросы»). Логирует события UX-Lite и выбор тарифа продления (`tariff_selected`: `1490 / 2990 / 6990` без платёжного шлюза в пилоте). |

---

## 3. Детальная спецификация модулей

### Модуль 1. Вход и открытая регистрация по Email OTP (`S2a`, `S2b`)
1. **Нормализация почты:** `email = email.strip().lower()`. Валидация RFC 5322 + проверка наличия MX-записи или корректного домена.
2. **Генерация и хранение OTP (`POST /auth/otp/request`):**
   - Генерируется криптостойкий 6-значный цифровой код (`000000`–`999999`, исключая `000000` на проде при желании).
   - В БД хранится **только `HMAC-SHA256(code, server_secret)`**, открытый код в БД и логи не пишется.
   - Параметры жизни кода:
     - `expires_at = now + 10 минут` (`expires_in_sec = 600`);
     - Повторная отправка (`resend_after_sec = 45`): если с прошлой отправки прошло `< 45 с`, возвращать `429` (`code: "E3"`, `retry_after_sec`).
     - Защита от спама (rate limit): не более **5 запросов кода за 15 минут** на один `email` и не более **15 запросов за 15 минут** с одного IP → `429` (`code: "E3"`).
   - **Фиксация согласия ПДн (152-ФЗ):** при каждом `POST /auth/otp/request` с `consent = true` сохраняется запись в `user_consents` (`email`, `user_id` после верификации, `consent_version`, `ip_address`, `user_agent`, `accepted_at`).
3. **Проверка кода и открытие сессии (`POST /auth/otp/verify`):**
   - На один выпущенный код даётся максимум **5 попыток ввода**. При 5 неверных попытках код аннулируется (`invalidated_at = now`), возвращается `401` (`code: "E2"`).
   - Если код верен и не истёк:
     - Ищем пользователя по `email`. Если не найден — создаём новую запись `users` (`onboarding_completed = false`), флаг ответа `is_new_user = true`. Если найден — `is_new_user = not user.onboarding_completed`.
     - Создаём сессию в таблице `user_sessions` со сроком жизни **30 суток** (скользящее продление при активности раз в сутки).
     - Ставим `Set-Cookie: hvostun_session=<opaque_token>; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000` и дублируем `session_token` в теле ответа.
   - Если при любом запросе к защищённым методам сессия невалидна или истекла — возвращать `401` с телом `{"code": "E5", "message": "Сессия закончилась. Все ваши ответы сохранены"}`. На фронтенде это переводит на `S2a` с информационной плашкой `E5`, все данные пользователя уже лежат на сервере.
4. **First-touch атрибуция входа и разделение когорт (для расчёта CAC):**
   - В `POST /auth/otp/request` фронтенд может передать опциональный объект `attribution` (`utm_source`, `utm_medium`, `utm_campaign`, `partner_code`) из URL / реферального QR.
   - При создании нового пользователя (`users`) сервер сохраняет эти поля **один раз (first-touch)** и **не перезаписывает** их при повторных входах.
   - Поле `users.cohort` (`pilot | paid_partner | organic`, по умолчанию `pilot` для участников бесплатного пилота НИР 3; `paid_partner` при активном коде платного партнёра; `organic` для органики) позволяет в феврале–апреле 2027 считать партнёрский `CAC` чисто, без смешения с бесплатным пилотом.

---

### Модуль 2. Срез состояния пользователя (`GET /me`) и склонение клички
Чтобы фронтенд не делал 4 разных запроса при холодном старте, `GET /me` агрегирует:
- `onboarding_completed`: `false` только до нажатия «Рассказать о собаке» или «Пропустить» на стартовых экранах поддержки `onb:1..3`.
- `profile_status`: `none` (пусто) | `partial` (есть черновик) | `done` (профиль валидирован и сохранён).
- `survey_status`: статус **первичной** анкеты (`none | started | done`).
- `portrait_status`: `none | building | ready | failed`.
- `plan_status`:
  - `none` — первичная анкета ещё не завершена;
  - `preparing` — портрет собирается или готов, но первые две рекомендации ещё формируются воркером (состояние `D2` на Главной и `preparing` на Плане);
  - `active` — в плане есть хотя бы одна активная рекомендация (`new` или `in_progress`, максимум 2);
  - `stage_done` — в текущей очереди закончились релевантные рекомендации (показываем экран `S14` и состояние `F` на Главной).
- `plan_active_counts`: объект `{in_progress: int, new: int}` (или `null`, когда `plan_status == "none"`). Используется на Главной (`S3`) внутри единой плашки **«План адаптации»**, где показываются ТОЛЬКО активные статусы («В работе: N» и «Новые: N»; пройденные и отложенные на Главной не выводятся).
- `recheck_status`: управление **ежемесячной повторной анкетой**:
  - `none` — с даты завершения последней анкеты (`last_survey.finished_at`) прошло `< 30 суток`;
  - `due` — прошло `>= 30 суток` с `last_survey.finished_at`, и новый цикл анкеты ещё не начат (на Главной и в Плане зажигается карточка мотивации «Месяц вместе»);
  - `started` — пользователь начал повторную анкету (`cycle_number >= 2`), в `survey_position` отдаётся точка продолжения повторной анкеты;
  - `done` — повторная анкета пройдена, есть готовый отчёт `DynamicsReport` (через следующие 30 дней статус снова автоматически станет `due`, так как правило можно вычислять на лету: `now >= recheck_due_at`).
- `ux_lite_status`: статус короткого опроса **UX-Lite (`S8u`)** за последний завершённый повторный цикл (`cycle_number >= 2`):
  - `none` — повторный замер ещё не завершён (`recheck_status != done`);
  - `pending` — повторный замер завершён, но пользователь ещё не отправил и не пропустил UX-Lite за текущий цикл (показывается `S8u` после `pb:8` по Варианту А; при нажатии `← Назад` статус остаётся `pending`, и на Главной `S3` появляется карточка **«Оцените «Хвостун»»**);
  - `submitted` — пользователь отправил оценки `Q1` и `Q2`;
  - `skipped` — пользователь нажал «Пропустить».
- **Склонение клички (`dog_name_genitive`):**
  - В заголовках *«Портрет Джесси»*, *«Динамика Барсика за месяц»*, *«Как изменилась Буся»* нужен родительный падеж с учётом пола собаки (`male / female`).
  - На бэкенде при `POST /profile` вычислять `dog_name_genitive` библиотекой морфологии (например, `pymorphy3` / `petrovich` с фолбэком на правила окончаний и проверкой: несклоняемые и составные клички возвращать без изменений) и сохранять в `dog_profiles.name_genitive`.

---

### Модуль 3. Профиль собаки (`S4`, `S4b`) — таблица кодов API
Все перечисления передаются между фронтом и бэком строгими кодами:

| Поле | Код в API (`openapi.yaml`) | Текст на экране в интерфейсе |
|---|---|---|
| `sex` | `male` / `female` | `мальчик` / `девочка` |
| `age` | `under_6m` / `6_12m` / `1_3y` / `3_7y` / `over_7y` / `unknown` | `до 6 месяцев` · `6–12 месяцев` · `1–3 года` · `3–7 лет` · `старше 7 лет` · `не знаю точно` |
| `origin` | `shelter` / `foster` / `street` / `previous_owner` / `breeder` / `other` | `из приюта` · `с передержки` · `с улицы` · `от прежних хозяев` · `от заводчика` · `другое` |
| `first_dog` | `yes` / `had_before` / `have_other_dogs` | `да` · `нет, раньше были собаки` · `нет, сейчас в доме есть и другие собаки` |
| `breed` *(из анкеты)* | `mixed` / `purebred` | `метис` / `породистая` |
| `trainer` *(из анкеты)* | `no` / `once` / `regular` | `нет` · `разовая консультация` · `занимаемся регулярно` |

**Правила валидации `POST /profile`:**
- `name`: строка `1..30` символов после `trim()`.
- `home_since`: дата `YYYY-MM-DD`, строго `<= current_date` в часовом поясе пользователя (при дате в будущем возвращать `422` с `fields: {"home_since": "future_date"}`).
- **Редактирование в пилоте закрыто:** если у пользователя уже `profile_status == "done"`, повторный `POST /profile` возвращает `409 Conflict` (`code: "profile_already_completed"`). Экран `S4b` в пилоте работает только на чтение; актуальные `weight_kg`, `neutered`, `trainer` обновляются через короткую сверку повторного замера (`PUT /survey/recheck/intake`).
- В `GET /profile` при наличии завершённой анкеты (или повторной сверки) подмешивать актуальные `breed`, `neutered`, `weight_kg`, `height_cm` из последнего заполненного среза анкеты.

---

### Модуль 4 и 5. Анкета C-BARQ, расчёт 15 доменов `hvostun.pro`, Портрет и Динамика за месяц

#### 4.1. Сохранение позиции в анкете («Продолжить с того же места»)
- Порядок экранов анкеты линейный:
  - Цикл 1 (первичная): `vv` → `pb:1` → `in:2` → `q:1..2` → `fr:2` → `pb:2` → … → `in:8` → `q:30..42` → `fr:8` → `pb:8`.
  - Цикл `>= 2` (повторная через месяц): `rv` → `in:2` → `q:1..2` → … → `pb:8` (экран `vv` и `pb:1` не показываются!).
- Сервер хранит **`farthest_position`** (индекс самого дальнего открытого экрана): если пользователь с `q:15` нажал «Назад» до `q:12`, чтобы перепроверить ответ, и закрыл анкету крестиком `×`, в `survey.position` остаётся **`q:15`** (первый неотвеченный вопрос).

#### 4.2. Точная формула скоринга 15 доменов (синхронизировано с `hvostun.pro`)
1. **Перевод ответа на вопрос в 10-балльную шкалу:**
   - Обычные вопросы: `"0" -> 0`, `"1" -> 3`, `"2" -> 5`, `"3" -> 7`, `"4" -> 10`, `"X" -> null` (`-999` в БД `hvostun.pro`).
   - **Инвертированные вопросы** (только в домене `Trainability` — вопросы **№ 27** «Сразу выполняет команду сидеть» и **№ 28** «Сразу выполняет команду жди», так как в `hvostun.pro` домен направлен в сторону *«Трудности дрессировки»*, где `0` = трудностей нет, `10` = максимальные трудности):
     `"0" -> 10`, `"1" -> 7`, `"2" -> 5`, `"3" -> 3`, `"4" -> 0`, `"X" -> null`.
2. **Расчёт балла домена:**
   - Для каждого из 15 доменов берётся среднее арифметическое непустых (`!= null`) баллов входящих в него вопросов, округлённое до 2 знаков (`round(avg, 2)`).
   - Если по всем вопросам домена выбрано `"X"` (например, `Dog_rivalry` у единственной собаки в семье), `domain_score = null` (домен не участвует в сравнении динамики).
   - **Единое направление всех 15 шкал:** во всех доменах **`0.0` — отсутствие проблемы / спокойствие**, **`10.0` — максимальная выраженность трудности**.

#### 4.3. Справочник 15 скорируемых доменов (`hvostun.pro` ↔ клиентский UI)
*(Номера вопросов указаны в сквозной нумерации `1..42` файла [`../prototype/src/cbarq-questions.json`](../prototype/src/cbarq-questions.json)):*

| № | Ключ `DomainCode` (`hvostun.pro`) | Название в админке `hvostun.pro` | Бережное название для владельца в приложении | Номера вопросов (`1..42`) |
|---|---|---|---|---|
| 1 | `Health` | Проблемы здоровья | Самочувствие и навязчивые действия | `41` |
| 2 | `Excitability` | Возбудимость | Возбудимость | `1, 2, 38, 42` *(или по таблице `survey_questions` БД)* |
| 3 | `Energy` | Уровень энергии | Уровень энергии и активности | `39, 40` |
| 4 | `Stranger_directed_fear` | Страх перед незнакомыми людьми | Страх перед незнакомыми людьми | `13, 15` |
| 5 | `Nonsocial_fear` | Страх перед неодушевлёнными предметами или явлениями | Реакция на громкие звуки и новое | `14, 16, 18` |
| 6 | `Dog_directed_fear` | Страх перед другими собаками | Страх перед другими собаками | `17, 19` |
| 7 | `Touch_sensitivity` | Чувствительность к прикосновениям | Отношение к уходу и прикосновениям | `20, 21` |
| 8 | `Separation_related_behavior` | Поведение, связанное с разлукой | Спокойствие, когда остаётся одна | `22, 23, 24, 36, 37` |
| 9 | `Attachment_or_attention_seeking` | Привязанность или потребность во внимании | Привязанность и поиск внимания | `25, 26` |
| 10 | `Trainability` | Трудности дрессировки | Контакт и обучаемость | `27 (инв.), 28 (инв.), 29` |
| 11 | `Chasing` | Склонность к преследованию | Преследование птиц и животных | `30, 31` |
| 12 | `Stranger_directed_aggression` | Предположительно агрессия к незнакомым людям | Настороженность к незнакомым людям | `3, 6, 8` |
| 13 | `Owner_directed_aggression` | Предположительно агрессия к владельцу | Защита еды и вещей дома | `4, 5, 7` |
| 14 | `Dog_directed_aggression` | Предположительно агрессия к другим собакам | Реакция на незнакомых собак | `9, 10` |
| 15 | `Dog_rivalry` | Соперничество | Отношения с другими собаками в семье | `11, 12` |
| — | `other` *(вне скоринга)* | Вне скоринга | Учитывается в тексте портрета и триггерах рекомендаций | побеги (`32`), погрызы/туалет/поводок |

> **Примечание для бэкенда:** если приложение подключается напрямую к БД `hvostun.pro`, привязку `question_id -> group (DomainCode)` следует читать напрямую из таблицы вопросов анкеты `4ca4174b-99a6-4746-a12c-78867cdd6840`, чтобы при редактировании опросника в админке расчёт оставался единым.

#### 4.4. Правило сравнения двух анкет через месяц (`DynamicsReport`, экраны `S8d` и `S8c`)
При завершении повторной анкеты (`cycle_number >= 2`) сервер сравнивает вектор из 15 доменов текущего цикла с предыдущим завершённым циклом:
1. Домен включается в проверку, если в обоих замерах балл `!= null`.
2. **Шкала отображения в API (`0.0..4.0`):** на клиенте (`S8d` «Итоги месяца») баллы показываются в исходной шкале C-BARQ **`0–4`** (`было → стало / 4`, округление до 1 знака после запятой, например `3,4 → 2,1 / 4`). Если внутри скоринга `hvostun.pro` используются баллы `0..10`, для API выполняется пересчёт в `0..4` (либо прямое среднее по первичным ответам `0..4` с инверсией вопросов 27–28: `4 - raw`).
3. **Порог значимости — зона ответственности бэкенда:** конкретный порог значимости (например, `|delta_4| >= 0.6` по шкале `0..4`, что соответствует `1.5` по шкале `0..10`) и формулу ранжирования определяет и хранит в конфиге бэкенд.
   - Снижение балла (`delta < 0`) → `direction = "improved"` (напряжённость снизилась).
   - Рост балла (`delta > 0`) → `direction = "attention"` (выраженность выросла).
   - Незначимые изменения в массив `changes` не попадают и увеличивают `unchanged_count`.
4. **Жёсткий лимит выдачи — максимум 3 домена (`maxItems: 3`):** из всех значимых доменов бэкенд сортирует изменения по величине значимости (приоритет наибольших сдвигов) и отдаёт в `changes` **не более 3 доменов** (фронтенд дополнительно страхует `.slice(0, 3)`).
5. **Минималистичный вывод без пояснений по каждому домену:** в `DomainChange` отдаются только `code`, `title`, `direction`, `prev_score`, `curr_score`, `delta`. LLM генерирует только одно общее резюме `summary` (1–2 спокойных предложения под заголовком «Итоги месяца»).
6. **Крайний случай (`changes = []`):** если значимых изменений нет, это валидный успешный ответ ([`../api/examples/dynamics-calm.json`](../api/examples/dynamics-calm.json)) — фронтенд показывает спокойный синий экран `S8c` **«Нет сильных изменений»**.
7. **Экран перехода `S14` («Прошёл месяц»):** если на момент наступления месяца пользователь выполнил `0` рекомендаций (`summary.helped + summary.partial + summary.not_fit == 0`), фронтенд скрывает блок плиток `0 / 0 / 0` и показывает нейтральное сообщение *«Прошёл месяц с Хвостуном — пройдите повторный замер.»*.

#### 4.5. Генерация «Портрета собаки» (`Portrait`)
- Запускается асинхронно (`status = building`) после `POST /survey/finish`.
- На вход LLM подаются: `DogProfile` (кличка, пол `мальчик/девочка`, возраст, откуда, как давно дома), `SurveyIntake`, рассчитанные баллы 15 доменов и непустые свободные ответы `SurveyFree`.
- Выход LLM валидируется по JSON-схеме: ровно **4 блока** (`Кто он / Кто она`, `Люди и собаки`, `Обучение и разлука`, `Здоровье и темперамент`), строго в грамматическом роде пола собаки, без советов и чек-листов (советы идут только в Плане!). При таймауте > 25 с или невалидном JSON (после 1 авто-ретрая) ставится `portrait_status = failed` (пользователь на `S8` видит кнопку «Повторить» → `POST /portrait/retry`).

#### 4.6. Короткий опрос UX-Lite (`S8u`, `POST /feedback/ux-lite`) и обезличенная выгрузка пилота (152-ФЗ)
По протоколу пилота НИР 3 на 30-й день измеряется воспринимаемая польза и простота использования сервиса методикой **UX-Lite** (Lewis & Sauro, 2024; 2 утверждения по шкале `1..5` → итоговый балл `0..100`, порог успеха пилота `>= 78`).

1. **Утверждённая маршрутизация (Вариант А + fallback «Назад»):**
   - После завершения повторного замера (`POST /survey/finish` для `cycle_number >= 2`), если за этот `cycle_number` ещё нет записи в `ux_lite_responses`, бэкенд переводит `ux_lite_status` в `pending` и возвращает **`next_screen: "uxlite"`**.
   - Экран `S8u` показывается **ДО `S8d / S8c` («Итоги месяца») и ДО `pay` (тарифы)** — это исключает selection bias (оценивают все прошедшие замер, а не только готовые продлить) и искажение оценки ценой.
   - На `S8u`:
     - **`Отправить`** (`status = "submitted"`) или **`Пропустить`** (`status = "skipped"`) сохраняют результат через `POST /feedback/ux-lite`, переводят `ux_lite_status` в `submitted` / `skipped` и ведут на `S8d / S8c` (если `entry_point = "post_recheck"`) либо обратно на `S3` (если `entry_point = "home_card"`). В рамках того же `cycle_number` экран повторно не показывается.
     - **`← Назад`** НЕ отправляет запрос на сохранение (`ux_lite_status` остаётся `pending`): возвращает на `S8d / S8c` (при входе после анкеты) или на `S3` (при входе с карточки). Пока `ux_lite_status == "pending"`, на Главной (`S3`) отображается компактная белая карточка **«Оцените «Хвостун»»**, ведущая на `S8u`; после `submitted` или `skipped` она скрывается.
2. **Точные формулы расчёта на бэкенде (хранить в БД с точностью до 2 знаков, без округления до целого):**
   - `score_total = (q1_usefulness + q2_ease - 2) / 8 * 100` (`NUMERIC(5,2)`, шкала `0..100`; например, при `q1 = 4`, `q2 = 5` → `87.50`);
   - `score_usefulness = (q1_usefulness - 1) * 25` (`NUMERIC(5,2)`, шкала `0..100`; при `q1 = 4` → `75.00`);
   - `score_ease = (q2_ease - 1) * 25` (`NUMERIC(5,2)`, шкала `0..100`; при `q2 = 5` → `100.00`);
   - при `status = "skipped"`: `q1_usefulness = null`, `q2_ease = null`, все `score_* = null`.
3. **Валидация и идемпотентность (`POST /feedback/ux-lite`):**
   - `status = "submitted"` требует целых `q1_usefulness` и `q2_ease` в диапазоне `1..5`; `status = "skipped"` требует `null` для обоих полей. При нарушении — `422 validation_error`.
   - Если повторный замер за указанный `cycle_number` ещё не завершён — `409 recheck_not_due`.
   - Повторная отправка за тот же `cycle_number` — `409 ux_lite_already_completed` (`UNIQUE (user_id, dog_pseudo_id, cycle_number)`).
4. **Аналитика (`POST /events`):**
   - `ux_lite_viewed`: `{"cycle_number": 2, "entry_point": "post_recheck" | "home_card"}`;
   - `ux_lite_submitted`: `{"cycle_number": 2, "q1_usefulness": 1..5, "q2_ease": 1..5, "score_total": 0..100, "score_usefulness": 0..100, "score_ease": 0..100}`;
   - `ux_lite_skipped`: `{"cycle_number": 2, "entry_point": "post_recheck" | "home_card"}`.
5. **Обезличенная выгрузка для исследования пилота (152-ФЗ):**
   - Реализовать аналитическую выгрузку (SQL view / CSV export `pilot_research_export`), объединяющую `ux_lite_responses` и баллы 15 доменов `C-BARQ` (`survey_cycles.domain_scores_json`) по связке **`(dog_pseudo_id, cycle_number)`** с полем `users.cohort`, **строго без email, IP-адресов и любых персональных данных владельца**.

---

### Модуль 6. Очередь из 30–40 рекомендаций, категории и месячный лимит «Не подошла»

#### 6.1. Категории рекомендаций (справочник хранится на бэкенде, синхронизирован с `hvostun.pro`)
Справочник 8 категорий (название, HEX-цвет фона и SVG-иллюстрация) хранится на **бэкенде** и отдаётся в каждой карточке `RecCard` / `Recommendation` (`category`, `category_title`, `category_color`, `category_image_url`), а цвет плашки рубрики (`category_color`) — также в статьях «Полезного» (`KnowledgeArticleCard`). Фронтенд не хранит отдельного словаря цветов/картинок и рисует их напрямую из API. Исходники всех 8 векторных иллюстраций лежат в `illustrations/plan/cat-*.svg` (бэкенд раздаёт их со статики/CDN).

| `category` | `category_title` | `category_color` | Файл иллюстрации (`category_image_url`) |
|---|---|---|---|
| `home` | Для дома | `#cfe8f8` | `cat-home.svg` |
| `rest` | Отдых | `#dedaf7` | `cat-rest.svg` |
| `outside` | Прогулка | `#e3f4a2` | `cat-outside.svg` |
| `unfamiliar` | Люди и животные на улице | `#a9d8f5` | `cat-unfamiliar.svg` |
| `familiar` | Люди и животные семьи | `#f8dfea` | `cat-familiar.svg` |
| `general` | Общая адаптация | `#fbf6ec` | `cat-general.svg` |
| `health` | Здоровье | `#e4f1fa` | `cat-health.svg` |
| `other` | Другое | `#f8f6f0` | `cat-other.svg` |

#### 6.2. Очередь рекомендаций и пересчёт через месяц
1. Способ ранжирования очереди (из каталога рекомендаций `hvostun.pro`) и способ наполнения/генерации текстов 6 блоков — **зона решения бэкенда**.
2. При завершении **первичной анкеты** сервер формирует персональную очередь `user_recommendations` и переводит **первые 2 рекомендации** из `pending` в **`new`** (`issued_at = now`), `plan_status = active`.
3. При завершении **повторной анкеты через месяц (`cycle_number >= 2`)**:
   - Пройденные рекомендации (`helped`, `partial`, `not_fit`) и активные рекомендации со статусом `in_progress` **НЕ удаляются и НЕ сбрасываются**.
   - Невыданный хвост (`pending`) и при необходимости неначатые (`new`) могут переранжироваться бэкендом под новые баллы доменов.
   - Если ранее план был в статусе `stage_done`, а по новому замеру появились релевантные рекомендации — до 2 первых становятся `new`, `plan_status` возвращается в `active`.

#### 6.3. Строгая стейт-машина 2 активных слотов и лимита «Не подошла»
- **Инвариант видимости:** фронтенд **никогда** не получает записи со статусом `pending`, длину очереди `pending` или номер шага.
- **Инвариант 2 активных слотов (`active[]`, `maxItems: 2`):**
  - У пользователя одновременно открыто **до 2 активных рекомендаций** (в статусе `new` или `in_progress`). Обе активные рекомендации можно взять в работу одновременно (`in_progress`).
  - Когда пользователь сохраняет результат по одной из активных рекомендаций (`POST /recommendations/{id}/result`), если в очереди `pending` есть ещё невыданные рекомендации, сервер автоматически выдаёт следующую (`status = "new"`), восстанавливая 2 активных слота, и возвращает её в `ResultOutcome.next`.
  - Если `pending` пуст, но второй активный слот ещё открыт — план остаётся `active` с 1 карточкой; когда завершены все активные слоты (`active == []`), `plan_status` переходит в `stage_done` (`kind = "stage_done"` → экран `S14`).
  - Порядок в `active[]`: возвращённая рекомендация (`returned = true`) всегда идёт первой, затем в порядке `queue_order`.
- **Чек-лист (`checklist`):**
  - `total` = количество пунктов в плоском массиве `checklist` данной рекомендации.
  - `checked` = количество отмеченных пользователем пунктов `checklist`.
  - Попытка отметить пункт (`PUT /recommendations/{id}/items/{item_id}`) при статусе рекомендации `!= in_progress` возвращает `409 Conflict` (`code: "not_in_progress"`).
- **Месячный лимит «Не подошла» (`monthly_not_fit_used`, максимум 2 в месяц):**
  - В таблице `user_plans` хранится `monthly_not_fit_used` (`0..2`), `not_fit_left = max(0, 2 - monthly_not_fit_used)`.
  - Когда пользователь сохраняет результат `not_fit` у рекомендации, которая до этого имела статус `new`, `in_progress`, `helped` или `partial` **и НЕ находится в режиме `returned = true`**, счётчик `monthly_not_fit_used` увеличивается на `1`. Если `monthly_not_fit_used >= 2`, возвращается `409` (`code: "not_fit_limit"`).
  - Если пользователь нажал «Отложить снова» (`POST /recommendations/{id}/postpone`) у возвращённой рекомендации (`returned = true`), статус возвращается в `not_fit`, `returned = false`, **счётчик `monthly_not_fit_used` НЕ увеличивается**.
  - Если пользователь изменил результат пройденной рекомендации с `not_fit` на `helped` или `partial`, потраченный слот в текущем месяце не возвращается, но:
  - **При завершении повторной анкеты через месяц (`POST /survey/finish` для `cycle_number >= 2`) `monthly_not_fit_used` обнуляется в `0` (`not_fit_left = 2`)!**
- **Возврат отложенной (`POST /recommendations/{id}/retry`):**
  - Одновременно в работе может быть не более **одной** возвращённой (`returned = true`) рекомендации. Если другая возвращённая уже в работе — возвращается `409 Conflict` (`code: "retry_already_active"`).
- **Расчёт объекта `actions` на карточке рекомендации (`GET /recommendations/{id}`):**
  - `take`: `status == "new"`
  - `check`: `status == "in_progress"`
  - `result`: `status in ("in_progress", "helped", "partial")`
  - `not_fit`: `(not_fit_left > 0) and (status in ("new", "in_progress", "helped", "partial"))`
  - `retry`: `status == "not_fit"` И `(нет другой возвращённой рекомендации в статусе in_progress)`
  - `can_return` (на `Plan`): `true`, если в `passed[]` есть хотя бы одна рекомендация со статусом `not_fit` И нет другой возвращённой (`returned = true`) в статусе `in_progress`
  - `postpone`: `status == "in_progress" and returned == true`
- **Расчёт `week` («Неделя N»):** `floor((today - user.created_at.date).days / 7) + 1` (минимум `1`).

---

### Модуль 7 и 8. Раздел «Полезное», ИИ-чат (RAG), продление (пилот) и уведомления команде

#### 7.1. Раздел «Полезное» (`/knowledge/articles`, бывшая «База знаний»)
- Таблица `knowledge_articles` (`id`, `slug`, `category`, `read_time`, `title`, `subtitle`, `lead`, `sections` JSONB, `takeaway`, `sort_order`, `is_published`).
- Эндпоинты требуют только валидной сессии пользователя (`profile_status` может быть `none`).
- **Объём пилота v2:** в интерфейсе отображаются **3 опубликованные статьи** без поиска и фильтра по рубрикам. Параметры `category` и `q` в `GET /knowledge/articles` опциональны и могут быть включены после пилота при расширении библиотеки.

#### 7.2. Продление поддержки в пилоте (`pay` → `wip`)
- После экрана итогов месяца (`S8d` / `S8c`) пользователь попадает на выбор периода (`14 дней — 1 490 ₽`, `30 дней — 2 990 ₽`, `90 дней — 6 990 ₽`).
- **В пилоте v2 платёжный шлюз не интегрируется:** нажатие на любой период открывает экран-заглушку «Сервис в разработке» (`wip`) и отправляет событие аналитики `POST /events` с `name = "tariff_selected"` и `payload = {"period_days": 14 | 30 | 90, "price_rub": 1490 | 2990 | 6990}` для замера спроса.

#### 7.3. ИИ-чат (`POST /chat/messages`) — контракт UI и зона решения бэкенда
**Что фиксируется в контракте UI ↔ Бэкенд:**
1. **Идемпотентность:** уникальное ограничение `(user_id, client_id)` — при повторной отправке после обрыва связи (`Повторить`) не создавать дубль.
2. **Контекст запроса:** фронтенд может передать `context` (например, `{type: "recommendation", id, title}`, если пользователь нажал иконку чата в шапке рекомендации `S12`).
3. **Типы ответов (`kind`), под которые уже готовы состояния в макетах (`V-M-C4-C7`):**
   - `answer` — обычный ответ (поддерживает Markdown-абзацы и списки, кнопки «Полезно» / «Неполезно» / «Копировать»);
   - `urgent` — обведённая плашка срочной темы (макет `C7`: *«Это требует очной помощи. Обратитесь в ветеринарную клинику.»*, без кнопок оценки);
   - `off_topic` — ответ на вопрос не про собаку (макет `C5`);
   - `no_answer` — нет ответа в материалах (макет `C6`).
4. **Ошибки и таймаут:** при таймауте генерации вернуть `504` (`code: "E24"`), сохранив сообщение пользователя, чтобы сработала кнопка «Повторить».
5. **Оценка ответов (`PUT /chat/messages/{id}/feedback`):** сохраняет `rating` (`up` / `down`) и текст комментария из шторки «Что не так?».

> **Внутренние возможности ИИ-чата и алерты команде определяет бэкенд** (см. раздел 6 «Открытые вопросы к бэкенду» ниже).

---

## 4. Схема базы данных (PostgreSQL — целевая модель)

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  partner_code TEXT,
  cohort TEXT NOT NULL DEFAULT 'pilot' CHECK (cohort IN ('pilot','paid_partner','organic')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE auth_otp_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts SMALLINT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_otp_email_created ON auth_otp_codes (email, created_at DESC);

CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  consent_version TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE dog_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  pseudo_id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(), -- dog_pseudo_id для обезличенной выгрузки пилота (152-ФЗ)
  status TEXT NOT NULL DEFAULT 'none' CHECK (status IN ('none','partial','done')),
  name TEXT,
  name_genitive TEXT,
  age TEXT,
  sex TEXT CHECK (sex IN ('male','female')),
  home_since DATE,
  origin TEXT,
  first_dog TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE survey_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cycle_number INTEGER NOT NULL, -- 1 = первичная, 2+ = ежемесячные повторные
  status TEXT NOT NULL DEFAULT 'started' CHECK (status IN ('started','done')),
  farthest_position TEXT,
  intake_json JSONB,         -- SurveyIntake (цикл 1) или RecheckIntake (цикл >= 2)
  free_answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  domain_scores_json JSONB,  -- {"Excitability": 4.5, "Separation_related_behavior": 6.5, ...}
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  UNIQUE (user_id, cycle_number)
);

CREATE TABLE survey_answers (
  cycle_id UUID NOT NULL REFERENCES survey_cycles(id) ON DELETE CASCADE,
  question_id SMALLINT NOT NULL CHECK (question_id BETWEEN 1 AND 42),
  raw_value TEXT NOT NULL CHECK (raw_value IN ('0','1','2','3','4','X')),
  scored_value SMALLINT, -- 0, 3, 5, 7, 10 или NULL для X
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (cycle_id, question_id)
);

CREATE TABLE portraits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cycle_id UUID NOT NULL REFERENCES survey_cycles(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('building','ready','failed')),
  blocks_json JSONB, -- [{title, text}, ...]
  model_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE dynamics_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  curr_cycle_id UUID NOT NULL REFERENCES survey_cycles(id) ON DELETE CASCADE,
  prev_cycle_id UUID NOT NULL REFERENCES survey_cycles(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('building','ready','failed')),
  summary TEXT,
  unchanged_count SMALLINT NOT NULL DEFAULT 0,
  changes_json JSONB NOT NULL DEFAULT '[]'::jsonb, -- до 3 значимых изменений в шкале 0–4
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ux_lite_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dog_pseudo_id UUID NOT NULL REFERENCES dog_profiles(pseudo_id) ON DELETE CASCADE,
  cycle_number INTEGER NOT NULL CHECK (cycle_number >= 2),
  status TEXT NOT NULL CHECK (status IN ('submitted','skipped')),
  q1_usefulness SMALLINT CHECK (q1_usefulness BETWEEN 1 AND 5),
  q2_ease SMALLINT CHECK (q2_ease BETWEEN 1 AND 5),
  score_total NUMERIC(5,2),      -- (q1 + q2 - 2) / 8 * 100
  score_usefulness NUMERIC(5,2), -- (q1 - 1) * 25
  score_ease NUMERIC(5,2),       -- (q2 - 1) * 25
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, dog_pseudo_id, cycle_number),
  CHECK (
    (status = 'submitted' AND q1_usefulness IS NOT NULL AND q2_ease IS NOT NULL)
    OR (status = 'skipped' AND q1_usefulness IS NULL AND q2_ease IS NULL)
  )
);

CREATE TABLE categories_catalog (
  code TEXT PRIMARY KEY CHECK (code IN ('home','rest','outside','unfamiliar','familiar','general','health','other')),
  title TEXT NOT NULL,
  color TEXT NOT NULL,       -- HEX (#cfe8f8, #dedaf7, ...)
  image_url TEXT NOT NULL    -- URL SVG-иллюстрации (cat-*.svg)
);

CREATE TABLE recommendations_catalog (
  id TEXT PRIMARY KEY, -- UUID или slug из hvostun.pro
  category TEXT NOT NULL REFERENCES categories_catalog(code),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  base_priority SMALLINT NOT NULL DEFAULT 0,
  trigger_domains_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  content_json JSONB NOT NULL -- {why_for_dog, description, checklist:[{id,text}], timeline, criteria}
);

CREATE TABLE user_plans (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'preparing' CHECK (status IN ('preparing','active','stage_done')),
  monthly_not_fit_used SMALLINT NOT NULL DEFAULT 0 CHECK (monthly_not_fit_used BETWEEN 0 AND 2),
  recheck_due_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recommendation_id TEXT NOT NULL REFERENCES recommendations_catalog(id),
  queue_order INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','new','in_progress','helped','partial','not_fit')),
  returned BOOLEAN NOT NULL DEFAULT FALSE,
  checked_items_json JSONB NOT NULL DEFAULT '{}'::jsonb, -- {"i1": true, "i2": true}
  comment TEXT,
  issued_at TIMESTAMPTZ,
  taken_at TIMESTAMPTZ,
  result_at TIMESTAMPTZ,
  UNIQUE (user_id, recommendation_id)
);

CREATE TABLE knowledge_articles (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL REFERENCES categories_catalog(code),
  read_time TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  lead TEXT NOT NULL,
  sections_json JSONB NOT NULL,
  takeaway TEXT NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id TEXT,
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  text TEXT NOT NULL,
  kind TEXT CHECK (kind IN ('answer','off_topic','no_answer','urgent')),
  context_json JSONB, -- {type, id, title}
  rating TEXT CHECK (rating IN ('up','down')),
  feedback_comment TEXT,
  assistant_version TEXT,
  books_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_id)
);

CREATE TABLE analytics_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  screen TEXT,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 5. Чек-лист обязательных автотестов для бэкенда

При генерации бэкенда (вручную или с помощью ИИ-агента) обязательно покрыть автотестами следующие сценарии:
1. **OTP и регистрация:** новый email создаёт пользователя с `onboarding_completed = false` (`is_new_user = true`); повторный вход того же email не показывает онбординг повторно; 6-я неверная попытка ввода кода отклоняется (`E2`); частые запросы кода дают `429 E3`.
2. **Доступ к разделу «Полезное»:** пользователь сразу после `POST /auth/otp/verify` при `profile_status = none` успешно получает `GET /knowledge/articles` (3 статьи пилота).
3. **Запрет редактирования профиля в пилоте:** после успешного `POST /profile` (`status = done`) повторный `POST /profile` возвращает `409 profile_already_completed`.
4. **Скоринг 15 доменов и «Итоги месяца» (`DynamicsReport`):**
   - вопросы 27 и 28 инвертируются, ответы `X` исключаются из знаменателя; если все вопросы домена = `X`, балл домена = `null`;
   - в `GET /dynamics/latest` значения `prev_score` и `curr_score` строго в диапазоне `0..4`, длина массива `changes` строго `<= 3`;
   - если ни один домен не превысил порог значимости, возвращается `changes: []` (`200 OK`).
5. **Очередь 30–40 рекомендаций, 2 активных слота и приватность будущих шагов:**
   - при старте плана открываются сразу **2 рекомендации** в `active[]`; обе можно одновременно перевести в `in_progress`, и `GET /me` отражает `plan_active_counts: {in_progress: 2, new: 0}`;
   - после сохранения результата по одной рекомендации из `pending` выдаётся следующая, чтобы в `active[]` снова было до 2 карточек;
   - `GET /plan` никогда не возвращает `pending`; `GET /recommendations/{pending_id}` возвращает `404`.
6. **6-блочная структура и плоский чек-лист:** каждая карточка `GET /recommendations/{id}` содержит обязательные `title`, `why_for_dog`, `description`, `checklist`, `criteria` и опциональное `timeline` (`string | null`); попытка отметить пункт до `POST .../take` возвращает `409 not_in_progress`.
7. **Месячный лимит «Не подошла» и возврат отложенных:**
   - 1-й и 2-й `not_fit` уменьшают `not_fit_left` (`2 → 1 → 0`), 3-й в том же месяце возвращает `409 not_fit_limit`;
   - `POST .../retry` блокируется (`409 retry_already_active`), только если другая возвращённая (`returned = true`) уже находится в работе;
   - `POST .../postpone` у возвращённой рекомендации возвращает её в `not_fit`, **не меняя** `not_fit_left`;
   - завершение повторной анкеты (`POST /survey/finish`, `cycle >= 2`) сбрасывает `not_fit_left` обратно в **`2`**!
8. **ИИ-чат и аналитика продления:** повторная отправка сообщения с тем же `client_id` не дублирует запись; выбор тарифа продления пишется в `analytics_events` (`tariff_selected` с `price_rub: 1490 | 2990 | 6990`); если бэкенд включает классификатор `urgent` / `off_topic` / `no_answer`, ответы приходят с соответствующим полем `kind`.
9. **UX-Lite (`POST /feedback/ux-lite`), маршрутизация Варианта А и first-touch атрибуция:**
   - first-touch `attribution` (`utm_*`, `partner_code`) и `cohort` сохраняются при первой регистрации и не перезаписываются при повторном входе;
   - `POST /survey/finish` для `cycle_number = 2` при отсутствии записи в `ux_lite_responses` возвращает `next_screen: "uxlite"` и выставляет `me.ux_lite_status = "pending"`;
   - `POST /feedback/ux-lite` с `status = "submitted"`, `q1_usefulness = 4`, `q2_ease = 5` сохраняет `score_total = 87.50`, `score_usefulness = 75.00`, `score_ease = 100.00` (без округления до целого) и переводит `me.ux_lite_status` в `"submitted"`;
   - `POST /feedback/ux-lite` с `status = "skipped"`, `q1_usefulness = null`, `q2_ease = null` переводит `me.ux_lite_status` в `"skipped"`;
   - повторная отправка за тот же `cycle_number` возвращает `409 ux_lite_already_completed`; оценки вне `1..5` или несогласованные со `status` — `422`; попытка отправить до завершения повторного замера — `409 recheck_not_due`;
   - обезличенный экспорт пилота соединяет `ux_lite_responses` и `domain_scores_json` по `(dog_pseudo_id, cycle_number)` с `cohort` и не содержит email или других ПДн.

---

## 6. Открытые вопросы и зона решений бэкенд-разработчика

Ниже перечислены вопросы, которые **не навязываются продуктовым контрактом** и остаются на решение бэкенд-команды (с ориентирами из макетов):

1. **ИИ-чат — возможности и ограничения в пилоте:**
   - Какие из заложенных в макетах `V-M-C4-C7` типов ответов (`answer`, `urgent` для экстренных вет-случаев `C7`, `off_topic` для вопросов не про собаку `C5`, `no_answer` при отсутствии ответа в материалах `C6`) реализуем в пилоте?
   - Какой контекст (профиль, портрет, итоги месяца, прикреплённая рекомендация `S12`, глубина истории сообщений) и какую базу знаний/книг подключаем к LLM?
   - Как обрабатываем таймауты генерации (`E24`)?
2. **Уведомления команде по фидбеку:**
   - Нужна ли в пилоте автоматическая отправка комментариев «Не подошла» и дизлайков ИИ-чата («Что не так?») команде в Telegram/Slack, или достаточно хранения в БД / админке?
3. **Алгоритм ранжирования и наполнение 6-блочных рекомендаций:**
   - Как именно ранжируется очередь рекомендаций по результатам C-BARQ (приоритеты базовых и целевых рекомендаций, переранжирование хвоста после повторного замера)?
   - Как формируются тексты 6 блоков (`title`, `why_for_dog`, `description`, `checklist`, `timeline`, `criteria`) — предзаполняются в админке, структурируются из существующих записей `hvostun.pro` или частично догенерируются LLM под конкретную собаку (например, `why_for_dog`)?
4. **Порог значимости в «Итогах месяца» (`GET /dynamics/latest`):**
   - Какой порог сдвига по шкале `0–4` считаем значимым и как выбираем топ-3 домена при > 3 значимых изменениях? (Фронтенд гарантированно отображает не более 3 доменов в формате `было → стало / 4`.)
5. **Параметры безопасности OTP и сессии:**
   - Финальные значения TTL для 6-значного кода (ориентир: 10 мин), паузы повторной отправки (`resend_after_sec`, ориентир: 45 с), лимита попыток (`E3`) и длительности сессии (ориентир: 30 дней; при истечении фронт уже поддерживает экран `E5` «Сессия закончилась»).
