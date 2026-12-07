import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { tempPasswordSignIn } from "./temp-password.js";

const baseURL = "http://localhost:3000";

async function setup(tempPassword: string | undefined, withUser = true) {
  const db: Record<string, Record<string, unknown>[]> = {
    user: [],
    session: [],
    account: [],
    verification: [],
  };
  const auth = betterAuth({
    baseURL,
    basePath: "/api/auth",
    secret: "test-secret-test-secret-test-secret-1234",
    database: memoryAdapter(db),
    emailAndPassword: { enabled: true, disableSignUp: true },
    plugins: [tempPasswordSignIn(tempPassword)],
  });
  if (withUser) {
    const context = await auth.$context;
    await context.internalAdapter.createUser(
      { email: "admin@example.com", name: "Admin", emailVerified: true },
      { method: "admin" },
    );
  }
  return { auth, db };
}

function signIn(auth: Awaited<ReturnType<typeof setup>>["auth"], password: string) {
  return auth.handler(
    new Request(`${baseURL}/api/auth/sign-in/temp-password`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: baseURL },
      body: JSON.stringify({ password }),
    }),
  );
}

describe("tempPasswordSignIn", () => {
  it("opens an admin session when the password matches ADMIN_TEMP_PASSWORD", async () => {
    const { auth, db } = await setup("12345678");

    const response = await signIn(auth, "12345678");

    expect(response.status).toBe(200);
    const cookie = response.headers.getSetCookie().join("; ");
    expect(cookie).toContain("better-auth.session_token=");
    expect(db.session).toHaveLength(1);
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: response.headers.getSetCookie()[0].split(";")[0] }),
    });
    expect(session?.user.email).toBe("admin@example.com");
  });

  it("rejects a wrong password without creating a session", async () => {
    const { auth, db } = await setup("12345678");

    const response = await signIn(auth, "87654321");

    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie()).toHaveLength(0);
    expect(db.session).toHaveLength(0);
  });

  it("is disabled when ADMIN_TEMP_PASSWORD is empty", async () => {
    const { auth, db } = await setup(undefined);

    const response = await signIn(auth, "");

    expect(response.status).toBe(404);
    expect(db.session).toHaveLength(0);
  });

  it("fails when there is no admin account to sign in as", async () => {
    const { auth, db } = await setup("12345678", false);

    const response = await signIn(auth, "12345678");

    expect(response.status).toBe(401);
    expect(db.session).toHaveLength(0);
  });
});
