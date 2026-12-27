import { expect, test } from "vitest";
import { BITWARDEN_CARD_BRANDS, brandFromBitwarden } from "@sharadox/credential-web-library/bitwarden-card-brand";

test("maps Bitwarden's brands to keys and back, unknown ones to kebab case", () => {
  for (const [key, name] of Object.entries(BITWARDEN_CARD_BRANDS)) expect(brandFromBitwarden(name)).toBe(key);
  expect(brandFromBitwarden(" Some  Brand ")).toBe("some-brand");
  expect(brandFromBitwarden("")).toBe("");
});
