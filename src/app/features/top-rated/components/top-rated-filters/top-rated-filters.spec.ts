import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RawgGenre } from '../../../../core/models/game.model';
import { DEFAULT_FILTERS, TopRatedFilterState } from '../../models/top-rated-query';
import { TopRatedFilters } from './top-rated-filters';

const GENRES = [
  { id: 4, name: 'Action', slug: 'action' },
  { id: 5, name: 'RPG', slug: 'role-playing-games-rpg' },
] as unknown as RawgGenre[];

describe('TopRatedFilters', () => {
  let fixture: ComponentFixture<TopRatedFilters>;
  let el: HTMLElement;

  // Today is pinned to 2026-06-15 so the year and month lists are predictable
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0));
    await TestBed.configureTestingModule({ imports: [TopRatedFilters] }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function create(patch: Partial<TopRatedFilterState> = {}, genres: RawgGenre[] = [], note: string | null = null): void {
    fixture = TestBed.createComponent(TopRatedFilters);
    fixture.componentRef.setInput('filters', { ...DEFAULT_FILTERS, ...patch });
    fixture.componentRef.setInput('genres', genres);
    fixture.componentRef.setInput('note', note);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  const select = (id: string): HTMLSelectElement | null => el.querySelector<HTMLSelectElement>(`#${id}`);

  const optionValues = (id: string): string[] =>
    Array.from(select(id)?.options ?? []).map((o) => o.value);

  const optionLabels = (id: string): string[] =>
    Array.from(select(id)?.options ?? []).map((o) => o.textContent?.trim() ?? '');

  function choose(id: string, value: string): void {
    const field = select(id) as HTMLSelectElement;
    field.value = value;
    field.dispatchEvent(new Event('change'));
  }

  function captureChanges(): Partial<TopRatedFilterState>[] {
    const emitted: Partial<TopRatedFilterState>[] = [];
    fixture.componentInstance.filtersChange.subscribe((v) => emitted.push(v));
    return emitted;
  }

  describe('time range', () => {
    it('offers every period when "New releases only" is off', () => {
      create();
      expect(optionLabels('filter-range')).toEqual([
        'Past week',
        'Past month',
        'Past year',
        'Specific year',
        'All time',
      ]);
    });

    it('only offers the short periods when "New releases only" is on', () => {
      create({ scope: 'new', period: 'monthly' });
      expect(optionLabels('filter-range')).toEqual(['Past week', 'Past month']);
    });

    it('selects the period from the filters', () => {
      create({ period: 'yearly' });
      expect(select('filter-range')?.value).toBe('yearly');
    });

    it('emits the chosen period', () => {
      create();
      const emitted = captureChanges();
      choose('filter-range', 'weekly');
      expect(emitted).toEqual([{ period: 'weekly' }]);
    });
  });

  describe('year and month', () => {
    it('are hidden unless the period is "Specific year"', () => {
      create({ period: 'weekly' });
      expect(select('filter-year')).toBeNull();
      expect(select('filter-month')).toBeNull();
    });

    it('are shown for "Specific year"', () => {
      create({ period: 'calendar-year', year: '2019' });
      expect(select('filter-year')).not.toBeNull();
      expect(select('filter-month')).not.toBeNull();
    });

    it('lists years newest first from the current year down to 1990', () => {
      create({ period: 'calendar-year', year: '2019' });
      const years = optionValues('filter-year');
      expect(years[0]).toBe('2026');
      expect(years[years.length - 1]).toBe('1990');
    });

    it('selects the year from the filters', () => {
      create({ period: 'calendar-year', year: '2019' });
      expect(select('filter-year')?.value).toBe('2019');
    });

    it('lists "Whole year" plus 12 months and selects the month from the filters', () => {
      create({ period: 'calendar-year', year: '2019', month: '3' });
      expect(optionLabels('filter-month')[0]).toBe('Whole year');
      expect(optionValues('filter-month')).toHaveLength(13);
      expect(select('filter-month')?.value).toBe('3');
    });

    it('disables months that have not happened yet in the current year', () => {
      create({ period: 'calendar-year', year: '2026' });
      const disabled = Array.from(select('filter-month')?.options ?? [])
        .filter((o) => o.disabled)
        .map((o) => o.value);
      expect(disabled).toEqual(['7', '8', '9', '10', '11', '12']);
    });

    it('does not disable any month for a past year', () => {
      create({ period: 'calendar-year', year: '2019' });
      const disabled = Array.from(select('filter-month')?.options ?? []).filter((o) => o.disabled);
      expect(disabled).toHaveLength(0);
    });

    it('emits the chosen year', () => {
      create({ period: 'calendar-year', year: '2019' });
      const emitted = captureChanges();
      choose('filter-year', '2015');
      expect(emitted).toEqual([{ year: '2015' }]);
    });

    it('emits the chosen month', () => {
      create({ period: 'calendar-year', year: '2019' });
      const emitted = captureChanges();
      choose('filter-month', '5');
      expect(emitted).toEqual([{ month: '5' }]);
    });
  });

  describe('genre', () => {
    it('always has "All genres" first, then the genres it was given', () => {
      create({}, GENRES);
      expect(optionLabels('filter-genre')).toEqual(['All genres', 'Action', 'RPG']);
      expect(optionValues('filter-genre')).toEqual(['', 'action', 'role-playing-games-rpg']);
    });

    it('still works with "All genres" when no genres have loaded', () => {
      create({}, []);
      expect(optionLabels('filter-genre')).toEqual(['All genres']);
    });

    it('selects the genre from the filters', () => {
      create({ genre: 'role-playing-games-rpg' }, GENRES);
      expect(select('filter-genre')?.value).toBe('role-playing-games-rpg');
    });

    it('emits the chosen genre slug', () => {
      create({}, GENRES);
      const emitted = captureChanges();
      choose('filter-genre', 'action');
      expect(emitted).toEqual([{ genre: 'action' }]);
    });

    it('emits an empty genre when "All genres" is chosen again', () => {
      create({ genre: 'action' }, GENRES);
      const emitted = captureChanges();
      choose('filter-genre', '');
      expect(emitted).toEqual([{ genre: '' }]);
    });
  });

  describe('platform', () => {
    it('lists all platforms plus the four families', () => {
      create();
      expect(optionLabels('filter-platform')).toEqual(['All platforms', 'PC', 'PlayStation', 'Xbox', 'Nintendo']);
      expect(optionValues('filter-platform')).toEqual(['', '1', '2', '3', '7']);
    });

    it('selects the platform from the filters', () => {
      create({ platform: '3' });
      expect(select('filter-platform')?.value).toBe('3');
    });

    it('emits the chosen platform', () => {
      create();
      const emitted = captureChanges();
      choose('filter-platform', '2');
      expect(emitted).toEqual([{ platform: '2' }]);
    });
  });

  describe('New releases only', () => {
    const checkbox = (): HTMLInputElement => el.querySelector('#filter-new') as HTMLInputElement;

    it('is unchecked for scope "all" and checked for scope "new"', () => {
      create({ scope: 'all' });
      expect(checkbox().checked).toBe(false);

      create({ scope: 'new', period: 'monthly' });
      expect(checkbox().checked).toBe(true);
    });

    it('emits scope "new" when checked', () => {
      create();
      const emitted = captureChanges();
      checkbox().checked = true;
      checkbox().dispatchEvent(new Event('change'));
      expect(emitted).toEqual([{ scope: 'new' }]);
    });

    it('emits scope "all" when unchecked', () => {
      create({ scope: 'new', period: 'monthly' });
      const emitted = captureChanges();
      checkbox().checked = false;
      checkbox().dispatchEvent(new Event('change'));
      expect(emitted).toEqual([{ scope: 'all' }]);
    });
  });

  describe('reset', () => {
    it('emits resetFilters when the reset button is clicked', () => {
      create();
      const spy = vi.fn();
      fixture.componentInstance.resetFilters.subscribe(spy);

      const reset = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Reset filters');
      reset?.click();

      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('note', () => {
    it('shows the note when there is one', () => {
      create({}, [], 'Ranked by a weighted score.');
      expect(el.querySelector('p[role="note"]')?.textContent?.trim()).toBe('Ranked by a weighted score.');
    });

    it('shows no note element when the note is null', () => {
      create({}, [], null);
      expect(el.querySelector('p[role="note"]')).toBeNull();
    });
  });

  it('does not reload the page when the form is submitted', () => {
    create();
    const event = new Event('submit', { cancelable: true });
    el.querySelector('form')?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
