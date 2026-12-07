"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { authClient } from "@/lib/admin-api";
import { BrandMark } from "../brand-mark";

type SignInError = { status: number } | null;

// Solo el 401 es una clave equivocada; el resto son problemas del servidor y conviene
// que se distingan, para no buscar el error en la clave.
function loginError(status: number, quickAccess: boolean) {
  if (status === 401)
    return quickAccess ? "La contraseña no coincide." : "El correo o la contraseña no coinciden.";
  if (status === 429) return "Demasiados intentos. Esperá un minuto.";
  if (status === 403) return "El servidor rechazó el origen del pedido (revisá PUBLIC_SITE_URL).";
  return `No se pudo iniciar sesión (error ${status}). Probá de nuevo en un rato.`;
}

/** With quickAccess, the panel opens with the temporary ADMIN_TEMP_PASSWORD alone. */
export function LoginForm({ quickAccess = false }: { quickAccess?: boolean }) {
  const titleId = useId();
  const router = useRouter();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    setSending(true);
    setError("");
    const { error: signInError }: { error: SignInError } = quickAccess
      ? await authClient.$fetch("/sign-in/temp-password", {
          method: "POST",
          body: { password },
        })
      : await authClient.signIn.email({ email: String(form.get("email")), password });
    if (signInError) {
      setError(loginError(signInError.status, quickAccess));
      setSending(false);
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="admin-lock">
      <form className="admin-lock-card" aria-labelledby={titleId} onSubmit={submit}>
        <div className="admin-lock-head">
          <BrandMark />
          <h1 id={titleId}>Administración</h1>
          <p>
            {quickAccess
              ? "Ingresá la contraseña de acceso para gestionar el sitio."
              : "Ingresá con tu cuenta para gestionar el sitio."}
          </p>
        </div>
        {quickAccess ? null : (
          <label>
            Correo
            <input type="email" name="email" autoComplete="username" required />
          </label>
        )}
        <label>
          Contraseña
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            aria-invalid={error ? true : undefined}
          />
        </label>
        {error ? (
          <p className="admin-lock-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="admin-lock-actions">
          <button className="btn btn-ink" type="submit" disabled={sending}>
            {sending ? "Entrando…" : "Entrar"}
          </button>
          <Link className="admin-lock-cancel" href="/">
            Volver a la web
          </Link>
        </div>
      </form>
    </main>
  );
}
