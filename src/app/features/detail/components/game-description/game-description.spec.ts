import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RawgGameDetail } from '../../../../core/models/game-detail.model';
import { GameDescription } from './game-description';

describe('GameDescription', () => {
  let component: GameDescription;
  let fixture: ComponentFixture<GameDescription>;
  const game: RawgGameDetail = {
    id: 7,
    name: 'The Legend of Zelda',
    slug: 'the-legend-of-zelda',
    released: '1986-02-21',
    rating: 4.5,
    ratings_count: 100,
    metacritic: 90,
    background_image: null,
    description_raw: 'Explore a vast kingdom.',
    description: '',
    website: '',
    playtime: 12,
    background_image_additional: null,
    genres: [{ id: 1, name: 'Adventure', slug: 'adventure' }],
    platforms: [
      {
        platform: { id: 4, name: 'PC', slug: 'pc' },
        released_at: null,
      },
    ],
    developers: [{ id: 42, name: 'Nintendo', slug: 'nintendo' }],
    publishers: [{ id: 43, name: 'Nintendo', slug: 'nintendo' }],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameDescription],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(GameDescription);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('game', game);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('renders game metadata and the description', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('The Legend of Zelda');
    expect(text).toContain('4.5 / 5');
    expect(text).toContain('Metacritic 90');
    expect(text).toContain('Adventure');
    expect(text).toContain('PC');
    expect(text).toContain('Nintendo');
    expect(text).toContain('Explore a vast kingdom.');
    expect(component.genreNames()).toBe('Adventure');
    expect(component.platformNames()).toBe('PC');
    expect(component.publisherNames()).toBe('Nintendo');
    expect(fixture.nativeElement.querySelector('a')?.getAttribute('href')).toBe('/developer/42');
  });
});
