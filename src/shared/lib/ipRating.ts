const DUST_RATINGS: Record<string, string> = {
  "0": "No protection against contact and ingress of objects",
  "1": "Protected against solid objects over 50mm",
  "2": "Protected against solid objects over 12.5mm",
  "3": "Protected against solid objects over 2.5mm",
  "4": "Protected against solid objects over 1mm",
  "5": "Dust protected",
  "6": "Dust tight",
};

const WATER_RATINGS: Record<string, string> = {
  "0": "No protection against water",
  "1": "Protected against vertically dripping water",
  "2": "Protected against vertically dripping water when tilted up to 15°",
  "3": "Protected against spraying water",
  "4": "Protected against splashing water",
  "5": "Protected against water jets",
  "6": "Protected against powerful water jets",
  "7": "Protected against temporary immersion",
  "8": "Protected against continuous immersion",
  "9": "Protected against high-pressure and high-temperature water jets",
};

const KNOWN: Record<string, string> = {
  IP64: "Dust tight; protected against splashing water",
  IP65: "Dust tight; protected against water jets",
  IP67: "Dust tight; protected against temporary immersion",
  IP68: "Dust tight; protected against continuous immersion",
};

export function explainIpRating(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (KNOWN[normalized]) return KNOWN[normalized];
  const match = normalized.match(/^IP(\d)(\d)$/);
  if (!match) return "Ingress Protection rating — see IP code documentation";
  const dust = DUST_RATINGS[match[1]] ?? "Unknown dust rating";
  const water = WATER_RATINGS[match[2]] ?? "Unknown water rating";
  return `Dust: ${dust}. Water: ${water}.`;
}
