/** Bitwarden's card brands by this library's kebab-case brand keys. */
export const BITWARDEN_CARD_BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  "american-express": "Amex",
  discover: "Discover",
  "diners-club": "Diners Club",
  jcb: "JCB",
  maestro: "Maestro",
  "union-pay": "UnionPay",
  "ru-pay": "RuPay",
  mir: "Mir",
  other: "Other",
};

/**
 * A Bitwarden card brand ("Amex", "Visa") as this library's brand key ("american-express", "visa"); an unknown one
 * in kebab case.
 *
 * @example
 * brandFromBitwarden("Diners Club"); // "diners-club"
 */
export function brandFromBitwarden(brand: string): string {
  const known = Object.entries(BITWARDEN_CARD_BRANDS).find(([, name]) => name === brand);
  return known ? known[0] : brand.trim().toLowerCase().replace(/\s+/g, "-");
}
