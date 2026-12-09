import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DevDetail } from './dev-detail';

describe('DevDetail', () => {
  let component: DevDetail;
  let fixture: ComponentFixture<DevDetail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevDetail],
    }).compileComponents();

    fixture = TestBed.createComponent(DevDetail);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
