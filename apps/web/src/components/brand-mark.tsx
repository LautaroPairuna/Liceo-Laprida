import { siteBrand } from "@/lib/brand";

export function BrandMark({ variant = "header" }: { variant?: "header" | "footer" }) {
  if (siteBrand.id !== "laprida") {
    return (
      <span className={`brand-lockup brand-lockup-${variant} brand-lockup-image`}>
        <img
          className="brand-logo"
          src={variant === "footer" ? "/red-cima-logo-inverse.png" : "/red-cima-logo.png"}
          alt="Red Cima"
          width={491}
          height={192}
        />
      </span>
    );
  }

  return (
    <span className={`brand-lockup brand-lockup-${variant}`}>
      <span className="brand-sigil" aria-hidden="true">
        <img src="/logo.png" alt="" />
      </span>
      <span className="brand-word">
        <span className="brand-red">LICEO</span>
        <span className="brand-laprida">LAPRIDA</span>
      </span>
    </span>
  );
}
