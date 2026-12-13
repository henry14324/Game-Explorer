import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameDescription } from './game-description';

describe('GameDescription', () => {
  let component: GameDescription;
  let fixture: ComponentFixture<GameDescription>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameDescription],
    }).compileComponents();

    fixture = TestBed.createComponent(GameDescription);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
