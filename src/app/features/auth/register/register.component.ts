import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-[85vh] flex items-center justify-center px-4 py-12 animate-fade-in relative">
      <div class="max-w-md w-full space-y-7 glass-card border border-white/10 p-8 sm:p-10 rounded-3xl shadow-2xl relative z-10">
        <div class="text-center space-y-2">
          <div class="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-brand-cyan to-brand-blue shadow-glow-cyan text-2xl text-canvas mb-2">
            ⚡
          </div>
          <h2 class="text-3xl font-black text-white tracking-tight">Đăng Ký Tài Khoản</h2>
          <p class="text-xs text-slate-400">Tham gia hệ thống phân phối vé TicketShow</p>
        </div>

        @if (errorMessage()) {
          <div class="p-3.5 bg-brand-coral/15 border border-brand-coral/40 text-rose-300 rounded-xl text-xs text-center font-semibold animate-fade-in">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="reg-fullname" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Họ và tên *</label>
            <input
              id="reg-fullname"
              type="text"
              formControlName="fullName"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="Nguyễn Văn A" />
            @if (form.get('fullName')?.invalid && (form.get('fullName')?.touched || form.get('fullName')?.dirty)) {
              <p class="text-[10px] text-brand-coral mt-1 font-semibold">Họ và tên không được để trống.</p>
            }
          </div>

          <div>
            <label for="reg-email" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Email *</label>
            <input
              id="reg-email"
              type="email"
              formControlName="email"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="ten@example.com" />
            @if (form.get('email')?.invalid && (form.get('email')?.touched || form.get('email')?.dirty)) {
              <p class="text-[10px] text-brand-coral mt-1 font-semibold">Vui lòng nhập địa chỉ email hợp lệ.</p>
            }
          </div>

          <div>
            <label for="reg-phone" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Số điện thoại</label>
            <input
              id="reg-phone"
              type="tel"
              formControlName="phoneNumber"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="0912345678" />
          </div>

          <div>
            <label for="reg-password" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Mật khẩu *</label>
            <div class="relative">
              <input
                id="reg-password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                class="input-glow w-full px-4 py-2.5 pr-12 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
                placeholder="Ít nhất 6 ký tự" />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="showPassword() ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-brand-cyan font-bold">
                {{ showPassword() ? '🙈' : '👁️' }}
              </button>
            </div>
            @if (form.get('password')?.invalid && (form.get('password')?.touched || form.get('password')?.dirty)) {
              <p class="text-[10px] text-brand-coral mt-1 font-semibold">Mật khẩu phải có ít nhất 6 ký tự.</p>
            }
          </div>

          <div>
            <label for="reg-role" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Vai trò tài khoản</label>
            <select
              id="reg-role"
              formControlName="role"
              class="input-glow w-full px-4 py-2.5 rounded-xl text-xs text-white font-medium bg-canvas-card">
              <option [ngValue]="UserRole.Customer">Khách hàng mua vé (Customer)</option>
              <option [ngValue]="UserRole.Organizer">Ban tổ chức show diễn (Organizer)</option>
              <option [ngValue]="UserRole.VenueOwner">Chủ sở hữu địa điểm (Venue Owner)</option>
            </select>
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="btn-primary-glow w-full py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 mt-2">
            <span>{{ loading() ? 'Đang khởi tạo...' : 'Tạo Tài Khoản' }}</span>
          </button>
        </form>

        <div class="text-center text-xs text-slate-400 pt-2 border-t border-white/10">
          Đã có tài khoản?
          <a routerLink="/auth/login" class="text-brand-cyan hover:text-white font-bold ml-1 transition">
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
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: [''],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: [UserRole.Customer, [Validators.required]]
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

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
        } else {
          this.errorMessage.set(res.message || 'Không thể tạo tài khoản. Vui lòng kiểm tra lại.');
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tạo tài khoản. Vui lòng kiểm tra lại.');
      }
    });
  }
}
