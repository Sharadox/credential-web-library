import type { CredentialReadRefusalReason } from "@sharadox/credential-web-library/credential-item/type";

/**
 * Thrown by `createCredentialItem` and the credential store for an item they refuse to write or read: its `reason` is
 * a kebab-case key for the interface to translate (`attachment-too-large`, `item-too-large`, `invalid`, or
 * `unverified` for a stored item that failed its check…).
 *
 * @example
 * try {
 *   createCredentialItem({ kind: "note", attachments });
 * } catch (error) {
 *   if (error instanceof CredentialItemError) showNotification(translate(error.reason));
 * }
 */
export class CredentialItemError extends Error {
  readonly reason: CredentialReadRefusalReason;

  constructor(reason: CredentialReadRefusalReason) {
    super(`credential item refused: ${reason}`);
    this.name = "CredentialItemError";
    this.reason = reason;
  }
}
