import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DESCRIPTION_LIMIT, GameRankCard, truncateText } from './game-rank-card';
import { Component, input } from '@angular/core';
import { RankedGame } from '../../models/ranked-game';
import { provideRouter } from '@angular/router';
import { GameActions } from '../../../../shared/game-actions/game-actions';
import { By } from '@angular/platform-browser';


// The real GameActions talks to auth and the libray, which is not what this 
// spec is about. A stub with the same selector and input keeps the card isolated

@Component({ selector: 'app-game-actions', template: '' })
class GameActionsStub {
  readonly gameId = input.required<number>();
}

const GAME: RankedGame = {
  id: 42,
  title: 'Hades',
  imageUrl: 'https://img.test/hades.jpg',
  released: '2020-09-17',
  genres: ['Action', 'Roguelike'],
  platforms: ['PC', 'Nintendo'],
  rating: 4.56,
  ratingsCount: 12345,
  metacritic: 93,
  description: 'Battle out of hell as the immortal prince of the Underworld.',
};

describe('GameRankCard', () => {
  let el: HTMLElement;
  let fixture: ComponentFixture<GameRankCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameRankCard],
      providers: [provideRouter([])],
    })
      .overrideComponent(GameRankCard, {
        remove: { imports: [GameActions] },
        add: { imports: [GameActionsStub] },
      })
      .compileComponents();
  });

  function create(game: RankedGame = GAME, rank = 1): void {
    fixture = TestBed.createComponent(GameRankCard);
    fixture.componentRef.setInput('game', game);
    fixture.componentRef.setInput('rank', rank);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  const normalized = (node: Element | null): string => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();

  // the description paragraph is the only direct <p> child of the details column with this colour
  const descriptionParagraph = (): Element | null => el.querySelector('div.min-w-0 > p.text-text-200');

    it('shows the rank it was given, not the position on the page', () => {
    create(GAME, 11);
    expect(normalized(el.querySelector('article span'))).toBe('11');
  });

  it('links the title to the game page', () => {
    create();
    const link = el.querySelector('h2 a') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Hades');
    expect(link.getAttribute('href')).toBe('/game/42');
  });

  describe('cover art', () => {
    it('shows the image with alt text when there is one', () => {
      create();
      const img = el.querySelector('img') as HTMLImageElement;
      expect(img.getAttribute('src')).toBe('https://img.test/hades.jpg');
      expect(img.getAttribute('alt')).toBe('Hades cover art');
    });

    it('shows a placeholder when there is no image', () => {
      create({ ...GAME, imageUrl: null });
      expect(el.querySelector('img')).toBeNull();
      expect(el.textContent).toContain('Image');
    });
  });

  describe('release date and genres line', () => {
    it('shows the formatted release date and the genres separated by a comma and a space', () => {
      create();
      const line = normalized(el.querySelector('p.mt-1'));
      expect(line).toContain('Released Sep 17, 2020');
      expect(line).toContain('·');
      expect(line).toContain('Action, Roguelike');
    });

    it('leaves out the release date and the separator when there is no date', () => {
      create({ ...GAME, released: null });
      const line = normalized(el.querySelector('p.mt-1'));
      expect(line).not.toContain('Released');
      expect(line).not.toContain('·');
      expect(line).toContain('Action, Roguelike');
    });

    it('leaves out the genres and the separator when there are none', () => {
      create({ ...GAME, genres: [] });
      const line = normalized(el.querySelector('p.mt-1'));
      expect(line).toBe('Released Sep 17, 2020');
    });
  });

  describe('description', () => {
    it('shows a short description in full', () => {
      create();
      expect(normalized(descriptionParagraph())).toBe(GAME.description);
    });

    it('cuts a long description and ends it with "..."', () => {
      const long = 'word '.repeat(100).trim();
      create({ ...GAME, description: long });

      const shown = normalized(descriptionParagraph());
      expect(shown.endsWith('...')).toBe(true);
      expect(shown.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT + 3);
      expect(shown.length).toBeLessThan(long.length);
    });

    it('shows no description element when the description is null', () => {
      create({ ...GAME, description: null });
      expect(descriptionParagraph()).toBeNull();
    });

    it('shows no description element when the description is only whitespace', () => {
      create({ ...GAME, description: '   ' });
      expect(descriptionParagraph()).toBeNull();
    });

    it('updates when the description arrives after the card was first shown', () => {
      create({ ...GAME, description: null });
      expect(descriptionParagraph()).toBeNull();

      fixture.componentRef.setInput('game', { ...GAME, description: 'Loaded later.' });
      fixture.detectChanges();

      expect(normalized(descriptionParagraph())).toBe('Loaded later.');
    });
  });

  it('shows the rating summary with formatted numbers', () => {
    create();
    expect(el.textContent?.replace(/\s+/g, ' ')).toContain('Average player rating of 4.6 from 12,345 ratings.');
  });

  it('shows the big rating with one decimal place', () => {
    create({ ...GAME, rating: 4 });
    const big = normalized(el.querySelector('p.text-2xl'));
    expect(big).toBe('4.0');
  });

  it('renders one chip per platform', () => {
    create();
    const chips = Array.from(el.querySelectorAll('ul[aria-label="Platforms"] li')).map((li) => li.textContent?.trim());
    expect(chips).toEqual(['PC', 'Nintendo']);
  });

  it('renders no chips when there are no platforms', () => {
    create({ ...GAME, platforms: [] });
    expect(el.querySelectorAll('ul[aria-label="Platforms"] li')).toHaveLength(0);
  });

  describe('metacritic score', () => {
    it('shows the score when there is one', () => {
      create();
      const badge = el.querySelector('p.rounded');
      expect(normalized(badge)).toBe('93');
    });

    it('hides the badge when the score is null', () => {
      create({ ...GAME, metacritic: null });
      expect(el.querySelector('p.rounded')).toBeNull();
    });
  });

  it('passes the game id to the library actions', () => {
    create();
    const actions = fixture.debugElement.query(By.directive(GameActionsStub));
    expect((actions.componentInstance as GameActionsStub).gameId()).toBe(42);
  });
});

describe('truncateText', () => {
  it('returns an empty string for null or empty text', () => {
    expect(truncateText(null, 20)).toBe('');
    expect(truncateText('', 20)).toBe('');
  });

  it('returns short text unchanged', () => {
    expect(truncateText('Hello world', 50)).toBe('Hello world');
  });

  it('trims the text and collapses runs of whitespace', () => {
    expect(truncateText('  Hello   \n world  ', 50)).toBe('Hello world');
  });

  it('returns text that is exactly at the limit unchanged', () => {
    expect(truncateText('12345', 5)).toBe('12345');
  });

  it('cuts at the last whole word and adds "..."', () => {
    expect(truncateText('The quick brown fox jumps over the lazy dog', 20)).toBe('The quick brown fox...');
  });

  it('cuts in the middle of a word when there is no good place to break', () => {
    expect(truncateText('Supercalifragilisticexpialidocious and more', 20)).toBe('Supercalifragilistic...');
  });

  it('removes trailing punctuation before the "..."', () => {
    expect(truncateText('Hello there, general Kenobi and friends', 13)).toBe('Hello there...');
  });

  it.each([5, 10, 25, 60, 160])('never returns more than the limit plus the "..." (limit %i)', (limit) => {
    const text = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(10);
    const result = truncateText(text, limit);
    expect(result.length).toBeLessThanOrEqual(limit + 3);
    expect(result.endsWith('...')).toBe(true);
  });
});
