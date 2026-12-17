import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameFilterValues } from '../../core/models/filter.model';
import { GameFilters } from './game-filter';

describe('GameFilter', () => {
  let fixture: ComponentFixture<GameFilters>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameFilters],
    }).compileComponents();
  });

  function create(filters: Partial<GameFilterValues> = {}, vertical = false): void {
    fixture = TestBed.createComponent(GameFilters);
    fixture.componentRef.setInput('filters', {
      releaseYear: '',
      genre: '',
      platformId: '',
      ...filters,
    });
    fixture.componentRef.setInput('vertical', vertical);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  }

  function select(id: string): HTMLSelectElement {
    return element.querySelector<HTMLSelectElement>(`#filter-${id}`)!;
  }

  function optionValues(id: string): string[] {
    return Array.from(select(id).options).map((option) => option.value);
  }

  function optionLabels(id: string): string[] {
    return Array.from(select(id).options).map((option) => option.textContent?.trim() ?? '');
  }

  function choose(id: string, value: string): void {
    const control = select(id);
    control.value = value;
    control.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('initializes with the supplied filters', () => {
    create({ releaseYear: '2020', genre: 'action', platformId: '4' });

    expect(fixture.componentInstance.filters()).toEqual({
      releaseYear: '2020',
      genre: 'action',
      platformId: '4',
    });
  });

  it('renders all-years, genre, and platform options', () => {
    create();

    expect(optionLabels('year')[0]).toBe('All Years');
    expect(optionValues('year')).toHaveLength(36);
    expect(optionValues('year').slice(1)).toEqual(
      Array.from({ length: 35 }, (_, index) => String(2026 - index)),
    );
    expect(optionValues('genre')).toEqual([
      '',
      'action',
      'indie',
      'adventure',
      'role-playing-games-rpg',
      'strategy',
      'shooter',
      'puzzle',
      'platformer',
    ]);
    expect(optionValues('platform')).toEqual(['', '4', '187', '18', '186', '1', '7', '3', '21']);
  });

  it('updates the chosen field while preserving the other filters', () => {
    create({ releaseYear: '2020', genre: 'action', platformId: '4' });

    choose('year', '2018');
    expect(fixture.componentInstance.filters()).toEqual({
      releaseYear: '2018',
      genre: 'action',
      platformId: '4',
    });

    choose('genre', 'indie');
    expect(fixture.componentInstance.filters()).toEqual({
      releaseYear: '2018',
      genre: 'indie',
      platformId: '4',
    });

    choose('platform', '7');
    expect(fixture.componentInstance.filters()).toEqual({
      releaseYear: '2018',
      genre: 'indie',
      platformId: '7',
    });
  });

  it('resets all filters when Reset is clicked', () => {
    create({ releaseYear: '2020', genre: 'action', platformId: '4' });

    element.querySelector('button')?.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.filters()).toEqual({
      releaseYear: '',
      genre: '',
      platformId: '',
    });
    expect(select('year').value).toBe('');
    expect(select('genre').value).toBe('');
    expect(select('platform').value).toBe('');
  });

  it('uses the vertical layout when requested', () => {
    create({}, true);

    expect(element.querySelector('[role="region"]')?.classList.contains('flex-col')).toBe(true);
    expect(element.querySelector('button')?.classList.contains('w-full')).toBe(true);
  });
});
