"use client";
import { useEffect, useMemo, useState } from "react";
import {
  generateOneTimePassword,
  oneTimePasswordSecondsRemaining,
  parseOneTimePassword,
} from "@sharadox/credential-web-library/one-time-password";
import { CopyClearButton } from "@sharadox/credential-web-library/copy-clear-button";
import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import styles from "./index.module.scss";
import type { OneTimePasswordConfiguration } from "@sharadox/credential-web-library/one-time-password/type";
import type { OneTimePasswordCodeProperties } from "@sharadox/credential-web-library/one-time-password-code/type";

/** The ring's radius, on a 20 by 20 drawing. */
const RADIUS = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The configuration, or null when it can't be read. */
const configurationOf = (uri: string): OneTimePasswordConfiguration | null => {
  try {
    return parseOneTimePassword(uri);
  } catch {
    return null;
  }
};

/** A code in two groups, the first the longer: "287 082", "9428 7082", "4287 082". */
const groupsOf = (code: string) => {
  const middle = Math.ceil(code.length / 2);
  return `${code.slice(0, middle)} ${code.slice(middle)}`;
};

/**
 * A login's current one-time password, in two groups, with a ring and the seconds left until the next one, and a copy
 * button that clears the clipboard after. It keeps its own time, so only it draws again each second (the ring
 * moves in steps, without its glide, for those who ask for reduced motion), and at the period's end it shows the next
 * code. A setup it can't read (a counter-based one) says so.
 *
 * @example
 * {login.oneTimePassword && <OneTimePasswordCode locale="en" uri={login.oneTimePassword} />}
 */
export function OneTimePasswordCode({
  locale,
  uri,
  clipboardClearAfter,
  clipboard,
  crypto,
}: OneTimePasswordCodeProperties) {
  const configuration = useMemo(() => configurationOf(uri), [uri]);
  const period = configuration?.period ?? 30;
  const [seconds, setSeconds] = useState(() => oneTimePasswordSecondsRemaining({ period }));
  const [step, setStep] = useState(() => Math.floor(Date.now() / 1000 / period));
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(oneTimePasswordSecondsRemaining({ period }));
      setStep(Math.floor(Date.now() / 1000 / period));
    }, 1000);
    return () => clearInterval(timer);
  }, [period]);
  useEffect(() => {
    if (!configuration) return;
    let current = true;
    void generateOneTimePassword({ configuration, time: step * period * 1000, crypto }).then((next) => {
      if (current) setCode(next);
    });
    return () => {
      current = false;
    };
  }, [configuration, step, period, crypto]);
  const label = say(CREDENTIAL_WORDS.field.oneTimePassword, locale);
  if (!configuration)
    return (
      <div className={styles.code} role="group" aria-label={label}>
        <span className={styles.error}>{say(CREDENTIAL_WORDS.oneTimePassword.unreadable, locale)}</span>
      </div>
    );
  return (
    <div className={styles.code} role="group" aria-label={label}>
      <div className={styles.text}>
        <span className={styles.label}>{label}</span>
        <span className={styles.digits}>
          <span className={styles.group}>{code === null ? "" : groupsOf(code)}</span>
          <span className={styles.countdown}>
            <svg className={styles.ring} viewBox="0 0 20 20" aria-hidden="true">
              <circle className={styles.track} cx="10" cy="10" r={RADIUS} />
              <circle
                className={styles.left}
                cx="10"
                cy="10"
                r={RADIUS}
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - seconds / period)}
              />
            </svg>
            <span role="timer" aria-live="off">
              {say(CREDENTIAL_WORDS.oneTimePassword.remaining, locale, { seconds })}
            </span>
          </span>
        </span>
      </div>
      {code !== null && (
        <ButtonGroup className={styles.actions}>
          <CopyClearButton
            locale={locale}
            value={code}
            name={label}
            after={clipboardClearAfter}
            clipboard={clipboard}
          />
        </ButtonGroup>
      )}
    </div>
  );
}
