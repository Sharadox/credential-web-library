import type { CredentialStore } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `ExportPanel` takes. */
export type ExportPanelProperties = {
  locale: CredentialLocale;
  /** Where the items come from (`exportAll`). */
  store: CredentialStore;
  /** The date in the file's name (now unless told). */
  now?: () => Date;
  /** Saves the file (`downloadFile` unless told). */
  download?: (file: { name: string; mediaType: string; content: string }) => void;
};
