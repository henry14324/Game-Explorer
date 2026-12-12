import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DevResultContainer } from './dev-result-container';

describe('DevResultContainer', () => {
  let component: DevResultContainer;
  let fixture: ComponentFixture<DevResultContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevResultContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(DevResultContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
