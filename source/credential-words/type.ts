/** The languages the credential pieces speak: English and European Portuguese. */
export type CredentialLocale = "en" | "pt";

/** One phrase in every language. */
export type Words = Record<CredentialLocale, string>;
