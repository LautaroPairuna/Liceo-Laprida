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
    <span className={`brand-lockup brand-lockup-${variant} brand-lockup-laprida`}>
      <img
        className="brand-logo-laprida"
        src="/logo.png"
        alt="Liceo Profesional Laprida"
        width={1024}
        height={714}
      />
    </span>
  );
}
