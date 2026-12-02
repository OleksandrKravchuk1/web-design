# Dev Tools Showcase API (json-server 0.17, topic 7)

Run (also part of `npm run dev`):
```bash
json-server --watch api/db.json --routes api/routes.json --port 5174
```

## Collections (`api/db.json`)

| Collection | Records | Purpose |
| --- | --- | --- |
| `t7_tools` | 36 | Main list: catalog, details, likes |
| `t7_categories` | 4 | Reference: Formatters, Encoders, Converters, Generators |
| `t7_snippets` | 72 | Code snippets per tool (`toolId`) |
| `t7_suggestions` | 0 | Filled by the "Suggest a micro-tool" form (POST) |

Tool fields used by the UI: `categoryId` and `local` (filters), `stars`, `likes`, `name`,
`datePublished` (sorting), `likes` (PATCH for the optimistic like).

## Routes (`api/routes.json`)

- `GET /topic7/tools` • `GET /topic7/tools/:id` • `PATCH /topic7/tools/:id` (`{ "likes": n }`)
- `GET /topic7/tools/:id/snippets`
- `GET /topic7/categories` • `GET /topic7/snippets`
- `GET/POST /topic7/suggestions`

> Routes use the wildcard form (`"/topic7/tools*": "/t7_tools$1"`): in json-server 0.17 a plain
> `"/topic7/tools": "/t7_tools"` rule returns 404 as soon as a query string (`?_page=…`) is added.
> The specific `/tools/:id/snippets` rule must stay above the `tools*` wildcard.

## Query parameters

- `_page`, `_limit` – pagination, total count in the `X-Total-Count` response header
- `_sort`, `_order` – sorting (`_sort=stars&_order=desc`)
- `q` – full-text search across all fields
- field filters – `?categoryId=2&local=true`

Examples:
- `/topic7/tools?_page=1&_limit=9&_sort=stars&_order=desc`
- `/topic7/tools?q=json&categoryId=1`
- `/topic7/tools?local=true&_sort=datePublished&_order=desc`
