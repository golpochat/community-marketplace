export interface OutreachCsvRow {
  email: string;
  firstName?: string;
  businessName?: string;
}

/** Parse pasted CSV lines: email,firstName,businessName (header optional). */
export function parseOutreachCsv(raw: string): { rows: OutreachCsvRow[]; errors: string[] } {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], errors: ['Paste at least one recipient row.'] };
  }

  const errors: string[] = [];
  const rows: OutreachCsvRow[] = [];
  let start = 0;

  const firstCells = splitCsvLine(lines[0]!);
  const looksLikeHeader =
    firstCells[0]?.toLowerCase() === 'email' ||
    firstCells.join(',').toLowerCase().includes('firstname');

  if (looksLikeHeader) start = 1;

  for (let i = start; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]!);
    const email = (cells[0] ?? '').trim();
    if (!email) {
      errors.push(`Row ${i + 1}: missing email`);
      continue;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push(`Row ${i + 1}: invalid email "${email}"`);
      continue;
    }
    rows.push({
      email,
      firstName: cells[1]?.trim() || undefined,
      businessName: cells[2]?.trim() || undefined,
    });
  }

  if (rows.length > 50) {
    errors.push(`Bulk send is capped at 50 recipients (got ${rows.length}).`);
  }

  return { rows: rows.slice(0, 50), errors };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  result.push(current);
  return result;
}
