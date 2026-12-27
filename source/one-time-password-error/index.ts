import type { OneTimePasswordRefusalReason } from "@sharadox/credential-web-library/one-time-password/type";

/**
 * Thrown by `parseOneTimePassword` for input it can't use: `reason` is a kebab-case key for the interface to
 * translate.
 *
 * @example
 * try {
 *   parseOneTimePassword(pasted);
 * } catch (error) {
 *   if (error instanceof OneTimePasswordError) showFieldError(translate(error.reason));
 * }
 */
export class OneTimePasswordError extends Error {
  readonly reason: OneTimePasswordRefusalReason;

  constructor(reason: OneTimePasswordRefusalReason) {
    super(`one-time password refused: ${reason}`);
    this.name = "OneTimePasswordError";
    this.reason = reason;
  }
}
