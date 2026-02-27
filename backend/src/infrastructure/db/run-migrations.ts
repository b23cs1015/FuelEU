import fs from "node:fs/promises";
import path from "node:path";
import { pgPool } from "./pg.js";

const dir = path.resolve(process.cwd(), "src/infrastructure/db/migrations");

async function run() {
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    if (file.includes("seed")) continue;
    const sql = await fs.readFile(path.join(dir, file), "utf-8");
    await pgPool.query(sql);
  }
  // eslint-disable-next-line no-console
  console.log(`Applied migrations: ${files.filter((f) => !f.includes("seed")).join(", ")}`);
  await pgPool.end();
}

run().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  await pgPool.end();
  process.exit(1);
});
