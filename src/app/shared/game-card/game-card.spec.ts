import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { RawgGame } from '../../core/models/game.model';
import { GameActions } from '../game-actions/game-actions';
import { GamePreview } from '../game-preview/game-preview';
import { GameCard } from './game-card';

@Component({ selector: 'app-game-preview', template: '' })
class GamePreviewStub {
  readonly game = input.required<RawgGame>();
}

@Component({ selector: 'app-game-actions', template: '' })
class GameActionsStub {
  readonly gameId = input.required<number>();
}

const GAME: RawgGame = {
  id: 42,
  name: 'Test Game',
  slug: 'test-game',
  released: '2024-01-01',
  rating: 4.5,
  ratings_count: 10,
  metacritic: 90,
  background_image: null,
};

describe('GameCard', () => {
  let fixture: ComponentFixture<GameCard>;

  beforeEach(async () => {
    TestBed.overrideComponent(GameCard, {
      remove: { imports: [GamePreview, GameActions] },
      add: { imports: [GamePreviewStub, GameActionsStub] },
    });

    await TestBed.configureTestingModule({
      imports: [GameCard],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => fixture?.destroy());

  async function render(expandable = false): Promise<HTMLElement> {
    fixture = TestBed.createComponent(GameCard);
    fixture.componentRef.setInput('game', GAME);
    fixture.componentRef.setInput('expandable', expandable);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function pointerEnter(target: HTMLElement, pointerType: string): void {
    const event = new Event('pointerenter');
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    target.dispatchEvent(event);
    fixture.detectChanges();
  }

  it('shows the game name, rating, and fallback cover in expandable mode', async () => {
    const element = await render(true);
    const article = element.querySelector('article')!;

    expect(article.querySelector('h3')?.textContent).toContain(GAME.name);
    expect(article.textContent).toContain(`★ ${GAME.rating}`);
    expect(article.textContent).toContain('No Cover Art');
  });

  it('shows the game name, rating, release date, and fallback cover in regular mode', async () => {
    const element = await render();
    const article = element.querySelector('article')!;

    expect(article.querySelector('h3')?.textContent).toContain(GAME.name);
    expect(article.textContent).toContain(`Rating: ${GAME.rating}`);
    expect(article.textContent).toContain(`Released: ${GAME.released}`);
    expect(article.textContent).toContain('No Cover Art');
  });

  it('renders the regular card when it is not expandable', async () => {
    const element = await render();
    const article = element.querySelector('article')!;

    expect(article.classList.contains('group/card')).toBe(true);
    expect(article.textContent).toContain(GAME.name);
    expect(element.querySelector('app-game-preview')).toBeNull();

    pointerEnter(article, 'mouse');
    expect(element.querySelector('app-game-preview')).toBeNull();
    expect(article.classList.contains('group/card')).toBe(true);
  });

  it('loads and expands the preview on mouse enter when expandable', async () => {
    const element = await render(true);
    const article = element.querySelector('article')!;

    expect(article.classList.contains('w-[15rem]')).toBe(true);
    expect(element.querySelector('app-game-preview')).toBeNull();

    pointerEnter(article, 'mouse');

    expect(article.classList.contains('w-[30.3rem]')).toBe(true);
    expect(element.querySelector('app-game-preview')).toBeTruthy();
    expect(element.querySelector('[aria-hidden="false"]')).toBeTruthy();
  });

  it('does not expand or load the preview for touch pointer entry', async () => {
    const element = await render(true);
    const article = element.querySelector('article')!;

    pointerEnter(article, 'touch');

    expect(article.classList.contains('w-[15rem]')).toBe(true);
    expect(element.querySelector('app-game-preview')).toBeNull();
  });
});
