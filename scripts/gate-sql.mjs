// Prints the SQL that lets this server write to the archive.
// Only a hash of a derived token is stored; the secret itself never leaves your environment.
import { createHash, createHmac } from "node:crypto";
const secret = process.env.INDEX_SERVER_SECRET ?? "";
if (secret.length < 24) {
  console.error("Set INDEX_SERVER_SECRET (24 characters or more) in .env.local first. Try: openssl rand -hex 32");
  process.exit(1);
}
const gate = createHmac("sha256", secret).update("gate:").digest("hex");
const hash = createHash("sha256").update(gate).digest("hex");
console.log(`insert into private.settings (key, value) values ('gate_sha256', '${hash}')
on conflict (key) do update set value = excluded.value;`);
