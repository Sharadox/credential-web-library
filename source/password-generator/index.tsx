"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { NumberField } from "@sharadox/interface-web-library/number-field";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { Tabs } from "@sharadox/interface-web-library/tabs";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { CopyClearButton } from "@sharadox/credential-web-library/copy-clear-button";
import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import { generatePassphrase, passphraseEntropy } from "@sharadox/credential-web-library/passphrase-generate";
import { generatePassword, passwordEntropy } from "@sharadox/credential-web-library/password-generate";
import { rateEntropy } from "@sharadox/credential-web-library/password-strength";
import styles from "./index.module.scss";
import type { PassphraseOptions } from "@sharadox/credential-web-library/passphrase-generate/type";
import type { PasswordOptions } from "@sharadox/credential-web-library/password-generate/type";
import type { PasswordStrength } from "@sharadox/credential-web-library/password-strength/type";
import type {
  GeneratorMode,
  PasswordGeneratorProperties,
} from "@sharadox/credential-web-library/password-generator/type";
import type { StatusTone } from "@sharadox/interface-web-library/status-badge/type";

/** Nothing to listen to: whether the page runs on the device never changes once it does. */
const subscribeNothing = () => () => {};

/** The sets of characters, in their order on screen. */
const SETS = ["lowercase", "uppercase", "digits", "symbols"] as const;

/** Each strength's color. */
const STRENGTH_TONE: Record<PasswordStrength, StatusTone> = {
  "very-weak": "danger",
  weak: "warning",
  fair: "info",
  strong: "success",
  "very-strong": "success",
};

/**
 * Makes random passwords and passphrases on the device: every option of `generatePassword` (length, the four sets,
 * avoiding look-alikes) and `generatePassphrase` (words, separator, capitals, a digit), the exact entropy and its
 * strength, Regenerate, Copy (cleared after) and Use This Password. It needs no store, so it also works alone on a
 * public page. The first password is made once on the device, never on a server.
 *
 * @example
 * <PasswordGenerator locale="en" onUse={(password) => setPassword(password)} />
 */
export function PasswordGenerator({
  locale,
  onUse,
  defaultMode = "password",
  clipboardClearAfter,
  clipboard,
  crypto,
}: PasswordGeneratorProperties) {
  const words = CREDENTIAL_WORDS.generator;
  const text = (phrase: { en: string; pt: string }, values?: Record<string, string | number>) =>
    say(phrase, locale, values);
  const [mode, setMode] = useState<GeneratorMode>(defaultMode);
  const [password, setPassword] = useState<Required<PasswordOptions>>({
    length: 20,
    lowercase: true,
    uppercase: true,
    digits: true,
    symbols: true,
    excludeLookAlikes: false,
  });
  const [passphrase, setPassphrase] = useState<Required<PassphraseOptions>>({
    words: 5,
    separator: "-",
    capitalize: false,
    digit: false,
  });
  // Made on the device only: the server's drawing (and hydration) has none, so no two passwords ever differ there.
  const onDevice = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const [round, setRound] = useState(0);
  const result = useMemo(() => {
    void round;
    if (!onDevice) return null;
    return mode === "password" ? generatePassword(password, { crypto }) : generatePassphrase(passphrase, { crypto });
  }, [onDevice, round, mode, password, passphrase, crypto]);
  const generate = () => setRound((current) => current + 1);
  const entropy = mode === "password" ? passwordEntropy(password) : passphraseEntropy(passphrase);
  const strength = rateEntropy(entropy);
  const chosen = SETS.filter((set) => password[set]);
  const resultLabel = text(words.result);

  const passwordOptions = (
    <div className={styles.options}>
      <NumberField
        label={text(words.length)}
        words={{ decrease: text(CREDENTIAL_WORDS.common.decrease), increase: text(CREDENTIAL_WORDS.common.increase) }}
        value={password.length}
        min={8}
        max={128}
        locale={locale}
        onChange={(length) => length !== null && setPassword({ ...password, length })}
      />
      <div className={styles.sets}>
        {SETS.map((set) => (
          <Checkbox
            key={set}
            label={text(words[set])}
            checked={password[set]}
            disabled={password[set] && chosen.length === 1}
            onChange={(event) => setPassword({ ...password, [set]: event.target.checked })}
          />
        ))}
        <Checkbox
          label={text(words.excludeLookAlikes)}
          checked={password.excludeLookAlikes}
          onChange={(event) => setPassword({ ...password, excludeLookAlikes: event.target.checked })}
        />
      </div>
      {chosen.length === 1 && <p className={styles.hint}>{text(words.lastSet)}</p>}
    </div>
  );
  const passphraseOptions = (
    <div className={styles.options}>
      <NumberField
        label={text(words.words)}
        words={{ decrease: text(CREDENTIAL_WORDS.common.decrease), increase: text(CREDENTIAL_WORDS.common.increase) }}
        value={passphrase.words}
        min={3}
        max={20}
        locale={locale}
        onChange={(count) => count !== null && setPassphrase({ ...passphrase, words: count })}
      />
      <TextField
        label={text(words.separator)}
        value={passphrase.separator}
        maxLength={3}
        onChange={(event) => setPassphrase({ ...passphrase, separator: event.target.value })}
      />
      <div className={styles.sets}>
        <Checkbox
          label={text(words.capitalize)}
          checked={passphrase.capitalize}
          onChange={(event) => setPassphrase({ ...passphrase, capitalize: event.target.checked })}
        />
        <Checkbox
          label={text(words.digit)}
          checked={passphrase.digit}
          onChange={(event) => setPassphrase({ ...passphrase, digit: event.target.checked })}
        />
      </div>
    </div>
  );

  return (
    <div className={styles.generator}>
      <output className={styles.result} role="status" aria-label={resultLabel} aria-live="polite">
        {result ?? <SkeletonValue width="20ch" />}
      </output>
      <p className={styles.strength}>
        <StatusBadge tone={STRENGTH_TONE[strength]}>{text(CREDENTIAL_WORDS.strength[strength])}</StatusBadge>
        <span>{text(words.entropy, { bits: Math.floor(entropy) })}</span>
      </p>
      <ButtonGroup className={styles.actions}>
        <Button type="button" look="secondary" icon="refresh" onClick={generate}>
          {text(words.regenerate)}
        </Button>
        {result !== null && (
          <CopyClearButton
            locale={locale}
            value={result}
            name={resultLabel}
            after={clipboardClearAfter}
            clipboard={clipboard}
            look="secondary"
          />
        )}
        {onUse && result !== null && (
          <Button type="button" look="primary" icon="check" onClick={() => onUse(result)}>
            {text(words.use)}
          </Button>
        )}
      </ButtonGroup>
      <Tabs
        label={text(words.mode)}
        value={mode}
        onChange={(value) => setMode(value as GeneratorMode)}
        tabs={[
          { value: "password", label: text(words.password), panel: passwordOptions },
          { value: "passphrase", label: text(words.passphrase), panel: passphraseOptions },
        ]}
      />
    </div>
  );
}
