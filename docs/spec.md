# ТЗ: @redkern/node-red-flow-folders

Статус: чернетка (2026-12-08, Yehor Roshcha). Формат як у ТЗ інших пакетів redkern: кожна вимога має спосіб
перевірки, `npm run verify:requirements` звіряє посилання на `FLD-*` у коді, тестах і README.

## 1. Мета

Навігація по великих інстансах Node-RED (найбільший має 180 tabs): папки для tabs до 3 рівнів, теги, власник,
фокус на папці, швидкий перехід. Замінює `@yroshcha/node-red-plugin-grouped-flows`.

## 2. Дефекти grouped-flows, які ТЗ закриває

| № | Дефект | Вимога |
| --- | --- | --- |
| D1 | Група зберігається нестандартним полем `group` на tab, яке потрапляє у flows.json через патч `XMLHttpRequest.prototype.open/send` і переписування тіла `POST /flows` | FLD-STORE-1 |
| D2 | Читає і підміняє core tab bar у DOM; зламався на NR5, де tab bar переїхав у header | FLD-UI-1 |
| D3 | Поле `group` губиться при export/import tab-а | FLD-STORE-4 |
| D4 | README описує серверний файл `nr-grouped-flows-groups.json`, якого в коді немає | README |
| D5 | Лише 2 рівні, без тегів і власника | FLD-MOD-* |

## 3. Неймінг

| Що | Значення |
| --- | --- |
| npm / GitHub | `@redkern/node-red-flow-folders` / `redkern/node-red-flow-folders` |
| Тип пакета | editor plugin + одна config-нода |
| ID плагіна | `redkern-flow-folders` |
| Config-нода | `redkern-flow-folders-layout` |
| Actions | `redkern-flow-folders:switch`, `:next`, `:prev`, `:clear-focus`, `:assign` |
| Логи | `[redkern:folders]` |
| Вимоги | `FLD-*` |

Назва «folders», а не «groups», бо в Node-RED уже є node groups. Node.js ^22, ^24 or >=26; Node-RED >= 4.1.0 < 6.0.0.

## 4. Зберігання

- FLD-STORE-1. Розкладка зберігається в одній config-ноді `redkern-flow-folders-layout` (глобальна, без `z`,
  `hasUsers: false`), штатно у flows.json. Ніяких патчів транспорту, нестандартних полів на tab і серверних файлів.
  *Перевірка:* integration (deploy, перезапуск, розкладка на місці), рев'ю.
- FLD-STORE-2. Рантайм-частина config-ноди нічого не робить (порожній конструктор після `createNode`); воркери
  отримують її з Git без витрат. *Перевірка:* unit.
- FLD-STORE-3. На інстанс одна layout-нода. Якщо їх кілька (наприклад, після імпорту), використовується та, що має
  менший ID, решта показуються в sidebar з пропозицією злити. *Перевірка:* integration.
- FLD-STORE-4. Export tab-а через меню плагіна додає до експорту фрагмент layout-ноди з його записом; import такого
  фрагмента зливає запис у наявну layout-ноду, а не створює другу. Звичайний core export працює як завжди.
  *Перевірка:* integration.
- FLD-STORE-5. Зміни розкладки проходять через `RED.history` (undo/redo) і `RED.nodes.dirty(true)`, деплояться як
  звичайна зміна config-ноди; при «Modified nodes» deploy перезапускається лише вона. *Перевірка:* integration.
- FLD-STORE-6. Зі splitter-ом розкладка лежить в одному файлі `src/config-nodes/<slug>--<id>.json`; перегрупування
  tabs не змінює файли tabs. *Перевірка:* integration зі splitter.

## 5. Модель

Поле `layout` config-ноди:

```json
{
  "version": 1,
  "maxDepth": 2,
  "tabs": {
    "a1b2c3d4e5f6a7b8": { "path": "CRM/Rider", "tags": ["sox", "critical"], "owner": "arthur", "runbook": "https://..." }
  },
  "folders": {
    "items": {
      "CRM": { "order": 10, "color": "#c0392b" },
      "CRM/Rider": { "order": 20 }
    },
    "tagCatalog": {
      "sox": "SOX",
      "critical": "Critical"
    }
  }
}
```

- FLD-MOD-1. `path` складається з сегментів через `/`, кожен 1-40 символів без `/`; глибина не більша за `maxDepth`.
  `maxDepth` дорівнює 2 за замовчуванням, дозволено 1-3. *Перевірка:* unit.
- FLD-MOD-2. Зменшення `maxDepth` не видаляє дані: глибші шляхи показуються згорнутими до дозволеної глибини з
  попередженням у sidebar. *Перевірка:* unit.
- FLD-MOD-3. `tabs.*.tags` містить до 10 ID з `folders.tagCatalog`; ID відповідають
  `^[a-z0-9][a-z0-9-]{0,31}$`, а значення каталогу — підписи 1-64 символи; ID стабільний, підпис можна змінювати.
  `owner` — вільний текст до 64 символів,
  не прив'язаний до Node-RED `adminAuth`; `runbook` лише `https:`. *Перевірка:* unit.
- FLD-MOD-4. Записи для неіснуючих tabs прибираються при відкритті редактора і при видаленні tab-а, через
  `RED.history`, щоб не лишати сміття у flows.json. *Перевірка:* integration.
- FLD-MOD-5. Контракт `layout.version: 1` публічний: його читають `flow-metrics` (лейбл `folder`, PRM-FLW-15) і
  `flow-atlas`. Несумісна зміна лише зі збільшенням `version`. JSON Schema в пакеті (`schema/layout.schema.json`).
  *Перевірка:* валідація схемою в тестах.
- FLD-MOD-6. Tab без запису вважається «Без папки» і показується в корені. *Перевірка:* unit.
- FLD-MOD-7. `folders.items` зберігає папки за повним шляхом, а `folders.tagCatalog` — спільний каталог ID тегів та
  їхніх підписів. Tab може посилатися лише на наявні ID; видалення тегу, який використовується, блокується до зняття
  його з tabs. Невідомі ID з імпортованої або старої розкладки не видаляються автоматично і показуються як
  попередження. *Перевірка:* unit, integration.

## 6. Editor

- FLD-UI-1. Лише публічні або стабільні editor API: `RED.sidebar.addTab`, `RED.actions`, `RED.keyboard`,
  `RED.workspaces`, `RED.nodes`, `RED.history`, `RED.view.reveal`. Core tab bar не підміняється і не переписується.
  *Перевірка:* рев'ю, editor smoke на NR 4.1 і 5.x у CI.
- FLD-UI-2. Sidebar «Folders»: дерево папок, лічильник tabs, маркери tab-а (changed, disabled, locked), фільтр за
  тегом і власником, керування каталогом тегів, пошук за назвою tab-а. Клік відкриває tab. *Перевірка:* рев'ю.
- FLD-UI-3. Drag-and-drop tabs між папками і перейменування, створення, видалення папок у sidebar; видалення папки
  переносить її tabs у батьківську. *Перевірка:* рев'ю, unit на операції з моделлю.
- FLD-UI-4. Фокус на папці: показані лише tabs цієї гілки, решта приховані через `RED.workspaces.hide/show`.
  Зняття фокусу відновлює стан приховування, який був до фокусу. *Перевірка:* integration, рев'ю.
- FLD-UI-5. Швидкий перехід `redkern-flow-folders:switch` (quick-pick з повним шляхом і нечітким пошуком),
  `:next`/`:prev` по tabs у межах фокусу. Клавіші за замовчуванням не займаються, лише пропонуються в README.
  *Перевірка:* рев'ю.
- FLD-UI-6. Поле «Folder» і теги в діалозі властивостей tab-а, якщо editor дає стабільну точку розширення (spike);
  інакше лише через sidebar і action `:assign`. *Перевірка:* рев'ю.
- FLD-UI-7. Колір папки показується в sidebar; на tab bar лише як необов'язковий CSS-клас на елементі tab-а, без
  зміни структури DOM. Якщо елемент не знайдено, нічого не відбувається. *Перевірка:* рев'ю на NR 4.1 і 5.x.
- FLD-UI-8. Вигляд за дизайн-кодом екосистеми; рядки в message catalog (en-US, uk). *Перевірка:* `check:editor`.

## 7. Міграція з grouped-flows

- FLD-MIG-1. Кнопка «Import from grouped-flows»: для tabs з полем `group` створює записи з `path = group`, прибирає
  поле `group` з tabs і показує підсумок. Одна операція в `RED.history`. *Перевірка:* integration на фікстурі.
- FLD-MIG-2. Якщо встановлено обидва плагіни, flow-folders показує попередження і не робить фокус, щоб не
  конфліктувати з чужим tab bar. *Перевірка:* integration.

## 8. Відповідність стандартам

- FLD-NR-1. Правила [Node-RED Creating Nodes](https://nodered.org/docs/creating-nodes/) за переліком KIT-NR-1..17
  стандарту kit; `npx node-red-dev validate` у CI без помилок. Код `.html` в IIFE. *Перевірка:* CI.

## 9. Критерії приймання

1. Розкладка переживає deploy, рестарт і перехід master → воркер через Git без змін у флоу.
2. Перегрупування 50 tabs змінює рівно один файл у `src/` (splitter).
3. Фікстура 180 tabs, `maxDepth: 3`: sidebar відкривається менше ніж за 300 мс, фокус перемикається без відчутної
   затримки.
4. Undo повертає розкладку після будь-якої операції в sidebar.
5. Міграція з фікстури grouped-flows дає ту саму групу для кожного tab-а і прибирає поле `group`.
6. Однакова поведінка на NR 4.1 і 5.x (editor smoke у CI).

## 10. Етапи

| Версія | Обсяг |
| --- | --- |
| 1.0.0-alpha.1 | config-нода, модель, sidebar-дерево, призначення tabs |
| 1.0.0-beta.1 | фокус, quick-pick, drag-and-drop, теги, власник, runbook, міграція |
| 1.0.0-rc.1 | перевірка на копіях продових флоу 4 інстансів |
| 1.0.0 | продакшн-реліз |

## 11. Spike перед alpha.1

1. Де NR 4.1 і 5.x зберігають стан `RED.workspaces.hide` (локально в браузері чи в налаштуваннях користувача) і чи
   переживає він перезавантаження; від цього залежить, чи фокус персональний.
2. Чи є стабільна точка розширення діалогу властивостей tab-а (FLD-UI-6).
3. Чи config-нода з `hasUsers: false` не дає попереджень «unused config» на обох версіях.

Фокус використовує `RED.workspaces.isHidden`, `hide`, і `show` для збереження початкової видимості. Додавання tabs
під час фокусу підхоплюється подіями `workspace:add`; зняття фокусу відновлює попередній стан. Міграція grouped-flows
записує зміни layout і полів `group` в одну подію `RED.history` типу `multi`.

## 12. Відступи (KIT-NR-17)

Поки немає.

## 13. Прийняті рішення

- Каталог тегів спільний для інстансу і зберігається в `layout.folders.tagCatalog`; tabs зберігають стабільні ID тегів.
- `owner` — довільний текст, не пов'язаний з `adminAuth`.
