import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { RawgDeveloper, RawgDevelopersResponse } from '../../../../core/models/developer.model';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { SearchQuery } from '../../../../core/services/search-query';
import { DevResultContainer } from './dev-result-container';

describe('DevResultContainer', () => {
  let component: DevResultContainer;
  let fixture: ComponentFixture<DevResultContainer>;
  const queryService = { queryString: signal('zelda') };
  const developer: RawgDeveloper = {
    id: 42,
    name: 'Nintendo',
    slug: 'nintendo',
    games_count: 12,
    image_background: null,
  };
  const developersResponse = new HttpResponse<RawgDevelopersResponse>({
    body: { count: 21, next: 'next-page', previous: null, results: [developer] },
  });
  const rawgApi = {
    searchDevelopers: vi.fn(() => of(developersResponse)),
  };

  beforeEach(async () => {
    queryService.queryString.set('zelda');
    rawgApi.searchDevelopers.mockReset();
    rawgApi.searchDevelopers.mockReturnValue(of(developersResponse));

    await TestBed.configureTestingModule({
      imports: [DevResultContainer],
      providers: [
        provideRouter([]),
        { provide: SearchQuery, useValue: queryService },
        { provide: RawgApiService, useValue: rawgApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DevResultContainer);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads and renders developers for the current query', () => {
    expect(component).toBeTruthy();
    expect(rawgApi.searchDevelopers).toHaveBeenCalledWith('zelda', {
      page: 1,
      pageSize: 10,
    });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nintendo');
  });

  it('advances to the next page when another page is available', async () => {
    component.nextPage();
    await fixture.whenStable();

    expect(component.page()).toBe(2);
    expect(rawgApi.searchDevelopers).toHaveBeenLastCalledWith('zelda', {
      page: 2,
      pageSize: 10,
    });
  });

  it('exposes an error message when the request fails', async () => {
    rawgApi.searchDevelopers.mockReturnValueOnce(
      throwError(() => new Error('offline')),
    );
    component.nextPage();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Could not load developers from RAWG. Please try again.',
    );
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]'))
      .not.toBeNull();
  });
});
