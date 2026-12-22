import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AiAssistantPanelComponent } from './ai-assistant-panel.component';

const WELCOME_DISMISSED_KEY = 'ticketshow_ai_welcome_dismissed';

@Component({
  selector: 'app-ai-assistant-launcher',
  standalone: true,
  imports: [AiAssistantPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="no-print">
      @defer (when hasOpened()) {
        <app-ai-assistant-panel
          [currentRoute]="currentRoute()"
          [isVisible]="isOpen()"
          (closed)="onPanelClosed()" />
      } @placeholder {
        @if (isOpen()) {
          <div
            role="status"
            aria-live="polite"
            class="fixed right-5 bottom-20 z-40 rounded-2xl bg-slate-900 border border-slate-700 px-4 py-3 text-xs text-slate-200 shadow-2xl">
            Đang tải Trợ lý AI TicketShow...
          </div>
        }
      }

      @if (!isOpen() && showWelcomeBubble()) {
        <div class="fixed right-5 bottom-20 z-40 max-w-[260px] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-3 flex items-start gap-2">
          <button
            type="button"
            (click)="openPanel()"
            class="text-left text-xs leading-snug text-slate-200 hover:text-brand-cyan transition">
            Cần gợi ý show hay hướng dẫn đặt vé? Hỏi Trợ lý AI ngay!
          </button>
          <button
            type="button"
            (click)="dismissWelcome()"
            aria-label="Ẩn lời chào trợ lý AI"
            class="text-slate-400 hover:text-slate-100 text-sm leading-none px-1 shrink-0">
            ×
          </button>
        </div>
      }

      <button
        #launcherBtn
        type="button"
        (click)="togglePanel()"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-label]="isOpen() ? 'Đóng trợ lý AI TicketShow' : 'Mở trợ lý AI TicketShow'"
        class="fixed right-5 bottom-5 z-40 h-12 px-4 rounded-full bg-brand-cyan text-slate-950 font-semibold text-xs shadow-2xl border border-cyan-200/40 hover:brightness-105 active:scale-95 transition flex items-center gap-2">
        <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/>
        </svg>
        <span>{{ isOpen() ? 'Đóng trợ lý' : 'Trợ lý AI' }}</span>
      </button>
    </div>
  `
})
export class AiAssistantLauncherComponent implements OnDestroy {
  private readonly router = inject(Router);

  @ViewChild('launcherBtn') private launcherBtn?: ElementRef<HTMLButtonElement>;

  readonly hasOpened = signal<boolean>(false);
  readonly isOpen = signal<boolean>(false);
  readonly currentRoute = signal<string>(this.router.url || '/');
  readonly showWelcomeBubble = signal<boolean>(!this.readWelcomeDismissed());

  private readonly routerSub: Subscription;

  constructor() {
    this.routerSub = this.router.events
      .pipe(filter((ev): ev is NavigationEnd => ev instanceof NavigationEnd))
      .subscribe(ev => {
        this.currentRoute.set(ev.urlAfterRedirects || '/');
      });
  }

  ngOnDestroy(): void {
    this.routerSub.unsubscribe();
  }

  togglePanel(): void {
    if (this.isOpen()) {
      this.onPanelClosed();
    } else {
      this.openPanel();
    }
  }

  openPanel(): void {
    this.dismissWelcome();
    this.hasOpened.set(true);
    this.isOpen.set(true);
  }

  onPanelClosed(): void {
    this.isOpen.set(false);
    queueMicrotask(() => {
      this.launcherBtn?.nativeElement.focus();
    });
  }

  dismissWelcome(): void {
    this.showWelcomeBubble.set(false);
    try {
      sessionStorage.setItem(WELCOME_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage restrictions in private browsing
    }
  }

  private readWelcomeDismissed(): boolean {
    try {
      return sessionStorage.getItem(WELCOME_DISMISSED_KEY) === '1';
    } catch {
      return true;
    }
  }
}
