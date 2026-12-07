import { createHash, timingSafeEqual } from "node:crypto";
import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint, formCsrfMiddleware } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod";

export const TEMP_PASSWORD_PATH = "/sign-in/temp-password";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Compares in constant time, so response timing does not leak the password. */
export function matchesTempPassword(configured: string, given: string) {
  return timingSafeEqual(digest(configured), digest(given));
}

/**
 * Temporary shared password for the admin panel, read from ADMIN_TEMP_PASSWORD.
 * It signs in as the oldest admin account without touching any stored password,
 * and the endpoint does not exist while the variable is empty.
 */
export function tempPasswordSignIn(password: string | undefined) {
  return {
    id: "temp-password-sign-in",
    endpoints: {
      signInTempPassword: createAuthEndpoint(
        TEMP_PASSWORD_PATH,
        {
          method: "POST",
          use: [formCsrfMiddleware],
          body: z.object({ password: z.string().max(256) }),
        },
        async (ctx) => {
          if (!password) throw new APIError("NOT_FOUND");
          if (!matchesTempPassword(password, ctx.body.password)) {
            throw new APIError("UNAUTHORIZED", { message: "La contraseña no coincide." });
          }
          const [user] = await ctx.context.adapter.findMany<{ id: string }>({
            model: "user",
            limit: 1,
            sortBy: { field: "createdAt", direction: "asc" },
          });
          const fullUser = user && (await ctx.context.internalAdapter.findUserById(user.id));
          if (!fullUser) {
            throw new APIError("UNAUTHORIZED", { message: "No hay una cuenta de administración." });
          }
          const session = await ctx.context.internalAdapter.createSession(fullUser.id);
          if (!session) throw new APIError("INTERNAL_SERVER_ERROR");
          await setSessionCookie(ctx, { session, user: fullUser });
          return ctx.json({
            user: { id: fullUser.id, name: fullUser.name, email: fullUser.email },
          });
        },
      ),
    },
    rateLimit: [{ pathMatcher: (path) => path === TEMP_PASSWORD_PATH, window: 60, max: 5 }],
  } satisfies BetterAuthPlugin;
}
