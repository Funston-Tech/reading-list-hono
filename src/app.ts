import { Hono } from "hono";
import type { Context } from "hono";
import { BookStore, STATUSES, type BookStatus } from "./store.js";
import {
  renderEdit,
  renderIndex,
  renderMessage,
  type BookFormData,
} from "./views.js";

function textValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isBookStatus(value: unknown): value is BookStatus {
  return (
    typeof value === "string" &&
    (STATUSES as readonly string[]).includes(value)
  );
}

function readBookForm(body: Record<string, unknown>): BookFormData {
  const title = textValue(body.title);
  const author = textValue(body.author);
  const status = isBookStatus(body.status) ? body.status : "to-read";
  const errors: string[] = [];

  if (!title) {
    errors.push("Title is required.");
  } else if (title.length > 200) {
    errors.push("Title must be 200 characters or fewer.");
  }

  if (!author) {
    errors.push("Author is required.");
  } else if (author.length > 200) {
    errors.push("Author must be 200 characters or fewer.");
  }

  if (!isBookStatus(body.status)) {
    errors.push("Choose a valid reading status.");
  }

  return { values: { title, author, status }, errors };
}

function notFound(c: Context) {
  return c.html(
    renderMessage(
      "Book not found",
      "That book is no longer in your reading list. It may have been removed.",
    ),
    404,
  );
}

export function createApp(store: BookStore) {
  const app = new Hono();

  app.get("/", async (c) => {
    return c.html(renderIndex(await store.list()));
  });

  app.post("/books", async (c) => {
    const data = readBookForm(await c.req.parseBody());
    if (data.errors.length > 0) {
      return c.html(renderIndex(await store.list(), data), 400);
    }

    await store.create(data.values);
    return c.redirect("/", 303);
  });

  app.get("/books/:id/edit", async (c) => {
    const book = await store.get(c.req.param("id"));
    return book ? c.html(renderEdit(book)) : notFound(c);
  });

  app.post("/books/:id", async (c) => {
    const id = c.req.param("id");
    const book = await store.get(id);
    if (!book) {
      return notFound(c);
    }

    const data = readBookForm(await c.req.parseBody());
    if (data.errors.length > 0) {
      return c.html(renderEdit(book, data), 400);
    }

    await store.update(id, data.values);
    return c.redirect("/", 303);
  });

  app.post("/books/:id/status", async (c) => {
    const body = await c.req.parseBody();
    if (!isBookStatus(body.status)) {
      return c.html(
        renderMessage(
          "Invalid status",
          "Choose to read, reading, or finished, then try again.",
        ),
        400,
      );
    }

    const book = await store.setStatus(c.req.param("id"), body.status);
    return book ? c.redirect("/", 303) : notFound(c);
  });

  app.post("/books/:id/delete", async (c) => {
    const removed = await store.remove(c.req.param("id"));
    return removed ? c.redirect("/", 303) : notFound(c);
  });

  app.notFound((c) => {
    return c.html(
      renderMessage(
        "Page not found",
        "The page you requested does not exist in this reading list.",
      ),
      404,
    );
  });

  app.onError((error, c) => {
    console.error(error);
    return c.html(
      renderMessage(
        "Something went wrong",
        "Your reading list could not complete that request. Please try again.",
      ),
      500,
    );
  });

  return app;
}

