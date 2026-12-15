import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameReviewContainer } from './game-review-container';

describe('GameReviewContainer', () => {
  let component: GameReviewContainer;
  let fixture: ComponentFixture<GameReviewContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameReviewContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(GameReviewContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
