/** What `generatePassphrase` makes: five lowercase words joined by hyphens by default. */
export type PassphraseOptions = {
  /** 3 to 20; 5 by default. */
  words?: number;
  separator?: string;
  /** Each word's first letter in uppercase. */
  capitalize?: boolean;
  /** One random digit at the end of one random word. */
  digit?: boolean;
};
