import { db } from "./db";
import { verify } from "./links";

/** Turn off the digest or alerts for a user, if the signed link is valid. */
export async function applyUnsubscribe(userId: string, what: string, signature: string): Promise<boolean> {
  if (what !== "digest" && what !== "alerts") return false;
  if (!userId || !verify(`unsub.${userId}.${what}`, signature)) return false;
  const res = await db.user.updateMany({
    where: { id: userId },
    data: what === "digest" ? { digestEnabled: false } : { alertsEnabled: false },
  });
  return res.count === 1;
}
