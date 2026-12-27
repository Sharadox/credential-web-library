/**
 * Parses CSV (RFC 4180): fields split by commas, records by CRLF, LF or CR; quoted fields may hold commas, line ends
 * and quotes doubled (`""`). A leading byte order mark and blank lines are dropped; a quote inside an unquoted field
 * is kept as it is. Throws for an unterminated quoted field or text right after a closing quote.
 *
 * @example
 * parseCsv('name,note\r\nBank,"line one\nline two"\r\n'); // [["name", "note"], ["Bank", "line one\nline two"]]
 */
export function parseCsv(text: string): string[][] {
  const input = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;
  let index = 0;
  const endField = () => {
    record.push(field);
    field = "";
  };
  const endRecord = () => {
    endField();
    if (record.length > 1 || record[0] !== "" || quoted) records.push(record);
    record = [];
    quoted = false;
  };
  while (index < input.length) {
    const character = input[index]!;
    if (character === '"' && field === "" && !quoted) {
      quoted = true;
      index += 1;
      for (;;) {
        const end = input.indexOf('"', index);
        if (end === -1) throw new Error("unterminated quote");
        field += input.slice(index, end);
        index = end + 1;
        if (input[index] !== '"') break;
        field += '"';
        index += 1;
      }
      const next = input[index];
      if (next !== undefined && next !== "," && next !== "\r" && next !== "\n") {
        throw new Error("unexpected character after a quote");
      }
    } else if (character === ",") {
      endField();
      quoted = false;
      index += 1;
    } else if (character === "\r" || character === "\n") {
      endRecord();
      index += character === "\r" && input[index + 1] === "\n" ? 2 : 1;
    } else {
      field += character;
      index += 1;
    }
  }
  if (field !== "" || record.length > 0 || quoted) endRecord();
  return records;
}

/**
 * Parses CSV whose first record is its header (names trimmed and lowercased) into one record per row, keyed by
 * column name: missing cells are empty, cells beyond the header are dropped.
 *
 * @example
 * parseCsvTable("name,url\nBank,https://bank.example\n").records; // [{ name: "Bank", url: "https://bank.example" }]
 */
export function parseCsvTable(text: string): { header: string[]; records: Record<string, string>[] } {
  const [first = [], ...rows] = parseCsv(text);
  const header = first.map((name) => name.trim().toLowerCase());
  return {
    header,
    records: rows.map((row) => Object.fromEntries(header.map((name, index) => [name, row[index] ?? ""]))),
  };
}
