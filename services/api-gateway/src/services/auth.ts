import crypto from "crypto";
import fs from "fs";
import path from "path";
import { DATA_DIR } from "../config";

// Secret: AUTH_SECRET env, otherwise generated once and kept next to the database.
function loadSecret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const f = path.join(DATA_DIR, ".auth_secret");
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
  return fs.readFileSync(f, "utf8").trim();
}
const SECRET = loadSecret();
const TOKEN_TTL_MS = 7 * 24 * 3600 * 1000;

const sign = (body: string) => crypto.createHmac("sha256", SECRET).update(body).digest("base64url");

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") };
}
export function verifyPassword(password: string, salt: string, hash: string): boolean {
  const a = crypto.scryptSync(password, salt, 64);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signToken(uid: number, username: string): string {
  const body = Buffer.from(JSON.stringify({ uid, username, exp: Date.now() + TOKEN_TTL_MS })).toString("base64url");
  return `${body}.${sign(body)}`;
}
export function verifyToken(token?: string): { uid: number; username: string } | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    return p.exp > Date.now() ? { uid: p.uid, username: p.username } : null;
  } catch {
    return null;
  }
}
