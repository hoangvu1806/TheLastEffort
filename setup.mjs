import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
const origin = process.argv[2];
if (
  origin &&
  (!origin.startsWith("https://") || new URL(origin).origin !== origin)
)
  throw Error("Use https://example.com without a trailing slash");
if (existsSync(".env.local"))
  throw Error("Existing .env.local preserved. Edit it manually.");
writeFileSync(
  ".env.local",
  "ADMIN_PASSWORD=" +
    randomBytes(24).toString("hex") +
    "\n" +
    (origin ? "APP_ORIGIN=" + origin + "\n" : ""),
  { flag: "wx", mode: 0o600 },
);
console.log(
  "Created .env.local. Read ADMIN_PASSWORD there, then restart Next.js.",
);
