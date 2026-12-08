import { Pool } from "pg";
import "dotenv/config";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/** Read the most recent sign-in link that the dev server "sent" (stored in EmailLog outside production). */
export async function latestLoginLink(email: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const { rows } = await pool.query(`SELECT "devBody" FROM "EmailLog" WHERE "to" = $1 AND kind = 'login' ORDER BY "createdAt" DESC LIMIT 1`, [email]);
    const link = rows[0]?.devBody?.match(/https?:\/\/\S+\/auth\/verify\?\S+/)?.[0];
    if (link) return link;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No login email for ${email}`);
}

export async function deleteUser(email: string) {
  await pool.query(`DELETE FROM "User" WHERE email = $1`, [email]);
  await pool.query(`DELETE FROM "LoginToken" WHERE email = $1`, [email]);
  await pool.query(`DELETE FROM "EmailLog" WHERE "to" = $1`, [email]);
}

export function uniqueEmail(prefix: string) {
  return `${prefix}+${Date.now()}@example.com`;
}
