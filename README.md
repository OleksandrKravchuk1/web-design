# Dev Tools Showcase — мікроутиліти для розробників

Курсовий проєкт з дисципліни «Веб-технології та веб-дизайн» (КПІ ім. Ігоря Сікорського, ННІ ПСА).
Тема **№ 7 — Dev Tools Showcase**. Сторінки: **Home**, **Tools list**, **Tool details (демо)**, **About**.
Дані: `tools`, `categories`, `snippets` (`api/db.json`, префікс `t7_`).

Основа — стартовий шаблон курсу [web-template-2025](https://github.com/MarkovDmitriy/web-template-2025).
Збірка — **Vite** (Webpack-частину шаблону прибрано, щоб не підтримувати дві збірки).

## Запуск

Дані застосунку віддає локальний json-server, тому потрібні **два процеси: API і фронтенд**.

```bash
npm install

npm run dev        # обидва разом: json-server (http://localhost:5174) + Vite (http://localhost:5173)

npm run api        # лише API (json-server, --delay 300)
npm run dev:vite   # лише фронтенд

npm run lint       # ESLint + stylelint
npm run build      # lint → перевірка шаблонів → vite build → валідація HTML і посилань
npm run preview    # перегляд зібраного dist/ (API має бути запущений окремо)
```

Адресу API можна змінити змінною середовища `VITE_API_URL` під час збірки або запуску Vite
(за замовчуванням `http://localhost:5174`).

## Live preview

https://oleksandrkravchuk1.github.io/web-design/ — публікується на GitHub Pages workflow-ом
`.github/workflows/deploy.yml` з гілки `main` (Settings → Pages → Source: **GitHub Actions**).

> json-server працює лише локально, тому на GitHub Pages каталог, деталі інструментів і форма не отримують
> даних (показується стан помилки з кнопкою Retry). **Для повної функціональності потрібен локальний запуск**
> командою `npm run dev`.

## Структура

```
index.html  tools.html  tool.html  about.html   # 4 сторінки (HTML + EJS-включення)
src/
  templates/partials/   # EJS: head, header, footer, tool-card, breadcrumbs, picture
  i18n/en.json uk.json  # словники; EJS бере англійський текст з en.json під час збірки
  data/site.json        # назва, версія, посилання на репозиторій
  js/                   # ЛР4: ES-модулі та класи (див. розділ «ЛР 4»)
  styles/               # SCSS, архітектура 7-1 (ЛР3)
public/images/          # адаптивні зображення (webp + jpg, кілька ширин)
api/                    # db.json, routes.json, API_MAP.md (json-server)
scripts/                # перевірки збірки: check-src.js, check-dist.js
```

---

## ЛР 2 — HTML-розмітка та семантика

Стилів немає навмисно: розмітка готова до ЛР3 — класи за **BEM** з префіксом `dt-`
(`dt-tool-card__title`, `dt-button--accent`), **жодних інлайнових стилів** (перевіряється скриптом під час збірки).

### Обов'язкова частина (6 балів)

| Вимога | Де виконано |
| --- | --- |
| Семантичні теги | `header`, `nav` (головна, хлібні крихти, пагінація, підвал, мова), `main`, `section`, `article` (картки, принципи, сторінка інструменту), `aside` (Home — блок приватності; Tool details — параметри, шпаргалка, гарантія приватності; About — заклик долучитися на GitHub), `footer` (сторінки й карток), а також `figure/figcaption`, `dl`, `time`, `data`, `kbd`, `output`, `details/summary`, `dialog` (Quick Find на Popover API) |
| Таблиці | `tool.html` — клавіатурні скорочення; `about.html` — бенчмарки (`caption`, `th scope`) |
| Форми | пошук у hero і Quick Find (`role="search"`), фільтри каталогу (`fieldset/legend`, radio, select, checkbox), робоча область JSON (`textarea`, `input type=file`, `output`), форма «Suggest a micro-tool» (валідація `required`, `autocomplete`, `aria-describedby`) |
| `picture` + `srcset` | ключове зображення — скріншот-превʼю робочої області в `tool.html`, через партіал `picture.ejs`: webp + jpg запасний варіант, `srcset`/`sizes`, **art direction** (окремий мобільний кадр для `max-width: 767px`), `width`/`height` проти CLS, `loading="lazy"` |
| `alt` і `aria-label` | змістовний `alt` у скріншота (перекладається через `data-i18n-attr`); `aria-label`/`aria-labelledby` для навігацій і кнопок, `aria-current="page"`, `aria-describedby` для кнопок Launch, `aria-pressed`, `aria-keyshortcuts` |
| Навігація відносними посиланнями | `./index.html`, `./tools.html`, `./tool.html?tool=…`, `./about.html`; зображення `images/…`; Vite `base: './'` — сайт працює і з підпапки GitHub Pages. Скрипт `scripts/check-dist.js` перевіряє, що **всі** відносні посилання й `srcset` ведуть на існуючі файли |

### Додаткова частина (до 10 балів)

- **Шаблонізатор EJS** (`vite.config.js` → плагін `devtools-ejs-pages`). Шапка, підвал, картка інструменту,
  хлібні крихти й `<picture>` — це партіали в `src/templates/partials`. Картки рендеряться з `api/db.json`,
  тобто з тих самих даних, які в ЛР4 віддаватиме json-server.
- **Мікророзмітка schema.org**: `SoftwareApplication` (картки й сторінка інструменту: name, description,
  applicationCategory, operatingSystem, softwareVersion, offers, author, license, screenshot, datePublished),
  `ItemList` (каталог), `BreadcrumbList`, `FAQPage` (About).
  *Починаючи з ЛР4 каталог рендериться в браузері з API, тому `ItemList` і розмітка карток на `tools.html`
  більше не генеруються; мікророзмітка лишилась на Home, Tool details і About.*

### Бонус (до 12 балів) — підготовка до i18n

- Увесь текст інтерфейсу позначено `data-i18n="ключ"`, атрибути — `data-i18n-attr="placeholder:ключ|aria-label:ключ"`.
- Англійський текст береться з `src/i18n/en.json` під час збірки (єдине джерело правди; неіснуючий ключ ламає збірку).
- `src/i18n/uk.json` + `src/js/core/i18n.js` — перемикач EN / UK у підвалі (`?lang=uk`, вибір запам'ятовується).
  Без JavaScript сторінки повністю працюють англійською.

### Доступність (додаткові бали)

Skip-link, один `h1` на сторінку і послідовні рівні заголовків, `label` для кожного поля,
Quick Find — це елемент `<dialog>` з атрибутом `popover`: відкривається кнопкою в шапці (`popovertarget`),
закривається кнопкою Close (`popovertargetaction="hide"`) або клавішею Esc — працює з клавіатури без жодного JS.

### Автоматичні перевірки (`npm run build`)

1. ESLint (конфіг перенесено на flat config ESLint 9 — `.eslintrc.cjs` шаблону ESLint 9 більше не читає)
   і stylelint для SCSS (з ЛР3).
2. `scripts/check-src.js` — немає `style=` / `<style>`, словники EN/UK мають однакові ключі.
3. `vite build`.
4. `html-validate` (рекомендований набір правил) для всіх сторінок `dist/`.
5. `scripts/check-dist.js` — битих посилань і зображень немає, усі `data-i18n` ключі існують.

---

## ЛР 3 — SCSS, адаптив, архітектура 7-1

Дизайн із ЛР1 (`DESIGN.md` макета: темна палітра, Inter + JetBrains Mono) оформлено засобами SCSS.
Стилі підключаються одним рядком у `src/js/main.js` (`import "../styles/main.scss"`), Vite компілює їх у CSS.

### Структура стилів

```
src/styles/
  main.scss        # лише @use, жодного правила
  abstracts/       # нічого не виводить у CSS
    _variables     #   кольори, шрифти, брейкпоінти, $space, радіуси, $duration / $easing
    _functions     #   rem(), space(), tint(), shade(), alpha()
    _mixins        #   media-up, container, flex, text-style, focus-ring, field, card,
                   #   eyebrow, lead, visually-hidden, transition, row / col
  vendors/         # @font-face для Inter і JetBrains Mono (npm @fontsource, латиниця + кирилиця)
  themes/          # _default — темна тема (фон, колір тексту, color-scheme)
  base/            # reset, typography, forms, tables, animations, utilities, print
  components/      # button, pill, tool-card, search, filters, breadcrumbs, fact, view-toggle,
                   # pagination, cta, panel, option, segmented, quick-find, faq, form, like
  layout/          # main (контейнер), skip-link, header, nav, footer, grid
  pages/           # home, catalog, details, item, about — лише секції однієї сторінки
```

Кожна папка має `_index.scss` з `@forward`; партіали підключають інструменти через `@use "../abstracts" as *`.
Порядок у `main.scss`: vendors → abstracts → themes → base → components → layout → pages
(layout стоїть після components, щоб шапка могла перевизначити кнопку в собі).

### Обов'язкова частина (6 балів)

| Вимога | Де виконано |
| --- | --- |
| 7-1, `@use` / `@forward`, без `@import` | усі 7 папок; `@import` заборонено правилом stylelint |
| BEM, вкладеність ≤ 2 рівнів | класи `dt-block__element--modifier` з ЛР2; stylelint перевіряє шаблон імені й глибину селекторів |
| Токени у змінних, без HEX у компонентах | `abstracts/_variables.scss`; у `components/`, `layout/`, `pages/` HEX, `rgb()` і назви кольорів заборонені stylelint |
| ≥ 4 міксини, ≥ 2 функції | `media-up`, `container`, `flex`, `text-style` (+ ще 9); `rem`, `space`, `tint`, `shade`, `alpha` |
| Mobile first, 360 / 768 / ≥ 1280 | базові стилі — для 360px, далі лише `min-width` через `media-up(md / lg)`; перевірено на 360, 768, 1280 без горизонтального скролу |
| Responsive images | `<picture>` + webp + `srcset` з ЛР2; у CSS пропорції через `aspect-ratio` (760/730 на мобільному, 1600/830 від 768px — під art direction) |
| `:focus-visible`, `prefers-reduced-motion` | міксин `focus-ring` на всіх інтерактивних елементах; reduced motion — у `base/_reset.scss` |

### Додаткова частина (до 10 балів)

- **Utility-класи** (`base/_utilities.scss`): `.mt-*`, `.mb-*`, `.p-*` генеруються циклом `@each` зі шкали `$space`;
  `.is-hidden`, `.visually-hidden`, `.text-muted`, `.text-center`.
- **Print** (`base/_print.scss`): без шапки, меню, фільтрів і кнопок, чорне на білому,
  біля зовнішніх посилань друкується адреса, картки не розриваються між сторінками.
- **Анімації**: `$duration` (fast / base / slow) + `$easing`, міксин `transition()`;
  `@keyframes dt-fade-in` (відповідь FAQ) і `dt-slide-up` (Quick Find, клас `.is-appearing`);
  картка піднімається при наведенні. Анімуються лише `opacity` і `transform`.

### Бонус (до 12 балів) — власний грід

Міксини `row($gutter)` і `col($span, $total: 12, $gutter)` (12 колонок, gutters через padding +
від'ємний margin ряду). Використано в сітці карток `dt-grid`: `col(12)` → `col(6)` від 768px → `col(4)` від 1280px.

### Доступність

Контраст тексту за WCAG AA, видимий фокус, `visually-hidden` замість `display: none` для підписів полів
(скрінрідер їх читає), стани беруться з ARIA-атрибутів: `aria-current="page"` (меню, пагінація),
`aria-pressed` (вигляд каталогу), `:has(:checked)` для вибраних фільтрів — без JavaScript.

---

## ЛР 4 — JS-інтерактивність та API (json-server)

**Стек:** ES-модулі та класи без UI-фреймворків (DOM — власними засобами), `axios`, `dayjs`,
`json-server@0.17.4`, Vite, SCSS, ESLint 9.

### Структура коду

```
src/js/
  main.js                       # точка входу
  api/http.js                   # HttpClient (axios): базовий URL, таймаут, єдиний формат помилок
  api/cache.js                  # RequestCache: TTL, localStorage, інвалідація
  api/endpoints.js              # адреси колекцій
  services/ItemService.js       # запити до інструментів: фільтри, сортування, X-Total-Count
  services/SuggestionService.js # POST пропозицій із форми
  services/LikeStore.js         # оптимістичне оновлення лайка і відкат
  views/ListView.js             # картки, скелетон, порожній стан, помилка
  views/DetailsView.js          # сторінка інструменту зі сніпетами
  views/FiltersView.js          # форма фільтрів, дебаунс пошуку
  views/FormView.js             # валідація, чернетка, відправка
  components/Paginator.js       # пагінація
  components/LikeButtons.js     # кнопки лайка
  controllers/                  # ToolsPage, Catalog, Details, Suggest
  router/HashRouter.js          # власний hash-роутер
  utils/                        # queryState (стан в URL), dom, format
  core/i18n.js                  # EN / UK
```

Поділ відповідальності: заміна бекенда зачіпає `HttpClient` та сервіси, але не views.

### Дані: `api/db.json`

| Колекція | Записів | Призначення |
| --- | --- | --- |
| `t7_tools` | 36 | головний список: `categoryId`, `local` (фільтри); `stars`, `likes`, `name`, `datePublished` (сортування) |
| `t7_categories` | 4 | Formatters, Encoders, Converters, Generators |
| `t7_snippets` | 72 | фрагменти коду інструменту (`toolId`) |
| `t7_suggestions` | 0 | колекція під форму (заповнюється через POST) |

Маршрути (`api/routes.json`, докладніше — [api/API_MAP.md](api/API_MAP.md)):
`GET /topic7/tools`, `GET /topic7/tools/:id`, `PATCH /topic7/tools/:id`, `GET /topic7/tools/:id/snippets`,
`GET /topic7/categories`, `GET /topic7/snippets`, `GET|POST /topic7/suggestions`.

Лайки та надіслані пропозиції записуються безпосередньо в `api/db.json`.
Повернути початкові дані: `git restore api/db.json`.

### Обов'язкова частина (6 балів)

| Вимога | Як виконано |
| --- | --- |
| Дані з API через http-клієнт | усі запити йдуть через `HttpClient`; views не викликають axios |
| Класова організація | `HttpClient`, `ItemService`, `ListView`, `Paginator` та інші класи |
| Фільтр, пошук, сортування | на сервері: категорія, «Client-side only», `q`; сортування за популярністю, лайками, датою, назвою |
| Пошук із дебаунсом | 300 мс; застарілий запит скасовується через `AbortController` |
| Пагінація | кількість сторінок із `X-Total-Count`; Prev / Next блокуються; 9, 18 або 36 на сторінку; зміна фільтра повертає на першу |
| Стан у URL | `?q=&category=&local=&sort=&page=&limit=`; працюють Back / Forward і поширення посилання |
| Форма з валідацією | «Suggest a micro-utility» (`about.html#suggest`): `required`, `pattern`, `type`, `min` / `max`, `minlength` / `maxlength`, `setCustomValidity` (лише https), власні повідомлення, `aria-invalid`, `aria-describedby` |
| Збереження даних форми | чернетка в `localStorage`, відправка POST; чернетка очищується лише після успіху |

### Додаткова частина (до 10 балів)

| Вимога | Як виконано |
| --- | --- |
| Кешування з інвалідацією | TTL 60 с, пам'ять + `localStorage`; PATCH скидає кеш інструментів, POST — пропозицій; помилки не кешуються |
| Стани завантаження і помилок | скелетони, `aria-busy`, порожній стан, `role="alert"` із кнопкою Retry |
| Hash-роутер | `tools.html#/list`, `#/item/:id`, сторінка «Page not found» для невідомого маршруту чи неіснуючого id |

### Бонус (до 12 балів)

**Лайк з оптимістичним оновленням і відкатом:** лічильник змінюється одразу, PATCH виконується у фоні,
при помилці значення повертається назад і з'являється повідомлення (`role="status"`).
Повторний клік знімає лайк; вподобане запам'ятовується в браузері.

### Як перевірити

| Сценарій | Дії |
| --- | --- |
| Стан у URL | задати фільтри → скопіювати адресу в нову вкладку → натиснути Back |
| Кеш | DevTools → Network: перезавантажити каталог протягом хвилини — запитів до API немає |
| Помилка і Retry | зупинити `npm run api`, очистити Local Storage, перезавантажити; запустити API і натиснути Retry |
| Відкат лайка | запустити `npm run api` і `npm run dev:vite` у різних терміналах, зупинити API, натиснути ♥ |
| Hash-роутер | відкрити `tools.html#/item/5` та `tools.html#/abc` |
| Форма | надіслати порожню; заповнити частково й перезавантажити; надіслати валідну |

### Обмеження

- PATCH передає нове значення лічильника, а не приріст: json-server не має атомарного інкременту.
- Ручні зміни в `db.json` стають видимими на сайті після завершення TTL кешу.
- Головна сторінка, як і раніше, генерується під час збірки з `db.json` (EJS); каталог, деталі та форма
  працюють з API.
- `tool.html` — статичний макет робочої області JSON Formatter.
