"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { Card } from "@sharadox/interface-web-library/card";
import { ProgressBar } from "@sharadox/interface-web-library/progress-bar";
import { Section } from "@sharadox/interface-web-library/section";
import { Select } from "@sharadox/interface-web-library/select";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { useToast } from "@sharadox/interface-web-library/toast";
import { importBitwarden } from "@sharadox/credential-web-library/bitwarden-import";
import {
  CREDENTIAL_WORDS,
  explainCredentialError,
  explainImportSkip,
  itemCountText,
  say,
} from "@sharadox/credential-web-library/credential-words";
import { importGooglePasswords } from "@sharadox/credential-web-library/google-password-import";
import { importProtonPass } from "@sharadox/credential-web-library/proton-pass-import";
import styles from "./index.module.scss";
import type { ImportResult } from "@sharadox/credential-web-library/credential-import/type";
import type { ImportProgress } from "@sharadox/credential-web-library/credential-store/type";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { ImportPanelProperties, ImportSource } from "@sharadox/credential-web-library/import-panel/type";

/** The value a destination select holds for a new vault. */
const NEW_VAULT = "";

/** What each source reads, and the files it accepts. */
const SOURCES: Record<
  ImportSource,
  { accept: string; read: (file: File, vaultName: string) => Promise<ImportResult> }
> = {
  google: {
    accept: ".csv,text/csv",
    read: async (file, vaultName) => importGooglePasswords(await file.text(), { vaultName }),
  },
  "proton-pass": {
    accept: ".zip,.json,.csv",
    read: async (file, vaultName) => importProtonPass(new Uint8Array(await file.arrayBuffer()), { vaultName }),
  },
  bitwarden: {
    accept: ".json,application/json",
    read: async (file, vaultName) => importBitwarden(await file.text(), { vaultName }),
  },
};

/**
 * Brings items from another password manager: the source (Google Passwords' CSV, Proton Pass's zip, JSON or CSV,
 * Bitwarden's JSON), the export file (read on the device: nothing is sent before it is encrypted), a preview (each
 * vault of the file with its count and where it goes, a vault of the same name if there is one, else a new one; what
 * is left out, and why, in words), Import with its progress, and a notification. A card says, plainly, to delete the
 * export file after: it isn't encrypted.
 *
 * @example
 * <ImportPanel locale="en" store={store} vaults={vaults} onImported={reload} />
 */
export function ImportPanel({ locale, store, vaults, onImported }: ImportPanelProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.import;
  const text = (phrase: Words, values?: Record<string, string | number>) => say(phrase, locale, values);
  const [source, setSource] = useState<ImportSource | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [destinations, setDestinations] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const writable = (vaults ?? []).filter((vault) => vault.permission.write && !vault.invitation && !vault.rotation);
  const count = result?.vaults.reduce((sum, vault) => sum + vault.items.length, 0) ?? 0;

  const read = async (file: File, from: ImportSource) => {
    setResult(null);
    try {
      const parsed = await SOURCES[from].read(file, text(CREDENTIAL_WORDS.vault.imported));
      if (parsed.vaults.every((vault) => vault.items.length === 0)) {
        setFileError(text(words.nothing));
        return;
      }
      setFileError(null);
      setResult(parsed);
      setDestinations(
        Object.fromEntries(
          parsed.vaults.map((vault) => [vault.name, writable.find((own) => own.name === vault.name)?.id ?? NEW_VAULT]),
        ),
      );
    } catch (refused) {
      setFileError(explainCredentialError(refused, locale));
    }
  };

  const start = async (chosen: ImportResult) => {
    setProgress({ done: 0, total: count });
    try {
      const vaultIds = Object.fromEntries(Object.entries(destinations).filter(([, id]) => id !== NEW_VAULT));
      const done = await store.importInto({ result: chosen, vaultIds, onProgress: setProgress });
      notify(done.created === 1 ? text(words.doneOne) : text(words.done, { count: done.created }), "success");
      setResult(null);
      onImported?.(done);
    } catch (refused) {
      notify(explainCredentialError(refused, locale), "error");
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className={styles.panel}>
      <Section title={text(words.title)} description={text(words.description)}>
        <div className={styles.fields}>
          <Select
            label={text(words.source)}
            options={(["google", "proton-pass", "bitwarden"] as const).map((value) => ({
              value,
              label: text(words[value]),
            }))}
            value={source ?? undefined}
            onChange={(value) => {
              setSource(value as ImportSource);
              setResult(null);
              setFileError(null);
            }}
          />
          {source && (
            <TextField
              label={text(words.file)}
              type="file"
              accept={SOURCES[source].accept}
              hint={text(words.fileHint)}
              error={fileError}
              onChange={(event) => {
                const file = event.target.files![0];
                if (file) void read(file, source);
              }}
            />
          )}
        </div>
      </Section>
      {result && (
        <Section title={text(words.preview)} description={text(words.previewDescription)} level={3}>
          <div className={styles.fields}>
            {result.vaults
              .filter((vault) => vault.items.length > 0)
              .map((vault) => (
                <div key={vault.name} className={styles.vault}>
                  <span>
                    {text(words.vaultItems, { name: vault.name, count: itemCountText(vault.items.length, locale) })}
                  </span>
                  <Select
                    label={text(words.destinationOf, { name: vault.name })}
                    value={destinations[vault.name]}
                    options={[
                      { value: NEW_VAULT, label: text(words.newVault, { name: vault.name }) },
                      ...writable.map((own) => ({ value: own.id, label: own.name })),
                    ]}
                    onChange={(id) => setDestinations({ ...destinations, [vault.name]: id })}
                  />
                </div>
              ))}
            {result.skipped.length > 0 && (
              <Section title={text(words.skipped)} description={text(words.skippedDescription)} level={3}>
                <ul className={styles.skipped}>
                  {result.skipped.map((entry) => (
                    <li key={entry.position}>
                      {entry.name
                        ? text(words.skippedEntry, {
                            position: entry.position,
                            name: entry.name,
                            reason: explainImportSkip(entry.reason, locale),
                          })
                        : text(words.skippedNameless, {
                            position: entry.position,
                            reason: explainImportSkip(entry.reason, locale),
                          })}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            {progress && (
              <ProgressBar
                label={text(words.progress)}
                value={progress.done}
                max={Math.max(progress.total, 1)}
                valueText={text(words.progressValue, { done: progress.done, total: progress.total })}
              />
            )}
            <ButtonGroup className={styles.actions}>
              <Button
                type="button"
                look="primary"
                icon="upload"
                pending={progress !== null}
                pendingLabel={text(words.progress)}
                onClick={() => void start(result)}
              >
                {count === 1 ? text(words.startOne) : text(words.start, { count })}
              </Button>
            </ButtonGroup>
          </div>
        </Section>
      )}
      <Card title={text(words.warning)} description={text(words.warningDescription)} tone="danger" />
    </div>
  );
}
