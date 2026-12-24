export function escapeCalendarText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function formatCalendarDate(date: Date): string {
  return date.toISOString().slice(0, 10).replace(/-/g, '');
}

export function formatCalendarDateTime(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

export function foldCalendarLine(line: string): string {
  const lines: string[] = [];

  let current = '';
  let currentBytes = 0;

  for (const character of line) {
    const bytes = Buffer.byteLength(character, 'utf8');

    if (currentBytes + bytes > 75) {
      lines.push(current);

      current = ' ';
      currentBytes = 1;
    }

    current += character;
    currentBytes += bytes;
  }

  lines.push(current);

  return lines.join('\r\n');
}

export function serializeCalendar(lines: string[]): string {
  return lines.map(foldCalendarLine).join('\r\n') + '\r\n';
}
