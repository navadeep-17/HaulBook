import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
export const randomToken = () => randomBytes(32).toString("hex");
export const tokenHash = token => createHash("sha256").update(token).digest("hex");

async function key(password, salt) {
  return derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
}

export async function hashPassword(password) {
  const passwordSalt = randomBytes(16).toString("hex");
  const passwordHash = (await key(password, passwordSalt)).toString("hex");
  return { passwordSalt, passwordHash };
}

export async function matches(password, user) {
  const actual = await key(password, user?.passwordSalt ?? "0".repeat(32));
  const expected = Buffer.from(user?.passwordHash ?? "0".repeat(128), "hex");
  return timingSafeEqual(actual, expected) && !!user;
}
