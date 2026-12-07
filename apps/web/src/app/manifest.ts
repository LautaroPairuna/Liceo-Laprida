import { siteBrand } from "@/lib/brand";
import { buildManifest } from "@/lib/manifest";

export default function manifest() {
  return buildManifest(siteBrand);
}
