import type { CredentialItemRefusalReason } from "@sharadox/credential-web-library/credential-item/type";

/**
 * Thrown by `createCredentialItem` and the credential store for an item they refuse to write: its `reason` is a
 * kebab-case key for the interface to translate (`attachment-too-large`, `item-too-large`, `invalid`…).
 *
 * @example
 * try {
 *   createCredentialItem({ kind: "note", attachments });
 * } catch (error) {
 *   if (error instanceof CredentialItemError) showNotification(translate(error.reason));
 * }
 */
export class CredentialItemError extends Error {
  readonly reason: CredentialItemRefusalReason;

  constructor(reason: CredentialItemRefusalReason) {
    super(`credential item refused: ${reason}`);
    this.name = "CredentialItemError";
    this.reason = reason;
  }
}
