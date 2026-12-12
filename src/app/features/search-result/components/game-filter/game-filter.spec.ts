import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameFilter } from './game-filter';

describe('GameFilter', () => {
  let component: GameFilter;
  let fixture: ComponentFixture<GameFilter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameFilter],
    }).compileComponents();

    fixture = TestBed.createComponent(GameFilter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
