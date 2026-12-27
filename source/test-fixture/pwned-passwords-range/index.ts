/**
 * An excerpt of Have I Been Pwned's real answer for the range `5BAA6` (the start of SHA-1("password")), asked with
 * `Add-Padding: true` on 2026-12-27: suffix:count lines ending in CRLF, the padding lines with count 0.
 */
export const PASSWORD_RANGE = [
  "003CD215739D7C1B2218670D26F81408237:2",
  "003D68EB55068C33ACE09247EE4C639306B:29",
  "00658BFD1E05761042698D19D32CD9F1A8F:15",
  "1E4C9B93F3F0682250B6CF8331B7EE68FD8:52373976",
  "204DFFEA49BD84BA1AB85300F0A51F2B411:0",
  "7AD73AE0410AF3FD316AA88521E99EB8178:0",
].join("\r\n");

/** SHA-1("password"), uppercase hex. */
export const PASSWORD_HASH = "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8";
