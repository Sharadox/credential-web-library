"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { CopyButton } from "@sharadox/interface-web-library/copy-button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { EncryptionBadge } from "@sharadox/interface-web-library/encryption-badge";
import { ENCRYPTION_BADGE_WORDS } from "@sharadox/interface-web-library/encryption-badge-words";
import { Section } from "@sharadox/interface-web-library/section";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { useToast } from "@sharadox/interface-web-library/toast";
import { CREDENTIAL_WORDS, explainCredentialError, say } from "@sharadox/credential-web-library/credential-words";
import { VaultRotationNotice } from "@sharadox/credential-web-library/vault-rotation-notice";
import styles from "./index.module.scss";
import type { FolderPermission } from "@sharadox/end-to-end-encryption-web-library/folder-api/type";
import type { Member } from "@sharadox/end-to-end-encryption-web-library/folder-client/type";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { VaultShareDialogProperties } from "@sharadox/credential-web-library/vault-share-dialog/type";

const PERMISSIONS = ["write", "delete", "share"] as const;
const NONE: FolderPermission = { write: false, delete: false, share: false };

/** A member with an Identifier (every member but a former, anonymous one). */
type Named = Member & { identifier: string };
/**
 * Shares a vault: Add a Member by Identifier with the permissions chosen (write, delete, share), saying with the
 * End-to-End Encrypted badge that they'll read everything in it. An account's Identifier is found with
 * `resolveAccount` ("No account with that Identifier" when none), its fingerprint shown, in the encryption library's
 * groups, to compare with them, and only then added by its account id; an agent's Access is added by its id at once,
 * its fingerprint shown after; the members, each account by its handle (`resolveHandle`, by account id; its id
 * until found), each with their fingerprint,
 * kind, Owner or Invited, permissions that change at once (and go back when refused) and Remove, which warns that the
 * vault's key changes. For an invitation (`vault.invitation`), its members to compare and Accept. Without the share
 * permission, the list is read-only. A vault someone left (`vault.rotation`) shows `VaultRotationNotice` first, its
 * member changes closed until Renew Key gives it its new key.
 *
 * @example
 * <VaultShareDialog locale="en" client={client} resolveAccount={readPublicKey} vault={vault} open={sharing}
 *   onClose={() => setSharing(false)} onChanged={reload} />
 */
export function VaultShareDialog({
  locale,
  client,
  resolveAccount,
  resolveHandle,
  vault,
  open,
  onClose,
  onChanged,
}: VaultShareDialogProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.share;
  const text = (phrase: Words, values?: Record<string, string | number>) => say(phrase, locale, values);
  const [members, setMembers] = useState<Named[] | undefined>(undefined);
  const [identifier, setIdentifier] = useState("");
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [agent, setAgent] = useState(false);
  const [permission, setPermission] = useState<FolderPermission>(NONE);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<{ identifier: string; fingerprint: string } | null>(null);
  const [found, setFound] = useState<{ identifier: string; accountId: string; fingerprint: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  // Account members' handles by account id, each looked up once (none found: shown by id).
  const [handles, setHandles] = useState<Record<string, string>>({});
  // The vault as given when its new key was made here (`VaultRotationNotice`): its member changes open at once.
  const [renewed, setRenewed] = useState<typeof vault | null>(null);
  const canShare = vault.permission.share && (!vault.rotation || renewed === vault) && !vault.invitation;

  /** The members, the former ones left out. */
  const read = useCallback(
    async () =>
      // A member whose account was deleted (`anonymous`) is always a former one: its keys stay, with no name.
      (await client.memberList({ folderId: vault.id })).filter(
        (member): member is Named => !member.former && member.identifier !== null,
      ),
    [client, vault.id],
  );
  /** Reads the members, saying why when it can't (an invitation's may not be readable yet). */
  const refused = useCallback(
    (error: unknown) => {
      setMembers([]);
      if (!vault.invitation) notify(explainCredentialError(error, locale), "error");
    },
    [vault.invitation, notify, locale],
  );
  const load = async () => {
    try {
      setMembers(await read());
    } catch (error) {
      refused(error);
    }
  };
  useEffect(() => {
    if (!open) return;
    let current = true;
    read().then(
      (list) => current && setMembers(list),
      (error: unknown) => current && refused(error),
    );
    return () => {
      current = false;
    };
  }, [open, read, refused]);

  const asked = useRef(new Set<string>());
  useEffect(() => {
    if (!resolveHandle || !members) return;
    for (const { kind, identifier: accountId } of members) {
      if (kind !== "account" || asked.current.has(accountId)) continue;
      asked.current.add(accountId);
      resolveHandle(accountId).then(
        (handle) => handle && setHandles((known) => ({ ...known, [accountId]: handle })),
        () => {},
      );
    }
  }, [members, resolveHandle]);
  /** What a member is shown as: an account's handle once known, else its id. */
  const nameOf = (member: Named) =>
    (member.kind === "account" ? handles[member.identifier] : undefined) ?? member.identifier;

  /** Adds the member: an agent by its Access id at once, an account only once its fingerprint was shown. */
  const add = async () => {
    const wanted = identifier.trim();
    if (!wanted) {
      setIdentifierError(text(words.identifierRequired));
      return;
    }
    setAdding(true);
    setAdded(null);
    try {
      if (agent) {
        await send(wanted, wanted, "access");
        return;
      }
      const account = await resolveAccount(wanted);
      if (account) setFound({ identifier: wanted, ...account });
      else setIdentifierError(text(words.noAccount));
    } catch (refused) {
      notify(explainCredentialError(refused, locale), "error");
    } finally {
      setAdding(false);
    }
  };
  /** Sends the member to the folder: `id` is the account id or the Access id, `name` what the person typed. */
  const send = async (name: string, id: string, kind: "account" | "access") => {
    const { fingerprint } = await client.memberAdd({ folderId: vault.id, identifier: id, kind, permission });
    if (kind === "access") setAdded({ identifier: name, fingerprint });
    setFound(null);
    setIdentifier("");
    setAgent(false);
    setPermission(NONE);
    notify(text(words.added, { name }), "success");
    onChanged?.();
    await load();
  };
  const confirm = async (account: { identifier: string; accountId: string }) => {
    setAdding(true);
    try {
      await send(account.identifier, account.accountId, "account");
    } catch (refused) {
      setFound(null);
      notify(explainCredentialError(refused, locale), "error");
    } finally {
      setAdding(false);
    }
  };
  const change = async (member: Named, next: FolderPermission) => {
    const swap = (value: FolderPermission) =>
      setMembers((current) =>
        current?.map((entry) => (entry.id === member.id ? { ...entry, permission: value } : entry)),
      );
    swap(next);
    try {
      await client.memberSet({ folderId: vault.id, memberId: member.id, permission: next });
      notify(text(words.changed), "success");
    } catch (refused) {
      swap(member.permission);
      notify(explainCredentialError(refused, locale), "error");
    }
  };
  const remove = async (member: Named) => {
    setRemoving(null);
    setMembers((current) => current?.filter((entry) => entry.id !== member.id));
    try {
      await client.memberRemove({ folderId: vault.id, memberId: member.id });
      notify(text(words.removed, { name: nameOf(member) }), "success");
      onChanged?.();
    } catch (refused) {
      await load();
      notify(explainCredentialError(refused, locale), "error");
    }
  };
  const accept = async () => {
    try {
      await client.memberAccept({ folderId: vault.id });
      notify(text(words.accepted), "success");
      onChanged?.();
      onClose();
    } catch (refused) {
      notify(explainCredentialError(refused, locale), "error");
    }
  };

  const fingerprintOf = (name: string, fingerprint: string) => (
    <div className={styles.fingerprint} role="group" aria-label={text(words.fingerprintOf, { name })}>
      <span>{fingerprint}</span>
      <CopyButton
        value={fingerprint}
        label={text(CREDENTIAL_WORDS.common.copy, { name: text(words.fingerprint) })}
        copiedLabel={text(CREDENTIAL_WORDS.common.copiedShort)}
      />
    </div>
  );
  const memberList = (
    <Section title={text(words.members)} description={text(words.membersDescription)} level={3}>
      {members === undefined ? (
        <Skeleton label={text(words.membersLoading)} shape="list" rows={2} />
      ) : (
        members.map((member) => (
          <div key={member.id} className={styles.member} role="group" aria-label={nameOf(member)}>
            <div className={styles.who}>
              <strong>{nameOf(member)}</strong>
              <StatusBadge>{text(member.kind === "access" ? words.access : words.account)}</StatusBadge>
              {member.owner && <StatusBadge tone="accent">{text(words.owner)}</StatusBadge>}
              {member.invitation && <StatusBadge tone="warning">{text(words.invited)}</StatusBadge>}
            </div>
            {fingerprintOf(nameOf(member), member.fingerprint)}
            <div className={styles.permissions}>
              {PERMISSIONS.map((key) => (
                <Checkbox
                  key={key}
                  label={text(words.permission, { permission: text(words[key]), name: nameOf(member) })}
                  checked={member.permission[key]}
                  disabled={!canShare || member.owner}
                  onChange={(event) => void change(member, { ...member.permission, [key]: event.target.checked })}
                />
              ))}
            </div>
            {canShare &&
              !member.owner &&
              (removing === member.id ? (
                <>
                  <p>{text(words.removeWarning)}</p>
                  <ButtonGroup className={styles.actions}>
                    <Button type="button" look="danger" icon="trash" onClick={() => void remove(member)}>
                      {text(words.removeConfirm)}
                    </Button>
                    <Button type="button" look="secondary" onClick={() => setRemoving(null)}>
                      {text(CREDENTIAL_WORDS.common.cancel)}
                    </Button>
                  </ButtonGroup>
                </>
              ) : (
                <ButtonGroup className={styles.actions}>
                  <Button type="button" look="secondary" icon="trash" onClick={() => setRemoving(member.id)}>
                    {text(words.remove, { name: nameOf(member) })}
                  </Button>
                </ButtonGroup>
              ))}
          </div>
        ))
      )}
    </Section>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      wide
      title={text(vault.invitation ? words.invitationTitle : words.title, { vault: vault.name })}
      closeLabel={text(CREDENTIAL_WORDS.common.close)}
    >
      <div className={styles.dialog}>
        {vault.invitation ? (
          <>
            <p>{text(words.invitationDescription)}</p>
            {memberList}
            <ButtonGroup className={styles.actions}>
              <Button type="button" look="primary" icon="check" onClick={() => void accept()}>
                {text(words.accept)}
              </Button>
            </ButtonGroup>
          </>
        ) : (
          <>
            <VaultRotationNotice
              locale={locale}
              client={client}
              vault={vault}
              onRotated={() => {
                setRenewed(vault);
                onChanged?.();
              }}
            />
            {canShare ? (
              <Section title={text(words.add)} description={text(words.addDescription)} level={3}>
                <form
                  className={styles.fields}
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    void add();
                  }}
                >
                  <TextField
                    label={text(words.identifier)}
                    hint={text(words.identifierHint)}
                    value={identifier}
                    error={identifierError}
                    autoComplete="off"
                    onChange={(event) => {
                      setIdentifier(event.target.value);
                      setIdentifierError(null);
                      setFound(null);
                    }}
                  />
                  <Checkbox
                    label={text(words.agent)}
                    checked={agent}
                    onChange={(event) => setAgent(event.target.checked)}
                  />
                  <div className={styles.permissions}>
                    {PERMISSIONS.map((key) => (
                      <Checkbox
                        key={key}
                        label={text(words[key])}
                        checked={permission[key]}
                        onChange={(event) => setPermission({ ...permission, [key]: event.target.checked })}
                      />
                    ))}
                  </div>
                  <p className={styles.note}>
                    <EncryptionBadge kind="end-to-end" words={ENCRYPTION_BADGE_WORDS[locale]} compact />
                    {text(words.readEverything)}
                  </p>
                  {found ? (
                    <div className={styles.added}>
                      {fingerprintOf(found.identifier, found.fingerprint)}
                      <p>{text(words.compareBefore, { name: found.identifier })}</p>
                      <ButtonGroup className={styles.actions}>
                        <Button
                          type="button"
                          look="primary"
                          icon="check"
                          pending={adding}
                          pendingLabel={text(words.adding)}
                          onClick={() => void confirm(found)}
                        >
                          {text(words.confirm, { name: found.identifier })}
                        </Button>
                        <Button type="button" look="secondary" onClick={() => setFound(null)}>
                          {text(CREDENTIAL_WORDS.common.cancel)}
                        </Button>
                      </ButtonGroup>
                    </div>
                  ) : (
                    <ButtonGroup className={styles.actions}>
                      <Button
                        type="submit"
                        look="primary"
                        icon="plus"
                        pending={adding}
                        pendingLabel={text(agent ? words.adding : words.finding)}
                      >
                        {text(words.add)}
                      </Button>
                    </ButtonGroup>
                  )}
                  {added && (
                    <div className={styles.added}>
                      {fingerprintOf(added.identifier, added.fingerprint)}
                      <p>{text(words.fingerprintCompare)}</p>
                    </div>
                  )}
                </form>
              </Section>
            ) : (
              !vault.permission.share && <p className={styles.note}>{text(words.noShare)}</p>
            )}
            {memberList}
          </>
        )}
      </div>
    </Dialog>
  );
}
