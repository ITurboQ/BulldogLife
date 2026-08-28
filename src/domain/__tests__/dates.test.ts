import { addDays, daysBetween, longDate, minutesUntil, shortDate, toDay, weekdayLabel } from '../dates';

describe('day keys', () => {
  it('uses the local calendar day, not UTC', () => {
    // 11pm local on the 4th is still the 4th, even where that is already the 5th in Greenwich.
    const late = new Date(2026, 2, 4, 23, 30);
    expect(toDay(late)).toBe('2026-03-04');
  });

  it('pads months and days to two digits so keys sort lexically', () => {
    expect(toDay(new Date(2026, 0, 9))).toBe('2026-01-09');
    expect(['2026-01-09', '2026-01-10'].sort()).toEqual(['2026-01-09', '2026-01-10']);
  });

  it('adds and subtracts across month boundaries', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
  });

  it('measures whole days between keys', () => {
    expect(daysBetween('2026-03-01', '2026-03-04')).toBe(3);
    expect(daysBetween('2026-03-04', '2026-03-04')).toBe(0);
    expect(daysBetween('2026-03-04', '2026-03-01')).toBe(-3);
  });

  /*
   * A DST change makes one local day 23 or 25 hours long. `daysBetween` rounds for exactly this
   * reason — flooring would report a gap and break a streak on two days a year.
   */
  it('is exact across a daylight saving boundary', () => {
    expect(daysBetween('2026-03-28', '2026-03-29')).toBe(1);
    expect(daysBetween('2026-10-24', '2026-10-25')).toBe(1);
  });
});

describe('labels', () => {
  it('formats a weekday, a short date and a long date', () => {
    expect(weekdayLabel('2026-03-04')).toBe('Wed');
    expect(shortDate('2026-03-04')).toBe('4 Mar');
    expect(longDate(new Date(2026, 2, 4).toISOString())).toBe('4 March 2026');
  });
});

describe('minutesUntil', () => {
  const now = new Date('2026-03-04T12:00:00.000Z');

  it('rounds up, so "in 1 min" never means "already done"', () => {
    expect(minutesUntil('2026-03-04T12:00:30.000Z', now)).toBe(1);
    expect(minutesUntil('2026-03-04T12:12:00.000Z', now)).toBe(12);
  });

  it('never goes negative', () => {
    expect(minutesUntil('2026-03-04T11:00:00.000Z', now)).toBe(0);
  });
});
