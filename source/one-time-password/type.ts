/** The hash functions a one-time password may use, by their WebCrypto names. */
export type OneTimePasswordAlgorithm = "SHA-1" | "SHA-256" | "SHA-512";

/** A time-based one-time password (RFC 6238), as an `otpauth://totp/…` URI describes it. */
export type OneTimePasswordConfiguration = {
  /** The shared secret, base32, uppercase, without padding. */
  secret: string;
  algorithm: OneTimePasswordAlgorithm;
  /** 6 to 8. */
  digits: number;
  /** Seconds each code lasts, a whole number of at least 1. */
  period: number;
  /** Who the code is for (empty when unknown). */
  issuer: string;
  /** The account at the issuer (empty when unknown). */
  account: string;
};

/**
 * Why input isn't a usable one-time password: `counter-based-unsupported` (an `otpauth://hotp/` URI),
 * `secret-invalid` (missing, empty or not base32), `algorithm-unsupported`, `digits-unsupported` (not 6 to 8),
 * `period-invalid`, `malformed` (anything else).
 */
export type OneTimePasswordRefusalReason =
  | "counter-based-unsupported"
  | "secret-invalid"
  | "algorithm-unsupported"
  | "digits-unsupported"
  | "period-invalid"
  | "malformed";
