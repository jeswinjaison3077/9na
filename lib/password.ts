import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return salt.toString("hex") + ":" + scryptSync(pw, salt, 64).toString("hex");
}
export function checkPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(Buffer.from(hash, "hex"), scryptSync(pw, Buffer.from(salt, "hex"), 64));
}
