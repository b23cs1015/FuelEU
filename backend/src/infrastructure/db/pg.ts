import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const databaseUrl = process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/fueleu";

export const pgPool = new Pool({ connectionString: databaseUrl });
