import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AiAssistantPanelComponent } from './ai-assistant-panel.component';
import { UiThemeStudioComponent } from '../theme-studio/ui-theme-studio.component';

const WELCOME_DISMISSED_KEY = 'ticketshow_ai_welcome_dismissed';

@Component({
  selector: 'app-ai-assistant-launcher',
  standalone: true,
  imports: [AiAssistantPanelComponent, UiThemeStudioComponent],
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
            class="fixed right-5 bottom-20 z-40 rounded-2xl bg-canvas-card border border-white/15 px-4 py-3 text-xs text-slate-200 shadow-2xl">
            Đang tải Trợ lý AI TicketShow...
          </div>
        }
      }

      @defer (when studioHasOpened()) {
        <app-ui-theme-studio
          [isVisible]="studioOpen()"
          (closed)="onStudioClosed()" />
      } @placeholder {
        @if (studioOpen()) {
          <div
            role="status"
            aria-live="polite"
            class="fixed right-5 bottom-20 z-40 rounded-2xl bg-canvas-card border border-white/15 px-4 py-3 text-xs text-slate-200 shadow-2xl">
            Đang tải Studio Giao Diện...
          </div>
        }
      }

      @if (!anyPanelOpen() && showWelcomeBubble()) {
        <div class="fixed right-5 bottom-20 z-40 max-w-[270px] rounded-2xl bg-canvas-card border border-white/15 shadow-2xl p-3 flex items-start gap-2">
          <button
            type="button"
            (click)="openPanel()"
            class="text-left text-xs leading-snug text-slate-200 hover:text-brand-cyan transition">
            Cần gợi ý show, đặt vé hay đổi giao diện theo gu âm nhạc? Hỏi Trợ lý AI ngay!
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

      <!-- Floating Launcher Cluster (Hidden on mobile <640px while a panel is open to prevent overlap) -->
      <div
        [class]="anyPanelOpen() ? 'fixed right-5 bottom-5 z-40 items-center gap-2 hidden sm:flex' : 'fixed right-5 bottom-5 z-40 items-center gap-2 flex'">
        <button
          #studioBtn
          type="button"
          (click)="toggleStudio()"
          [attr.aria-expanded]="studioOpen()"
          [attr.aria-label]="studioOpen() ? 'Đóng bảng tùy biến giao diện' : 'Mở bảng tùy biến giao diện'"
          title="Tùy biến giao diện & phong cách âm nhạc"
          class="h-12 w-12 rounded-full bg-canvas-card text-slate-100 border border-white/20 hover:border-brand-cyan hover:text-brand-cyan shadow-2xl active:scale-95 transition flex items-center justify-center">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/>
            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/>
            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>
            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/>
            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>
          </svg>
        </button>

        <button
          #launcherBtn
          type="button"
          (click)="togglePanel()"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-label]="isOpen() ? 'Đóng trợ lý AI TicketShow' : 'Mở trợ lý AI TicketShow'"
          class="h-12 px-4 rounded-full bg-brand-cyan text-canvas font-semibold text-xs shadow-2xl border border-white/25 hover:brightness-105 active:scale-95 transition flex items-center gap-2">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/>
          </svg>
          <span>{{ isOpen() ? 'Đóng trợ lý' : 'Trợ lý AI' }}</span>
        </button>
      </div>
    </div>
  `
})
export class AiAssistantLauncherComponent implements OnDestroy {
  private readonly router = inject(Router);

  @ViewChild('launcherBtn') private launcherBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('studioBtn') private studioBtn?: ElementRef<HTMLButtonElement>;

  readonly hasOpened = signal<boolean>(false);
  readonly isOpen = signal<boolean>(false);
  readonly studioHasOpened = signal<boolean>(false);
  readonly studioOpen = signal<boolean>(false);
  readonly anyPanelOpen = computed(() => this.isOpen() || this.studioOpen());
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
    this.studioOpen.set(false);
    this.hasOpened.set(true);
    this.isOpen.set(true);
  }

  onPanelClosed(): void {
    this.isOpen.set(false);
    queueMicrotask(() => {
      this.launcherBtn?.nativeElement.focus();
    });
  }

  toggleStudio(): void {
    if (this.studioOpen()) {
      this.onStudioClosed();
    } else {
      this.openStudio();
    }
  }

  openStudio(): void {
    this.dismissWelcome();
    this.isOpen.set(false);
    this.studioHasOpened.set(true);
    this.studioOpen.set(true);
  }

  onStudioClosed(): void {
    this.studioOpen.set(false);
    queueMicrotask(() => {
      this.studioBtn?.nativeElement.focus();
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
