import type { FC, PropsWithChildren } from "hono/jsx";
import {
  STATUSES,
  type Book,
  type BookInput,
  type BookStatus,
} from "./store.js";

export interface BookFormData {
  values: BookInput;
  errors: string[];
}

export const EMPTY_BOOK_FORM: BookFormData = {
  values: { title: "", author: "", status: "to-read" },
  errors: [],
};

const STATUS_LABELS: Record<BookStatus, string> = {
  "to-read": "To read",
  reading: "Reading",
  finished: "Finished",
};

const Layout: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="color-scheme" content="light" />
      <title>{title} · My reading list</title>
      <style>{`
        :root {
          color: #292721;
          background: #f6f3ec;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          font-synthesis: none;
        }
        * { box-sizing: border-box; }
        body { margin: 0; min-width: 320px; }
        button, input, select { font: inherit; }
        button, a, input, select { -webkit-tap-highlight-color: transparent; }
        a { color: #365f52; }
        a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible {
          outline: 3px solid #d7945e;
          outline-offset: 3px;
        }
        .page { width: min(960px, calc(100% - 32px)); margin: 0 auto; padding: 56px 0 64px; }
        .hero { margin-bottom: 32px; }
        .eyebrow {
          margin: 0 0 8px;
          color: #88603e;
          font-size: 0.75rem;
          font-weight: 750;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }
        h1, h2, p { margin-top: 0; }
        h1 {
          max-width: 720px;
          margin-bottom: 12px;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(2.4rem, 7vw, 4.4rem);
          font-weight: 500;
          letter-spacing: -0.045em;
          line-height: 1.02;
        }
        .intro { max-width: 590px; margin-bottom: 0; color: #69645b; font-size: 1.05rem; line-height: 1.65; }
        .panel {
          padding: 24px;
          border: 1px solid #dfdbd1;
          border-radius: 16px;
          background: #fffdfa;
          box-shadow: 0 10px 30px rgb(61 52 38 / 5%);
        }
        .panel h2, .section-heading h2 { margin-bottom: 20px; font-size: 1.15rem; }
        .book-form { display: grid; grid-template-columns: 1fr 1fr 180px auto; gap: 16px; align-items: end; }
        .field { display: grid; gap: 7px; min-width: 0; }
        .field label, .status-form label { color: #565148; font-size: 0.82rem; font-weight: 650; }
        input, select {
          width: 100%;
          min-height: 44px;
          padding: 10px 12px;
          border: 1px solid #cfc9bc;
          border-radius: 8px;
          color: #292721;
          background: #fff;
        }
        input::placeholder { color: #918b80; }
        .button {
          display: inline-flex;
          min-height: 44px;
          align-items: center;
          justify-content: center;
          padding: 10px 17px;
          border: 1px solid transparent;
          border-radius: 8px;
          font-weight: 700;
          line-height: 1.2;
          text-decoration: none;
          cursor: pointer;
        }
        .button-primary { color: #fff; background: #365f52; }
        .button-primary:hover { background: #294b40; }
        .button-secondary { border-color: #cfc9bc; color: #3e3a33; background: transparent; }
        .button-secondary:hover { background: #eeeae1; }
        .button-danger { min-height: 40px; padding: 8px 12px; color: #8b382f; background: transparent; }
        .button-danger:hover { background: #f8e9e5; }
        .errors {
          margin: 0 0 20px;
          padding: 14px 18px 14px 34px;
          border-radius: 8px;
          color: #792f29;
          background: #f8e9e5;
          line-height: 1.5;
        }
        .collection { margin-top: 40px; }
        .section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
        .section-heading h2 { margin-bottom: 16px; font-size: 1.4rem; }
        .section-heading span { color: #777065; font-size: 0.9rem; }
        .summary { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-bottom: 20px; color: #69645b; font-size: 0.88rem; }
        .book-list { display: grid; gap: 14px; }
        .book-card {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 220px;
          gap: 20px 32px;
          padding: 22px 24px;
          border: 1px solid #dfdbd1;
          border-radius: 14px;
          background: #fffdfa;
        }
        .book-title { margin: 0 0 5px; font-family: Georgia, "Times New Roman", serif; font-size: 1.45rem; font-weight: 500; line-height: 1.25; overflow-wrap: anywhere; }
        .book-author { margin-bottom: 14px; color: #69645b; overflow-wrap: anywhere; }
        .status-badge {
          display: inline-block;
          padding: 4px 9px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 750;
          letter-spacing: 0.02em;
        }
        .status-to-read { color: #725126; background: #f3e8cd; }
        .status-reading { color: #28564b; background: #dcebe4; }
        .status-finished { color: #52505f; background: #e5e3eb; }
        .book-controls { display: grid; align-content: start; gap: 12px; }
        .status-form { display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: end; }
        .status-form .field { grid-column: 1 / -1; }
        .status-form .button { min-height: 40px; padding: 8px 12px; font-size: 0.85rem; }
        .book-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .book-actions form { margin: 0; }
        .edit-link { display: inline-flex; min-height: 40px; align-items: center; padding: 8px 12px; font-size: 0.9rem; font-weight: 700; text-decoration: none; }
        .edit-link:hover { text-decoration: underline; }
        .empty { padding: 38px 24px; border: 1px dashed #c9c2b5; border-radius: 14px; color: #69645b; text-align: center; }
        .empty p { margin-bottom: 0; }
        .narrow { max-width: 680px; }
        .back-link { display: inline-block; margin-bottom: 24px; font-weight: 650; text-decoration: none; }
        .back-link:hover { text-decoration: underline; }
        .page-heading { margin-bottom: 24px; font-size: clamp(2rem, 6vw, 3rem); }
        .form-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
        .message { color: #69645b; line-height: 1.6; }
        @media (max-width: 820px) {
          .book-form { grid-template-columns: 1fr 1fr; }
          .book-form .button { align-self: end; }
        }
        @media (max-width: 600px) {
          .page { width: min(100% - 24px, 960px); padding-top: 36px; }
          .panel { padding: 20px; }
          .book-form { grid-template-columns: 1fr; }
          .book-card { grid-template-columns: 1fr; padding: 20px; gap: 18px; }
          .book-controls { max-width: 320px; }
        }
      `}</style>
    </head>
    <body>
      <main class="page">{children}</main>
    </body>
  </html>
);

const BookForm: FC<{
  action: string;
  data: BookFormData;
  submitLabel: string;
  includeCancel?: boolean;
}> = ({ action, data, submitLabel, includeCancel = false }) => (
  <form action={action} method="post" class="book-form">
    {data.errors.length > 0 && (
      <ul class="errors" role="alert" style="grid-column: 1 / -1">
        {data.errors.map((error) => (
          <li>{error}</li>
        ))}
      </ul>
    )}
    <div class="field">
      <label for="title">Title</label>
      <input
        id="title"
        name="title"
        type="text"
        value={data.values.title}
        placeholder="Book title"
        required
        maxlength={200}
        autofocus={includeCancel}
      />
    </div>
    <div class="field">
      <label for="author">Author</label>
      <input
        id="author"
        name="author"
        type="text"
        value={data.values.author}
        placeholder="Author name"
        required
        maxlength={200}
      />
    </div>
    <div class="field">
      <label for="status">Status</label>
      <select id="status" name="status">
        {STATUSES.map((status) => (
          <option value={status} selected={data.values.status === status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>
    </div>
    {includeCancel ? (
      <div class="form-actions" style="grid-column: 1 / -1">
        <button type="submit" class="button button-primary">
          {submitLabel}
        </button>
        <a class="button button-secondary" href="/">
          Cancel
        </a>
      </div>
    ) : (
      <button type="submit" class="button button-primary">
        {submitLabel}
      </button>
    )}
  </form>
);

export function renderIndex(books: Book[], formData = EMPTY_BOOK_FORM) {
  const readingCount = books.filter((book) => book.status === "reading").length;
  const finishedCount = books.filter(
    (book) => book.status === "finished",
  ).length;

  return (
    <Layout title="My reading list">
      <header class="hero">
        <p class="eyebrow">Personal library</p>
        <h1>My reading list</h1>
        <p class="intro">
          A quiet place for books you want to read, books in progress, and
          books you have finished.
        </p>
      </header>

      <section class="panel" aria-labelledby="add-book-heading">
        <h2 id="add-book-heading">Add a book</h2>
        <BookForm action="/books" data={formData} submitLabel="Add book" />
      </section>

      <section class="collection" aria-labelledby="collection-heading">
        <div class="section-heading">
          <h2 id="collection-heading">Your books</h2>
          <span>
            {books.length} {books.length === 1 ? "book" : "books"}
          </span>
        </div>
        <div class="summary" aria-label="Reading list summary">
          <span>{readingCount} in progress</span>
          <span>{finishedCount} finished</span>
        </div>

        {books.length === 0 ? (
          <div class="empty">
            <p>Your list is empty. Add a book above to get started.</p>
          </div>
        ) : (
          <div class="book-list">
            {books.map((book) => (
              <article class="book-card">
                <div>
                  <h3 class="book-title">{book.title}</h3>
                  <p class="book-author">by {book.author}</p>
                  <span class={`status-badge status-${book.status}`}>
                    {STATUS_LABELS[book.status]}
                  </span>
                </div>
                <div class="book-controls">
                  <form
                    class="status-form"
                    action={`/books/${book.id}/status`}
                    method="post"
                  >
                    <div class="field">
                      <label for={`status-${book.id}`}>Reading status</label>
                      <select id={`status-${book.id}`} name="status">
                        {STATUSES.map((status) => (
                          <option
                            value={status}
                            selected={book.status === status}
                          >
                            {STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" class="button button-secondary">
                      Update status
                    </button>
                  </form>
                  <div class="book-actions">
                    <a class="edit-link" href={`/books/${book.id}/edit`}>
                      Edit book
                    </a>
                    <form action={`/books/${book.id}/delete`} method="post">
                      <button type="submit" class="button button-danger">
                        Remove
                      </button>
                    </form>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}

export function renderEdit(book: Book, data?: BookFormData) {
  const formData = data ?? {
    values: {
      title: book.title,
      author: book.author,
      status: book.status,
    },
    errors: [],
  };

  return (
    <Layout title={`Edit ${book.title}`}>
      <div class="narrow">
        <a class="back-link" href="/">
          Back to reading list
        </a>
        <h1 class="page-heading">Edit book</h1>
        <section class="panel">
          <BookForm
            action={`/books/${book.id}`}
            data={formData}
            submitLabel="Save changes"
            includeCancel
          />
        </section>
      </div>
    </Layout>
  );
}

export function renderMessage(title: string, message: string) {
  return (
    <Layout title={title}>
      <div class="narrow">
        <p class="eyebrow">My reading list</p>
        <h1 class="page-heading">{title}</h1>
        <p class="message">{message}</p>
        <a class="button button-primary" href="/">
          Return to reading list
        </a>
      </div>
    </Layout>
  );
}
