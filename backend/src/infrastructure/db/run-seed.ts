import fs from "node:fs/promises";
import path from "node:path";
import { pgPool } from "./pg.js";

async function run() {
  const file = path.resolve(process.cwd(), "src/infrastructure/db/migrations/002_seed.sql");
  const sql = await fs.readFile(file, "utf-8");
  await pgPool.query(sql);
  // eslint-disable-next-line no-console
  console.log("Seed completed");
  await pgPool.end();
}

run().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  await pgPool.end();
  process.exit(1);
});
