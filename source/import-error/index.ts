/** Why a whole file can't be imported. */
export type ImportErrorReason = "encrypted-export" | "malformed" | "unsupported-format";

/**
 * Thrown by an importer for a file it can't read at all: `encrypted-export` (export it again without a password),
 * `malformed` (not the format it claims), `unsupported-format`. One bad entry never throws: it is skipped.
 *
 * @example
 * try {
 *   importBitwarden(text, { vaultName });
 * } catch (error) {
 *   if (error instanceof ImportError) showNotification(translate(error.reason));
 * }
 */
export class ImportError extends Error {
  readonly reason: ImportErrorReason;

  constructor(reason: ImportErrorReason) {
    super(`import refused: ${reason}`);
    this.name = "ImportError";
    this.reason = reason;
  }
}
