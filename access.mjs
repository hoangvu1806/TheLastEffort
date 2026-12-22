import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

// The existing NOT NULL timestamp column uses 0 for keys without a deadline.
export const durations = [0, 12, 24];
function expiry(hours, now) {
  if (!durations.includes(hours)) throw new RangeError("Thời hạn không hợp lệ");
  return hours === 0 ? 0 : now + hours * 3600000;
}
const digest = (s) => createHash("sha256").update(s).digest();
const hash = (s) => digest(s).toString("hex");
const secret = () => randomBytes(32).toString("base64url");
let connection;
function db() {
  if (connection) return connection;
  const dir = resolve(
    /* turbopackIgnore: true */ process.env.ACCESS_DIR || ".access",
  );
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const store = new DatabaseSync(join(dir, "access.sqlite"));
  store.exec(`PRAGMA busy_timeout=5000;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS keys(id INTEGER PRIMARY KEY AUTOINCREMENT,label TEXT NOT NULL, suffix TEXT NOT NULL, digest TEXT UNIQUE NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, session TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS admins(session TEXT PRIMARY KEY, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS attempts(bucket TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);`);
  connection = store;
  return store;
}
function password() {
  return process.env.ADMIN_PASSWORD || "";
}
export function configured() {
  return password().length >= 16;
}
const adminDigest = (token) => hash(password() + "." + token);
export function session(token, admin = false) {
  if (!token || !configured()) return null;
  const row = admin
    ? db()
        .prepare("SELECT expires FROM admins WHERE session=? AND expires>?")
        .get(adminDigest(token), Date.now())
    : db()
        .prepare(
          "SELECT expires FROM keys WHERE session=? AND (expires=0 OR expires>?)",
        )
        .get(hash(token), Date.now());
  return row ? { ...row } : null;
}
export function logout(token, admin) {
  if (!token) return;
  if (admin)
    db().prepare("DELETE FROM admins WHERE session=?").run(adminDigest(token));
  else
    db()
      .prepare("UPDATE keys SET session=NULL WHERE session=?")
      .run(hash(token));
}
export function allowLogin(ip, admin) {
  const now = Date.now();
  const bucket = (admin ? "admin" : "key") + hash(ip);
  db().prepare("DELETE FROM attempts WHERE until<=?").run(now);
  const { n } = db()
    .prepare(
      "INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1 RETURNING n",
    )
    .get(bucket, now + 60000);
  return n <= (admin ? 5 : 15);
}
export function login(value, admin) {
  if (!configured()) return null;
  const token = secret(),
    now = Date.now();
  if (admin) {
    if (!timingSafeEqual(digest(value), digest(password()))) return null;
    db().prepare("DELETE FROM admins WHERE expires<=?").run(now);
    const expires = now + 3600000;
    db()
      .prepare("INSERT INTO admins VALUES(?,?)")
      .run(adminDigest(token), expires);
    return { token, expires };
  }
  // A new login replaces this key's previous browser session.
  const row = db()
    .prepare(
      "UPDATE keys SET session=? WHERE digest=? AND (expires=0 OR expires>?) RETURNING expires",
    )
    .get(hash(token), hash(value.trim()), now);
  return row ? { token, expires: row.expires } : null;
}
export function list() {
  return db()
    .prepare(
      "SELECT id,label,suffix,created,expires FROM keys ORDER BY id DESC",
    )
    .all()
    .map((row) => ({ ...row }));
}
export function issue(label, hours = 0) {
  const key = "LE-" + randomBytes(18).toString("base64url"),
    now = Date.now();
  db()
    .prepare(
      "INSERT INTO keys(label,suffix,digest,created,expires) VALUES(?,?,?,?,?)",
    )
    .run(label, key.slice(-5), hash(key), now, expiry(hours, now));
  return key;
}
export function change(id, reset, hours = 0) {
  const now = Date.now();
  return !!(
    reset
      ? db()
          .prepare(
            "UPDATE keys SET expires=?, session=CASE WHEN expires=0 OR expires>? THEN session ELSE NULL END WHERE id=?",
          )
          .run(expiry(hours, now), now, id)
      : db().prepare("DELETE FROM keys WHERE id=?").run(id)
  ).changes;
}
