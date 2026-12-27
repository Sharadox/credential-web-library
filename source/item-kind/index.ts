import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import type { CredentialItem, CredentialItemKind } from "@sharadox/credential-web-library/credential-item/type";
import type { CredentialLocale, Words } from "@sharadox/credential-web-library/credential-words/type";
import type { IconName } from "@sharadox/icon-web-library/icon/type";

/**
 * The icon of each kind of item. icon-web-library has no card, note or star icon yet, so a card shows the euro sign
 * and a note a document.
 *
 * @example
 * <Icon name={ITEM_KIND_ICON[item.kind]} label={say(CREDENTIAL_WORDS.kind[item.kind], locale)} />
 */
export const ITEM_KIND_ICON: Record<CredentialItemKind, IconName> = {
  login: "key",
  note: "document-check",
  card: "euro",
  identity: "user",
};

/** A login's first address as its host, or as it was saved when it isn't an address. */
const hostOf = (address: string) => {
  try {
    return new URL(address.includes("://") ? address : `https://${address}`).host;
  } catch {
    return address;
  }
};

/**
 * A line saying which item it is, never with a secret: a login's username, email or host; a note's first line; a
 * card's brand and last four digits; an identity's name or email.
 *
 * @example
 * itemSummary(card, "en"); // "Visa, Ending in 1234"
 */
export function itemSummary(item: CredentialItem, locale: CredentialLocale): string {
  switch (item.kind) {
    case "login":
      return item.username || item.email || (item.urls[0] ? hostOf(item.urls[0]) : "");
    case "note":
      return item.note.split("\n")[0]!;
    case "card": {
      const brands: Record<string, Words> = CREDENTIAL_WORDS.brand;
      const brand = Object.hasOwn(brands, item.brand) ? say(brands[item.brand]!, locale) : "";
      const digits = item.number.replace(/\D/g, "").slice(-4);
      const ending = digits ? say(CREDENTIAL_WORDS.table.cardEnding, locale, { digits }) : "";
      return [brand, ending].filter(Boolean).join(", ");
    }
    case "identity":
      return [item.firstName, item.lastName].filter(Boolean).join(" ") || item.email;
  }
}
