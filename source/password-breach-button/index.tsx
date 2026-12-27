"use client";

import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import { checkPasswordBreach } from "@sharadox/credential-web-library/password-breach-check";
import styles from "./index.module.scss";
import type { PasswordBreachButtonProperties } from "@sharadox/credential-web-library/password-breach-button/type";
import type { PasswordBreachResult } from "@sharadox/credential-web-library/password-breach-check/type";

const WORDS = CREDENTIAL_WORDS.breach;

/** A result's words and tone: found is danger, not found success, a failed check neutral (never "safe"). */
const shown = (result: PasswordBreachResult, locale: PasswordBreachButtonProperties["locale"]) => {
  if ("failed" in result) return { tone: "neutral", text: say(WORDS.failed, locale) };
  if (!result.breached) return { tone: "success", text: say(WORDS.notFound, locale) };
  if (result.count === 1) return { tone: "danger", text: say(WORDS.foundOne, locale) };
  const count = new Intl.NumberFormat(locale === "pt" ? "pt-PT" : "en-US").format(result.count);
  return { tone: "danger", text: say(WORDS.found, locale, { count }) };
};

/**
 * Check for Leaks: asks Have I Been Pwned whether a password is among known leaks (`checkPasswordBreach`: only its
 * SHA-1's first 5 characters leave the device), only when the person presses it, and says what came back: found in
 * how many leaks (change it), not found, or that it couldn't check. A result belongs to the password it was for: it
 * goes as soon as the password changes, and an answer for an older password is dropped. A line under it says what is
 * sent. Nothing shows without a password. A check that throws or rejects reads as "couldn't check", and the button
 * is pressable again.
 *
 * @example
 * <PasswordBreachButton locale="en" password={login.password} />
 */
export function PasswordBreachButton({
  locale,
  password,
  check = checkPasswordBreach,
}: PasswordBreachButtonProperties) {
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<{ password: string; result: PasswordBreachResult } | null>(null);
  if (!password) return null;
  const current = result?.password === password ? shown(result.result, locale) : null;
  const run = async () => {
    setPending(password);
    let answer: PasswordBreachResult;
    try {
      answer = await check(password);
    } catch {
      // A check passed in that throws or rejects still says it couldn't check, never "not found".
      answer = { failed: true };
    } finally {
      setPending(null);
    }
    setResult({ password, result: answer });
  };
  return (
    <div className={styles.check}>
      <div className={styles.row}>
        <Button
          type="button"
          look="secondary"
          icon="shield"
          pending={pending === password}
          pendingLabel={say(WORDS.checking, locale)}
          onClick={() => void run()}
        >
          {say(WORDS.check, locale)}
        </Button>
        <span className={styles.result} role="status" aria-live="polite" data-tone={current?.tone}>
          {current?.text ?? ""}
        </span>
      </div>
      <p className={styles.explain}>{say(WORDS.explain, locale)}</p>
    </div>
  );
}
