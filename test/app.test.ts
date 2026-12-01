import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { createApp } from "../src/app.js";
import { BookStore } from "../src/store.js";

async function setup(t: TestContext) {
  const directory = await mkdtemp(join(tmpdir(), "reading-list-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const filePath = join(directory, "books.json");
  const store = new BookStore(filePath);
  const app = createApp(store);
  return { app, store, filePath };
}

function post(fields: Record<string, string>): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields).toString(),
  };
}

test("first use seeds three books and persists them", async (t) => {
  const { app, store, filePath } = await setup(t);

  const response = await app.request("/");
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /The Clockwork Garden/);
  assert.match(page, /Mara Ellison/);
  assert.match(page, /Notes from a Paper Moon/);
  assert.match(page, /A Field Guide to Quiet Places/);

  const books = await store.list();
  assert.equal(books.length, 3);
  assert.deepEqual(
    books.map((book) => book.status),
    ["to-read", "reading", "finished"],
  );

  const saved = JSON.parse(await readFile(filePath, "utf8")) as {
    books: unknown[];
  };
  assert.equal(saved.books.length, 3);
  assert.deepEqual(await new BookStore(filePath).list(), books);
});

test("a book can be added, edited, moved between statuses, and removed", async (t) => {
  const { app, store, filePath } = await setup(t);

  const createResponse = await app.request(
    "/books",
    post({
      title: "The Lantern Library",
      author: "Alex Rowan",
      status: "to-read",
    }),
  );
  assert.equal(createResponse.status, 303);
  assert.equal(createResponse.headers.get("location"), "/");

  const created = (await store.list()).find(
    (book) => book.title === "The Lantern Library",
  );
  assert.ok(created);
  assert.equal(created.author, "Alex Rowan");
  assert.equal(created.status, "to-read");

  const editPage = await app.request(`/books/${created.id}/edit`);
  assert.equal(editPage.status, 200);
  assert.match(await editPage.text(), /The Lantern Library/);

  const editResponse = await app.request(
    `/books/${created.id}`,
    post({
      title: "The Lantern Library, Revised",
      author: "Alex Rowan and Sam Vale",
      status: "reading",
    }),
  );
  assert.equal(editResponse.status, 303);

  const statusResponse = await app.request(
    `/books/${created.id}/status`,
    post({ status: "finished" }),
  );
  assert.equal(statusResponse.status, 303);

  const afterRestart = await new BookStore(filePath).get(created.id);
  assert.deepEqual(afterRestart, {
    ...created,
    title: "The Lantern Library, Revised",
    author: "Alex Rowan and Sam Vale",
    status: "finished",
    updatedAt: afterRestart?.updatedAt,
  });
  assert.ok(afterRestart);
  assert.ok(afterRestart.updatedAt >= created.updatedAt);

  const homePage = await app.request("/");
  const homeHtml = await homePage.text();
  assert.match(homeHtml, /The Lantern Library, Revised/);
  assert.match(homeHtml, /Alex Rowan and Sam Vale/);

  const deleteResponse = await app.request(
    `/books/${created.id}/delete`,
    post({}),
  );
  assert.equal(deleteResponse.status, 303);
  assert.equal(await store.get(created.id), undefined);
  assert.equal(await new BookStore(filePath).get(created.id), undefined);
  assert.equal((await store.list()).length, 3);
});

test("invalid input is shown without adding a book", async (t) => {
  const { app, store } = await setup(t);

  const response = await app.request(
    "/books",
    post({ title: " ", author: "", status: "unknown" }),
  );
  assert.equal(response.status, 400);
  const page = await response.text();
  assert.match(page, /Title is required/);
  assert.match(page, /Author is required/);
  assert.match(page, /Choose a valid reading status/);
  assert.equal((await store.list()).length, 3);

  const [book] = await store.list();
  assert.ok(book);
  const invalidStatus = await app.request(
    `/books/${book.id}/status`,
    post({ status: "paused" }),
  );
  assert.equal(invalidStatus.status, 400);
  assert.equal((await store.get(book.id))?.status, "to-read");
});

test("book text is escaped in the rendered page", async (t) => {
  const { app } = await setup(t);

  await app.request(
    "/books",
    post({
      title: '<script>alert("title")</script>',
      author: "<b>Not bold</b>",
      status: "reading",
    }),
  );
  const page = await (await app.request("/")).text();
  assert.doesNotMatch(page, /<script>alert/);
  assert.doesNotMatch(page, /<b>Not bold<\/b>/);
  assert.match(page, /&lt;script&gt;/);
  assert.match(page, /&lt;b&gt;Not bold&lt;\/b&gt;/);
});

test("removing every book does not trigger seeding on the next load", async (t) => {
  const { app, store, filePath } = await setup(t);

  for (const book of await store.list()) {
    assert.equal(await store.remove(book.id), true);
  }
  assert.deepEqual(await store.list(), []);
  assert.deepEqual(await new BookStore(filePath).list(), []);

  const response = await app.request("/");
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Your list is empty/);
});

test("missing books and pages return a useful 404 page", async (t) => {
  const { app } = await setup(t);

  const missingBook = await app.request("/books/not-a-book/edit");
  assert.equal(missingBook.status, 404);
  assert.match(await missingBook.text(), /Book not found/);

  const missingPage = await app.request("/somewhere-else");
  assert.equal(missingPage.status, 404);
  assert.match(await missingPage.text(), /Page not found/);
});
