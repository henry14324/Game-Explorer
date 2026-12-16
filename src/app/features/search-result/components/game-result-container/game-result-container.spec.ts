import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { RawgGamesResponse } from '../../../../core/models/game.model';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { SearchQuery } from '../../../../core/services/search-query';
import { GameResultContainer } from './game-result-container';

describe('GameResultContainer', () => {
  let component: GameResultContainer;
  let fixture: ComponentFixture<GameResultContainer>;
  const queryService = { queryString: signal('zelda') };
  const gamesResponse = new HttpResponse<RawgGamesResponse>({
    body: { count: 21, next: 'next-page', previous: null, results: [] },
  });
  const rawgApi = {
    searchGames: vi.fn(() => of(gamesResponse)),
  };

  beforeEach(async () => {
    queryService.queryString.set('zelda');
    rawgApi.searchGames.mockClear();

    await TestBed.configureTestingModule({
      imports: [GameResultContainer],
      providers: [
        { provide: SearchQuery, useValue: queryService },
        { provide: RawgApiService, useValue: rawgApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GameResultContainer);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('requests the initial page for the current search query', () => {
    expect(component).toBeTruthy();
    expect(rawgApi.searchGames).toHaveBeenCalledWith(
      'zelda',
      expect.objectContaining({ page: 1, pageSize: 10 }),
    );
  });

  it('passes filter control changes to the game search request', async () => {
    const element = fixture.nativeElement as HTMLElement;
    const yearSelect = element.querySelector('#filter-year') as HTMLSelectElement;
    const genreSelect = element.querySelector('#filter-genre') as HTMLSelectElement;
    const platformSelect = element.querySelector('#filter-platform') as HTMLSelectElement;

    yearSelect.value = '2020';
    yearSelect.dispatchEvent(new Event('change'));
    genreSelect.value = 'action';
    genreSelect.dispatchEvent(new Event('change'));
    platformSelect.value = '4';
    platformSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(rawgApi.searchGames).toHaveBeenLastCalledWith(
      'zelda',
      expect.objectContaining({
      dates: '2020-01-01,2020-12-31',
      genres: 'action',
      platforms: '4',
      }),
    );
  });

  it('moves to the next page when more results are available', async () => {
    component.nextPage();
    await fixture.whenStable();

    expect(component.page()).toBe(2);
    expect(rawgApi.searchGames).toHaveBeenLastCalledWith(
      'zelda',
      expect.objectContaining({ page: 2, pageSize: 10 }),
    );
  });

  it('shows an error when the RAWG request fails', async () => {
    rawgApi.searchGames.mockReturnValueOnce(
      throwError(() => new Error('offline')),
    );
    component.nextPage();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Could not load games from RAWG. Please try again.',
    );
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')
        ?.textContent,
    ).toContain('Could not load games from RAWG. Please try again.');
  });
});
