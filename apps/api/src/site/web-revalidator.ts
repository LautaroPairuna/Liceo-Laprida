import { Logger } from "@nestjs/common";

const logger = new Logger("WebRevalidator");

export type RevalidateConfig = {
  WEB_INTERNAL_URL?: string | undefined;
  REVALIDATE_SECRET?: string | undefined;
};

/** Tells the web to drop its cached site data. Fire-and-forget: never throws, never awaited by callers. */
export function notifyWebRevalidate(config: RevalidateConfig): void {
  const { WEB_INTERNAL_URL: base, REVALIDATE_SECRET: secret } = config;
  if (!base || !secret) return;
  const url = `${base.replace(/\/+$/, "")}/revalidate`;
  try {
    fetch(url, {
      method: "POST",
      headers: { "x-revalidate-secret": secret },
      signal: AbortSignal.timeout(3000),
    })
      .then((response) => {
        if (!response.ok) logger.warn(`Revalidate respondió ${response.status}`);
      })
      .catch((error: unknown) => {
        logger.warn(
          `No se pudo avisar a la web: ${error instanceof Error ? error.message : error}`,
        );
      });
  } catch (error) {
    logger.warn(`No se pudo avisar a la web: ${error instanceof Error ? error.message : error}`);
  }
}
