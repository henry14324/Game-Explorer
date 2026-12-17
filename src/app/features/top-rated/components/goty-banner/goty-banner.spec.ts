import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GotyBanner } from './goty-banner';
import { RankedGame } from '../../models/ranked-game';
import { provideRouter } from '@angular/router';

const GAME: RankedGame = {
  id: 42, 
  title: 'Hades', 
  imageUrl: 'https://img.test/hades.jpg',
  released: '2020-09-17',
  genres: ['Action'],
  platforms: ['PC'],
  rating: 4.56,
  ratingsCount: 12345,
  metacritic: 93,
  description: 'Battle out of hell.',
};

describe('GotyBanner', () => {
  let el: HTMLElement;
  let fixture: ComponentFixture<GotyBanner>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GotyBanner],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  function create(game: RankedGame, year?: number | null): void {
    fixture = TestBed.createComponent(GotyBanner);
    fixture.componentRef.setInput('game', game);
    if (year !== undefined) {
      fixture.componentRef.setInput('year', year);
    }
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  const text = (selector: string): string =>
    (el.querySelector(selector)?.textContent ?? '').replace(/\s+/g, ' ').trim();

  describe('with a picked year', () => {
    beforeEach(() => create(GAME, 2019));

    it('puts the year in the aria-label and the badge', () => {
      expect(el.querySelector('section')?.getAttribute('aria-label')).toBe('Game of the Year 2019');
      expect(text('p.inline-block')).toBe('Game of the Year 2019');
    });

    it('describes the highest rated game released in that year', () => {
      expect(text('p.mt-1')).toBe('The highest rated game released in 2019, with an average player rating of 4.6.');
    });
  });

  describe('without a year (rolling past year)', () => {
    beforeEach(() => create(GAME));

    it('uses the plain label', () => {
      expect(el.querySelector('section')?.getAttribute('aria-label')).toBe('Game of the Year');
      expect(text('p.inline-block')).toBe('Game of the Year');
    });

    it('describes the highest rated game of the past year', () => {
      expect(text('p.mt-1')).toBe('The highest rated game of the past year, with an average player rating of 4.6.');
    });
  });

  it('treats an explicit null year like no year', () => {
    create(GAME, null);
    expect(el.querySelector('section')?.getAttribute('aria-label')).toBe('Game of the Year');
  });

  it('links the title to the game page', () => {
    create(GAME, 2019);
    const link = el.querySelector('h2 a') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Hades');
    expect(link.getAttribute('href')).toBe('/game/42');
  });

  it('shows the cover art with alt text when the game has an image', () => {
    create(GAME, 2019);
    const img = el.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('https://img.test/hades.jpg');
    expect(img.getAttribute('alt')).toBe('Hades cover art');
  });

  it('shows a placeholder when the game has no image', () => {
    create({ ...GAME, imageUrl: null }, 2019);
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toContain('Image');
  });

  it('formats the rating to one decimal place', () => {
    create({ ...GAME, rating: 4 }, 2019);
    expect(text('p.mt-1')).toContain('4.0');
  });

  it('works for a game that has no description', () => {
    create({ ...GAME, description: null }, 2019);
    expect(text('h2')).toBe('Hades');
  });

});
