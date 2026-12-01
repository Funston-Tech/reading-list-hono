import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export const STATUSES = ["to-read", "reading", "finished"] as const;

export type BookStatus = (typeof STATUSES)[number];

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BookInput {
  title: string;
  author: string;
  status: BookStatus;
}

const SEED_BOOKS: BookInput[] = [
  {
    title: "The Clockwork Garden",
    author: "Mara Ellison",
    status: "to-read",
  },
  {
    title: "Notes from a Paper Moon",
    author: "Theo Bennett",
    status: "reading",
  },
  {
    title: "A Field Guide to Quiet Places",
    author: "June Arden",
    status: "finished",
  },
];

function isBookStatus(value: unknown): value is BookStatus {
  return (
    typeof value === "string" &&
    (STATUSES as readonly string[]).includes(value)
  );
}

function isBook(value: unknown): value is Book {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const book = value as Record<string, unknown>;
  return (
    typeof book.id === "string" &&
    typeof book.title === "string" &&
    typeof book.author === "string" &&
    isBookStatus(book.status) &&
    typeof book.createdAt === "string" &&
    typeof book.updatedAt === "string"
  );
}

function parseBooks(value: unknown): Book[] {
  if (
    typeof value !== "object" ||
    value === null ||
    !("books" in value) ||
    !Array.isArray(value.books) ||
    !value.books.every(isBook)
  ) {
    throw new Error("The reading list data file has an invalid format.");
  }

  return value.books.map((book) => ({ ...book }));
}

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

export class BookStore {
  private books: Book[] | undefined;
  private initialization: Promise<Book[]> | undefined;
  private mutationQueue: Promise<void> = Promise.resolve();

  constructor(private readonly filePath: string) {}

  async list(): Promise<Book[]> {
    const books = await this.load();
    return books.map((book) => ({ ...book }));
  }

  async get(id: string): Promise<Book | undefined> {
    const books = await this.load();
    const book = books.find((candidate) => candidate.id === id);
    return book ? { ...book } : undefined;
  }

  async create(input: BookInput): Promise<Book> {
    return this.mutate(async (books) => {
      const now = new Date().toISOString();
      const book: Book = {
        id: randomUUID(),
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      this.books = [...books, book];
      await this.save();
      return { ...book };
    });
  }

  async update(id: string, input: BookInput): Promise<Book | undefined> {
    return this.mutate(async (books) => {
      const existing = books.find((book) => book.id === id);
      if (!existing) {
        return undefined;
      }

      const updated: Book = {
        ...existing,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      this.books = books.map((book) => (book.id === id ? updated : book));
      await this.save();
      return { ...updated };
    });
  }

  async setStatus(
    id: string,
    status: BookStatus,
  ): Promise<Book | undefined> {
    const book = await this.get(id);
    if (!book) {
      return undefined;
    }

    return this.update(id, {
      title: book.title,
      author: book.author,
      status,
    });
  }

  async remove(id: string): Promise<boolean> {
    return this.mutate(async (books) => {
      if (!books.some((book) => book.id === id)) {
        return false;
      }

      this.books = books.filter((book) => book.id !== id);
      await this.save();
      return true;
    });
  }

  private async load(): Promise<Book[]> {
    if (this.books) {
      return this.books;
    }

    this.initialization ??= this.initialize();
    return this.initialization;
  }

  private async initialize(): Promise<Book[]> {
    try {
      const contents = await readFile(this.filePath, "utf8");
      this.books = parseBooks(JSON.parse(contents));
    } catch (error) {
      if (!isMissingFile(error)) {
        this.initialization = undefined;
        throw error;
      }

      const now = new Date().toISOString();
      this.books = SEED_BOOKS.map((book) => ({
        id: randomUUID(),
        ...book,
        createdAt: now,
        updatedAt: now,
      }));
      await this.save();
    }

    return this.books;
  }

  private mutate<T>(
    operation: (books: Book[]) => Promise<T>,
  ): Promise<T> {
    const result = this.mutationQueue.then(async () => {
      const books = await this.load();
      return operation(books);
    });

    this.mutationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  private async save(): Promise<void> {
    if (!this.books) {
      throw new Error("Cannot save books before loading the store.");
    }

    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${process.pid}.${randomUUID()}.tmp`;
    const contents = `${JSON.stringify({ books: this.books }, null, 2)}\n`;

    try {
      await writeFile(temporaryPath, contents, "utf8");
      await rename(temporaryPath, this.filePath);
    } catch (error) {
      await unlink(temporaryPath).catch(() => undefined);
      throw error;
    }
  }
}
