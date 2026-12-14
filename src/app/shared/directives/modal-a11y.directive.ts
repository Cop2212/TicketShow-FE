import { AfterViewInit, Directive, ElementRef, OnDestroy, inject } from '@angular/core';

let activeModalCount = 0;
let previousBodyOverflow: string | null = null;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

@Directive({
  selector: '[appModalA11y]',
  standalone: true
})
export class ModalA11yDirective implements AfterViewInit, OnDestroy {
  private readonly hostRef: ElementRef<HTMLElement> = inject(ElementRef);
  private previousActiveElement: HTMLElement | null = null;
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab') {
      return;
    }

    const focusables = this.getFocusableElements();
    if (focusables.length === 0) {
      event.preventDefault();
      this.hostRef.nativeElement.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (event.shiftKey) {
      if (!active || active === first || !this.hostRef.nativeElement.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else {
      if (!active || active === last || !this.hostRef.nativeElement.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') {
      return;
    }

    this.previousActiveElement = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    if (activeModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeModalCount++;

    const host = this.hostRef.nativeElement;
    if (!host.hasAttribute('tabindex')) {
      host.setAttribute('tabindex', '-1');
    }

    host.addEventListener('keydown', this.handleKeyDown);

    queueMicrotask(() => {
      const focusables = this.getFocusableElements();
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        host.focus();
      }
    });
  }

  ngOnDestroy(): void {
    if (typeof document === 'undefined') {
      return;
    }

    this.hostRef.nativeElement.removeEventListener('keydown', this.handleKeyDown);

    activeModalCount = Math.max(0, activeModalCount - 1);
    if (activeModalCount === 0) {
      document.body.style.overflow = previousBodyOverflow ?? '';
      previousBodyOverflow = null;
    }

    if (this.previousActiveElement && document.contains(this.previousActiveElement)) {
      this.previousActiveElement.focus();
    }
  }

  private getFocusableElements(): HTMLElement[] {
    const nodes = Array.from(
      this.hostRef.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
    );
    return nodes.filter(el => el.offsetParent !== null || el === document.activeElement);
  }
}
