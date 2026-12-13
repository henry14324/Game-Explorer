import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DevDescription } from './dev-description';

describe('DevDescription', () => {
  let component: DevDescription;
  let fixture: ComponentFixture<DevDescription>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevDescription],
    }).compileComponents();

    fixture = TestBed.createComponent(DevDescription);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
