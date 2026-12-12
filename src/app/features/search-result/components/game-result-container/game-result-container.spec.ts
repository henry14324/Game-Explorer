import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameResultContainer } from './game-result-container';

describe('GameResultContainer', () => {
  let component: GameResultContainer;
  let fixture: ComponentFixture<GameResultContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameResultContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(GameResultContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
