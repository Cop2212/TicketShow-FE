import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models/api-response.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-[85vh] flex items-center justify-center px-4 py-12 animate-fade-in relative">
      <!-- Ambient Backlight -->
      <div class="absolute w-96 h-96 bg-neon-cyan/15 rounded-full blur-3xl pointer-events-none -top-10"></div>

      <div class="max-w-md w-full space-y-7 glass-card border border-white/15 p-8 sm:p-10 rounded-3xl shadow-2xl backdrop-blur-2xl relative z-10">
        <div class="text-center space-y-2">
          <div class="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-neon-cyan to-neon-violet shadow-lg shadow-neon-cyan/30 text-2xl text-white mb-2">
            🎟️
          </div>
          <h2 class="text-3xl font-black text-white tracking-tight">Đăng Ký Tài Khoản</h2>
          <p class="text-xs text-slate-400">Tham gia hệ thống phân phối vé TicketShow</p>
        </div>

        @if (errorMessage()) {
          <div class="p-3.5 bg-rose-500/15 border border-rose-500/40 text-rose-300 rounded-xl text-xs text-center font-semibold animate-shake">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Họ và tên *</label>
            <input
              type="text"
              formControlName="fullName"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="Nguyễn Văn A" />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Email *</label>
            <input
              type="email"
              formControlName="email"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="ten@example.com" />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Số điện thoại</label>
            <input
              type="tel"
              formControlName="phoneNumber"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="0912345678" />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Mật khẩu *</label>
            <input
              type="password"
              formControlName="password"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="Ít nhất 6 ký tự" />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Vai trò tài khoản</label>
            <select
              formControlName="role"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white font-medium bg-obsidian-surface">
              <option [ngValue]="UserRole.Customer">Khách hàng mua vé (Customer)</option>
              <option [ngValue]="UserRole.Staff">Nhân viên soát vé tại cổng (Staff)</option>
              <option [ngValue]="UserRole.Organizer">Ban tổ chức show diễn (Organizer)</option>
              <option [ngValue]="UserRole.Admin">Quản trị viên toàn quyền (Admin)</option>
            </select>
          </div>

          <button
            type="submit"
            [disabled]="form.invalid || loading()"
            class="btn-primary-glow w-full py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 mt-2">
            <span>{{ loading() ? 'Đang khởi tạo...' : 'Tạo Tài Khoản' }}</span>
          </button>
        </form>

        <div class="text-center text-xs text-slate-400 pt-2 border-t border-white/10">
          Đã có tài khoản?
          <a routerLink="/auth/login" class="text-neon-cyan hover:text-white font-bold ml-1 transition">
            Đăng nhập ngay
          </a>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly UserRole = UserRole;
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: [''],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: [UserRole.Customer, [Validators.required]]
  });

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const val = this.form.getRawValue();
    if (!val.email || !val.password || !val.fullName) return;

    this.authService.register({
      fullName: val.fullName,
      email: val.email,
      phoneNumber: val.phoneNumber ?? undefined,
      password: val.password,
      role: val.role ?? UserRole.Customer
    }).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success) {
          this.router.navigate(['/']);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err.message || 'Không thể tạo tài khoản. Vui lòng kiểm tra lại.');
      }
    });
  }
}
