"use client";
import { Fragment, useState } from "react";
import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { Section } from "@sharadox/interface-web-library/section";
import { Select } from "@sharadox/interface-web-library/select";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { useToast } from "@sharadox/interface-web-library/toast";
import {
  ATTACHMENT_MAXIMUM_SIZE,
  createCredentialItem,
  CREDENTIAL_ITEM_MAXIMUM_SIZE,
  credentialItemSize,
} from "@sharadox/credential-web-library/credential-item";
import {
  CREDENTIAL_WORDS,
  explainCredentialError,
  say,
  sizeText,
} from "@sharadox/credential-web-library/credential-words";
import { parseOneTimePassword } from "@sharadox/credential-web-library/one-time-password";
import { PasswordGenerator } from "@sharadox/credential-web-library/password-generator";
import { PasswordBreachButton } from "@sharadox/credential-web-library/password-breach-button";
import styles from "./index.module.scss";
import type { CredentialItem } from "@sharadox/credential-web-library/credential-item/type";
import type { StoredItem } from "@sharadox/credential-web-library/credential-store/type";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { ItemFormProperties } from "@sharadox/credential-web-library/item-form/type";

/** An identity's fields, in their order on screen. */
const IDENTITY_FIELDS = [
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
] as const;

/** The card brands to choose from (any other key an import brought stays as it is). */
const BRANDS: Record<string, Words> = CREDENTIAL_WORDS.brand;

const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"));

/**
 * Whether a typed address is a web address: `http://` or `https://` with a host, or a bare host (`example.com`,
 * `localhost:3000`, taken as https). Any other scheme (`javascript:`, `ftp:`) is refused; spaces too.
 */
const isAddress = (value: string) => {
  if (/\s/.test(value)) return false;
  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(value)?.[1]?.toLowerCase();
  const bare = scheme === undefined && !/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value);
  if (!bare && scheme !== "http" && scheme !== "https") return false;
  const address = bare ? `https://${value}` : value;
  return URL.canParse(address) && new URL(address).hostname !== "";
};

/** Whether a one-time password setup can be read. */
const isOneTimePassword = (value: string) => {
  try {
    parseOneTimePassword(value);
    return true;
  } catch {
    return false;
  }
};

/** A login always shows at least one web address field, empty until typed in (left out when saved empty). */
const withAddressField = (item: CredentialItem): CredentialItem =>
  item.kind === "login" && item.urls.length === 0 ? { ...item, urls: [""] } : item;

/** What's wrong with each field of the draft, by its key (`urls.0`, `fields.1`); `kept` are addresses it already had. */
const errorsOf = (draft: CredentialItem, kept: ReadonlySet<string>) => {
  const words = CREDENTIAL_WORDS.form;
  const errors: Record<string, Words> = {};
  if (!draft.name.trim()) errors.name = words.nameRequired;
  if (draft.kind === "login") {
    draft.urls.forEach((url, index) => {
      if (url.trim() && !kept.has(url) && !isAddress(url.trim())) errors[`urls.${index}`] = words.urlInvalid;
    });
    const code = draft.oneTimePassword?.trim();
    if (code && !isOneTimePassword(code)) errors.oneTimePassword = words.oneTimePasswordInvalid;
  }
  if (draft.kind === "card" && draft.expiryYear && !/^\d{4}$/.test(draft.expiryYear))
    errors.expiryYear = words.expiryYearInvalid;
  draft.fields.forEach((field, index) => {
    if (!field.name.trim() && field.value) errors[`fields.${index}`] = words.fieldNameRequired;
  });
  return errors;
};

/** The draft as it is saved: the name and addresses trimmed, empty addresses and fields left out. */
const finish = (draft: CredentialItem): CredentialItem => {
  const fields = draft.fields.filter((field) => field.name.trim() || field.value);
  const base = { ...draft, name: draft.name.trim(), fields };
  if (base.kind !== "login") return base;
  const code = base.oneTimePassword?.trim();
  return { ...base, urls: base.urls.map((url) => url.trim()).filter(Boolean), oneTimePassword: code ? code : null };
};

/**
 * The form of an item, for each kind: login (username, email, password with Show and Generate, which opens the
 * `PasswordGenerator`, addresses, one-time password), note, card (the month from a list, the year checked, brand) and
 * identity; then the note, favorite, custom fields (added and removed, each hidden or not) and attachments (added
 * from files and removed, all together at most `ATTACHMENT_MAXIMUM_SIZE`). Errors show as they are typed (the name's
 * once Save was pressed). Save shows the item at once (`onChange` with `pending`), then `saved`; refused, it goes
 * back (`reverted`) with a notification and the form keeps what was typed. Cancel leaves.
 *
 * @example
 * <ItemForm locale="en" store={store} vaultId={vault.id} item={editing}
 *   onChange={(item, state) => (state === "saved" ? close(item) : show(item))} onCancel={close} />
 */
export function ItemForm({
  locale,
  store,
  vaultId,
  item,
  kind = "login",
  onChange,
  onCancel,
  now = () => new Date(),
  crypto = globalThis.crypto,
  breachCheck,
}: ItemFormProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.form;
  const label = CREDENTIAL_WORDS.field;
  const text = (phrase: Words, values?: Record<string, string | number>) => say(phrase, locale, values);
  const [draft, setDraft] = useState<CredentialItem>(() =>
    withAddressField(item?.item ?? createCredentialItem({ kind }, { now: now() })),
  );
  const [kept] = useState(() => new Set(item?.item.kind === "login" ? item.item.urls : []));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [passwordShown, setPasswordShown] = useState(false);
  const [generating, setGenerating] = useState(false);

  const errors = errorsOf(draft, kept);
  const errorOn = (key: string) => (errors[key] && (key !== "name" || submitted) ? text(errors[key]) : null);
  const set = (patch: Record<string, unknown>) => {
    setDraft((current) => ({ ...current, ...patch }) as CredentialItem);
    setProblem(null);
  };
  const textField = (key: keyof typeof label, value: string, more: object = {}) => (
    <TextField
      label={text(label[key])}
      value={value}
      error={errorOn(key)}
      onChange={(event) => set({ [key]: event.target.value })}
      {...more}
    />
  );

  const save = async () => {
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      setProblem(text(words.fixErrors));
      return;
    }
    const built = finish(draft);
    if (credentialItemSize(built) > CREDENTIAL_ITEM_MAXIMUM_SIZE) {
      setProblem(text(words.tooLarge));
      return;
    }
    setSaving(true);
    try {
      if (item) {
        onChange?.({ ...item, item: built }, "pending");
        const written = await store.itemWrite({ itemId: item.id, item: built });
        onChange?.({ ...item, item: written }, "saved");
        notify(text(CREDENTIAL_WORDS.common.saved), "success");
      } else {
        onChange?.({ id: "", vaultId, item: built, deleted: false } satisfies StoredItem, "pending");
        const id = await store.itemCreate({ vaultId, item: built });
        onChange?.({ id, vaultId, item: built, deleted: false }, "saved");
        notify(text(words.created), "success");
      }
    } catch (refused) {
      onChange?.(item ?? null, "reverted");
      notify(explainCredentialError(refused, locale), "error");
    } finally {
      setSaving(false);
    }
  };

  const attach = async (files: readonly File[]) => {
    const used = draft.attachments.reduce((sum, attachment) => sum + attachment.size, 0);
    const adding = files.reduce((sum, file) => sum + file.size, 0);
    if (used + adding > ATTACHMENT_MAXIMUM_SIZE) {
      setAttachmentError(text(words.attachmentTooLarge, { size: sizeText(ATTACHMENT_MAXIMUM_SIZE, locale) }));
      return;
    }
    setAttachmentError(null);
    const added = await Promise.all(
      files.map(async (file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        mediaType: file.type || "application/octet-stream",
        data: encodeBase64Url(new Uint8Array(await file.arrayBuffer())),
        size: file.size,
      })),
    );
    setDraft((current) => ({ ...current, attachments: [...current.attachments, ...added] }));
  };

  const kindFields = () => {
    switch (draft.kind) {
      case "login": {
        const passwordName = text(label.password);
        return (
          <>
            <div className={styles.pair}>
              {textField("username", draft.username, { autoComplete: "off" })}
              {textField("email", draft.email, { type: "email", autoComplete: "off" })}
            </div>
            <TextField
              label={passwordName}
              type={passwordShown ? "text" : "password"}
              value={draft.password}
              autoComplete="new-password"
              onChange={(event) => set({ password: event.target.value })}
              suffix={
                <ButtonGroup>
                  <Button
                    type="button"
                    look="plain"
                    icon={passwordShown ? "eye-off" : "eye"}
                    aria-pressed={passwordShown}
                    onClick={() => setPasswordShown(!passwordShown)}
                  >
                    {text(passwordShown ? CREDENTIAL_WORDS.common.hide : CREDENTIAL_WORDS.common.show, {
                      name: passwordName,
                    })}
                  </Button>
                  <Button type="button" look="plain" icon="refresh" onClick={() => setGenerating(true)}>
                    {text(words.generate)}
                  </Button>
                </ButtonGroup>
              }
            />
            <PasswordBreachButton locale={locale} password={draft.password} check={breachCheck} />
            {draft.urls.map((url, index) => (
              <TextField
                key={index}
                label={text(words.urlLabel, { number: index + 1 })}
                value={url}
                inputMode="url"
                error={errorOn(`urls.${index}`)}
                onChange={(event) =>
                  set({ urls: draft.urls.map((entry, at) => (at === index ? event.target.value : entry)) })
                }
                suffix={
                  <Button
                    type="button"
                    look="plain"
                    icon="minus"
                    onClick={() => set({ urls: draft.urls.filter((_, at) => at !== index) })}
                  >
                    {text(words.removeUrl, { number: index + 1 })}
                  </Button>
                }
              />
            ))}
            <ButtonGroup className={styles.actions}>
              <Button type="button" look="secondary" icon="plus" onClick={() => set({ urls: [...draft.urls, ""] })}>
                {text(words.addUrl)}
              </Button>
            </ButtonGroup>
            {textField("oneTimePassword", draft.oneTimePassword ?? "", {
              hint: text(words.oneTimePasswordHint),
              autoComplete: "off",
            })}
          </>
        );
      }
      case "card":
        return (
          <>
            {textField("holder", draft.holder)}
            {textField("number", draft.number, { inputMode: "numeric", autoComplete: "off" })}
            <div className={styles.pair}>
              <Select
                label={text(label.expiryMonth)}
                value={draft.expiryMonth}
                options={[
                  { value: "", label: text(words.monthNone) },
                  ...MONTHS.map((month) => ({ value: month, label: month })),
                ]}
                onChange={(expiryMonth) => set({ expiryMonth })}
              />
              {textField("expiryYear", draft.expiryYear, { inputMode: "numeric", maxLength: 4 })}
              {textField("securityCode", draft.securityCode, { type: "password", autoComplete: "off" })}
              {textField("pin", draft.pin, { type: "password", autoComplete: "off" })}
            </div>
            <Select
              label={text(label.brand)}
              value={draft.brand}
              options={[
                { value: "", label: text(words.brandNone) },
                ...Object.entries(BRANDS).map(([value, brand]) => ({ value, label: text(brand) })),
                ...(draft.brand && !Object.hasOwn(BRANDS, draft.brand)
                  ? [{ value: draft.brand, label: draft.brand }]
                  : []),
              ]}
              onChange={(brand) => set({ brand })}
            />
          </>
        );
      case "identity": {
        const identity = draft;
        return (
          <div className={styles.pair}>
            {IDENTITY_FIELDS.map((key) => (
              <Fragment key={key}>{textField(key, identity[key])}</Fragment>
            ))}
          </div>
        );
      }
      case "note":
        return null;
    }
  };

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Section
        title={
          item
            ? text(words.editTitle, { name: item.item.name })
            : text(words.createTitle, { kind: text(CREDENTIAL_WORDS.kind[draft.kind]) })
        }
        description={text(words.description)}
      >
        <div className={styles.fields}>
          {textField("name", draft.name, { required: true })}
          {kindFields()}
          <TextArea
            label={text(label.note)}
            value={draft.note}
            rows={draft.kind === "note" ? 8 : 3}
            onChange={(event) => set({ note: event.target.value })}
          />
          <Checkbox
            label={text(label.favorite)}
            checked={draft.favorite}
            onChange={(event) => set({ favorite: event.target.checked })}
          />
        </div>
      </Section>
      <Section title={text(words.customFields)} description={text(words.customFieldsDescription)} level={3}>
        <div className={styles.fields}>
          {draft.fields.map((field, index) => {
            const number = index + 1;
            const update = (patch: Partial<typeof field>) =>
              set({ fields: draft.fields.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)) });
            return (
              <div key={index} className={styles.row}>
                <TextField
                  label={text(words.fieldName, { number })}
                  value={field.name}
                  error={errorOn(`fields.${index}`)}
                  onChange={(event) => update({ name: event.target.value })}
                />
                <TextField
                  label={text(words.fieldValue, { number })}
                  type={field.hidden ? "password" : "text"}
                  value={field.value}
                  autoComplete="off"
                  onChange={(event) => update({ value: event.target.value })}
                />
                <Checkbox
                  label={text(words.fieldHidden)}
                  checked={field.hidden}
                  onChange={(event) => update({ hidden: event.target.checked })}
                />
                <Button
                  type="button"
                  look="plain"
                  icon="trash"
                  onClick={() => set({ fields: draft.fields.filter((_, at) => at !== index) })}
                >
                  {text(words.removeField, { number })}
                </Button>
              </div>
            );
          })}
          <ButtonGroup className={styles.actions}>
            <Button
              type="button"
              look="secondary"
              icon="plus"
              onClick={() => set({ fields: [...draft.fields, { name: "", value: "", hidden: false }] })}
            >
              {text(words.addField)}
            </Button>
          </ButtonGroup>
        </div>
      </Section>
      <Section
        title={text(CREDENTIAL_WORDS.item.attachments)}
        description={text(words.attachmentsDescription, { size: sizeText(ATTACHMENT_MAXIMUM_SIZE, locale) })}
        level={3}
      >
        <div className={styles.fields}>
          {draft.attachments.map((attachment) => (
            <div key={attachment.id} className={styles.attachment}>
              <span>
                <span>{attachment.name}</span> <span className={styles.size}>{sizeText(attachment.size, locale)}</span>
              </span>
              <Button
                type="button"
                look="plain"
                icon="trash"
                onClick={() => set({ attachments: draft.attachments.filter((entry) => entry.id !== attachment.id) })}
              >
                {text(words.attachmentRemove, { name: attachment.name })}
              </Button>
            </div>
          ))}
          <TextField
            label={text(words.attachmentAdd)}
            type="file"
            multiple
            error={attachmentError}
            onChange={(event) => {
              const files = [...event.target.files!];
              if (files.length > 0) void attach(files);
            }}
          />
        </div>
      </Section>
      {problem && (
        <p className={styles.error} role="alert">
          {problem}
        </p>
      )}
      <ButtonGroup className={styles.actions}>
        <Button
          type="submit"
          look="primary"
          icon="check"
          pending={saving}
          pendingLabel={text(CREDENTIAL_WORDS.common.saving)}
        >
          {text(CREDENTIAL_WORDS.common.save)}
        </Button>
        <Button type="button" look="secondary" onClick={onCancel}>
          {text(CREDENTIAL_WORDS.common.cancel)}
        </Button>
      </ButtonGroup>
      <Dialog
        open={generating}
        onClose={() => setGenerating(false)}
        title={text(CREDENTIAL_WORDS.generator.title)}
        closeLabel={text(CREDENTIAL_WORDS.common.close)}
      >
        <PasswordGenerator
          locale={locale}
          crypto={crypto}
          onUse={(password) => {
            set({ password });
            setGenerating(false);
          }}
        />
      </Dialog>
    </form>
  );
}
