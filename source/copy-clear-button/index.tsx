"use client";
import { Button } from "@sharadox/interface-web-library/button";
import { useToast } from "@sharadox/interface-web-library/toast";
import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import { useClipboardCopy } from "@sharadox/credential-web-library/use-clipboard-copy";
import type { CopyClearButtonProperties } from "@sharadox/credential-web-library/copy-clear-button/type";

/**
 * Copies a secret and empties the clipboard after a while (`copyWithClear`), with a notification saying when
 * ("Copied. Clears in 30 s."), or that the platform refused the copy. Interface-web-library's `CopyButton` copies
 * without clearing, so secrets use this one. Inside a `ButtonGroup` too narrow for its words it shows its icon.
 *
 * @example
 * <CopyClearButton locale="en" value={login.password} name="Password" after={30_000} />
 */
export function CopyClearButton({ locale, value, name, after, clipboard, look = "plain" }: CopyClearButtonProperties) {
  const { notify } = useToast();
  const copier = useClipboardCopy({ after, clipboard });
  return (
    <Button
      type="button"
      look={look}
      icon="copy"
      onClick={async () => {
        if (await copier.copy(value))
          notify(say(CREDENTIAL_WORDS.common.copied, locale, { seconds: Math.round(copier.after / 1000) }), "success");
        else notify(say(CREDENTIAL_WORDS.common.copyFailed, locale), "error");
      }}
    >
      {say(CREDENTIAL_WORDS.common.copy, locale, { name })}
    </Button>
  );
}
