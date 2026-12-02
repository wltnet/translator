// Next.js chooses its port before it reads .env, so PORT in .env is normally ignored.
// This reads PORT from .env first, then starts Next.js as usual.
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

if (!process.env.PORT && existsSync(".env")) {
  const { PORT } = parseEnv(readFileSync(".env", "utf8"));
  if (PORT) process.env.PORT = PORT;
}

await import("../node_modules/next/dist/bin/next");
