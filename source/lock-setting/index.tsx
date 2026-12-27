"use client";
import { useState } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { Select } from "@sharadox/interface-web-library/select";
import { useToast } from "@sharadox/interface-web-library/toast";
import { CREDENTIAL_WORDS, explainCredentialError, say } from "@sharadox/credential-web-library/credential-words";
import styles from "./index.module.scss";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { LockSettingProperties, LockSettingValue } from "@sharadox/credential-web-library/lock-setting/type";

/** The auto-lock choices, in minutes. */
export const LOCK_AFTER_MINUTES = [1, 5, 15, 30, 60] as const;

/** The clipboard clearing choices, in seconds. */
export const CLIPBOARD_CLEAR_SECONDS = [10, 30, 60, 90] as const;

/**
 * The setting until the person chooses: lock after 5 minutes, clear the clipboard after 30 seconds.
 *
 * @example
 * const setting = stored ?? DEFAULT_LOCK_SETTING;
 * useInactivityLock({ after: setting.lockAfter * 60_000, onLock });
 */
export const DEFAULT_LOCK_SETTING: LockSettingValue = { lockAfter: 5, clipboardClearAfter: 30 };

/**
 * The Locking card: Lock After (1, 5, 15, 30 or 60 minutes without use) and Clear the Clipboard After (10, 30, 60 or
 * 90 seconds). A choice shows at once and goes to `onChange`, which the site keeps; refused, it goes back with a
 * notification. Pass the minutes to `useInactivityLock` (as milliseconds) and the seconds to the copy buttons.
 *
 * @example
 * <LockSetting locale="en" value={setting} onChange={(next) => save("lock-setting", next)} />
 */
export function LockSetting({ locale, value, onChange }: LockSettingProperties) {
  const { notify } = useToast();
  const words = CREDENTIAL_WORDS.lock;
  const text = (phrase: Words, values?: Record<string, string | number>) => say(phrase, locale, values);
  const [shown, setShown] = useState(value);
  const [base, setBase] = useState(value);
  if (base !== value) {
    setBase(value);
    setShown(value);
  }
  const choose = async (next: LockSettingValue) => {
    const before = shown;
    setShown(next);
    try {
      await onChange(next);
      notify(text(CREDENTIAL_WORDS.common.saved), "success");
    } catch (refused) {
      setShown(before);
      notify(explainCredentialError(refused, locale), "error");
    }
  };
  return (
    <Card title={text(words.title)} description={text(words.description)}>
      <div className={styles.fields}>
        <Select
          label={text(words.lockAfter)}
          value={String(shown.lockAfter)}
          options={LOCK_AFTER_MINUTES.map((minutes) => ({
            value: String(minutes),
            label: minutes === 1 ? text(words.minute) : text(words.minutes, { count: minutes }),
          }))}
          onChange={(minutes) => void choose({ ...shown, lockAfter: Number(minutes) })}
        />
        <Select
          label={text(words.clipboardClearAfter)}
          value={String(shown.clipboardClearAfter)}
          options={CLIPBOARD_CLEAR_SECONDS.map((seconds) => ({
            value: String(seconds),
            label: text(words.seconds, { count: seconds }),
          }))}
          onChange={(seconds) => void choose({ ...shown, clipboardClearAfter: Number(seconds) })}
        />
      </div>
    </Card>
  );
}
