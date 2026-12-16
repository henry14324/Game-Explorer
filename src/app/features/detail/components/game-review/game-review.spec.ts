import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Review } from '../../../../core/services/review.service';
import { GameReview } from './game-review';

describe('GameReview', () => {
  let component: GameReview;
  let fixture: ComponentFixture<GameReview>;
  const review: Review = {
    gameId: 7,
    gameName: 'The Legend of Zelda',
    username: 'player-one',
    review: 'A timeless adventure.',
    rating: 4,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameReview],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(GameReview);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('review', review);
    fixture.componentRef.setInput('mode', 'USER_MODE');
    fixture.componentRef.setInput('canDelete', true);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('shows the review, game link, rating, and delete action', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('player-one');
    expect(element.textContent).toContain('A timeless adventure.');
    expect(element.textContent).toContain('(4/5)');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/game/7');
    expect(element.querySelector('button')?.textContent).toContain('Delete');
  });

  it('does not show a game link in game-detail mode', () => {
    fixture.componentRef.setInput('mode', 'GAME_MODE');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('a')).toBeNull();
  });

  it('does not show the delete action when the viewer cannot delete the review', () => {
    fixture.componentRef.setInput('canDelete', false);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });

  it('emits the review when delete is clicked', () => {
    const onDelete = vi.fn();
    component.deleteClick.subscribe(onDelete);

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(onDelete).toHaveBeenCalledWith(review);
  });
});
