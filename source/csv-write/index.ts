const NEEDS_QUOTES = /[",\r\n]|^\s|\s$/;

/**
 * Writes records as CSV (RFC 4180), each followed by the line end (CRLF unless asked): a field is quoted, its quotes
 * doubled, when it holds a quote, a comma, a line end, or starts or ends with a space. Values are written exactly as
 * given (no spreadsheet-formula escaping), as password managers read them back.
 *
 * @example
 * writeCsv([["name", "note"], ["Bank", 'say "hi"']]); // 'name,note\r\nBank,"say ""hi"""\r\n'
 */
export function writeCsv(rows: string[][], { lineEnd = "\r\n" }: { lineEnd?: "\r\n" | "\n" } = {}): string {
  return rows
    .map(
      (row) =>
        row.map((field) => (NEEDS_QUOTES.test(field) ? `"${field.replaceAll('"', '""')}"` : field)).join(",") + lineEnd,
    )
    .join("");
}
