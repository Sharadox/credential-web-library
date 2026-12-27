import type { CredentialItem } from "@sharadox/credential-web-library/credential-item/type";

const textsOf = (item: CredentialItem): string[] =>
  item.kind === "login" ? [item.name, item.note, item.username, item.email, ...item.urls] : [item.name, item.note];

/**
 * The entries whose item matches every word of `query`, in their order: each word, ignoring case, somewhere in the
 * item's name, note, or a login's username, email or addresses (plain substring matching, no fuzziness). An empty
 * query keeps them all. Entries that wrap an item (`{ id, item }`) are searched through `select`.
 *
 * @example
 * searchItems(items, "bank ana"); // the items that mention both "bank" and "ana"
 * searchItems(entries, query, (entry) => entry.item);
 */
export function searchItems<Entry = CredentialItem>(
  entries: Entry[],
  query: string,
  select: (entry: Entry) => CredentialItem = (entry) => entry as CredentialItem,
): Entry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    const texts = textsOf(select(entry)).map((text) => text.toLowerCase());
    return words.every((word) => texts.some((text) => text.includes(word)));
  });
}
