import { useEffect, useState } from 'react';
import { Button, Field, LinkButton, Row, Select, Stack, Text } from '@plugin-host/ui';

const pad = (n) => String(n).padStart(2, '0');
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** 'YYYY-MM-DD' as { y, m, d } (numbers), or null. */
export function parts(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  return m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null;
}

export const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

function todayIso(now = new Date()) {
  return iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** Years in the year list: 1900 to thirty years ahead, and the shown one if it lies outside. */
export function years(shown, now = new Date()) {
  const first = Math.min(1900, shown || 1900);
  const last = Math.max(now.getFullYear() + 30, shown || 0);
  return Array.from({ length: last - first + 1 }, (_, i) => last - i);
}

/** The locale's first day of the week, 1 (Monday) to 7 (Sunday); Monday where the browser doesn't say. */
export function firstDayOfWeek(locale) {
  try {
    const l = new Intl.Locale(locale || 'en');
    const info = typeof l.getWeekInfo === 'function' ? l.getWeekInfo() : l.weekInfo;
    return info?.firstDay || 1;
  } catch {
    return 1;
  }
}

/**
 * The month's calendar as weeks of 7 cells, each a day number or null
 * (before the first and after the last day), starting on `firstDay`.
 */
export function monthGrid(y, m, firstDay = 1) {
  const mondayBased = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const lead = (mondayBased - (firstDay - 1) + 7) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn(y, m) }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

const GRID = { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 2, textAlign: 'center' };

/**
 * A date with a calendar to pick it from. A native date field neither opens
 * its picker nor takes typing reliably inside the plugin's sandboxed frame
 * (Chrome refuses showPicker from a cross-origin frame), so the calendar is
 * drawn here: a button with the date opens it, a click on a day sets the
 * date and closes it. The value only changes to a whole date (or '' by
 * Clear), so a default in Settings is written once per pick.
 * `value` is 'YYYY-MM-DD' or ''; `label` names the field.
 */
export function DateField({ label, value, onChange, t, locale, bare = false }) {
  const chosen = parts(value);
  const [open, setOpen] = useState(false);
  const start = () => { const p = chosen || parts(todayIso()); return { y: p.y, m: p.m }; };
  const [view, setView] = useState(start);
  // The calendar opens on the chosen date's month.
  useEffect(() => { if (open) setView(start()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const fmt = (options) => new Intl.DateTimeFormat(locale || undefined, { timeZone: 'UTC', ...options });
  const long = (y, m, d) => fmt({ day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d)));
  const shown = chosen ? long(chosen.y, chosen.m, chosen.d) : t('date.pick');
  const today = todayIso();
  const pick = (next) => { onChange(next); setOpen(false); };
  const step = (delta) => setView(({ y, m }) => {
    const n = y * 12 + (m - 1) + delta;
    return { y: Math.floor(n / 12), m: (n % 12) + 1 };
  });

  const firstDay = firstDayOfWeek(locale);
  // 2024-01-01 was a Monday.
  const weekdays = Array.from({ length: 7 }, (_, i) => fmt({ weekday: 'short' }).format(new Date(Date.UTC(2024, 0, 1 + ((firstDay - 1 + i) % 7)))));
  const months = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: fmt({ month: 'long' }).format(new Date(Date.UTC(2000, i, 1))) }));

  const calendar = open && (
    <div role="group" aria-label={t('date.calendar', { name: label })}>
      <Stack gap={2}>
        <Row gap={2}>
          <Button variant="ghost" size="icon" aria-label={t('date.previous')} onClick={() => step(-1)}>‹</Button>
          <Select aria-label={t('date.month', { name: label })} value={String(view.m)} onChange={(v) => setView((x) => ({ ...x, m: Number(v) }))} options={months} />
          <Select aria-label={t('date.year', { name: label })} value={String(view.y)} onChange={(v) => setView((x) => ({ ...x, y: Number(v) }))}
            options={years(view.y).map((n) => ({ value: String(n), label: String(n) }))} />
          <Button variant="ghost" size="icon" aria-label={t('date.next')} onClick={() => step(1)}>›</Button>
        </Row>
        <div style={GRID} aria-hidden="true">
          {weekdays.map((w) => <Text key={w} tone="muted">{w}</Text>)}
        </div>
        <div style={GRID}>
          {monthGrid(view.y, view.m, firstDay).flat().map((d, i) => {
            if (!d) return <span key={`blank-${i}`} />;
            const date = iso(view.y, view.m, d);
            const selected = date === value;
            return (
              <Button key={date} size="sm" variant={selected ? 'primary' : date === today ? 'secondary' : 'ghost'}
                aria-label={long(view.y, view.m, d)} aria-pressed={selected} aria-current={date === today ? 'date' : undefined}
                onClick={() => pick(date)}>
                {d}
              </Button>
            );
          })}
        </div>
      </Stack>
    </div>
  );

  const body = (
    <Stack gap={2}>
      <Row gap={3}>
        <Button variant="secondary" size="sm" icon="calendar" aria-expanded={open} aria-label={t('date.button', { name: label, date: shown })}
          onClick={() => setOpen((o) => !o)}>
          {shown}
        </Button>
        <LinkButton onClick={() => pick(today)}>{t('date.today')}</LinkButton>
        {/* In the save window's rows, Remove next to the row does this. */}
        {!bare && chosen ? <LinkButton onClick={() => pick('')}>{t('date.clear')}</LinkButton> : null}
      </Row>
      {calendar}
    </Stack>
  );
  return bare ? body : <Field label={label}>{body}</Field>;
}
