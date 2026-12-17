
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_FILTERS, TopRatedFilterState } from './top-rated-query';
import { QuerySource, filtersFromQuery, filtersToQuery } from './top-rated-url';
 
// Today is pinned to 2026-06-15, so "last complete year" is 2025
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0));
});
 
afterEach(() => {
  vi.useRealTimers();
});
 
// a tiny stand in for Angular's ParamMap, which is all QuerySource needs
function query(params: Record<string, string>): QuerySource {
  return { get: (name) => params[name] ?? null };
}
 
const withFilters = (patch: Partial<TopRatedFilterState>): TopRatedFilterState => ({
  ...DEFAULT_FILTERS,
  ...patch,
});
 
describe('filtersFromQuery', () => {
  it('returns the defaults for an empty query', () => {
    expect(filtersFromQuery(query({}))).toEqual(DEFAULT_FILTERS);
  });
 
  it('starts "new" on the monthly window', () => {
    expect(filtersFromQuery(query({ view: 'new' }))).toMatchObject({ scope: 'new', period: 'monthly' });
  });
 
  it('keeps an explicit period for "new"', () => {
    expect(filtersFromQuery(query({ view: 'new', period: 'weekly' }))).toMatchObject({
      scope: 'new',
      period: 'weekly',
    });
  });
 
  it('fixes a period that makes no sense for "new"', () => {
    expect(filtersFromQuery(query({ view: 'new', period: 'yearly' })).period).toBe('weekly');
  });
 
  it('treats any view other than "new" as "all"', () => {
    expect(filtersFromQuery(query({ view: 'banana' })).scope).toBe('all');
  });
 
  it('ignores a made up period', () => {
    expect(filtersFromQuery(query({ period: 'banana' })).period).toBe('all-time');
  });
 
  it('keeps a valid genre slug and drops a mangled one', () => {
    expect(filtersFromQuery(query({ genre: 'role-playing-games-rpg' })).genre).toBe('role-playing-games-rpg');
    expect(filtersFromQuery(query({ genre: 'Bad Genre!' })).genre).toBe('');
    expect(filtersFromQuery(query({ genre: 'UPPER' })).genre).toBe('');
  });
 
  it('keeps a known platform and drops an unknown one', () => {
    expect(filtersFromQuery(query({ platform: '2' })).platform).toBe('2');
    expect(filtersFromQuery(query({ platform: '99' })).platform).toBe('');
  });
 
  it('reads a picked year and month', () => {
    const result = filtersFromQuery(query({ period: 'calendar-year', year: '2019', month: '3' }));
    expect(result).toMatchObject({ period: 'calendar-year', year: '2019', month: '3' });
  });
 
  it('fills in the last complete year when a calendar-year has no year', () => {
    const result = filtersFromQuery(query({ period: 'calendar-year' }));
    expect(result.year).toBe('2025');
  });
 
  it('ignores year and month for other periods', () => {
    const result = filtersFromQuery(query({ period: 'weekly', year: '2019', month: '3' }));
    expect(result).toMatchObject({ year: '', month: '' });
  });
});
 
describe('filtersToQuery', () => {
  it('is empty for the default filters', () => {
    expect(filtersToQuery(DEFAULT_FILTERS)).toEqual({});
  });
 
  it('writes only the view for "new" on its default period', () => {
    expect(filtersToQuery(withFilters({ scope: 'new', period: 'monthly' }))).toEqual({ view: 'new' });
  });
 
  it('writes the period for "new" when it is not the default', () => {
    expect(filtersToQuery(withFilters({ scope: 'new', period: 'weekly' }))).toEqual({
      view: 'new',
      period: 'weekly',
    });
  });
 
  it('writes the period for "all" when it is not all-time', () => {
    expect(filtersToQuery(withFilters({ period: 'yearly' }))).toEqual({ period: 'yearly' });
  });
 
  it('writes year and month for a calendar-year', () => {
    const f = withFilters({ period: 'calendar-year', year: '2019', month: '3' });
    expect(filtersToQuery(f)).toEqual({ period: 'calendar-year', year: '2019', month: '3' });
  });
 
  it('leaves the month out for a whole year', () => {
    const f = withFilters({ period: 'calendar-year', year: '2019', month: '' });
    expect(filtersToQuery(f)).toEqual({ period: 'calendar-year', year: '2019' });
  });
 
  it('writes genre and platform when set', () => {
    expect(filtersToQuery(withFilters({ genre: 'action', platform: '1' }))).toEqual({
      genre: 'action',
      platform: '1',
    });
  });
});
 
describe('filtersToQuery and filtersFromQuery together', () => {
  const samples: TopRatedFilterState[] = [
    DEFAULT_FILTERS,
    withFilters({ scope: 'new', period: 'monthly' }),
    withFilters({ scope: 'new', period: 'weekly', genre: 'action' }),
    withFilters({ period: 'yearly', platform: '3' }),
    withFilters({ period: 'calendar-year', year: '2019', month: '3', genre: 'rpg', platform: '2' }),
    withFilters({ period: 'calendar-year', year: '2020' }),
  ];
 
  it.each(samples.map((f) => [JSON.stringify(f), f] as const))('round trips %s', (_label, filters) => {
    expect(filtersFromQuery(query(filtersToQuery(filters)))).toEqual(filters);
  });
});