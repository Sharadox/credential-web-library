import type { FolderClient } from "@sharadox/end-to-end-encryption-web-library/folder-client/type";
import type { Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `VaultRotationNotice` takes. */
export type VaultRotationNoticeProperties = {
  locale: CredentialLocale;
  /** The folder client the store runs on: Renew Key calls its `folderRotate`. */
  client: Pick<FolderClient, "folderRotate">;
  /** The vault shown: nothing shows unless its `rotation` is pending. */
  vault: Vault;
  /** The vault has its new key: load the vaults again, so its writes open. */
  onRotated?: () => void;
};
