import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-[80vh] flex items-center justify-center px-4 py-12 animate-fade-in relative">
      <div class="max-w-md w-full space-y-8 glass-card border border-white/10 p-8 sm:p-10 rounded-3xl shadow-2xl relative z-10">
        <div class="text-center space-y-2">
          <div class="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-brand-cyan to-brand-blue shadow-glow-cyan text-2xl text-canvas mb-2">
            ⚡
          </div>
          <h2 class="text-3xl font-black text-white tracking-tight">Đăng Nhập</h2>
          <p class="text-xs text-slate-400">Truy cập tài khoản TicketShow của bạn</p>
        </div>

        @if (errorMessage()) {
          <div class="p-3.5 bg-brand-coral/15 border border-brand-coral/40 text-rose-300 rounded-xl text-xs text-center font-semibold animate-fade-in">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="login-email" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Email</label>
            <input
              id="login-email"
              type="email"
              formControlName="email"
              class="input-glow w-full px-4 py-3 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
              placeholder="ten@example.com" />
            @if (form.get('email')?.touched && form.get('email')?.invalid) {
              <p class="text-[10px] text-brand-coral mt-1 font-semibold">Vui lòng nhập địa chỉ email hợp lệ</p>
            }
          </div>

          <div>
            <label for="login-password" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Mật khẩu</label>
            <div class="relative">
              <input
                id="login-password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                class="input-glow w-full px-4 py-3 pr-12 rounded-xl text-xs text-white placeholder-slate-500 font-medium"
                placeholder="••••••••" />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="showPassword() ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-brand-cyan font-bold">
                {{ showPassword() ? '🙈' : '👁️' }}
              </button>
            </div>
            @if (form.get('password')?.touched && form.get('password')?.invalid) {
              <p class="text-[10px] text-brand-coral mt-1 font-semibold">Mật khẩu không được để trống</p>
            }
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="btn-primary-glow w-full py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 mt-2">
            <span>{{ loading() ? 'Đang xác thực...' : 'Đăng Nhập' }}</span>
          </button>
        </form>

        <div class="text-center text-xs text-slate-400 pt-2 border-t border-white/10">
          Chưa có tài khoản?
          <a routerLink="/auth/register" class="text-brand-cyan hover:text-white font-bold ml-1 transition">
            Đăng ký ngay
          </a>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.form.getRawValue();
    if (!email || !password) return;

    this.authService.login({ email, password }).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success) {
          const rawReturnUrl = String(this.route.snapshot.queryParams['returnUrl'] || '/');
          const safeReturnUrl = rawReturnUrl.startsWith('/') && !rawReturnUrl.startsWith('//') && !rawReturnUrl.startsWith('/auth/')
            ? rawReturnUrl
            : '/';
          this.router.navigateByUrl(safeReturnUrl);
        } else {
          this.errorMessage.set(res.message || 'Email hoặc mật khẩu không chính xác.');
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Email hoặc mật khẩu không chính xác.');
      }
    });
  }
}
