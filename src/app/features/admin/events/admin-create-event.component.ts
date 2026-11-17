import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

export interface VenueOption {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  totalCapacity: number;
  masterLayoutJson?: string;
  status: number;
  venueType?: number;
  seatedCapacity?: number;
  standingCapacity?: number;
}
export interface ZoneConfig {
  name: string;
  rows: string[];
  colorHex: string;
  price: number;
  totalSeats: number;
}

interface PreviewSeat {
  id: string;
  row: string;
  number: string;
  tierName: string;
  color: string;
  cx: number;
  cy: number;
}

@Component({
  selector: 'app-admin-create-event',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="max-w-6xl mx-auto space-y-8 pb-16 animate-fade-in">
      <!-- Breadcrumb & Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div class="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <a routerLink="/admin/events" class="hover:text-neon-cyan transition font-semibold">Quản lý Show diễn</a>
            <span>/</span>
            <span class="text-slate-200">Tạo Show diễn mới</span>
          </div>
          <h1 class="text-2xl sm:text-4xl font-black text-white tracking-tight">Xuất Bản Show & Cấu Hình Giá Vé</h1>
          <p class="text-xs text-slate-400 mt-1">Chọn địa điểm tổ chức để tự động nạp sơ đồ ghế Master và định giá từng phân khu</p>
        </div>

        <a routerLink="/admin/events" class="btn-glass px-4 py-2 text-xs font-bold rounded-xl text-slate-300 hover:text-white flex items-center gap-1.5">
          <span>←</span>
          <span>Danh Sách Show</span>
        </a>
      </div>

      <!-- Main Form Grid -->
      <form [formGroup]="eventForm" (ngSubmit)="onSubmit()" class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Left: Form Inputs (7 cols) -->
        <div class="lg:col-span-7 space-y-6">

          <!-- Step 1: Venue Selection -->
          <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl backdrop-blur-2xl">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-black text-white flex items-center gap-2.5 uppercase tracking-wide">
                <span class="w-6 h-6 rounded-lg bg-neon-violet/20 border border-neon-violet/40 text-neon-violet text-xs flex items-center justify-center font-black">1</span>
                <span>Chọn Địa Điểm Tổ Chức (Venue) *</span>
              </h2>
              @if (venues().length === 0 && !loadingVenues()) {
                <span class="text-[11px] text-neon-amber font-bold">Chưa có địa điểm nào trên sàn</span>
              }
            </div>

            <div class="space-y-4 text-xs">
              <div>
                <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Cơ sở / Hội trường mặt bằng *</label>
                <select formControlName="venueId" (change)="onVenueSelectChange()"
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white text-xs bg-obsidian-surface font-medium">
                  <option value="">-- Bấm để chọn địa điểm tổ chức có sẵn --</option>
                  @for (v of venues(); track v.id) {
                    <option [value]="v.id">
                      {{ v.name }} ({{ v.city }} - Sức chứa: {{ v.totalCapacity }} chỗ)
                    </option>
                  }
                </select>
                @if (eventForm.get('venueId')?.invalid && eventForm.get('venueId')?.touched) {
                  <p class="text-neon-rose text-[10px] mt-1 font-semibold">Vui lòng chọn một địa điểm tổ chức show.</p>
                }
              </div>

              <!-- Selected Venue Meta Info -->
              @if (selectedVenue()) {
                <div class="p-4 bg-obsidian-surface/80 border border-neon-violet/30 rounded-2xl space-y-2 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="font-black text-neon-cyan text-sm">{{ selectedVenue()?.name }}</span>
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      ĐÃ LIÊN KẾT MASTER
                    </span>
                  </div>
                  <p class="text-slate-300">📍 {{ selectedVenue()?.address }}, {{ selectedVenue()?.city }}</p>
                  <div class="flex flex-wrap gap-2 pt-1 text-[11px]">
                    <span class="px-2.5 py-1 rounded-xl bg-obsidian-card border border-white/10 text-neon-violet font-bold">
                      Ghế ngồi thiết kế: <strong>{{ selectedVenue()?.seatedCapacity || selectedVenue()?.totalCapacity }}</strong> chỗ
                    </span>
                    @if ((selectedVenue()?.standingCapacity || 0) > 0) {
                      <span class="px-2.5 py-1 rounded-xl bg-obsidian-card border border-white/10 text-neon-cyan font-bold">
                        Hạn mức vé đứng (PCCC): <strong>{{ selectedVenue()?.standingCapacity }}</strong> người
                      </span>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Step 2: Ticketing Mode Selector -->
          <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl backdrop-blur-2xl">
            <h2 class="text-sm font-black text-white flex items-center gap-2.5 uppercase tracking-wide">
              <span class="w-6 h-6 rounded-lg bg-neon-cyan/20 border border-neon-cyan/40 text-neon-cyan text-xs flex items-center justify-center font-black">2</span>
              <span>Chọn Mô Hình Bán Vé của Show *</span>
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label class="p-4 rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-3 border"
                [ngClass]="{
                  'border-neon-violet bg-neon-violet/10 shadow-[0_0_15px_rgba(139,92,246,0.2)]': eventForm.get('ticketingMode')?.value === 1,
                  'border-white/10 bg-obsidian-surface/60 hover:border-white/20': eventForm.get('ticketingMode')?.value !== 1 && isModeSupported(1),
                  'opacity-40 pointer-events-none bg-obsidian-surface/30': !isModeSupported(1)
                }">
                <div class="flex items-start justify-between">
                  <span class="text-2xl">🎭</span>
                  <input type="radio" formControlName="ticketingMode" [value]="1" [disabled]="!isModeSupported(1)" class="accent-neon-violet" />
                </div>
                <div>
                  <p class="font-black text-white text-xs">Thuần Ghế Ngồi (Seated)</p>
                  <p class="text-[10px] text-slate-400 mt-1">Dành cho Nhà hát, Kịch. 100% khách chọn ghế trên sơ đồ 2D.</p>
                  @if (!isModeSupported(1)) {
                    <span class="inline-block mt-1 text-[9px] font-bold text-neon-amber">🔒 Địa điểm không có ghế</span>
                  }
                </div>
              </label>

              <label class="p-4 rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-3 border"
                [ngClass]="{
                  'border-neon-cyan bg-neon-cyan/10 shadow-[0_0_15px_rgba(6,182,212,0.2)]': eventForm.get('ticketingMode')?.value === 2,
                  'border-white/10 bg-obsidian-surface/60 hover:border-white/20': eventForm.get('ticketingMode')?.value !== 2 && isModeSupported(2),
                  'opacity-40 pointer-events-none bg-obsidian-surface/30': !isModeSupported(2)
                }">
                <div class="flex items-start justify-between">
                  <span class="text-2xl">🎸</span>
                  <input type="radio" formControlName="ticketingMode" [value]="2" [disabled]="!isModeSupported(2)" class="accent-neon-cyan" />
                </div>
                <div>
                  <p class="font-black text-white text-xs">Thuần Vé Đứng (Standing/GA)</p>
                  <p class="text-[10px] text-slate-400 mt-1">Dành cho Lễ hội EDM, Rock show. Mua vé (+/-), không vẽ ghế.</p>
                  @if (!isModeSupported(2)) {
                    <span class="inline-block mt-1 text-[9px] font-bold text-neon-amber">🔒 Địa điểm không có sân đứng</span>
                  }
                </div>
              </label>

              <label class="p-4 rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-3 border"
                [ngClass]="{
                  'border-neon-emerald bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.2)]': eventForm.get('ticketingMode')?.value === 3,
                  'border-white/10 bg-obsidian-surface/60 hover:border-white/20': eventForm.get('ticketingMode')?.value !== 3 && isModeSupported(3),
                  'opacity-40 pointer-events-none bg-obsidian-surface/30': !isModeSupported(3)
                }">
                <div class="flex items-start justify-between">
                  <span class="text-2xl">🏟️</span>
                  <input type="radio" formControlName="ticketingMode" [value]="3" [disabled]="!isModeSupported(3)" class="accent-neon-emerald" />
                </div>
                <div>
                  <p class="font-black text-white text-xs">Hỗn Hợp SVĐ (Hybrid)</p>
                  <p class="text-[10px] text-slate-400 mt-1">Concert SVĐ: Sân cỏ vé đứng (Fanzone) + Khán đài vé ngồi.</p>
                  @if (!isModeSupported(3)) {
                    <span class="inline-block mt-1 text-[9px] font-bold text-neon-amber">🔒 Không phải SVĐ hỗn hợp</span>
                  }
                </div>
              </label>
            </div>
          </div>

          <!-- Step 3: Show Details -->
          <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl backdrop-blur-2xl">
            <h2 class="text-sm font-black text-white flex items-center gap-2.5 uppercase tracking-wide">
              <span class="w-6 h-6 rounded-lg bg-neon-violet/20 border border-neon-violet/40 text-neon-violet text-xs flex items-center justify-center font-black">3</span>
              <span>Thông Tin Chi Tiết Show Diễn</span>
            </h2>

            <div class="space-y-4 text-xs">
              <div>
                <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Tên sự kiện / Show diễn *</label>
                <input type="text" formControlName="title" placeholder="VD: Live Concert Anh Trai Say Hi 2026"
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white placeholder-slate-500 font-medium" />
              </div>

              <div>
                <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Ảnh Banner quảng bá (URL)</label>
                <input type="text" formControlName="bannerUrl" placeholder="https://..."
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white placeholder-slate-500 font-medium" />
              </div>

              <div>
                <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Mô tả chi tiết nội dung sự kiện</label>
                <textarea formControlName="description" rows="3" placeholder="Thông tin nghệ sĩ, kịch bản chương trình..."
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white placeholder-slate-500 font-medium resize-none"></textarea>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Bắt đầu biểu diễn *</label>
                  <input type="datetime-local" formControlName="startTime"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white font-medium" />
                </div>
                <div>
                  <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Kết thúc biểu diễn *</label>
                  <input type="datetime-local" formControlName="endTime"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white font-medium" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Thời gian mở bán vé *</label>
                  <input type="datetime-local" formControlName="salesStartTime"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white font-medium" />
                </div>
                <div>
                  <label class="block text-slate-300 font-bold uppercase tracking-wider text-[11px] mb-1.5">Đóng cổng bán vé *</label>
                  <input type="datetime-local" formControlName="salesEndTime"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl text-white font-medium" />
                </div>
              </div>
            </div>
          </div>

          <!-- Step 4: Zone Pricing -->
          <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl backdrop-blur-2xl">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-black text-white flex items-center gap-2.5 uppercase tracking-wide">
                <span class="w-6 h-6 rounded-lg bg-neon-cyan/20 border border-neon-cyan/40 text-neon-cyan text-xs flex items-center justify-center font-black">4</span>
                <span>Định Giá Vé Từng Phân Khu (Zone Pricing)</span>
              </h2>
              <span class="text-xs text-neon-cyan font-bold px-3 py-1 rounded-full bg-neon-cyan/10 border border-neon-cyan/30">
                {{ zones().length }} phân khu
              </span>
            </div>

            <div class="space-y-3">
              @for (zone of zones(); track zone.name; let idx = $index) {
                <div class="p-4 bg-obsidian-surface/80 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 backdrop-blur-md"
                  [style.borderColor]="zone.colorHex + '55'">
                  <div class="flex items-center gap-3">
                    <span class="w-4 h-4 rounded-full shrink-0 shadow-sm" [style.backgroundColor]="zone.colorHex"></span>
                    <div>
                      <p class="font-black text-white text-xs">{{ zone.name }}</p>
                      <p class="text-[10px] text-slate-400">
                        Hàng: <strong>{{ zone.rows.join(', ') }}</strong> ({{ zone.totalSeats }} ghế)
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2">
                    <label class="text-[11px] text-slate-400 font-bold uppercase tracking-wider shrink-0">Giá bán (₫):</label>
                    <input type="number" [value]="zone.price" (input)="onPriceChange(idx, $event)"
                      min="1000" step="50000"
                      class="input-glow w-40 px-3 py-1.5 rounded-xl text-xs text-white font-mono font-black text-right" />
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Step 5: Initial Status & Submit -->
          <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl backdrop-blur-2xl">
            <h2 class="text-sm font-black text-white flex items-center gap-2.5 uppercase tracking-wide">
              <span class="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs flex items-center justify-center font-black">5</span>
              <span>Trạng Thái Xuất Bản</span>
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label class="p-4 rounded-2xl cursor-pointer flex items-center gap-3 border transition"
                [ngClass]="eventForm.get('initialStatus')?.value === 2 ? 'border-emerald-500 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'border-white/10 bg-obsidian-surface/60'">
                <input type="radio" formControlName="initialStatus" [value]="2" class="accent-emerald-500 scale-110" />
                <div>
                  <p class="font-bold text-white">Xuất bản mở bán ngay</p>
                  <p class="text-[10px] text-slate-400 mt-0.5">Show lên trang chủ để khách đặt vé trực tuyến</p>
                </div>
              </label>

              <label class="p-4 rounded-2xl cursor-pointer flex items-center gap-3 border transition"
                [ngClass]="eventForm.get('initialStatus')?.value === 5 ? 'border-amber-500 bg-amber-500/10 shadow-[0_0_15px_rgba(245,158,11,0.2)]' : 'border-white/10 bg-obsidian-surface/60'">
                <input type="radio" formControlName="initialStatus" [value]="5" class="accent-amber-500 scale-110" />
                <div>
                  <p class="font-bold text-white">Gửi chờ phê duyệt</p>
                  <p class="text-[10px] text-slate-400 mt-0.5">Lưu bản thảo chờ kiểm tra nội dung</p>
                </div>
              </label>
            </div>

            <!-- Standing Quota Meter if in Standing Mode -->
            @if (eventForm.get('ticketingMode')?.value === 2 && (selectedVenue()?.standingCapacity || 0) > 0) {
              <div class="p-4 rounded-2xl border transition mt-3"
                [ngClass]="isStandingOverCeiling() ? 'bg-rose-950/40 border-neon-rose shadow-[0_0_15px_rgba(244,63,94,0.3)]' : 'bg-obsidian-surface border-white/10'">
                <div class="flex items-center justify-between text-xs mb-1">
                  <span class="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Kiểm soát Hạn mức Vé Đứng (PCCC):</span>
                  <strong [ngClass]="isStandingOverCeiling() ? 'text-neon-rose' : 'text-neon-emerald'" class="font-mono">
                    {{ allocatedStandingTickets() | number }} / {{ selectedVenue()?.standingCapacity | number }} vé
                  </strong>
                </div>
                @if (isStandingOverCeiling()) {
                  <p class="text-neon-rose text-[11px] font-bold mt-1">
                    🚨 CẢNH BÁO: Số lượng vé đứng phát hành vượt quá hạn mức tối đa cho phép của địa điểm ({{ selectedVenue()?.standingCapacity }} vé)!
                  </p>
                }
              </div>
            }

            <button
              type="submit"
              [disabled]="eventForm.invalid || submitting() || !selectedVenue() || isStandingOverCeiling()"
              class="btn-primary-glow w-full py-4 px-6 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 mt-4">
              <span>🚀</span>
              <span>{{ submitting() ? 'Đang khởi tạo show diễn...' : 'Xác Nhận & Xuất Bản Show Diễn' }}</span>
            </button>
          </div>
        </div>

        <!-- Right: 2D Seat Map Preview & Revenue Forecast (5 cols) -->
        <div class="lg:col-span-5 space-y-6">
          <div class="sticky top-20 space-y-6">
            <!-- 2D SVG Map Preview Card -->
            @if (eventForm.get('ticketingMode')?.value === 2) {
              <!-- Mode 2: Standing Only Preview Banner -->
              <div class="glass-card border border-neon-cyan/30 rounded-3xl p-8 space-y-4 shadow-2xl text-center backdrop-blur-2xl">
                <span class="text-5xl block animate-bounce">🎸</span>
                <h3 class="text-base font-black text-white uppercase tracking-wider">Chế Độ Vé Đứng Tự Do (General Admission)</h3>
                <p class="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Khán giả sẽ chọn số lượng vé (+/-) và quét mã QR tại cổng. Hệ thống không vẽ sơ đồ ghế để giữ tốc độ booking nhanh tối đa.
                </p>
                <div class="p-4 bg-obsidian-surface rounded-2xl border border-white/10 inline-block text-left text-xs space-y-1.5 w-full">
                  <p class="text-neon-cyan font-bold uppercase tracking-wider text-[10px]">Quy chuẩn kiểm soát vé đứng:</p>
                  <p class="text-slate-300 text-[11px]">• Giới hạn theo hạn mức sức chứa của địa điểm</p>
                  <p class="text-slate-300 text-[11px]">• Tự động khóa kho khi bán đủ số lượng (Zero Overselling)</p>
                  <p class="text-slate-300 text-[11px]">• Xuất vé điện tử có mã QR ký số HMAC-SHA256</p>
                </div>
              </div>
            } @else {
              <!-- 2D SVG Map Preview Card for Seated and Hybrid -->
              <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl backdrop-blur-2xl">
                <div class="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 class="text-xs font-black text-white uppercase tracking-wider">
                      {{ eventForm.get('ticketingMode')?.value === 3 ? 'Trực quan hóa Khán đài (Hybrid)' : 'Trực quan hóa Sơ đồ ghế 2D' }}
                    </h3>
                    <p class="text-[10px] text-slate-400">Render trực tiếp từ Master Layout của địa điểm</p>
                  </div>
                  <span class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-neon-violet/20 text-neon-violet border border-neon-violet/30">
                    {{ previewSeats().length }} Ghế
                  </span>
                </div>

                <!-- Stage Indicator -->
                <div class="w-full py-2 rounded-xl bg-gradient-to-r from-obsidian-surface via-neon-violet/20 to-obsidian-surface border border-neon-violet/40 text-center shadow-[0_0_15px_rgba(139,92,246,0.2)]">
                  <span class="text-[10px] font-black tracking-widest text-white uppercase drop-shadow">🎭 SÂN KHẤU CHÍNH (STAGE)</span>
                </div>

                <!-- SVG Canvas Container -->
                <div class="overflow-x-auto bg-obsidian-base p-4 rounded-2xl border border-white/10 flex justify-center custom-scrollbar">
                  <svg [attr.width]="svgWidth()" [attr.height]="svgHeight()" class="select-none filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                    @for (s of previewSeats(); track s.id) {
                      <g [attr.transform]="'translate(' + s.cx + ',' + s.cy + ')'">
                        <circle cx="10" cy="10" r="8" [attr.fill]="s.color" opacity="0.95" stroke="#ffffff" stroke-width="0.5" />
                        <text x="10" y="13" text-anchor="middle" font-size="7" font-weight="bold" fill="#ffffff">
                          {{ s.number }}
                        </text>
                      </g>
                    }
                  </svg>
                </div>

                <!-- Legend -->
                <div class="flex flex-wrap items-center justify-center gap-3 pt-2 text-[10px]">
                  @for (z of zones(); track z.name) {
                    <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-obsidian-surface/60 border border-white/10">
                      <span class="w-2.5 h-2.5 rounded-full" [style.backgroundColor]="z.colorHex"></span>
                      <span class="text-slate-300 font-semibold">{{ z.name }}: {{ z.price | number }} ₫</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Revenue Forecast Summary Card -->
            <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-3 shadow-2xl backdrop-blur-2xl">
              <h3 class="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <span class="text-neon-emerald">📊</span>
                Dự Toán Doanh Thu Khi Cháy Vé (Sold-Out)
              </h3>
              <div class="space-y-2 pt-2 border-t border-white/10 text-xs">
                @for (z of zones(); track z.name) {
                  <div class="flex justify-between text-slate-400">
                    <span>{{ z.name }} ({{ z.totalSeats }} vé):</span>
                    <span class="font-bold text-white font-mono">{{ (z.totalSeats * z.price) | number }} ₫</span>
                  </div>
                }
                <div class="flex justify-between items-baseline text-sm pt-3 border-t border-white/10 font-bold">
                  <span class="text-white text-xs uppercase tracking-wider">Tổng Doanh Thu Tối Đa:</span>
                  <span class="text-xl font-black text-neon-emerald font-mono tracking-tight drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">
                    {{ potentialRevenue() | number }} ₫
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  `
})
export class AdminCreateEventComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly loadingVenues = signal(false);
  readonly venues = signal<VenueOption[]>([]);
  readonly selectedVenue = signal<VenueOption | null>(null);
  readonly venueSeats = signal<Array<{ id: string; row: string; number: string; zone: string }>>([]);

  readonly zones = signal<ZoneConfig[]>([]);

  private readonly now = new Date();
  private readonly showDate = new Date(this.now.getTime() + 15 * 24 * 3600 * 1000);
  private readonly showEndDate = new Date(this.showDate.getTime() + 4 * 3600 * 1000);
  private readonly salesEndDate = new Date(this.showDate.getTime() - 24 * 3600 * 1000);

  readonly eventForm = this.fb.group({
    venueId: ['', [Validators.required]],
    ticketingMode: [1, [Validators.required]],
    title: ['Live Concert Hà Nội - Những Bản Tình Ca Mùa Thu 2026', [Validators.required]],
    bannerUrl: ['https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200'],
    description: ['Đại nhạc hội bùng nổ quy tụ dàn nghệ sĩ hàng đầu Việt Nam. Hệ thống âm thanh ánh sáng chuẩn quốc tế.'],
    startTime: [this.formatDateForInput(this.showDate), [Validators.required]],
    endTime: [this.formatDateForInput(this.showEndDate), [Validators.required]],
    salesStartTime: [this.formatDateForInput(this.now), [Validators.required]],
    salesEndTime: [this.formatDateForInput(this.salesEndDate), [Validators.required]],
    initialStatus: [2, [Validators.required]]
  });

  readonly allocatedStandingTickets = computed(() => {
    const mode = this.eventForm.get('ticketingMode')?.value;
    if (mode === 2) {
      return this.zones().reduce((sum, z) => sum + z.totalSeats, 0);
    }
    return 0;
  });

  readonly isStandingOverCeiling = computed(() => {
    const v = this.selectedVenue();
    if (!v || !v.standingCapacity || v.standingCapacity <= 0) return false;
    const mode = this.eventForm.get('ticketingMode')?.value;
    if (mode === 2) {
      return this.allocatedStandingTickets() > v.standingCapacity;
    }
    return false;
  });

  isModeSupported(mode: number): boolean {
    const v = this.selectedVenue();
    if (!v || !v.venueType) return true;
    if (v.venueType === 1) return mode === 1;
    if (v.venueType === 2) return mode === 2;
    return true;
  }

  readonly potentialRevenue = computed(() => {
    return this.zones().reduce((sum, z) => sum + (z.totalSeats * z.price), 0);
  });

  readonly svgWidth = computed(() => {
    let maxCol = 10;
    const vSeats = this.venueSeats();
    if (vSeats.length > 0) {
      for (const s of vSeats) {
        const col = parseInt(s.number, 10);
        if (!isNaN(col) && col > maxCol) maxCol = col;
      }
    }
    return Math.max(maxCol * 24 + 40, 340);
  });

  readonly svgHeight = computed(() => {
    let maxRow = 6;
    const vSeats = this.venueSeats();
    if (vSeats.length > 0) {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (const s of vSeats) {
        const r = alphabet.indexOf(s.row) + 1;
        if (r > maxRow) maxRow = r;
      }
    }
    return Math.max(maxRow * 24 + 40, 200);
  });

  readonly previewSeats = computed<PreviewSeat[]>(() => {
    const seats: PreviewSeat[] = [];
    const vSeats = this.venueSeats();
    const gap = 24;

    if (vSeats.length > 0) {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const colorByZone: Record<string, string> = {
        'VIP Zone': '#a855f7',
        'Standard Zone': '#06b6d4'
      };

      for (const s of vSeats) {
        if (s.zone === 'Space') continue;

        const rowIndex = alphabet.indexOf(s.row);
        const colNum = parseInt(s.number, 10) || 1;
        const color = colorByZone[s.zone] || '#8b5cf6';

        seats.push({
          id: s.id,
          row: s.row,
          number: s.number,
          tierName: s.zone,
          color,
          cx: 14 + (colNum - 1) * gap,
          cy: 16 + (rowIndex >= 0 ? rowIndex : 0) * gap
        });
      }
      return seats;
    }

    const zList = this.zones();
    if (zList.length === 0) return seats;

    let rowIndex = 0;
    for (const zone of zList) {
      for (const rowLetter of zone.rows) {
        for (let c = 1; c <= 10; c++) {
          const numStr = c.toString().padStart(2, '0');
          seats.push({
            id: `${rowLetter}${numStr}`,
            row: rowLetter,
            number: numStr,
            tierName: zone.name,
            color: zone.colorHex,
            cx: 14 + (c - 1) * gap,
            cy: 16 + rowIndex * gap
          });
        }
        rowIndex++;
      }
    }
    return seats;
  });

  ngOnInit(): void {
    this.loadVenues();
  }

  loadVenues(): void {
    this.loadingVenues.set(true);
    this.api.get<VenueOption[]>('venues', { status: 3 }).subscribe({
      next: res => {
        this.loadingVenues.set(false);
        if (res.success && res.data && res.data.length > 0) {
          this.venues.set(res.data);
          this.eventForm.patchValue({ venueId: res.data[0].id });
          this.setupSelectedVenue(res.data[0]);
        }
      },
      error: () => {
        this.loadingVenues.set(false);
      }
    });
  }

  onVenueSelectChange(): void {
    const venueId = this.eventForm.get('venueId')?.value;
    const v = this.venues().find(x => x.id === venueId);
    if (v) {
      this.setupSelectedVenue(v);
    } else {
      this.selectedVenue.set(null);
      this.zones.set([]);
    }
  }

  private setupSelectedVenue(v: VenueOption): void {
    this.selectedVenue.set(v);

    if (v.venueType === 1) {
      this.eventForm.patchValue({ ticketingMode: 1 });
    } else if (v.venueType === 2) {
      this.eventForm.patchValue({ ticketingMode: 2 });
    }
    if (v.masterLayoutJson) {
      try {
        const layout = JSON.parse(v.masterLayoutJson);
        if (layout.seats && layout.seats.length > 0) {
          this.venueSeats.set(layout.seats);

          const vipSeats = layout.seats.filter((s: { zone: string }) => s.zone === 'VIP Zone').length;
          const stdSeats = layout.seats.filter((s: { zone: string }) => s.zone === 'Standard Zone').length;

          const parsedZones: ZoneConfig[] = [
            { name: 'VIP Zone', rows: ['A', 'B'], colorHex: '#a855f7', price: 1500000, totalSeats: vipSeats },
            { name: 'Standard Zone', rows: ['C', 'D'], colorHex: '#06b6d4', price: 800000, totalSeats: stdSeats }
          ].filter(z => z.totalSeats > 0);

          this.zones.set(parsedZones);
          return;
        }

        if (layout.zones && layout.zones.length > 0) {
          this.venueSeats.set([]);
          const seatsPerRow = layout.seatsPerRow || 10;
          const parsedZones: ZoneConfig[] = layout.zones.map((z: { name: string; rows: string[]; colorHex?: string }, i: number) => ({
            name: z.name,
            rows: z.rows || [],
            colorHex: z.colorHex || (i === 0 ? '#a855f7' : '#06b6d4'),
            price: i === 0 ? 1500000 : 800000,
            totalSeats: (z.rows?.length || 0) * seatsPerRow
          }));
          this.zones.set(parsedZones);
          return;
        }
      } catch {
        // fallback
      }
    }

    this.venueSeats.set([]);
    this.zones.set([
      { name: 'VIP Zone', rows: ['A', 'B'], colorHex: '#a855f7', price: 1500000, totalSeats: 20 },
      { name: 'Standard Zone', rows: ['C', 'D'], colorHex: '#06b6d4', price: 800000, totalSeats: 40 }
    ]);
  }

  onPriceChange(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const newPrice = Number(input.value) || 0;
    const current = [...this.zones()];
    if (current[index]) {
      current[index] = { ...current[index], price: newPrice };
      this.zones.set(current);
    }
  }

  private formatDateForInput(d: Date): string {
    const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
    return localIso.slice(0, 16);
  }

  onSubmit(): void {
    if (this.eventForm.invalid || !this.selectedVenue()) {
      alert('Vui lòng chọn địa điểm tổ chức và điền đầy đủ thông tin bắt buộc.');
      return;
    }

    this.submitting.set(true);
    const fv = this.eventForm.getRawValue();
    const v = this.selectedVenue()!;

    const ticketTiers = this.zones().map(z => ({
      name: z.name,
      price: z.price,
      totalQuantity: z.totalSeats,
      colorHex: z.colorHex
    }));

    const mode = Number(fv.ticketingMode) || 1;
    const isSeated = mode !== 2;

    const payload = {
      venueId: v.id,
      venueName: v.name,
      venueAddress: `${v.address}, ${v.city}`,
      isSeated,
      ticketingMode: mode,
      initialStatus: Number(fv.initialStatus) || 2,
      title: fv.title,
      description: fv.description,
      bannerUrl: fv.bannerUrl,
      startTime: new Date(fv.startTime!).toISOString(),
      endTime: new Date(fv.endTime!).toISOString(),
      salesStartTime: new Date(fv.salesStartTime!).toISOString(),
      salesEndTime: new Date(fv.salesEndTime!).toISOString(),
      ticketTiers: ticketTiers,
      generateRowsCount: isSeated ? 6 : null,
      generateSeatsPerRow: isSeated ? 10 : null
    };

    this.api.post('events', payload).subscribe({
      next: res => {
        this.submitting.set(false);
        if (res.success) {
          alert('Khởi tạo show diễn liên kết địa điểm thành công!');
          this.router.navigate(['/admin/events']);
        }
      },
      error: err => {
        this.submitting.set(false);
        alert(err.message || 'Lỗi khi tạo sự kiện.');
      }
    });
  }
}
