export type AccentSegment = { text: string; accent: boolean };

const PAIR = /\*([^*]+)\*/g;

/** Splits a title into plain and *highlighted* parts; an unpaired asterisk stays as text. */
export function accentSegments(value: string): AccentSegment[] {
  const segments: AccentSegment[] = [];
  let last = 0;
  for (const match of value.matchAll(PAIR)) {
    const start = match.index ?? 0;
    if (start > last) segments.push({ text: value.slice(last, start), accent: false });
    segments.push({ text: match[1] ?? "", accent: true });
    last = start + match[0].length;
  }
  if (last < value.length) segments.push({ text: value.slice(last), accent: false });
  return segments;
}

/** The title without the highlight markers, for places that only show text (metadata, alt). */
export const stripAccent = (value: string) => accentSegments(value).map((s) => s.text).join("");
