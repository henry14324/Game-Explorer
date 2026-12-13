import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameCarousel } from './game-carousel';

describe('GameCarousel', () => {
  let component: GameCarousel;
  let fixture: ComponentFixture<GameCarousel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameCarousel],
    }).compileComponents();

    fixture = TestBed.createComponent(GameCarousel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
