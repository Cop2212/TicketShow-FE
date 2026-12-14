import { Component, ElementRef, HostListener, ViewChild, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmModalService } from './confirm-modal.service';
import { ModalA11yDirective } from '../../directives/modal-a11y.directive';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalA11yDirective],
  template: `
    @if (modalService.activeModal(); as state) {
      <div
        appModalA11y
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="state.request.title"
        (click)="onCancel()"
        class="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/75 animate-fade-in">
        <div
          (click)="$event.stopPropagation()"
          class="glass-panel rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-white/15">
          <div class="flex items-start justify-between gap-3">
            <h3 class="text-base font-black text-white tracking-tight flex items-center gap-2">
              <span>{{ state.request.danger ? '⚠️' : '⚡' }}</span>
              <span>{{ state.request.title }}</span>
            </h3>
            <button
              type="button"
              (click)="onCancel()"
              aria-label="Đóng hộp thoại"
              class="text-slate-400 hover:text-white text-sm font-bold px-1">
              ✕
            </button>
          </div>

          <p class="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
            {{ state.request.message }}
          </p>

          @if (state.mode === 'prompt') {
            <div>
              <input
                #promptInput
                type="text"
                [ngModel]="modalService.promptValue()"
                (ngModelChange)="modalService.promptValue.set($event)"
                [placeholder]="state.request.promptPlaceholder || ''"
                class="input-glow w-full px-3.5 py-2.5 rounded-xl text-xs"
                (keyup.enter)="onConfirm()" />
            </div>
          }

          <div class="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              (click)="onCancel()"
              class="btn-glass px-4 py-2 rounded-xl text-xs font-bold">
              {{ state.request.cancelText }}
            </button>
            <button
              #confirmBtn
              type="button"
              (click)="onConfirm()"
              [ngClass]="state.request.danger ? 'btn-danger-glow' : 'btn-primary-glow'"
              class="px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider">
              {{ state.request.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmModalComponent {
  readonly modalService = inject(ConfirmModalService);
  @ViewChild('promptInput') promptInput?: ElementRef<HTMLInputElement>;
  @ViewChild('confirmBtn') confirmBtn?: ElementRef<HTMLButtonElement>;

  constructor() {
    effect(() => {
      const active = this.modalService.activeModal();
      if (active) {
        setTimeout(() => {
          if (active.mode === 'prompt' && this.promptInput?.nativeElement) {
            this.promptInput.nativeElement.focus();
          } else {
            this.confirmBtn?.nativeElement.focus();
          }
        }, 0);
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.modalService.activeModal()) {
      this.onCancel();
    }
  }

  onCancel(): void {
    const state = this.modalService.activeModal();
    this.modalService.close(state?.mode === 'prompt' ? null : false);
  }

  onConfirm(): void {
    const state = this.modalService.activeModal();
    this.modalService.close(state?.mode === 'prompt' ? this.modalService.promptValue() : true);
  }
}
