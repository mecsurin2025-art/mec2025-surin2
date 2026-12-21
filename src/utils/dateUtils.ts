/**
 * Parses date string in various formats:
 * - "dd-MM-yyyy HH:mm:ss"
 * - "dd/MM/yyyy HH:mm:ss"
 * - "yyyy-MM-ddTHH:mm:ss"
 * - Standard ISO or Date strings
 */
export function parseDateString(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;

  const trimmed = dateStr.trim();

  // Try standard parse first
  const parsedDirect = new Date(trimmed);
  if (!isNaN(parsedDirect.getTime())) {
    return parsedDirect;
  }

  // Format: dd-MM-yyyy HH:mm:ss or dd-MM-yyyy
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    let year = parseInt(dmyMatch[3], 10);
    
    // Check if Buddhist era (e.g. 2567 -> 2024, 2569 -> 2026)
    if (year > 2400) {
      year -= 543;
    }

    const hour = dmyMatch[4] ? parseInt(dmyMatch[4], 10) : 0;
    const minute = dmyMatch[5] ? parseInt(dmyMatch[5], 10) : 0;
    const second = dmyMatch[6] ? parseInt(dmyMatch[6], 10) : 0;

    const date = new Date(year, month, day, hour, minute, second);
    if (!isNaN(date.getTime())) {
      return date;
    }
  }

  return null;
}

/**
 * Calculates day difference from a given date string to now
 */
export function calculateDaysDiff(dateStr: string, referenceDate: Date = new Date()): number | null {
  const itemDate = parseDateString(dateStr);
  if (!itemDate) return null;

  const diffTime = Math.abs(referenceDate.getTime() - itemDate.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Formats current date/time to "dd-MM-yyyy HH:mm:ss" matching Apps Script Utilities.formatDate
 */
export function formatNowGASString(): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const d = pad(now.getDate());
  const m = pad(now.getMonth() + 1);
  const y = now.getFullYear();
  const h = pad(now.getHours());
  const min = pad(now.getMinutes());
  const s = pad(now.getSeconds());
  return `${d}-${m}-${y} ${h}:${min}:${s}`;
}

/**
 * Formats date for display in Thai format
 */
export function formatThaiDateDisplay(dateStr: string): string {
  const d = parseDateString(dateStr);
  if (!d) return dateStr || '-';

  const thaiMonths = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ];

  const day = d.getDate();
  const month = thaiMonths[d.getMonth()];
  const year = d.getFullYear() + 543; // BE
  const pad = (n: number) => n.toString().padStart(2, '0');
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())} น.`;

  return `${day} ${month} ${year} ${time}`;
}
