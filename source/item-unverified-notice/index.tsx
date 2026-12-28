import { Card } from "@sharadox/interface-web-library/card";
import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import type { ItemUnverifiedNoticeProperties } from "@sharadox/credential-web-library/item-unverified-notice/type";

/**
 * The card for a vault's items that failed their check (the store's `refused` entries with reason `unverified`:
 * signed by no member's key, or a ciphertext that doesn't open): how many "Can't Be Verified", never anything about
 * them, while the rest of the vault opens as usual. Nothing shows when there are none.
 *
 * @example
 * <ItemUnverifiedNotice locale="en" count={listed.refused.filter(({ reason }) => reason === "unverified").length} />
 */
export function ItemUnverifiedNotice({ locale, count }: ItemUnverifiedNoticeProperties) {
  if (count === 0) return null;
  const words = CREDENTIAL_WORDS.unverified;
  return (
    <Card
      title={say(count === 1 ? words.titleOne : words.title, locale, { count })}
      description={say(count === 1 ? words.descriptionOne : words.description, locale)}
    />
  );
}
