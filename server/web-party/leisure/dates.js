export { today, add, weekDay, month, shortDate, longDate, monthName, schedule, exportIcs };

const ru = (s, options) =>
  parse(s)
    .toLocaleDateString('ru-RU', options)
    .replace(/\s?г\.$/, '');
const pad = (n) => String(n).padStart(2, '0');
function iso(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function parse(s) {
  // All user choices are local civil dates, including across timezone changes.
  return new Date(s + 'T12:00:00');
}
function today() {
  return iso(new Date());
}
function add(s, n) {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
function weekDay(s) {
  return (parse(s).getDay() + 6) % 7;
}
function month(s, n = 0) {
  const d = parse(s);
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  return iso(d);
}
function shortDate(s) {
  return ru(s, { day: 'numeric', month: 'short' }).replace(/\.$/, '');
}
function longDate(s) {
  return ru(s, { weekday: 'short', day: 'numeric', month: 'long' });
}
function monthName(s) {
  return ru(s, { month: 'long', year: 'numeric' });
}
function schedule(start, count, mode) {
  const days = [];
  let date = start;
  while (days.length < count) {
    if (mode !== 'weekend' || weekDay(date) > 4) days.push(date);
    date = add(date, 1);
  }
  return days;
}
// RFC 5545 folds long properties at 75 bytes, including the space on continuation lines.
function foldProperty(line) {
  const encoder = new TextEncoder();
  let result = '',
    bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += char;
    bytes += size;
  }
  return result;
}
function exportIcs(events, items) {
  const escape = (s) => s.replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const day = (s) => s.replaceAll('-', '');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GameNight Host//Na Vecher//RU',
    'CALSCALE:GREGORIAN',
  ];
  for (const ev of events) {
    const item = items[ev.id];
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.uid}@gnh.local`,
      `DTSTAMP:${stamp}`,
      ...(ev.at && /^\d{2}:\d{2}$/.test(ev.at)
        ? [`DTSTART:${day(ev.date)}T${ev.at.replace(':', '')}00`, `DURATION:PT${item.minutes}M`]
        : [`DTSTART;VALUE=DATE:${day(ev.date)}`, `DTEND;VALUE=DATE:${day(add(ev.date, 1))}`]),
      `SUMMARY:${escape(item.title)}`,
      `DESCRIPTION:${escape([item.text, item.materials, ...(item.steps || [])].filter(Boolean).join('\n'))}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR', '');
  const url = URL.createObjectURL(
    new Blob([lines.map(foldProperty).join('\r\n')], { type: 'text/calendar;charset=utf-8' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'GameNight.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
