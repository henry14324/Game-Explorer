import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameReview } from './game-review';

describe('GameReview', () => {
  let component: GameReview;
  let fixture: ComponentFixture<GameReview>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameReview],
    }).compileComponents();

    fixture = TestBed.createComponent(GameReview);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
