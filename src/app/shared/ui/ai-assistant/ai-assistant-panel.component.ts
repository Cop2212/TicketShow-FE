import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AiApiService } from '../../../core/services/api/ai-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { UiPreferencesService } from '../../../core/services/ui-preferences.service';
import { AiChatHistoryItem, AiUiMessage, UserRole } from '../../../core/models';

@Component({
  selector: 'app-ai-assistant-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, DecimalPipe],
  templateUrl: './ai-assistant-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AiAssistantPanelComponent implements AfterViewInit, OnDestroy {
  private readonly aiApi = inject(AiApiService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly uiPrefs = inject(UiPreferencesService);

  readonly currentRoute = input<string>('/');
  readonly isVisible = input<boolean>(true);
  readonly closed = output<void>();

  @ViewChild('inputEl') private inputEl?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('messagesContainer') private messagesContainer?: ElementRef<HTMLDivElement>;

  readonly maxMessageLength = 500;
  readonly draft = signal<string>('');
  readonly isSending = signal<boolean>(false);
  readonly usingFallback = signal<boolean>(false);
  readonly messages = signal<AiUiMessage[]>([]);

  private activeSub?: Subscription;
  private nextId = 1;

  constructor() {
    effect(() => {
      if (this.isVisible()) {
        queueMicrotask(() => {
          this.inputEl?.nativeElement.focus();
          this.scrollToBottom();
        });
      }
    });
  }

  readonly canSend = computed(() => !this.isSending() && this.draft().trim().length > 0);

  readonly routeContextLabel = computed(() => {
    const route = this.currentRoute();
    if (route.startsWith('/admin/scanner') || route.startsWith('/scanner')) {
      return 'Hỗ trợ Cổng Soát Vé QR';
    }
    if (route.startsWith('/admin')) {
      return 'Hỗ trợ Khu vực Quản trị';
    }
    if (route.startsWith('/events/')) {
      return 'Hỗ trợ chọn ghế & hạng vé sự kiện';
    }
    if (route.startsWith('/checkout/')) {
      return 'Hỗ trợ giữ chỗ 5 phút & thanh toán';
    }
    if (route.startsWith('/my-tickets')) {
      return 'Hỗ trợ tra cứu & tải mã QR vé';
    }
    return 'Gợi ý sự kiện & dẫn đường đặt vé';
  });

  readonly welcomeMessage = computed(() => {
    const route = this.currentRoute();
    const user = this.authService.currentUser();

    if (route.startsWith('/admin/scanner') || route.startsWith('/scanner')) {
      return 'Xin chào! Mình có thể hướng dẫn bạn tải danh sách soát vé offline, quét QR bằng camera/máy quét USB và đồng bộ vé lên hệ thống.';
    }
    if (route.startsWith('/admin')) {
      const namePrefix = user?.fullName ? `Chào ${user.fullName}! ` : 'Xin chào! ';
      return `${namePrefix}Mình có thể hướng dẫn quy trình quản lý địa điểm, đặt thuê sân khấu, tạo/duyệt sự kiện và theo dõi đơn hàng.`;
    }
    if (route.startsWith('/events/')) {
      return 'Bạn đang xem chi tiết sự kiện. Hỏi mình về các hạng vé còn trống, cách chọn ghế trực tiếp hoặc quy tắc giữ chỗ 5 phút nhé!';
    }
    if (route.startsWith('/checkout/')) {
      return 'Bạn đang ở bước Thanh toán. Cần giải đáp về thời gian giữ chỗ 5 phút, cách xác nhận hoặc hủy giữ chỗ thì cứ hỏi mình nhé!';
    }
    if (route.startsWith('/my-tickets')) {
      return 'Tại đây bạn có thể xem mã QR vé điện tử, tải ảnh QR hoặc tra cứu vé khách vãng lai bằng Email + Mã đơn hàng.';
    }
    return 'Xin chào! Mình là Trợ lý AI TicketShow. Bạn muốn tìm show đang mở bán, lọc theo tầm giá hay xem hướng dẫn đặt vé nhanh?';
  });

  readonly starterPrompts = computed<string[]>(() => {
    const route = this.currentRoute();
    const role = this.authService.userRole();

    if (route.startsWith('/admin/scanner') || route.startsWith('/scanner')) {
      return [
        'Cách soát vé QR offline?',
        'Đồng bộ vé đã quét thế nào?',
        'Lỗi vé sai sự kiện xử lý ra sao?'
      ];
    }

    if (route.startsWith('/admin')) {
      if (role === UserRole.VenueOwner) {
        return [
          'Cách đăng ký địa điểm mới?',
          'Quy trình duyệt đơn thuê địa điểm?',
          'Xem tổng quan Dashboard'
        ];
      }
      return [
        'Hướng dẫn tạo sự kiện mới',
        'Quy trình đặt & duyệt địa điểm',
        'Cách soát vé QR offline?'
      ];
    }

    if (route.startsWith('/events/')) {
      return [
        'Show này có hạng vé nào?',
        'Cách chọn ghế & thanh toán?',
        'Chính sách giữ chỗ 5 phút?'
      ];
    }

    if (route.startsWith('/checkout/')) {
      return [
        'Thời gian giữ chỗ bao lâu?',
        'Làm sao hủy giữ chỗ để chọn lại?',
        'Thanh toán xong nhận mã QR ở đâu?'
      ];
    }

    if (route.startsWith('/my-tickets')) {
      return [
        'Cách tra cứu vé không cần đăng nhập?',
        'Làm sao tải hoặc in mã QR?',
        'Gợi ý show sắp diễn'
      ];
    }

    return [
      'Gợi ý show sắp diễn',
      'Show giá dưới 500k',
      'Đổi giao diện phong cách Rock',
      'Cách đặt vé & giữ chỗ?'
    ];
  });

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this.inputEl?.nativeElement.focus();
    });
  }

  ngOnDestroy(): void {
    this.activeSub?.unsubscribe();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (!this.isVisible()) {
      return;
    }
    this.requestClose();
  }

  requestClose(): void {
    this.closed.emit();
  }

  onTextareaKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.onSubmit();
    }
  }

  onSubmit(): void {
    const text = this.draft().trim();
    if (!text || this.isSending()) {
      return;
    }
    this.sendPrompt(text);
  }

  sendPrompt(promptText: string): void {
    const trimmed = promptText.trim().slice(0, this.maxMessageLength);
    if (!trimmed || this.isSending()) {
      return;
    }

    const history: AiChatHistoryItem[] = this.messages()
      .filter(m => !m.isError)
      .slice(-8)
      .map(m => ({
        role: m.role,
        content: m.content.slice(0, 600)
      }));

    const userMsg: AiUiMessage = {
      id: `m-${this.nextId++}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString()
    };

    this.messages.update(list => [...list, userMsg]);
    this.draft.set('');
    this.isSending.set(true);
    this.scrollToBottom();

    this.activeSub?.unsubscribe();
    this.activeSub = this.aiApi.chat({
      message: trimmed,
      currentRoute: this.currentRoute(),
      history
    }).subscribe({
      next: res => {
        this.isSending.set(false);
        if (res.success && res.data) {
          this.usingFallback.set(res.data.isFallback);
          const appliedUiSummary = this.uiPrefs.applyAction(res.data.uiAction);
          const replyMsg: AiUiMessage = {
            id: `m-${this.nextId++}`,
            role: 'assistant',
            content: res.data.reply,
            timestamp: new Date().toISOString(),
            suggestedEvents: res.data.suggestedEvents,
            quickActions: res.data.quickActions,
            followUpPrompts: res.data.followUpPrompts,
            isFallback: res.data.isFallback,
            appliedUiSummary
          };
          this.messages.update(list => [...list, replyMsg]);
        } else {
          this.appendErrorMessage(res.message || 'Không thể nhận phản hồi từ trợ lý lúc này.');
        }
        this.scrollToBottom();
      },
      error: (err: Error) => {
        this.isSending.set(false);
        this.appendErrorMessage(err?.message || 'Đã xảy ra lỗi kết nối tới trợ lý AI. Vui lòng thử lại sau.');
        this.scrollToBottom();
      }
    });
  }

  resetConversation(): void {
    if (this.isSending()) {
      return;
    }
    this.messages.set([]);
    this.usingFallback.set(false);
    this.draft.set('');
    queueMicrotask(() => {
      this.inputEl?.nativeElement.focus();
    });
  }

  navigateToEvent(slug: string): void {
    if (!slug) {
      return;
    }
    this.router.navigate(['/events', slug]);
  }

  navigateToRoute(route: string): void {
    if (!route || !route.startsWith('/')) {
      return;
    }
    this.router.navigateByUrl(route);
  }

  undoUiChange(): void {
    this.uiPrefs.undo();
  }

  resetUiToDefault(): void {
    this.uiPrefs.reset();
  }

  private appendErrorMessage(message: string): void {
    this.messages.update(list => [
      ...list,
      {
        id: `m-${this.nextId++}`,
        role: 'assistant',
        content: message,
        timestamp: new Date().toISOString(),
        isError: true
      }
    ]);
  }

  private scrollToBottom(): void {
    queueMicrotask(() => {
      const container = this.messagesContainer?.nativeElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }
}
