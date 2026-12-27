"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { EncryptionBadge } from "@sharadox/interface-web-library/encryption-badge";
import { ENCRYPTION_BADGE_WORDS } from "@sharadox/interface-web-library/encryption-badge-words";
import { Section } from "@sharadox/interface-web-library/section";
import { useToast } from "@sharadox/interface-web-library/toast";
import { exportBitwarden } from "@sharadox/credential-web-library/bitwarden-export";
import { CREDENTIAL_WORDS, explainCredentialError, say } from "@sharadox/credential-web-library/credential-words";
import { downloadFile } from "@sharadox/credential-web-library/file-download";
import { exportGooglePasswords } from "@sharadox/credential-web-library/google-password-export";
import styles from "./index.module.scss";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { ExportPanelProperties } from "@sharadox/credential-web-library/export-panel/type";

/** Each format: its file's extension and media type. */
const FORMATS = {
  bitwarden: { extension: "json", mediaType: "application/json" },
  google: { extension: "csv", mediaType: "text/csv;charset=utf-8" },
} as const;

type Format = keyof typeof FORMATS;

/**
 * Downloads every item not in the trash, to take to another password manager: Bitwarden's JSON (every vault and
 * item) or Google's CSV (logins only). A dialog warns first, with the Not Encrypted badge, that the file is NOT
 * encrypted; then a notification says how many items went, and how many couldn't be read.
 *
 * @example
 * <ExportPanel locale="en" store={store} />
 */
export function ExportPanel({ locale, store, now = () => new Date(), download = downloadFile }: ExportPanelProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.export;
  const text = (phrase: Words, values?: Record<string, string | number>) => say(phrase, locale, values);
  const [asking, setAsking] = useState<Format | null>(null);
  const [busy, setBusy] = useState<Format | null>(null);

  const run = async (format: Format) => {
    setAsking(null);
    setBusy(format);
    try {
      const { vaults, refused } = await store.exportAll();
      const items = vaults.flatMap((vault) => vault.items);
      const sent = format === "bitwarden" ? items.length : items.filter((item) => item.kind === "login").length;
      download({
        name: `credentials-${now().toISOString().slice(0, 10)}.${FORMATS[format].extension}`,
        mediaType: FORMATS[format].mediaType,
        content: format === "bitwarden" ? exportBitwarden(vaults) : exportGooglePasswords(items),
      });
      notify(sent === 1 ? text(words.doneOne) : text(words.done, { count: sent }), "success");
      if (refused.length > 0)
        notify(refused.length === 1 ? text(words.refusedOne) : text(words.refused, { count: refused.length }), "info");
    } catch (error) {
      notify(explainCredentialError(error, locale), "error");
    } finally {
      setBusy(null);
    }
  };

  const button = (format: Format, label: Words) => (
    <Button
      type="button"
      look="secondary"
      icon="download"
      pending={busy === format}
      pendingLabel={text(words.preparing)}
      onClick={() => setAsking(format)}
    >
      {text(label)}
    </Button>
  );
  return (
    <Section title={text(words.title)} description={text(words.description)}>
      <div className={styles.panel}>
        <p className={styles.formats}>{text(words.formats)}</p>
        <ButtonGroup wrap className={styles.actions}>
          {button("bitwarden", words.bitwarden)}
          {button("google", words.google)}
        </ButtonGroup>
      </div>
      <Dialog
        open={asking !== null}
        onClose={() => setAsking(null)}
        title={text(words.confirmTitle)}
        closeLabel={text(CREDENTIAL_WORDS.common.close)}
      >
        <div className={styles.dialog}>
          <EncryptionBadge kind="none" reason={text(words.reason)} words={ENCRYPTION_BADGE_WORDS[locale]} />
          <p>{text(words.confirmDescription)}</p>
          <ButtonGroup className={styles.actions}>
            <Button type="button" look="danger" icon="download" onClick={() => void run(asking!)}>
              {text(words.confirm)}
            </Button>
            <Button type="button" look="secondary" onClick={() => setAsking(null)}>
              {text(CREDENTIAL_WORDS.common.cancel)}
            </Button>
          </ButtonGroup>
        </div>
      </Dialog>
    </Section>
  );
}
