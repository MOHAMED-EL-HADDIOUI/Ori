import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backend = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

export function env() {
  return {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL || "file:./dev.db",
  };
}

export function ensureDb() {
  const e = env();
  const prismaCli = path.join(backend, "node_modules", "prisma", "build", "index.js");
  const push = spawnSync(process.execPath, [prismaCli, "db", "push", "--skip-generate"], {
    cwd: backend,
    env: e,
    encoding: "utf8",
  });
  if (push.status !== 0) {
    throw new Error(`prisma db push failed: ${push.stderr || push.stdout}`);
  }
  const seed = spawnSync("node", ["prisma/seed.js"], {
    cwd: backend,
    env: e,
    encoding: "utf8",
  });
  if (seed.status !== 0) {
    throw new Error(`seed failed: ${seed.stderr || seed.stdout}`);
  }
}
