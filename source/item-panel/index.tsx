"use client";
import { Fragment, useState } from "react";
import { decodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { DetailPanel } from "@sharadox/interface-web-library/detail-panel";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { EncryptionBadge } from "@sharadox/interface-web-library/encryption-badge";
import { ENCRYPTION_BADGE_WORDS } from "@sharadox/interface-web-library/encryption-badge-words";
import { Section } from "@sharadox/interface-web-library/section";
import { Select } from "@sharadox/interface-web-library/select";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { useToast } from "@sharadox/interface-web-library/toast";
import {
  CREDENTIAL_WORDS,
  dateText,
  explainCredentialError,
  say,
  sizeText,
} from "@sharadox/credential-web-library/credential-words";
import { downloadFile } from "@sharadox/credential-web-library/file-download";
import { ItemField } from "@sharadox/credential-web-library/item-field";
import { PasswordBreachButton } from "@sharadox/credential-web-library/password-breach-button";
import { OneTimePasswordCode } from "@sharadox/credential-web-library/one-time-password-code";
import styles from "./index.module.scss";
import type { CredentialItem } from "@sharadox/credential-web-library/credential-item/type";
import type { StoredItem } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale, Words } from "@sharadox/credential-web-library/credential-words/type";
import type { ItemPanelProperties } from "@sharadox/credential-web-library/item-panel/type";
import type { ActionMenuItem } from "@sharadox/interface-web-library/action-menu/type";
import type { TabItem } from "@sharadox/interface-web-library/tabs/type";

/** One value to show: its label, the value, and how. */
type Shown = { label: string; value: string; hidden?: boolean; address?: boolean; multiline?: boolean };

/** The values of an item, in order, the empty ones left out (custom fields last, the note before them). */
const valuesOf = (item: CredentialItem, locale: CredentialLocale): Shown[] => {
  const field = CREDENTIAL_WORDS.field;
  const label = (words: Words) => say(words, locale);
  const own: Shown[] = [];
  switch (item.kind) {
    case "login":
      own.push(
        { label: label(field.username), value: item.username },
        { label: label(field.email), value: item.email },
        { label: label(field.password), value: item.password, hidden: true },
        ...item.urls.map((url, index) => ({
          label: item.urls.length > 1 ? say(field.urlNumbered, locale, { number: index + 1 }) : label(field.url),
          value: url,
          address: true,
        })),
      );
      break;
    case "card": {
      const brands: Record<string, Words> = CREDENTIAL_WORDS.brand;
      own.push(
        { label: label(field.holder), value: item.holder },
        { label: label(field.number), value: item.number, hidden: true },
        { label: label(field.expiry), value: [item.expiryMonth, item.expiryYear].filter(Boolean).join("/") },
        { label: label(field.securityCode), value: item.securityCode, hidden: true },
        { label: label(field.pin), value: item.pin, hidden: true },
        {
          label: label(field.brand),
          value: Object.hasOwn(brands, item.brand) ? label(brands[item.brand]!) : item.brand,
        },
      );
      break;
    }
    case "identity":
      for (const key of [
        "title",
        "firstName",
        "middleName",
        "lastName",
        "email",
        "telephone",
        "company",
        "addressLine1",
        "addressLine2",
        "city",
        "region",
        "postalCode",
        "country",
        "taxNumber",
        "passportNumber",
        "licenseNumber",
      ] as const)
        own.push({ label: label(field[key]), value: item[key] });
      break;
    case "note":
      break;
  }
  own.push({ label: label(field.note), value: item.note, multiline: true });
  own.push(...item.fields.map(({ name, value, hidden }) => ({ label: name, value, hidden })));
  return own.filter((entry) => entry.value !== "");
};

/**
 * One item as one panel (interface-web-library's `DetailPanel`): the back link, its name, its kind (or In the Trash),
 * its vault, dates and the End-to-End Encrypted badge; Edit (Restore for an item in the trash) and More Actions —
 * Move, Delete, Restore — each with its own dialog; then its tabs: Details (every value read-only, each with its
 * compact badge and a copy button that clears the clipboard after; passwords, card numbers, security codes, PINs and
 * hidden fields masked, and out of the page, until Show; addresses opening in a new tab; the one-time password's
 * live code), Password History, Attachments (each downloadable) and Passkeys, when there are any. In a vault someone
 * left (`rotation`), nothing changes until its new key: no Edit, Move, Delete or Restore. Changes show at
 * once and go back, with a notification, if the store refuses them.
 *
 * @example
 * <ItemPanel locale="en" store={store} item={item} vaults={vaults} back={{ href: "/en" }}
 *   onEdit={() => setEditing(true)} onChange={replaceInList} clipboardClearAfter={30_000} />
 */
export function ItemPanel({
  locale,
  store,
  item,
  vaults,
  back,
  onEdit,
  onChange,
  clipboardClearAfter,
  clipboard,
  breachCheck,
  download = downloadFile,
}: ItemPanelProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.item;
  const text = (phrase: Words, values?: Record<string, string | number>) => say(phrase, locale, values);
  // The item as changed here, until the parent gives another.
  const [own, setOwn] = useState<{ base: StoredItem | undefined; shown: StoredItem | undefined }>({
    base: item,
    shown: item,
  });
  if (own.base !== item) setOwn({ base: item, shown: item });
  const [dialog, setDialog] = useState<"move" | "delete" | "restore" | null>(null);
  const [target, setTarget] = useState("");
  const shown = own.base === item ? own.shown : item;

  if (shown === undefined)
    return (
      <DetailPanel
        title={<SkeletonValue width="16ch" />}
        tabsLabel={text(words.loading)}
        hash={false}
        tabs={[{ value: "details", label: text(words.details), panel: <Skeleton label={text(words.loading)} /> }]}
      />
    );

  const stored = shown;
  const vault = vaults.find((entry) => entry.id === stored.vaultId);
  const writable = vault?.permission.write === true && !vault.rotation;
  const deletable = writable && vault?.permission.delete === true;
  // A vault someone left takes no change until its new key (`VaultRotationNotice`): Restore waits too.
  const restorable = !vault?.rotation;
  const destinations = vaults.filter(
    (entry) => entry.id !== stored.vaultId && entry.permission.write && !entry.invitation && !entry.rotation,
  );
  const { item: content } = stored;

  const change = async (next: StoredItem, perform: () => Promise<void>, done: string) => {
    setDialog(null);
    const before = stored;
    setOwn({ base: item, shown: next });
    try {
      await perform();
      notify(done, "success");
      onChange?.(next);
    } catch (refused) {
      setOwn({ base: item, shown: before });
      notify(explainCredentialError(refused, locale), "error");
    }
  };
  const move = () => {
    const destination = destinations.find((entry) => entry.id === target);
    if (!destination) return;
    void change(
      { ...stored, vaultId: destination.id },
      () => store.itemMove({ itemId: stored.id, vaultId: destination.id }),
      text(words.moved, { vault: destination.name }),
    );
  };
  const remove = () =>
    void change({ ...stored, deleted: true }, () => store.itemDelete({ itemId: stored.id }), text(words.deleted));
  const restore = () =>
    void change({ ...stored, deleted: false }, () => store.itemRestore({ itemId: stored.id }), text(words.restored));

  const moreItems: ActionMenuItem[] = stored.deleted
    ? restorable
      ? [{ key: "restore", label: text(words.restore), icon: "refresh", onSelect: () => setDialog("restore") }]
      : []
    : writable
      ? [
          { key: "move", label: text(words.move), icon: "arrow-end", onSelect: () => setDialog("move") },
          ...(deletable
            ? [
                {
                  key: "delete",
                  label: text(words.delete),
                  icon: "trash" as const,
                  tone: "danger" as const,
                  onSelect: () => setDialog("delete"),
                },
              ]
            : []),
        ]
      : [];

  const copy = { locale, clipboardClearAfter, clipboard };
  const values = valuesOf(content, locale);
  const tabs: TabItem[] = [
    {
      value: "details",
      label: text(words.details),
      panel: (
        <Section title={text(words.details)} description={text(words.detailsDescription)} level={3} hideTitle>
          <div className={styles.fields}>
            {values.slice(0, content.kind === "login" ? 3 : 0).map((entry, index) => (
              <Fragment key={`own-${index}`}>
                <ItemField {...copy} {...entry} />
                {content.kind === "login" && entry.hidden && entry.value === content.password && (
                  <PasswordBreachButton locale={locale} password={content.password} check={breachCheck} />
                )}
              </Fragment>
            ))}
            {content.kind === "login" && content.oneTimePassword && (
              <OneTimePasswordCode {...copy} uri={content.oneTimePassword} />
            )}
            {values.slice(content.kind === "login" ? 3 : 0).map((entry, index) => (
              <ItemField key={`rest-${index}`} {...copy} {...entry} />
            ))}
          </div>
        </Section>
      ),
    },
  ];
  if (content.kind === "login" && content.passwordHistory.length > 0)
    tabs.push({
      value: "history",
      label: text(words.history),
      count: content.passwordHistory.length,
      panel: (
        <Section title={text(words.history)} description={text(words.historyDescription)} level={3} hideTitle>
          <div className={styles.fields}>
            {content.passwordHistory.map((entry, index) => (
              <ItemField
                key={index}
                {...copy}
                label={text(words.historyEntry, { date: dateText(entry.changedAt, locale) })}
                value={entry.password}
                hidden
              />
            ))}
          </div>
        </Section>
      ),
    });
  if (content.kind === "login" && content.passkeys.length > 0)
    tabs.push({
      value: "passkeys",
      label: text(words.passkeys),
      count: content.passkeys.length,
      panel: (
        <Section title={text(words.passkeys)} description={text(words.passkeysDescription)} level={3} hideTitle>
          {content.passkeys.map((passkey) => (
            <div key={passkey.credentialIdentifier} className={styles.passkey}>
              <strong>
                {text(words.passkey, { name: passkey.relyingPartyName || passkey.relyingPartyIdentifier })}
              </strong>
              <span className={styles.size}>
                {passkey.userName} · {text(words.created, { date: dateText(passkey.createdAt, locale) })}
              </span>
            </div>
          ))}
        </Section>
      ),
    });
  if (content.attachments.length > 0)
    tabs.push({
      value: "attachments",
      label: text(words.attachments),
      count: content.attachments.length,
      panel: (
        <Section title={text(words.attachments)} description={text(words.attachmentsDescription)} level={3} hideTitle>
          {content.attachments.map((attachment) => (
            <div key={attachment.id} className={styles.attachment}>
              <span>
                {attachment.name} <span className={styles.size}>{sizeText(attachment.size, locale)}</span>
              </span>
              <Button
                type="button"
                look="secondary"
                icon="download"
                onClick={() =>
                  download({
                    name: attachment.name,
                    mediaType: attachment.mediaType,
                    content: decodeBase64Url(attachment.data) as Uint8Array<ArrayBuffer>,
                  })
                }
              >
                {text(CREDENTIAL_WORDS.common.download, { name: attachment.name })}
              </Button>
            </div>
          ))}
        </Section>
      ),
    });

  const closeLabel = text(CREDENTIAL_WORDS.common.close);
  const cancel = (
    <Button type="button" look="secondary" onClick={() => setDialog(null)}>
      {text(CREDENTIAL_WORDS.common.cancel)}
    </Button>
  );
  return (
    <>
      <DetailPanel
        title={content.name}
        status={
          stored.deleted ? (
            <StatusBadge tone="warning" icon="trash">
              {text(words.trashed)}
            </StatusBadge>
          ) : (
            <StatusBadge tone="neutral">{text(CREDENTIAL_WORDS.kind[content.kind])}</StatusBadge>
          )
        }
        meta={
          <span className={styles.meta}>
            <EncryptionBadge kind="end-to-end" words={ENCRYPTION_BADGE_WORDS[locale]} />
            {vault && <span>{text(words.inVault, { vault: vault.name })}</span>}
            <span>{text(words.created, { date: dateText(content.createdAt, locale) })}</span>
            <span>{text(words.updated, { date: dateText(content.updatedAt, locale) })}</span>
          </span>
        }
        back={back && { href: back.href, label: back.label ?? text(words.back) }}
        actions={
          stored.deleted
            ? restorable && (
                <Button type="button" look="primary" icon="refresh" onClick={() => setDialog("restore")}>
                  {text(words.restore)}
                </Button>
              )
            : onEdit &&
              writable && (
                <Button type="button" look="primary" icon="pencil" onClick={onEdit}>
                  {text(CREDENTIAL_WORDS.common.edit)}
                </Button>
              )
        }
        more={moreItems.length > 0 ? { label: text(words.more), items: moreItems } : undefined}
        tabsLabel={text(words.tabs, { name: content.name })}
        tabs={tabs}
        hash={false}
      />
      <Dialog
        open={dialog === "move"}
        onClose={() => setDialog(null)}
        title={text(words.moveTitle)}
        closeLabel={closeLabel}
      >
        <div className={styles.dialog}>
          <p>{text(destinations.length > 0 ? words.moveDescription : words.moveNone)}</p>
          {destinations.length > 0 && (
            <Select
              label={text(words.moveTo)}
              options={destinations.map((entry) => ({ value: entry.id, label: entry.name }))}
              value={target}
              onChange={setTarget}
            />
          )}
          <ButtonGroup>
            <Button type="button" look="primary" icon="arrow-end" disabled={destinations.length === 0} onClick={move}>
              {text(words.move)}
            </Button>
            {cancel}
          </ButtonGroup>
        </div>
      </Dialog>
      <Dialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        title={text(words.deleteTitle)}
        closeLabel={closeLabel}
      >
        <div className={styles.dialog}>
          <p>{text(words.deleteDescription)}</p>
          <ButtonGroup>
            <Button type="button" look="danger" icon="trash" onClick={remove}>
              {text(words.deleteConfirm)}
            </Button>
            {cancel}
          </ButtonGroup>
        </div>
      </Dialog>
      <Dialog
        open={dialog === "restore"}
        onClose={() => setDialog(null)}
        title={text(words.restoreTitle)}
        closeLabel={closeLabel}
      >
        <div className={styles.dialog}>
          <p>{text(words.restoreDescription)}</p>
          <ButtonGroup>
            <Button type="button" look="primary" icon="refresh" onClick={restore}>
              {text(words.restore)}
            </Button>
            {cancel}
          </ButtonGroup>
        </div>
      </Dialog>
    </>
  );
}
