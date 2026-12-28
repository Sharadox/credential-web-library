"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { useToast } from "@sharadox/interface-web-library/toast";
import { CREDENTIAL_WORDS, explainCredentialError, say } from "@sharadox/credential-web-library/credential-words";
import type { Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { VaultRotationNoticeProperties } from "@sharadox/credential-web-library/vault-rotation-notice/type";

/**
 * What a vault someone left needs (`vault.rotation`: a member's account or Access was deleted): until a member who
 * may share gives it a new key, its writes are refused. A member who shares it sees Someone Left This Vault and Renew
 * Key, which calls `client.folderRotate` with a spinner on the button, then says so, hides the notice and calls
 * `onRotated` (load the vaults again); a refusal says why (`explainCredentialError`) and keeps the notice. Any other
 * member (an invitation too) sees Waiting for a New Key, with nothing to press. A vault with its key shows nothing.
 *
 * @example
 * <VaultRotationNotice locale="en" client={client} vault={vault} onRotated={reload} />
 */
export function VaultRotationNotice({ locale, client, vault, onRotated }: VaultRotationNoticeProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.rotation;
  const text = (phrase: Words) => say(phrase, locale);
  const [renewing, setRenewing] = useState(false);
  // The vault as given when its key was renewed here: hidden until the parent gives the reloaded one.
  const [renewed, setRenewed] = useState<Vault | null>(null);

  if (!vault.rotation || renewed === vault) return null;
  if (!vault.permission.share || vault.invitation)
    return <Card title={text(words.waitingTitle)} description={text(words.waitingDescription)} />;

  const renew = async () => {
    setRenewing(true);
    try {
      await client.folderRotate({ folderId: vault.id });
      setRenewed(vault);
      notify(text(words.renewed), "success");
      onRotated?.();
    } catch (refused) {
      notify(explainCredentialError(refused, locale), "error");
    } finally {
      setRenewing(false);
    }
  };

  return (
    <Card
      title={text(words.title)}
      description={text(words.description)}
      action={
        <Button
          type="button"
          look="primary"
          icon="key"
          pending={renewing}
          pendingLabel={text(words.renewing)}
          onClick={() => void renew()}
        >
          {text(words.renew)}
        </Button>
      }
    />
  );
}
