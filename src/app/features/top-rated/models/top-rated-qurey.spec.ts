import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_FILTERS,
  NEW_PERIODS,
  PERIOD_OPTIONS,
  TopRatedFilterState,
  monthOptionsFor,
  normalizeFilters,
  periodNote,
  periodOptionsFor,
  toSearchOptions,
  yearOptions,
} from './top-rated-query';

// Today is pinned to 2026-06-15 so every date window below is predictable
// And only Date is faked, so nothing else in the test run is affected.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

const withFilters = (patch: Partial<TopRatedFilterState>): TopRatedFilterState => ({
  ...DEFAULT_FILTERS,
  ...patch,
});

describe('periodOptionsFor', () => {
  it('offers every period when scope is "all"', () => {
    expect(periodOptionsFor('all')).toEqual(PERIOD_OPTIONS);
  });

  it('only offers the short windows when scope is "new"', () => {
    const values = periodOptionsFor('new').map((o) => o.value);
    expect(values).toEqual(['weekly', 'monthly']);
    expect(values).toEqual([...NEW_PERIODS]);
  });
});

describe('yearOptions', () => {
  it('starts at the current year and ends at 1990', () => {
    const years = yearOptions();
    expect(years[0]).toBe('2026');
    expect(years[years.length - 1]).toBe('1990');
    expect(years).toHaveLength(2026 - 1990 + 1);
  });
});

describe('monthOptionsFor', () => {
  it('returns "Whole year" plus the 12 months', () => {
    const months = monthOptionsFor('2019');
    expect(months).toHaveLength(13);
    expect(months[0]).toEqual({ value: '', label: 'Whole year', disabled: false });
    expect(months[1]).toEqual({ value: '1', label: 'January', disabled: false });
    expect(months[12]).toEqual({ value: '12', label: 'December', disabled: false });
  });

  it('enables every month for a past year', () => {
    expect(monthOptionsFor('2019').every((m) => !m.disabled)).toBe(true);
  });

  it('disables the months that have not happened yet in the current year', () => {
    const disabled = monthOptionsFor('2026')
      .filter((m) => m.disabled)
      .map((m) => m.value);
    // today is June, so July to December are disabled
    expect(disabled).toEqual(['7', '8', '9', '10', '11', '12']);
  });
});

describe('normalizeFilters', () => {
  it('returns the same object when nothing needs fixing', () => {
    const f = withFilters({});
    expect(normalizeFilters(f)).toBe(f);
  });

  it('moves "new" scope to weekly when the period is too long', () => {
    expect(normalizeFilters(withFilters({ scope: 'new', period: 'yearly' })).period).toBe('weekly');
    expect(normalizeFilters(withFilters({ scope: 'new', period: 'all-time' })).period).toBe('weekly');
  });

  it('keeps a valid "new" period', () => {
    expect(normalizeFilters(withFilters({ scope: 'new', period: 'monthly' })).period).toBe('monthly');
  });

  it('clears year and month for every period except calendar-year', () => {
    const result = normalizeFilters(withFilters({ period: 'weekly', year: '2019', month: '3' }));
    expect(result.year).toBe('');
    expect(result.month).toBe('');
  });

  it('clears year and month when "new" forces a calendar-year back to weekly', () => {
    const result = normalizeFilters(
      withFilters({ scope: 'new', period: 'calendar-year', year: '2019', month: '3' }),
    );
    expect(result).toMatchObject({ period: 'weekly', year: '', month: '' });
  });

  it('keeps a valid year and month', () => {
    const result = normalizeFilters(withFilters({ period: 'calendar-year', year: '2019', month: '3' }));
    expect(result).toMatchObject({ year: '2019', month: '3' });
  });

  it.each([
    ['empty', ''],
    ['not a number', 'abcd'],
    ['too short', '201'],
    ['before 1990', '1989'],
    ['in the future', '2027'],
  ])('falls back to the last complete year when the year is %s', (_label, year) => {
    const result = normalizeFilters(withFilters({ period: 'calendar-year', year }));
    expect(result.year).toBe('2025');
  });

  it('accepts the current year', () => {
    expect(normalizeFilters(withFilters({ period: 'calendar-year', year: '2026' })).year).toBe('2026');
  });

  it.each(['0', '13', 'x', '03'])('clears the invalid month "%s"', (month) => {
    const result = normalizeFilters(withFilters({ period: 'calendar-year', year: '2019', month }));
    expect(result.month).toBe('');
  });

  it('clears a month that has not happened yet in the current year', () => {
    const result = normalizeFilters(withFilters({ period: 'calendar-year', year: '2026', month: '7' }));
    expect(result.month).toBe('');
  });

  it('keeps the current month of the current year', () => {
    const result = normalizeFilters(withFilters({ period: 'calendar-year', year: '2026', month: '6' }));
    expect(result.month).toBe('6');
  });
});

describe('toSearchOptions', () => {
  it('always sorts by popularity and excludes DLC', () => {
    expect(toSearchOptions(DEFAULT_FILTERS)).toEqual({
      ordering: '-added',
      excludeAdditions: true,
    });
  });

  it('adds genre and platform only when they are set', () => {
    const options = toSearchOptions(withFilters({ genre: 'action', platform: '2' }));
    expect(options).toMatchObject({ genres: 'action', parentPlatforms: '2' });

    const plain = toSearchOptions(DEFAULT_FILTERS);
    expect(plain).not.toHaveProperty('genres');
    expect(plain).not.toHaveProperty('parentPlatforms');
    expect(plain).not.toHaveProperty('dates');
  });

  it('builds a 7 day window for weekly', () => {
    expect(toSearchOptions(withFilters({ period: 'weekly' })).dates).toBe('2026-06-08,2026-06-15');
  });

  it('builds a 30 day window for monthly', () => {
    expect(toSearchOptions(withFilters({ period: 'monthly' })).dates).toBe('2026-05-16,2026-06-15');
  });

  it('builds a 365 day window for yearly', () => {
    expect(toSearchOptions(withFilters({ period: 'yearly' })).dates).toBe('2025-06-15,2026-06-15');
  });

  it('covers the whole of a past calendar year', () => {
    const f = withFilters({ period: 'calendar-year', year: '2019' });
    expect(toSearchOptions(f).dates).toBe('2019-01-01,2019-12-31');
  });

  it('covers a single month of a past year', () => {
    const f = withFilters({ period: 'calendar-year', year: '2019', month: '3' });
    expect(toSearchOptions(f).dates).toBe('2019-03-01,2019-03-31');
  });

  it('handles the last day of February in a leap year and a normal year', () => {
    const leap = withFilters({ period: 'calendar-year', year: '2020', month: '2' });
    const normal = withFilters({ period: 'calendar-year', year: '2019', month: '2' });
    expect(toSearchOptions(leap).dates).toBe('2020-02-01,2020-02-29');
    expect(toSearchOptions(normal).dates).toBe('2019-02-01,2019-02-28');
  });

  it('never asks for dates in the future', () => {
    const wholeYear = withFilters({ period: 'calendar-year', year: '2026' });
    const thisMonth = withFilters({ period: 'calendar-year', year: '2026', month: '6' });
    expect(toSearchOptions(wholeYear).dates).toBe('2026-01-01,2026-06-15');
    expect(toSearchOptions(thisMonth).dates).toBe('2026-06-01,2026-06-15');
  });
});

describe('periodNote', () => {
  it('has no note for all-time', () => {
    expect(periodNote(DEFAULT_FILTERS)).toBeNull();
  });

  it.each(['weekly', 'monthly', 'yearly', 'calendar-year'] as const)(
    'explains the release date limitation for %s',
    (period) => {
      expect(periodNote(withFilters({ period }))).toContain('release date');
    },
  );
});