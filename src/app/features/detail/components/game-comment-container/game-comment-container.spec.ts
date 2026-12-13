import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameCommentContainer } from './game-comment-container';

describe('GameCommentContainer', () => {
  let component: GameCommentContainer;
  let fixture: ComponentFixture<GameCommentContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameCommentContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(GameCommentContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
