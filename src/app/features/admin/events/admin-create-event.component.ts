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
    <div class="max-w-6xl mx-auto space-y-8 pb-16">
      <!-- Breadcrumb & Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div class="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <a routerLink="/admin/events" class="hover:text-purple-400 transition">Quản lý Show diễn</a>
            <span>/</span>
            <span class="text-slate-200">Tạo Show diễn mới</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-white">Xuất bản Show & Cấu hình Giá Vé</h1>
          <p class="text-xs text-slate-400">Chọn địa điểm tổ chức để tự động nạp sơ đồ ghế Master và định giá từng phân khu</p>
        </div>

        <a routerLink="/admin/events" class="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition">
          ← Danh sách Show
        </a>
      </div>

      <!-- Main Form Grid -->
      <form [formGroup]="eventForm" (ngSubmit)="onSubmit()" class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Left: Form Inputs (7 cols) -->
        <div class="lg:col-span-7 space-y-6">

          <!-- Step 1: Venue Selection (Bắt buộc) -->
          <div class="p-6 bg-slate-900 border border-purple-500/30 rounded-3xl space-y-4 shadow-xl">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-bold text-white flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-purple-600/30 text-purple-400 text-xs flex items-center justify-center font-extrabold">1</span>
                <span>Chọn Địa Điểm Tổ Chức (Venue) *</span>
              </h2>
              @if (venues().length === 0 && !loadingVenues()) {
                <span class="text-[11px] text-amber-400">Chưa có địa điểm nào trên sàn</span>
              }
            </div>

            <div class="space-y-4 text-xs">
              <div>
                <label class="block text-slate-300 font-semibold mb-1">Cơ sở / Hội trường mặt bằng *</label>
                <select formControlName="venueId" (change)="onVenueSelectChange()"
                  class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-purple-500 transition">
                  <option value="">-- Bấm để chọn địa điểm tổ chức có sẵn --</option>
                  @for (v of venues(); track v.id) {
                    <option [value]="v.id">
                      {{ v.name }} ({{ v.city }} - Sức chứa: {{ v.totalCapacity }} chỗ)
                    </option>
                  }
                </select>
                @if (eventForm.get('venueId')?.invalid && eventForm.get('venueId')?.touched) {
                  <p class="text-rose-400 text-[11px] mt-1">Vui lòng chọn một địa điểm tổ chức show.</p>
                }
              </div>

              <!-- Selected Venue Meta Info -->
              @if (selectedVenue()) {
                <div class="p-4 bg-purple-950/20 border border-purple-500/30 rounded-2xl space-y-2 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-purple-300 text-sm">{{ selectedVenue()?.name }}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      ĐÃ LIÊN KẾT
                    </span>
                  </div>
                  <p class="text-slate-300">📍 {{ selectedVenue()?.address }}, {{ selectedVenue()?.city }}</p>
                  <div class="flex flex-wrap gap-2 pt-1 text-[11px]">
                    <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-purple-300">
                      Ghế ngồi thiết kế: <strong>{{ selectedVenue()?.seatedCapacity || selectedVenue()?.totalCapacity }}</strong> chỗ
                    </span>
                    @if ((selectedVenue()?.standingCapacity || 0) > 0) {
                      <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-sky-300">
                        Hạn mức vé đứng (PCCC): <strong>{{ selectedVenue()?.standingCapacity }}</strong> người
                      </span>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Step 2: Ticketing Mode Selector -->
          <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-xl">
            <h2 class="text-base font-bold text-white flex items-center gap-2">
              <span class="w-6 h-6 rounded-full bg-purple-600/30 text-purple-400 text-xs flex items-center justify-center font-extrabold">2</span>
              <span>Chọn Mô Hình Bán Vé của Show *</span>
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label class="p-4 bg-slate-950 border rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-3"
                [ngClass]="{
                  'border-purple-500 bg-purple-950/20 ring-1 ring-purple-500': eventForm.get('ticketingMode')?.value === 1,
                  'border-slate-800 hover:border-slate-700': eventForm.get('ticketingMode')?.value !== 1 && isModeSupported(1),
                  'opacity-40 pointer-events-none bg-slate-950/40': !isModeSupported(1)
                }">
                <div class="flex items-start justify-between">
                  <span class="text-2xl">🎭</span>
                  <input type="radio" formControlName="ticketingMode" [value]="1" [disabled]="!isModeSupported(1)" class="accent-purple-600" />
                </div>
                <div>
                  <p class="font-extrabold text-white text-xs">Thuần Ghế Ngồi (Seated)</p>
                  <p class="text-[10px] text-slate-400 mt-1">Dành cho Nhà hát, Kịch. 100% khách chọn ghế trên sơ đồ 2D.</p>
                  @if (!isModeSupported(1)) {
                    <span class="inline-block mt-1 text-[9px] font-bold text-amber-400">🔒 Địa điểm không có ghế</span>
                  }
                </div>
              </label>

              <label class="p-4 bg-slate-950 border rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-3"
                [ngClass]="{
                  'border-sky-500 bg-sky-950/20 ring-1 ring-sky-500': eventForm.get('ticketingMode')?.value === 2,
                  'border-slate-800 hover:border-slate-700': eventForm.get('ticketingMode')?.value !== 2 && isModeSupported(2),
                  'opacity-40 pointer-events-none bg-slate-950/40': !isModeSupported(2)
                }">
                <div class="flex items-start justify-between">
                  <span class="text-2xl">🎸</span>
                  <input type="radio" formControlName="ticketingMode" [value]="2" [disabled]="!isModeSupported(2)" class="accent-sky-600" />
                </div>
                <div>
                  <p class="font-extrabold text-white text-xs">Thuần Vé Đứng (Standing/GA)</p>
                  <p class="text-[10px] text-slate-400 mt-1">Dành cho Lễ hội EDM, Rock show. Mua vé số lượng (+/-), không vẽ ghế.</p>
                  @if (!isModeSupported(2)) {
                    <span class="inline-block mt-1 text-[9px] font-bold text-amber-400">🔒 Địa điểm không có sân đứng</span>
                  }
                </div>
              </label>

              <label class="p-4 bg-slate-950 border rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-3"
                [ngClass]="{
                  'border-emerald-500 bg-emerald-950/20 ring-1 ring-emerald-500': eventForm.get('ticketingMode')?.value === 3,
                  'border-slate-800 hover:border-slate-700': eventForm.get('ticketingMode')?.value !== 3 && isModeSupported(3),
                  'opacity-40 pointer-events-none bg-slate-950/40': !isModeSupported(3)
                }">
                <div class="flex items-start justify-between">
                  <span class="text-2xl">🏟️</span>
                  <input type="radio" formControlName="ticketingMode" [value]="3" [disabled]="!isModeSupported(3)" class="accent-emerald-600" />
                </div>
                <div>
                  <p class="font-extrabold text-white text-xs">Hỗn Hợp SVĐ (Hybrid)</p>
                  <p class="text-[10px] text-slate-400 mt-1">Concert SVĐ: Sân cỏ vé đứng (Fanzone) + Khán đài vé ngồi.</p>
                  @if (!isModeSupported(3)) {
                    <span class="inline-block mt-1 text-[9px] font-bold text-amber-400">🔒 Không phải SVĐ hỗn hợp</span>
                  }
                </div>
              </label>
            </div>
          </div>

          <!-- Step 3: Show Details -->
          <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-xl">
            <h2 class="text-base font-bold text-white flex items-center gap-2">
              <span class="w-6 h-6 rounded-full bg-purple-600/30 text-purple-400 text-xs flex items-center justify-center font-extrabold">3</span>
              <span>Thông tin Show Diễn</span>
            </h2>

            <div class="space-y-4 text-xs">
              <div>
                <label class="block text-slate-300 font-semibold mb-1">Tên sự kiện / Show diễn *</label>
                <input type="text" formControlName="title" placeholder="VD: Live Concert Anh Trai Say Hi 2026"
                  class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-purple-500" />
              </div>

              <div>
                <label class="block text-slate-300 font-semibold mb-1">Ảnh Banner quảng bá (URL)</label>
                <input type="text" formControlName="bannerUrl" placeholder="https://..."
                  class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-purple-500" />
              </div>

              <div>
                <label class="block text-slate-300 font-semibold mb-1">Mô tả chi tiết nội dung sự kiện</label>
                <textarea formControlName="description" rows="3" placeholder="Thông tin nghệ sĩ, kịch bản chương trình..."
                  class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 resize-none"></textarea>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Bắt đầu biểu diễn *</label>
                  <input type="datetime-local" formControlName="startTime"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Kết thúc biểu diễn *</label>
                  <input type="datetime-local" formControlName="endTime"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-purple-500" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Thời gian mở bán vé *</label>
                  <input type="datetime-local" formControlName="salesStartTime"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Đóng cổng bán vé *</label>
                  <input type="datetime-local" formControlName="salesEndTime"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-purple-500" />
                </div>
              </div>
            </div>
          </div>

          <!-- Step 3: Zone Pricing (Tự động nạp theo phân khu Master Layout) -->
          <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-xl">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-bold text-white flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-purple-600/30 text-purple-400 text-xs flex items-center justify-center font-extrabold">3</span>
                <span>Định Giá Vé Từng Phân Khu (Zone Pricing)</span>
              </h2>
              <span class="text-xs text-purple-400 font-semibold">{{ zones().length }} phân khu</span>
            </div>

            <div class="space-y-3">
              @for (zone of zones(); track zone.name; let idx = $index) {
                <div class="p-4 bg-slate-950 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  [style.borderColor]="zone.colorHex + '40'">
                  <div class="flex items-center gap-3">
                    <span class="w-4 h-4 rounded-full shrink-0" [style.backgroundColor]="zone.colorHex"></span>
                    <div>
                      <p class="font-extrabold text-white text-xs">{{ zone.name }}</p>
                      <p class="text-[10px] text-slate-400">
                        Hàng: <strong>{{ zone.rows.join(', ') }}</strong> ({{ zone.totalSeats }} ghế)
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2">
                    <label class="text-[11px] text-slate-400 font-semibold shrink-0">Giá bán (VNĐ):</label>
                    <input type="number" [value]="zone.price" (input)="onPriceChange(idx, $event)"
                      min="1000" step="50000"
                      class="w-36 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-extrabold text-right focus:outline-none focus:border-purple-500" />
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Step 4: Initial Status & Submit -->
          <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-xl">
            <h2 class="text-base font-bold text-white flex items-center gap-2">
              <span class="w-6 h-6 rounded-full bg-purple-600/30 text-purple-400 text-xs flex items-center justify-center font-extrabold">4</span>
              <span>Trạng thái Xuất bản</span>
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label class="p-3.5 bg-slate-950 border rounded-2xl cursor-pointer flex items-center gap-3"
                [ngClass]="eventForm.get('initialStatus')?.value === 2 ? 'border-emerald-500 bg-emerald-950/20' : 'border-slate-800'">
                <input type="radio" formControlName="initialStatus" [value]="2" class="accent-emerald-500" />
                <div>
                  <p class="font-bold text-white">Xuất bản mở bán ngay</p>
                  <p class="text-[10px] text-slate-500">Show lên trang chủ để khách đặt vé</p>
                </div>
              </label>

              <label class="p-3.5 bg-slate-950 border rounded-2xl cursor-pointer flex items-center gap-3"
                [ngClass]="eventForm.get('initialStatus')?.value === 5 ? 'border-amber-500 bg-amber-950/20' : 'border-slate-800'">
                <input type="radio" formControlName="initialStatus" [value]="5" class="accent-amber-500" />
                <div>
                  <p class="font-bold text-white">Gửi chờ phê duyệt</p>
                  <p class="text-[10px] text-slate-500">Chờ Admin kiểm tra nội dung</p>
                </div>
              </label>
            </div>
            <!-- Standing Quota Meter if in Standing Mode -->
            @if (eventForm.get('ticketingMode')?.value === 2 && (selectedVenue()?.standingCapacity || 0) > 0) {
              <div class="p-4 rounded-2xl border transition mt-3"
                [ngClass]="isStandingOverCeiling() ? 'bg-rose-950/30 border-rose-500/50' : 'bg-slate-950 border-slate-800'">
                <div class="flex items-center justify-between text-xs mb-1.5">
                  <span class="text-slate-300 font-bold">Kiểm soát Hạn mức Vé Đứng (PCCC):</span>
                  <strong [ngClass]="isStandingOverCeiling() ? 'text-rose-400' : 'text-emerald-400'">
                    {{ allocatedStandingTickets() | number }} / {{ selectedVenue()?.standingCapacity | number }} vé
                  </strong>
                </div>
                @if (isStandingOverCeiling()) {
                  <p class="text-rose-400 text-[11px] font-bold">
                    🚨 CẢNH BÁO: Số lượng vé đứng phát hành vượt quá hạn mức tối đa cho phép của địa điểm ({{ selectedVenue()?.standingCapacity }} vé)!
                  </p>
                }
              </div>
            }

            <button type="submit" [disabled]="eventForm.invalid || submitting() || !selectedVenue() || isStandingOverCeiling()"
              class="w-full py-4 px-6 rounded-2xl font-extrabold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white transition shadow-lg shadow-purple-600/30 text-sm flex items-center justify-center gap-2 mt-4">
              <span>{{ submitting() ? 'Đang khởi tạo show diễn...' : '🚀 Xác nhận & Xuất bản Show Diễn' }}</span>
            </button>
          </div>
        </div>

        <!-- Right: 2D Seat Map Preview & Revenue Forecast (5 cols) -->
        <div class="lg:col-span-5 space-y-6">
          <div class="sticky top-20 space-y-6">
            <!-- 2D SVG Map Preview Card -->
            @if (eventForm.get('ticketingMode')?.value === 2) {
              <!-- Mode 2: Standing Only Preview Banner -->
              <div class="p-8 bg-slate-900 border border-sky-500/30 rounded-3xl space-y-4 shadow-xl text-center">
                <span class="text-5xl block animate-bounce">🎸</span>
                <h3 class="text-base font-extrabold text-white">Chế Độ Vé Đứng Tự Do (General Admission)</h3>
                <p class="text-xs text-slate-400 max-w-sm mx-auto">
                  Khán giả sẽ mua vé nhanh theo số lượng (+) hoặc (-) và xếp hàng qua cổng soát vé.
                  Hệ thống không hiển thị sơ đồ ghế để loại bỏ hoàn toàn tình trạng rối mắt và đảm bảo tốc độ đặt vé cực nhanh.
                </p>
                <div class="p-4 bg-slate-950 rounded-2xl border border-slate-800 inline-block text-left text-xs space-y-1">
                  <p class="text-slate-300 font-semibold">Quy chuẩn kiểm soát vé đứng:</p>
                  <p class="text-slate-400 text-[11px]">• Giới hạn theo hạn mức sức chứa của khu vực</p>
                  <p class="text-slate-400 text-[11px]">• Tự động khóa kho khi bán đủ số lượng (Zero Overselling)</p>
                  <p class="text-slate-400 text-[11px]">• Xuất vé điện tử có mã QR ký số HMAC-SHA256</p>
                </div>
              </div>
            } @else {
              <!-- 2D SVG Map Preview Card for Seated and Hybrid -->
              <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-xl">
                <div class="flex items-center justify-between">
                  <div>
                    <h3 class="text-sm font-extrabold text-white">
                      {{ eventForm.get('ticketingMode')?.value === 3 ? 'Trực quan hóa Khán đài (Hybrid)' : 'Trực quan hóa Sơ đồ ghế 2D' }}
                    </h3>
                    <p class="text-[11px] text-slate-400">Render trực tiếp từ Master Layout của địa điểm</p>
                  </div>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-purple-300">
                    {{ previewSeats().length }} Ghế
                  </span>
                </div>

                <!-- Stage Indicator -->
                <div class="w-full py-1.5 rounded-lg bg-gradient-to-r from-slate-800 via-purple-900/40 to-slate-800 border border-slate-700/60 text-center">
                  <span class="text-[10px] font-extrabold tracking-widest text-slate-300 uppercase">SÂN KHẤU CHÍNH (STAGE)</span>
                </div>

                <!-- SVG Canvas Container -->
                <div class="overflow-x-auto bg-slate-950 p-4 rounded-2xl border border-slate-800/80 flex justify-center">
                  <svg [attr.width]="svgWidth()" [attr.height]="svgHeight()" class="select-none">
                    @for (s of previewSeats(); track s.id) {
                      <g [attr.transform]="'translate(' + s.cx + ',' + s.cy + ')'">
                        <circle cx="10" cy="10" r="8" [attr.fill]="s.color" opacity="0.9" />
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
                    <div class="flex items-center gap-1.5">
                      <span class="w-2.5 h-2.5 rounded-full" [style.backgroundColor]="z.colorHex"></span>
                      <span class="text-slate-300 font-semibold">{{ z.name }}: {{ z.price | number }}đ</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Revenue Forecast Summary Card -->
            <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-3 shadow-xl">
              <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Dự toán Doanh Thu Khi Cháy Vé</h3>
              <div class="space-y-2 pt-2 border-t border-slate-800 text-xs">
                @for (z of zones(); track z.name) {
                  <div class="flex justify-between text-slate-400">
                    <span>{{ z.name }} ({{ z.totalSeats }} vé):</span>
                    <span class="font-bold text-white">{{ (z.totalSeats * z.price) | number }} đ</span>
                  </div>
                }
                <div class="flex justify-between items-center text-sm pt-2 border-t border-slate-800/80 font-bold">
                  <span class="text-white">Tổng doanh thu tối đa:</span>
                  <span class="text-lg font-extrabold text-emerald-400">{{ potentialRevenue() | number }} VNĐ</span>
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

  // Dynamic zones loaded from selected venue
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
        'Standard Zone': '#3b82f6'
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
          // Auto-select first venue by default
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
            { name: 'Standard Zone', rows: ['C', 'D'], colorHex: '#3b82f6', price: 800000, totalSeats: stdSeats }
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
            colorHex: z.colorHex || (i === 0 ? '#a855f7' : '#3b82f6'),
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
      { name: 'Standard Zone', rows: ['C', 'D'], colorHex: '#3b82f6', price: 800000, totalSeats: 40 }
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

    // Generate ticket tiers from dynamic zones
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
