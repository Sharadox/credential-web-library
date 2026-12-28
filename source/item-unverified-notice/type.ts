import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `ItemUnverifiedNotice` takes. */
export type ItemUnverifiedNoticeProperties = {
  locale: CredentialLocale;
  /** How many items failed their check: the store's `refused` entries whose reason is `unverified`. */
  count: number;
};
