# My reading list

A small, local reading list built with Hono and TypeScript. The server renders complete HTML pages, and every action works with ordinary forms—no browser JavaScript is required.

## Features

- List books by title and author.
- Add and edit books.
- Move books between **To read**, **Reading**, and **Finished**.
- Remove books from the list.
- Save records in a local JSON file so they survive server restarts.
- Start with three fictional books when no data file exists.

## Requirements

- Node.js 22 or newer
- npm

## Run locally

Install the locked dependencies and start the development server:

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:3000>. The development server restarts when source files change.

To run the compiled server instead:

```sh
npm run build
npm start
```

## Local data

The first request creates `data/books.json` and seeds it with three books. Later changes are saved to the same file using a temporary file and an atomic rename. Removing every book leaves the list empty; restarting does not seed it again.

The data file is ignored by Git. To reset the list, stop the server, delete `data/books.json`, and start the server again. This discards the saved list.

Configuration is optional and uses environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP listening port |
| `HOST` | `127.0.0.1` | HTTP listening address |
| `BOOKS_FILE` | `data/books.json` | JSON data file, resolved from the current directory |

For example:

```sh
PORT=8080 BOOKS_FILE=storage/my-books.json npm run dev
```

## Checks

Run all automated checks:

```sh
npm run check
```

This runs strict TypeScript type checking, the Node test suite, and the production build. The tests use temporary data directories and do not modify the normal `data/books.json` file.

To run only the tests:

```sh
npm test
```

The six tests cover first-use seeding and persistence, the complete book round trip, invalid form input, HTML escaping, empty-list persistence, and missing pages or books.

## Verification performed

Using Node.js 22.23.4 and npm 10.9.8:

- `npm ci` completed successfully.
- `npm run check` passed, including all six tests and the production build.
- An HTTP smoke test against the compiled server passed for seeding, adding, editing, changing status, stopping and restarting with the edited data intact, and removing the added book.

## Source layout

- `src/app.ts` — HTTP routes and form validation
- `src/store.ts` — book model, seeds, and JSON-file persistence
- `src/views.tsx` — server-rendered pages and styles
- `src/server.ts` — local HTTP server entry point
- `test/app.test.ts` — application and persistence tests
