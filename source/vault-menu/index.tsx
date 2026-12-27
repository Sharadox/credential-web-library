"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { PendingMark } from "@sharadox/interface-web-library/pending-mark";
import { Section } from "@sharadox/interface-web-library/section";
import { SideMenu } from "@sharadox/interface-web-library/side-menu";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { useToast } from "@sharadox/interface-web-library/toast";
import { CREDENTIAL_WORDS, explainCredentialError, say } from "@sharadox/credential-web-library/credential-words";
import styles from "./index.module.scss";
import type { Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { VaultMenuProperties } from "@sharadox/credential-web-library/vault-menu/type";

/**
 * The vaults as a side menu (interface-web-library's `SideMenu`): All Items, the account's own vaults and those shared
 * with it, each with its item count and the open one marked, each a link; Add Vault above them, which shows the new
 * vault at once, pending, and takes it back with a notification if the store refuses; and, apart, the invitations not
 * accepted yet, each with Review.
 *
 * @example
 * <VaultMenu locale="en" store={store} vaults={vaults} counts={counts} selectedVaultId={id}
 *   vaultHref={(id) => (id ? `/en/vault/${id}` : "/en")} onVaultCreated={reload} onInvitationOpen={setReviewing} />
 */
export function VaultMenu({
  locale,
  store,
  vaults,
  counts,
  selectedVaultId,
  vaultHref,
  onVaultCreated,
  onInvitationOpen,
  look,
  memory,
  onNavigate,
}: VaultMenuProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.vault;
  const text = (phrase: Words) => say(phrase, locale);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Vaults asked for and not in the list yet: their names, and their ids once made.
  const [pending, setPending] = useState<{ key: number; name: string; id: string | null }[]>([]);

  if (vaults === undefined) return <Skeleton label={text(words.loading)} shape="list" rows={4} />;

  const known = new Set(vaults.map((vault) => vault.id));
  const waiting = pending.filter((entry) => entry.id === null || !known.has(entry.id));
  const accepted = vaults.filter((vault) => !vault.invitation);
  const invitations = vaults.filter((vault) => vault.invitation);
  const itemOf = (vault: Vault) => ({
    key: vault.id,
    label: vault.name,
    href: vaultHref(vault.id),
    icon: "lock" as const,
    current: vault.id === selectedVaultId,
    count: counts?.[vault.id],
  });
  const total = counts ? accepted.reduce((sum, vault) => sum + (counts[vault.id] ?? 0), 0) : undefined;

  const create = async () => {
    const wanted = name.trim();
    if (!wanted) {
      setError(text(words.nameRequired));
      return;
    }
    const key = Date.now() + Math.random();
    setAdding(false);
    setName("");
    setPending((current) => [...current, { key, name: wanted, id: null }]);
    try {
      const id = await store.vaultCreate({ name: wanted });
      setPending((current) => current.map((entry) => (entry.key === key ? { ...entry, id } : entry)));
      notify(text(words.added), "success");
      onVaultCreated?.(id);
    } catch (refused) {
      setPending((current) => current.filter((entry) => entry.key !== key));
      notify(explainCredentialError(refused, locale), "error");
    }
  };

  return (
    <div className={styles.menu}>
      <SideMenu
        label={text(words.title)}
        look={look}
        memory={memory}
        onNavigate={onNavigate}
        words={{ collapse: text(words.collapse), expand: text(words.expand) }}
        top={
          <>
            <Button type="button" look="secondary" icon="plus" onClick={() => setAdding(true)}>
              {text(words.add)}
            </Button>
            {waiting.map((entry) => (
              <p key={entry.key} className={styles.pending}>
                <span>{entry.name}</span>
                <PendingMark label={text(words.adding)} />
              </p>
            ))}
          </>
        }
        groups={[
          {
            key: "own",
            label: text(words.own),
            items: [
              {
                key: "all",
                label: text(words.all),
                href: vaultHref(null),
                icon: "home",
                current: selectedVaultId === null,
                count: total,
              },
              ...accepted.filter((vault) => vault.owner).map(itemOf),
            ],
          },
          {
            key: "shared",
            label: text(words.sharedWithYou),
            items: accepted.filter((vault) => !vault.owner).map(itemOf),
          },
        ]}
      />
      {invitations.length > 0 && (
        <Section title={text(words.invitations)} description={text(words.invitationsDescription)} level={3}>
          {invitations.map((vault) => (
            <div key={vault.id} className={styles.invitation}>
              <span>{vault.name}</span>
              <Button type="button" look="secondary" icon="users" onClick={() => onInvitationOpen?.(vault)}>
                {say(words.review, locale, { name: vault.name })}
              </Button>
            </div>
          ))}
        </Section>
      )}
      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title={text(words.addTitle)}
        closeLabel={text(CREDENTIAL_WORDS.common.close)}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void create();
          }}
        >
          <TextField
            label={text(words.name)}
            value={name}
            error={error}
            autoFocus
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
          />
          <Button type="submit" look="primary" icon="plus">
            {text(words.add)}
          </Button>
          <Button type="button" look="secondary" onClick={() => setAdding(false)}>
            {text(CREDENTIAL_WORDS.common.cancel)}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
