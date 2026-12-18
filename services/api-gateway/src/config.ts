import fs from "fs";
import path from "path";

export const DB_FILE = process.env.DB_FILE ?? path.resolve(process.cwd(), "data/workflows.db");
export const DATA_DIR = path.dirname(DB_FILE);
fs.mkdirSync(DATA_DIR, { recursive: true });
export const LLM_LIMIT_PER_HOUR = Number(process.env.LLM_LIMIT_PER_HOUR ?? 30);
