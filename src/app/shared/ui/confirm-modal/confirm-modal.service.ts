import { Injectable, signal } from '@angular/core';

export interface ConfirmModalRequest {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  danger: boolean;
  promptPlaceholder?: string;
  promptDefaultValue?: string;
}

interface PendingConfirmState {
  request: ConfirmModalRequest;
  mode: 'confirm' | 'prompt';
  resolve: (value: boolean | string | null) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmModalService {
  readonly activeModal = signal<PendingConfirmState | null>(null);
  readonly promptValue = signal('');

  confirm(options: Partial<ConfirmModalRequest> & { message: string }): Promise<boolean> {
    const existing = this.activeModal();
    if (existing) {
      this.close(existing.mode === 'prompt' ? null : false);
    }

    return new Promise<boolean>(resolve => {
      this.activeModal.set({
        mode: 'confirm',
        request: {
          title: options.title ?? 'Xác Nhận Thao Tác',
          message: options.message,
          confirmText: options.confirmText ?? 'Xác Nhận',
          cancelText: options.cancelText ?? 'Hủy Bỏ',
          danger: options.danger ?? false
        },
        resolve: val => resolve(Boolean(val))
      });
    });
  }

  prompt(options: Partial<ConfirmModalRequest> & { message: string }): Promise<string | null> {
    const existing = this.activeModal();
    if (existing) {
      this.close(existing.mode === 'prompt' ? null : false);
    }

    this.promptValue.set(options.promptDefaultValue ?? '');

    return new Promise<string | null>(resolve => {
      this.activeModal.set({
        mode: 'prompt',
        request: {
          title: options.title ?? 'Nhập Thông Tin',
          message: options.message,
          confirmText: options.confirmText ?? 'Xác Nhận',
          cancelText: options.cancelText ?? 'Hủy Bỏ',
          danger: options.danger ?? false,
          promptPlaceholder: options.promptPlaceholder ?? 'Nhập nội dung...',
          promptDefaultValue: options.promptDefaultValue ?? ''
        },
        resolve: val => resolve(typeof val === 'string' ? val : null)
      });
    });
  }

  close(result: boolean | string | null): void {
    const current = this.activeModal();
    if (!current) return;
    this.activeModal.set(null);
    current.resolve(result);
  }
}
