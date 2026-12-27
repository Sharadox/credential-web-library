"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { EncryptionBadge } from "@sharadox/interface-web-library/encryption-badge";
import { ENCRYPTION_BADGE_WORDS } from "@sharadox/interface-web-library/encryption-badge-words";
import { newTab } from "@sharadox/web-library/navigation/new-tab";
import { CopyClearButton } from "@sharadox/credential-web-library/copy-clear-button";
import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import styles from "./index.module.scss";
import type { ItemFieldProperties } from "@sharadox/credential-web-library/item-field/type";

/** What shows instead of a hidden value: always the same length, so it says nothing about the value. */
const MASK = "••••••••";

/** A saved address as a web address to open, or null for one that isn't web (an app's). */
const webAddress = (value: string) => {
  const address = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  return /^https?:\/\//i.test(address) ? address : null;
};

/**
 * One value of an item, read-only: its label with the compact End-to-End Encrypted badge, the value (a hidden one
 * masked and left out of the page until Show), Show or Hide, and a copy button that clears the clipboard after. A web
 * address is a link opening in a new tab.
 *
 * @example
 * <ItemField locale="en" label="Password" value={login.password} hidden clipboardClearAfter={30_000} />
 */
export function ItemField({
  locale,
  label,
  value,
  hidden = false,
  address = false,
  multiline = false,
  copy = true,
  clipboardClearAfter,
  clipboard,
}: ItemFieldProperties) {
  const labelId = useId();
  const [shown, setShown] = useState(false);
  const masked = hidden && !shown;
  const link = address ? webAddress(value) : null;
  return (
    <div className={styles.field} role="group" aria-labelledby={labelId}>
      <div className={styles.text}>
        <span className={styles.label}>
          <span id={labelId}>{label}</span>
          <EncryptionBadge kind="end-to-end" words={ENCRYPTION_BADGE_WORDS[locale]} compact />
        </span>
        {masked ? (
          <span className={styles.value} data-masked="">
            {MASK}
          </span>
        ) : link ? (
          <Link className={`${styles.value} ${styles.link}`} href={link} {...newTab(link)}>
            {value}
          </Link>
        ) : (
          <span className={styles.value} data-multiline={multiline ? "" : undefined}>
            {value}
          </span>
        )}
      </div>
      <ButtonGroup className={styles.actions}>
        {hidden && (
          <Button
            type="button"
            look="plain"
            icon={shown ? "eye-off" : "eye"}
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
          >
            {say(shown ? CREDENTIAL_WORDS.common.hide : CREDENTIAL_WORDS.common.show, locale, { name: label })}
          </Button>
        )}
        {copy && (
          <CopyClearButton
            locale={locale}
            value={value}
            name={label}
            after={clipboardClearAfter}
            clipboard={clipboard}
          />
        )}
      </ButtonGroup>
    </div>
  );
}
