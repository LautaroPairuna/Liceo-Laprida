import { revalidateTag } from "next/cache";
import { isValidRevalidateSecret } from "@/lib/revalidate";
import { SITE_TAG } from "@/lib/site";

export function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected) return new Response(null, { status: 404 });
  if (!isValidRevalidateSecret(expected, request.headers.get("x-revalidate-secret"))) {
    return new Response(null, { status: 401 });
  }
  revalidateTag(SITE_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
}
