import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RankingsPagination } from './rankings-pagination';

const ELLIPSIS = '…';

describe('RankingsPagination', () => {
  let fixture: ComponentFixture<RankingsPagination>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [RankingsPagination] }).compileComponents();
  });

  function create(currentPage: number, totalPages: number): void {
    fixture = TestBed.createComponent(RankingsPagination);
    fixture.componentRef.setInput('currentPage', currentPage);
    fixture.componentRef.setInput('totalPages', totalPages);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  // the visible row: Previous, the page buttons and ellipses, Next
  function items(): string[] {
    const row = el.querySelector('nav > div') as HTMLElement;
    return Array.from(row.children).map((child) => child.textContent?.trim() ?? '');
  }

  function button(text: string): HTMLButtonElement {
    const found = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
    if (!found) throw new Error(`No button with text "${text}"`);
    return found;
  }

  function pageButton(page: number): HTMLButtonElement {
    return el.querySelector(`[aria-label="Go to page ${page}"]`) as HTMLButtonElement;
  }

  describe('page items', () => {
    it('shows every page when there are 7 or fewer', () => {
      create(1, 5);
      expect(items()).toEqual(['Previous', '1', '2', '3', '4', '5', 'Next']);
    });

    it('still shows every page at exactly 7', () => {
      create(4, 7);
      expect(items()).toEqual(['Previous', '1', '2', '3', '4', '5', '6', '7', 'Next']);
    });

    it('shows a single page', () => {
      create(1, 1);
      expect(items()).toEqual(['Previous', '1', 'Next']);
    });

    it('collapses the far end with an ellipsis at the start', () => {
      create(1, 10);
      expect(items()).toEqual(['Previous', '1', '2', ELLIPSIS, '10', 'Next']);
    });

    it('collapses both sides in the middle', () => {
      create(5, 10);
      expect(items()).toEqual(['Previous', '1', ELLIPSIS, '4', '5', '6', ELLIPSIS, '10', 'Next']);
    });

    it('collapses the start side at the end', () => {
      create(10, 10);
      expect(items()).toEqual(['Previous', '1', ELLIPSIS, '9', '10', 'Next']);
    });

    it('does not add an ellipsis when the gap is only one page wide', () => {
      create(3, 10);
      expect(items()).toEqual(['Previous', '1', '2', '3', '4', ELLIPSIS, '10', 'Next']);
    });
  });

  describe('current page', () => {
    it('marks only the current page with aria-current', () => {
      create(3, 5);
      expect(pageButton(3).getAttribute('aria-current')).toBe('page');
      expect(pageButton(2).getAttribute('aria-current')).toBeNull();
    });

    it('shows the page summary text', () => {
      create(3, 10);
      expect(el.textContent).toContain('Page 3 of 10');
    });
  });

  describe('Previous and Next', () => {
    it('disables Previous on the first page', () => {
      create(1, 5);
      expect(button('Previous').disabled).toBe(true);
      expect(button('Next').disabled).toBe(false);
    });

    it('disables Next on the last page', () => {
      create(5, 5);
      expect(button('Next').disabled).toBe(true);
      expect(button('Previous').disabled).toBe(false);
    });

    it('disables both buttons when there is a single page', () => {
      create(1, 1);
      expect(button('Previous').disabled).toBe(true);
      expect(button('Next').disabled).toBe(true);
    });
  });

  describe('pageChange output', () => {
    it('emits the clicked page number', () => {
      create(1, 5);
      const spy = vi.fn();
      fixture.componentInstance.pageChange.subscribe(spy);

      pageButton(4).click();

      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(4);
    });

    it('emits the previous page from Previous', () => {
      create(3, 5);
      const spy = vi.fn();
      fixture.componentInstance.pageChange.subscribe(spy);

      button('Previous').click();

      expect(spy).toHaveBeenCalledWith(2);
    });

    it('emits the next page from Next', () => {
      create(3, 5);
      const spy = vi.fn();
      fixture.componentInstance.pageChange.subscribe(spy);

      button('Next').click();

      expect(spy).toHaveBeenCalledWith(4);
    });

    it('does not emit when the current page is clicked again', () => {
      create(3, 5);
      const spy = vi.fn();
      fixture.componentInstance.pageChange.subscribe(spy);

      pageButton(3).click();

      expect(spy).not.toHaveBeenCalled();
    });
  });
});