import { timingSafeEqual } from "node:crypto";

export function isValidRevalidateSecret(
  expected: string | undefined,
  received: string | null | undefined,
): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
