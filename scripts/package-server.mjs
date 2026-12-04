import { cpSync, rmSync } from "node:fs";
import { join } from "node:path";
const standalone = ".next/standalone";
cpSync("public", join(standalone, "public"), { recursive: true });
cpSync(".next/static", join(standalone, ".next/static"), { recursive: true });
for (const name of [".env", ".env.local", ".env.production", ".env.production.local"]) {
  rmSync(join(standalone, name), { force: true });
}
