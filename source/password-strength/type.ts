/** How strong a password seems, as a kebab-case key for the interface to translate. */
export type PasswordStrength = "very-weak" | "weak" | "fair" | "strong" | "very-strong";

/** What `estimatePasswordStrength` returns: the estimated entropy in bits, and its rating. */
export type PasswordStrengthEstimate = { entropy: number; strength: PasswordStrength };
