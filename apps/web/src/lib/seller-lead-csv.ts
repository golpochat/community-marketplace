import type { SellerLeadSource } from '@community-marketplace/types';
import { SELLER_LEAD_SOURCES } from '@community-marketplace/types';

export interface SellerLeadCsvRow {
  email: string;
  contactName?: string;
  businessName: string;
  area?: string;
  source?: SellerLeadSource;
}

/** Parse CSV: email,contactName,businessName,area,source */
export function parseSellerLeadCsv(raw: string): { rows: SellerLeadCsvRow[]; errors: string[] } {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], errors: ['Paste at least one lead row.'] };
  }

  const errors: string[] = [];
  const rows: SellerLeadCsvRow[] = [];
  let start = 0;

  const first = splitCsvLine(lines[0]!);
  const header = first.map((c) => c.toLowerCase()).join(',');
  if (header.includes('email') && header.includes('business')) {
    start = 1;
  }

  for (let i = start; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]!);
    const email = (cells[0] ?? '').trim();
    const contactName = (cells[1] ?? '').trim() || undefined;
    const businessName = (cells[2] ?? '').trim();
    const area = (cells[3] ?? '').trim() || undefined;
    const sourceRaw = (cells[4] ?? '').trim().toLowerCase();

    if (!email) {
      errors.push(`Row ${i + 1}: missing email`);
      continue;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push(`Row ${i + 1}: invalid email "${email}"`);
      continue;
    }
    if (!businessName) {
      errors.push(`Row ${i + 1}: missing businessName`);
      continue;
    }

    let source: SellerLeadSource | undefined;
    if (sourceRaw) {
      if ((SELLER_LEAD_SOURCES as readonly string[]).includes(sourceRaw)) {
        source = sourceRaw as SellerLeadSource;
      } else {
        errors.push(`Row ${i + 1}: invalid source "${sourceRaw}"`);
        continue;
      }
    }

    rows.push({ email, contactName, businessName, area, source });
  }

  if (rows.length > 100) {
    errors.push(`Import is capped at 100 rows (got ${rows.length}).`);
  }

  return { rows: rows.slice(0, 100), errors };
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
