import { serve } from "@hono/node-server";
import { resolve } from "node:path";
import { createApp } from "./app.js";
import { BookStore } from "./store.js";

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error("PORT must be an integer between 0 and 65535.");
}

const dataFile = resolve(process.env.BOOKS_FILE ?? "data/books.json");
const app = createApp(new BookStore(dataFile));

serve(
  {
    fetch: app.fetch,
    hostname: process.env.HOST ?? "127.0.0.1",
    port,
  },
  (info) => {
    console.log(
      `Reading list available at http://${info.address}:${info.port}`,
    );
  },
);
