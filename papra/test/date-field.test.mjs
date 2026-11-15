// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DateField, firstDayOfWeek, monthGrid, parts, years } from '../src/ui/DateField.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
afterEach(cleanup);

const t = (key, vars) => ({
  'date.pick': 'Pick a date',
  'date.button': `${vars?.name}: ${vars?.date}, open the calendar`,
  'date.calendar': `${vars?.name}: calendar`,
  'date.month': `${vars?.name}: month`,
  'date.year': `${vars?.name}: year`,
  'date.previous': 'Previous month',
  'date.next': 'Next month',
  'date.today': 'Today',
  'date.clear': 'Clear',
})[key] || key;

function show(value = '', props = {}) {
  const onChange = vi.fn();
  render(React.createElement(DateField, { label: 'Due', value, onChange, t, locale: 'en-GB', ...props }));
  return onChange;
}
const click = async (el) => { await act(async () => { fireEvent.click(el); }); };
const choose = async (name, value) => { await act(async () => { fireEvent.change(screen.getByLabelText(name), { target: { value } }); }); };
const button = (name) => screen.getByRole('button', { name });

describe('DateField', () => {
  it('opens a calendar on the chosen month and sets the date with one click', async () => {
    const onChange = show('2026-02-14');
    expect(screen.queryByRole('group', { name: 'Due: calendar' })).toBeNull();
    await click(button('Due: 14 February 2026, open the calendar'));
    expect(screen.getByLabelText('Due: month').value).toBe('2');
    expect(button('14 February 2026').getAttribute('aria-pressed')).toBe('true');
    // February 2026 has 28 days.
    expect(screen.queryByRole('button', { name: '29 February 2026' })).toBeNull();
    await click(button('3 February 2026'));
    expect(onChange.mock.calls).toEqual([['2026-02-03']]);
    expect(screen.queryByRole('group', { name: 'Due: calendar' })).toBeNull();
  });

  it('moves between months and years, and never reports a part of a date', async () => {
    const onChange = show();
    await click(button('Due: Pick a date, open the calendar'));
    await choose('Due: year', '1948');
    await choose('Due: month', '12');
    await click(button('Next month'));
    expect([screen.getByLabelText('Due: month').value, screen.getByLabelText('Due: year').value]).toEqual(['1', '1949']);
    await click(button('Previous month'));
    await click(button('Previous month'));
    expect(screen.getByLabelText('Due: month').value).toBe('11');
    expect(onChange).not.toHaveBeenCalled();
    await click(button('30 November 1948'));
    expect(onChange.mock.calls).toEqual([['1948-11-30']]);
  });

  it('offers Today and Clear', async () => {
    const onChange = show('2026-02-14');
    await click(button('Clear'));
    expect(onChange).toHaveBeenLastCalledWith('');
    await click(button('Today'));
    expect(onChange.mock.calls.at(-1)[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('leaves Clear to the row in the save window', () => {
    show('2026-02-14', { bare: true });
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });
});

describe('calendar parts', () => {
  it('lays out a month from the locale\'s first weekday', () => {
    // 1 February 2026 is a Sunday.
    const monday = monthGrid(2026, 2, 1);
    expect(monday[0]).toEqual([null, null, null, null, null, null, 1]);
    expect(monday.flat().filter(Boolean)).toHaveLength(28);
    expect(monthGrid(2026, 2, 7)[0]).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(monthGrid(2028, 2, 1).flat().filter(Boolean)).toHaveLength(29);
  });

  it('reads dates, the years offered and the first weekday', () => {
    expect(parts('2026-12-01')).toEqual({ y: 2026, m: 12, d: 1 });
    expect(parts('nope')).toBeNull();
    const list = years(2026, new Date('2026-06-01'));
    expect([list[0], list.at(-1)]).toEqual([2056, 1900]);
    expect(years(1850, new Date('2026-06-01')).at(-1)).toBe(1850);
    expect([1, 7]).toContain(firstDayOfWeek('en-US'));
    expect(firstDayOfWeek('de-DE')).toBe(1);
    expect(firstDayOfWeek('not a locale')).toBe(1);
  });
});
