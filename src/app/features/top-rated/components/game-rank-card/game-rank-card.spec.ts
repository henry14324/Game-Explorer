import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameRankCard } from './game-rank-card';

describe('GameRankCard', () => {
  let component: GameRankCard;
  let fixture: ComponentFixture<GameRankCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameRankCard],
    }).compileComponents();

    fixture = TestBed.createComponent(GameRankCard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
