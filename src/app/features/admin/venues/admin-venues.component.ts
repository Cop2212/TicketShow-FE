import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

export interface AdminVenueItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address: string;
  city: string;
  imageUrl?: string;
  totalCapacity: number;
  status: number; // 1: Draft, 2: PendingApproval, 3: Approved, 4: Suspended
  ownerId: string;
  ownerName: string;
  venueType?: number;
  seatedCapacity?: number;
  standingCapacity?: number;
  masterLayoutJson?: string;
}

export interface PainterSeatItem {
  id: string;
  row: string;
  number: string;
  zone: 'VIP Zone' | 'Standard Zone' | 'Space';
}

export interface ParsedMasterLayout {
  rows: string[];
  seatsPerRow: number;
  zones?: Array<{ name: string; rows?: string[]; colorHex?: string }>;
  seats?: Array<{ id: string; row: string; number: string; zone: string }>;
}

@Component({
  selector: 'app-admin-venues',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30">
              🏛️ QUẢN LÝ MẶT BẰNG & ĐỊA ĐIỂM
            </span>
            <span class="text-xs text-slate-400">• {{ venues().length }} địa điểm trên sàn</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-white">Địa điểm Tổ chức Sự kiện</h1>
          <p class="text-xs text-slate-400">Kiểm duyệt cơ sở và thiết kế sơ đồ ghế trực quan với Interactive Seat Painter</p>
        </div>

        <div class="flex items-center gap-3">
          <button (click)="loadVenues()" [disabled]="loading()"
            class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition flex items-center gap-2">
            <span>🔄</span>
            <span>{{ loading() ? 'Đang tải...' : 'Làm mới' }}</span>
          </button>
          <button (click)="openCreateModal()"
            class="px-4 py-2 rounded-xl bg-brand-cyan hover:bg-cyan-400 text-canvas font-bold text-xs font-bold transition shadow-lg shadow-glow-cyan flex items-center gap-2">
            <span>➕</span>
            <span>Thêm Địa Điểm Mới</span>
          </button>
        </div>
      </div>

      <!-- Filters Bar -->
      <div class="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-2 flex-1 min-w-[240px]">
          <span class="text-slate-500 text-sm">🔍</span>
          <input type="text" [(ngModel)]="searchTerm" (ngModelChange)="applyFilter()"
            placeholder="Tìm theo tên địa điểm, địa chỉ, thành phố..."
            class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-cyan" />
        </div>

        <!-- Status Filter Tabs -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button (click)="selectedStatus.set(null); applyFilter()"
            class="px-3 py-1.5 rounded-xl text-xs font-semibold transition"
            [ngClass]="selectedStatus() === null ? 'bg-brand-cyan text-canvas font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'">
            Tất cả
          </button>
          <button (click)="selectedStatus.set(3); applyFilter()"
            class="px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === 3 ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            Đã duyệt (Approved)
          </button>
          <button (click)="selectedStatus.set(2); applyFilter()"
            class="px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === 2 ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'">
            <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            Chờ duyệt (Pending)
          </button>
          <button (click)="selectedStatus.set(4); applyFilter()"
            class="px-3 py-1.5 rounded-xl text-xs font-semibold transition"
            [ngClass]="selectedStatus() === 4 ? 'bg-rose-700 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'">
            Tạm dừng (Suspended)
          </button>
        </div>
      </div>

      <!-- Venues Table -->
      <div class="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th class="py-3.5 px-4">Tên cơ sở</th>
                <th class="py-3.5 px-4">Vị trí & Thành phố</th>
                <th class="py-3.5 px-4">Sức chứa thực tế</th>
                <th class="py-3.5 px-4">Chủ sở hữu mặt bằng</th>
                <th class="py-3.5 px-4">Trạng thái</th>
                <th class="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800 text-slate-300">
              @if (loading()) {
                <tr>
                  <td colspan="6" class="py-12 text-center text-slate-500">
                    <span class="inline-block animate-spin mr-2">🔄</span> Đang nạp danh sách địa điểm...
                  </td>
                </tr>
              } @else if (filteredVenues().length === 0) {
                <tr>
                  <td colspan="6" class="py-12 text-center text-slate-500">
                    Không tìm thấy địa điểm nào phù hợp với bộ lọc.
                  </td>
                </tr>
              } @else {
                @for (v of filteredVenues(); track v.id) {
                  <tr class="hover:bg-slate-800/40 transition">
                    <td class="py-3.5 px-4">
                      <div class="flex items-center gap-3">
                        <img [src]="v.imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=200'"
                             alt="Venue" class="w-12 h-10 object-cover rounded-lg shrink-0 border border-slate-800" />
                        <div>
                          <p class="font-bold text-white text-xs">{{ v.name }}</p>
                          <span class="text-[10px] font-mono text-brand-cyan">/{{ v.slug }}</span>
                        </div>
                      </div>
                    </td>

                    <td class="py-3.5 px-4">
                      <p class="text-white">{{ v.address }}</p>
                      <span class="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400 mt-0.5">
                        📍 {{ v.city }}
                      </span>
                    </td>

                    <td class="py-3.5 px-4 whitespace-nowrap">
                      <span class="text-sm font-extrabold text-brand-cyan">{{ v.totalCapacity | number }}</span>
                      <span class="text-[10px] text-slate-500 ml-1">chỗ ngồi</span>
                    </td>

                    <td class="py-3.5 px-4">
                      <p class="font-semibold text-white">{{ v.ownerName || 'Chủ địa điểm' }}</p>
                      <span class="text-[10px] text-slate-500 font-mono">{{ v.ownerId }}</span>
                    </td>

                    <td class="py-3.5 px-4 whitespace-nowrap">
                      @switch (v.status) {
                        @case (3) {
                          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                            Đã phê duyệt
                          </span>
                        }
                        @case (2) {
                          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                            Chờ phê duyệt
                          </span>
                        }
                        @case (4) {
                          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                            <span>🚫</span> Tạm dừng
                          </span>
                        }
                        @default {
                          <span class="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400">
                            Status {{ v.status }}
                          </span>
                        }
                      }
                    </td>

                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <div class="flex items-center justify-end gap-1.5">
                        <button (click)="openLayoutModal(v)"
                          class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-brand-cyan font-bold text-[11px] border border-slate-700 transition flex items-center gap-1">
                          <span>🗺️</span>
                          <span>Xem Layout</span>
                        </button>

                        @if (v.status !== 3) {
                          <button (click)="approveVenue(v, true)" [disabled]="actionLoading()"
                            class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow">
                            ✅ Duyệt
                          </button>
                        } @else {
                          <button (click)="approveVenue(v, false)" [disabled]="actionLoading()"
                            class="px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-300 font-bold text-[11px] border border-rose-800 transition">
                            🚫 Tạm dừng
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- CREATE VENUE MODAL WITH INTERACTIVE SEAT PAINTER -->
      @if (isCreateModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-4xl w-full shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 class="text-base font-extrabold text-white">Đăng ký Cơ sở & Thiết kế Sơ đồ Ghế Master</h3>
                <p class="text-xs text-brand-cyan">Tô màu phân loại trực tiếp từng ghế: VIP, Thường hoặc Lối đi</p>
              </div>
              <button (click)="isCreateModalOpen.set(false)" class="text-slate-400 hover:text-white text-lg">✕</button>
            </div>

            <form [formGroup]="createVenueForm" (ngSubmit)="saveNewVenue()" class="space-y-4 text-xs">
              <!-- Basic Info -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Tên địa điểm / Hội trường *</label>
                  <input type="text" formControlName="name" placeholder="VD: Nhà Hát Lớn Hà Nội"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-brand-cyan" />
                </div>
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Tỉnh / Thành phố *</label>
                  <input type="text" formControlName="city" placeholder="VD: Hà Nội"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-brand-cyan" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Địa chỉ chi tiết *</label>
                  <input type="text" formControlName="address" placeholder="VD: Số 01 Tràng Tiền, Hoàn Kiếm"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-brand-cyan" />
                </div>
                <div>
                  <label class="block text-slate-300 font-semibold mb-1">Ảnh đại diện (URL)</label>
                  <input type="text" formControlName="imageUrl" placeholder="https://..."
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-brand-cyan" />
                </div>
              </div>

              <!-- Venue Type Selector -->
              <div class="space-y-2">
                <label class="block text-slate-300 font-semibold mb-1">Loại hình Cơ sở Mặt bằng (Venue Type) *</label>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label class="p-3.5 bg-slate-950 border rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-2"
                    [ngClass]="createVenueForm.get('venueType')?.value === 1 ? 'border-brand-cyan bg-cyan-950/20 ring-1 ring-brand-cyan' : 'border-slate-800 hover:border-slate-700'">
                    <div class="flex items-start justify-between">
                      <span class="text-xl">🎭</span>
                      <input type="radio" formControlName="venueType" [value]="1" class="accent-brand-cyan" />
                    </div>
                    <div>
                      <p class="font-extrabold text-white text-[11px]">Thuần Ghế Ngồi</p>
                      <p class="text-[10px] text-slate-400">Nhà hát, Hội trường. 100% ghế.</p>
                    </div>
                  </label>

                  <label class="p-3.5 bg-slate-950 border rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-2"
                    [ngClass]="createVenueForm.get('venueType')?.value === 2 ? 'border-sky-500 bg-sky-950/20 ring-1 ring-sky-500' : 'border-slate-800 hover:border-slate-700'">
                    <div class="flex items-start justify-between">
                      <span class="text-xl">🎸</span>
                      <input type="radio" formControlName="venueType" [value]="2" class="accent-sky-600" />
                    </div>
                    <div>
                      <p class="font-extrabold text-white text-[11px]">Thuần Sân Đứng</p>
                      <p class="text-[10px] text-slate-400">Bãi ngoài trời, EDM. Không có ghế.</p>
                    </div>
                  </label>

                  <label class="p-3.5 bg-slate-950 border rounded-2xl cursor-pointer transition flex flex-col justify-between space-y-2"
                    [ngClass]="createVenueForm.get('venueType')?.value === 3 ? 'border-emerald-500 bg-emerald-950/20 ring-1 ring-emerald-500' : 'border-slate-800 hover:border-slate-700'">
                    <div class="flex items-start justify-between">
                      <span class="text-xl">🏟️</span>
                      <input type="radio" formControlName="venueType" [value]="3" class="accent-emerald-600" />
                    </div>
                    <div>
                      <p class="font-extrabold text-white text-[11px]">Hỗn Hợp Sân Vận Động</p>
                      <p class="text-[10px] text-slate-400">SVĐ: Sân cỏ đứng + Khán đài ngồi.</p>
                    </div>
                  </label>
                </div>
              </div>

              <!-- Standing Capacity Input -->
              @if (createVenueForm.get('venueType')?.value === 2 || createVenueForm.get('venueType')?.value === 3) {
                <div class="p-4 bg-sky-950/20 border border-sky-500/30 rounded-2xl space-y-2">
                  <div class="flex items-center justify-between">
                    <label class="block text-white font-bold text-xs flex items-center gap-1.5">
                      <span>🟢</span>
                      <span>Hạn mức Người đứng Tối đa theo PCCC (Standing Capacity) *</span>
                    </label>
                    <span class="text-[10px] text-sky-400 font-semibold">Giấy phép cơ sở</span>
                  </div>
                  <input type="number" formControlName="standingCapacity" placeholder="VD: 5000" min="1" step="100"
                    class="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-extrabold text-sm focus:outline-none focus:border-sky-500" />
                  <p class="text-[10px] text-slate-400">Ban tổ chức khi tạo show diễn tại đây sẽ không được phát hành số vé đứng vượt quá hạn mức này.</p>
                </div>
              }

              <!-- Interactive Seat Painter Workspace (Chỉ hiện nếu có ghế ngồi: Mode 1 hoặc 3) -->
              @if (createVenueForm.get('venueType')?.value !== 2) {
                <div class="p-5 bg-slate-950 border border-brand-cyan/30 rounded-2xl space-y-4 shadow-inner">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h4 class="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <span>🎨</span>
                      <span>Trình Vẽ Sơ Đồ Ghế (Interactive Seat Painter)</span>
                    </h4>
                    <p class="text-[11px] text-slate-400">Chọn cọ bên dưới rồi nhấp chuột vào ghế trên bảng để phân loại</p>
                  </div>

                  <!-- Grid Dimension Inputs -->
                  <div class="flex items-center gap-2">
                    <div class="flex items-center gap-1">
                      <span class="text-slate-400 text-[11px]">Hàng (A..Z):</span>
                      <input type="number" [(ngModel)]="gridRowsCount" [ngModelOptions]="{standalone: true}" (ngModelChange)="onDimensionChange()" min="1" max="26"
                        class="w-12 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-white font-bold text-center" />
                    </div>
                    <span class="text-slate-600">✕</span>
                    <div class="flex items-center gap-1">
                      <span class="text-slate-400 text-[11px]">Cột:</span>
                      <input type="number" [(ngModel)]="gridColsCount" [ngModelOptions]="{standalone: true}" (ngModelChange)="onDimensionChange()" min="4" max="30"
                        class="w-12 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-white font-bold text-center" />
                    </div>
                  </div>
                </div>

                <!-- Palette & Quick Actions Bar -->
                <div class="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                  <!-- Brush Palette -->
                  <div class="flex items-center gap-2">
                    <span class="text-[11px] text-slate-400 font-semibold mr-1">Cây cọ tô:</span>

                    <button type="button" (click)="currentBrush.set('VIP Zone')"
                      class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5"
                      [ngClass]="currentBrush() === 'VIP Zone' ? 'bg-brand-cyan text-canvas font-bold border-brand-cyan shadow-lg shadow-glow-cyan ring-2 ring-brand-cyan' : 'bg-slate-800 text-brand-cyan border-brand-cyan/40'">
                      <span class="w-2.5 h-2.5 rounded-full bg-brand-cyan"></span>
                      <span>VIP Zone</span>
                    </button>

                    <button type="button" (click)="currentBrush.set('Standard Zone')"
                      class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5"
                      [ngClass]="currentBrush() === 'Standard Zone' ? 'bg-sky-600 text-white border-sky-400 shadow-lg shadow-sky-600/40 ring-2 ring-sky-400' : 'bg-slate-800 text-sky-300 border-sky-500/40'">
                      <span class="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
                      <span>Standard Zone</span>
                    </button>

                    <button type="button" (click)="currentBrush.set('Space')"
                      class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5"
                      [ngClass]="currentBrush() === 'Space' ? 'bg-slate-700 text-white border-slate-400 shadow-lg ring-2 ring-slate-400' : 'bg-slate-800 text-slate-400 border-slate-700'">
                      <span class="w-2.5 h-2.5 rounded-full border border-dashed border-slate-400"></span>
                      <span>Lối đi / Xóa ghế</span>
                    </button>
                  </div>

                  <!-- Real-World Stage Layout Presets -->
                  <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span class="text-slate-500 font-semibold mr-1">Mẫu sân khấu:</span>
                    <button type="button" (click)="applyTheaterPreset()"
                      class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-brand-cyan rounded-lg border border-slate-700 transition"
                      title="Nhà hát / Thính phòng: Lối đi giữa, cụm VIP trung tâm">
                      🏛️ Nhà hát
                    </button>
                    <button type="button" (click)="applyArena3BlockPreset()"
                      class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 rounded-lg border border-slate-700 transition"
                      title="Nhà thi đấu / Arena: 2 lối đi chia 3 khối khán đài (Trái - Giữa VIP - Phải)">
                      🏟️ Arena (3 Khối)
                    </button>
                    <button type="button" (click)="applyCatwalkPreset()"
                      class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg border border-slate-700 transition"
                      title="Sân khấu Catwalk T-Stage nhô dài giữa khán giả">
                      🚶 Sàn Catwalk
                    </button>
                    <button type="button" (click)="applyAcousticClubPreset()"
                      class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded-lg border border-slate-700 transition"
                      title="Phòng trà nhỏ 4x10">
                      🎸 Phòng trà
                    </button>
                    <button type="button" (click)="resetAllToStandard()"
                      class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg border border-slate-700 transition">
                      🔄 Reset
                    </button>
                  </div>
                </div>

                <!-- Stage Indicator -->
                <div class="w-full py-1.5 rounded-lg bg-gradient-to-r from-slate-900 via-cyan-950/60 to-slate-900 border border-slate-800 text-center">
                  <span class="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase">SÂN KHẤU CHÍNH (STAGE)</span>
                </div>

                <!-- Interactive 2D Seat Matrix Grid with Drag-to-Paint -->
                <div class="overflow-x-auto p-4 bg-slate-950 rounded-2xl border border-slate-800/80 flex flex-col items-center space-y-2 select-none cursor-crosshair"
                  (mouseup)="stopDragging()" (mouseleave)="stopDragging()">
                  @for (rowName of activeRowNames(); track rowName) {
                    <div class="flex items-center gap-2">
                      <span class="w-5 text-right font-bold text-slate-500 font-mono text-[11px]">{{ rowName }}</span>
                      <div class="flex items-center gap-1.5">
                        @for (seat of getSeatsByRow(rowName); track seat.id) {
                          <button type="button"
                            (mousedown)="startDragging(seat, $event)"
                            (mouseenter)="onSeatMouseEnter(seat)"
                            (click)="paintSeat(seat)"
                            [title]="seat.id + ' (' + seat.zone + ') - Nhấp hoặc rê chuột để tô liên tục'"
                            class="w-7 h-7 rounded-lg text-[9px] font-extrabold flex items-center justify-center transition-all duration-150 transform hover:scale-110 active:scale-95"
                            [ngClass]="{
                              'bg-brand-cyan hover:bg-cyan-400 text-canvas font-bold shadow-sm shadow-glow-cyan ring-1 ring-brand-cyan/50': seat.zone === 'VIP Zone',
                              'bg-sky-600 hover:bg-sky-500 text-white shadow-sm shadow-sky-600/30 ring-1 ring-sky-400/50': seat.zone === 'Standard Zone',
                              'bg-transparent border border-dashed border-slate-800 hover:border-slate-600 text-transparent hover:text-slate-600': seat.zone === 'Space'
                            }">
                            {{ seat.zone === 'Space' ? '·' : seat.number }}
                          </button>
                        }
                      </div>
                      <span class="w-5 text-left font-bold text-slate-500 font-mono text-[11px]">{{ rowName }}</span>
                    </div>
                  }
                </div>
                <!-- Live Capacity Breakdown -->
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs pt-1">
                  <div class="p-2 bg-slate-900 border border-slate-800 rounded-xl">
                    <span class="text-slate-500 text-[10px] block">Ghế VIP</span>
                    <strong class="text-brand-cyan">{{ vipSeatsCount() }} chỗ</strong>
                  </div>
                  <div class="p-2 bg-slate-900 border border-slate-800 rounded-xl">
                    <span class="text-slate-500 text-[10px] block">Ghế Thường</span>
                    <strong class="text-sky-400">{{ stdSeatsCount() }} chỗ</strong>
                  </div>
                  <div class="p-2 bg-slate-900 border border-slate-800 rounded-xl">
                    <span class="text-slate-500 text-[10px] block">Lối đi / Ẩn</span>
                    <strong class="text-slate-400">{{ spaceSeatsCount() }} ô</strong>
                  </div>
                  <div class="p-2 bg-cyan-950/30 border border-brand-cyan/40 rounded-xl">
                    <span class="text-brand-cyan text-[10px] block font-semibold">Sức Chứa Thực</span>
                    <strong class="text-emerald-400 text-sm font-extrabold">{{ sellableCapacity() }} ghế</strong>
                  </div>
                </div>
                </div>
              }

              <!-- Total Capacity Display Banner -->
              <div class="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between">
                <div>
                  <span class="text-slate-400 text-xs block">Tổng sức chứa thiết kế của Địa điểm:</span>
                  <span class="text-[10px] text-slate-500">
                    {{ createVenueForm.get('venueType')?.value === 2 ? '100% Vé đứng tự do' : (createVenueForm.get('venueType')?.value === 1 ? '100% Ghế ngồi vật lý' : (sellableCapacity() + ' ghế ngồi + ' + (createVenueForm.get('standingCapacity')?.value || 0) + ' chỗ đứng')) }}
                  </span>
                </div>
                <span class="text-lg font-extrabold text-emerald-400 font-mono">
                  {{ totalCalculatedCapacity() | number }} chỗ
                </span>
              </div>

              <!-- Modal Actions -->
              <div class="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button type="button" (click)="isCreateModalOpen.set(false)"
                  class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold">
                  Hủy
                </button>
                <button type="submit" [disabled]="createVenueForm.invalid || creatingVenue() || totalCalculatedCapacity() === 0"
                  class="px-5 py-2 rounded-xl bg-brand-cyan hover:bg-cyan-500 disabled:opacity-50 text-white font-bold shadow-lg shadow-glow-cyan">
                  {{ creatingVenue() ? 'Đang tạo...' : '🚀 Lưu Sơ Đồ & Đăng Ký Địa Điểm' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Master Layout Preview Modal -->
      @if (activeVenueModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 class="text-base font-extrabold text-white">Sơ đồ ghế Master (Physical Layout)</h3>
                <p class="text-xs text-brand-cyan">{{ activeVenueModal()?.name }}</p>
              </div>
              <button (click)="activeVenueModal.set(null)" class="text-slate-400 hover:text-white text-lg">✕</button>
            </div>

            @if (parsedLayout()) {
              <div class="space-y-4">
                <div class="grid grid-cols-2 gap-3 text-xs bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div>
                    <span class="text-slate-500 block">Các hàng ghế:</span>
                    <span class="font-bold text-white">{{ parsedLayout()?.rows?.join(', ') }} ({{ parsedLayout()?.rows?.length }} hàng)</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block">Số ghế mỗi hàng:</span>
                    <span class="font-bold text-white">{{ parsedLayout()?.seatsPerRow }} ghế / hàng</span>
                  </div>
                </div>

                @if (parsedLayout()?.seats && (parsedLayout()?.seats?.length || 0) > 0) {
                  <div>
                    <h4 class="text-xs font-bold text-slate-300 mb-2 uppercase">Chi tiết ghế vật lý & Lối đi:</h4>
                    <p class="text-[11px] text-slate-400 mb-2">Đã thiết kế bằng Interactive Seat Painter (có nhận diện lối đi và vị trí ghế VIP).</p>
                  </div>
                } @else if (parsedLayout()?.zones) {
                  <div>
                    <h4 class="text-xs font-bold text-slate-300 mb-2 uppercase">Phân khu tiêu chuẩn (Zones):</h4>
                    <div class="space-y-2">
                      @for (zone of parsedLayout()?.zones; track zone.name) {
                        <div class="p-3 rounded-xl border flex items-center justify-between"
                          [style.backgroundColor]="(zone.colorHex || '#8b5cf6') + '15'"
                          [style.borderColor]="(zone.colorHex || '#8b5cf6') + '40'">
                          <div class="flex items-center gap-2.5">
                            <span class="w-3.5 h-3.5 rounded-full" [style.backgroundColor]="zone.colorHex || '#8b5cf6'"></span>
                            <span class="font-bold text-xs text-white">{{ zone.name }}</span>
                          </div>
                          <span class="text-[11px] text-slate-300">
                            Hàng: <strong class="text-white">{{ zone.rows?.join(', ') }}</strong> ({{ (zone.rows?.length || 0) * (parsedLayout()?.seatsPerRow || 10) }} ghế)
                          </span>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="p-4 bg-slate-950 rounded-xl text-center text-xs text-slate-400">
                Địa điểm này chưa có cấu hình JSON sơ đồ ghế Master.
              </div>
            }

            <div class="pt-2 text-right">
              <button (click)="activeVenueModal.set(null)"
                class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition">
                Đóng
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminVenuesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);

  readonly loading = signal(false);
  readonly actionLoading = signal(false);
  readonly creatingVenue = signal(false);
  readonly isCreateModalOpen = signal(false);

  readonly venues = signal<AdminVenueItem[]>([]);
  readonly filteredVenues = signal<AdminVenueItem[]>([]);
  readonly selectedStatus = signal<number | null>(null);
  readonly activeVenueModal = signal<AdminVenueItem | null>(null);
  readonly parsedLayout = signal<ParsedMasterLayout | null>(null);
  searchTerm = '';

  // Interactive Painter States
  gridRowsCount = 6;
  gridColsCount = 14;
  isDragging = false;
  readonly currentBrush = signal<'VIP Zone' | 'Standard Zone' | 'Space'>('VIP Zone');
  readonly paintedSeats = signal<PainterSeatItem[]>([]);
  readonly activeRowNames = computed(() => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const rows: string[] = [];
    for (let r = 0; r < this.gridRowsCount; r++) {
      rows.push(alphabet[r]);
    }
    return rows;
  });

  readonly vipSeatsCount = computed(() =>
    this.paintedSeats().filter(s => s.zone === 'VIP Zone').length
  );

  readonly stdSeatsCount = computed(() =>
    this.paintedSeats().filter(s => s.zone === 'Standard Zone').length
  );

  readonly spaceSeatsCount = computed(() =>
    this.paintedSeats().filter(s => s.zone === 'Space').length
  );

  readonly sellableCapacity = computed(() =>
    this.vipSeatsCount() + this.stdSeatsCount()
  );

  readonly createVenueForm = this.fb.group({
    name: ['', [Validators.required]],
    address: ['', [Validators.required]],
    city: ['Hà Nội', [Validators.required]],
    imageUrl: ['https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200'],
    description: ['Trung tâm tổ chức sự kiện tiêu chuẩn quốc tế với đầy đủ tiện ích và hệ thống ghế ngồi hiện đại.'],
    venueType: [1, [Validators.required]],
    standingCapacity: [0, [Validators.min(0)]]
  });

  readonly totalCalculatedCapacity = computed(() => {
    const type = Number(this.createVenueForm.get('venueType')?.value) || 1;
    const standing = Number(this.createVenueForm.get('standingCapacity')?.value) || 0;
    const seated = this.sellableCapacity();

    if (type === 1) return seated;
    if (type === 2) return standing;
    return seated + standing;
  });

  ngOnInit(): void {
    this.loadVenues();
    this.generateGrid();
  }

  loadVenues(): void {
    this.loading.set(true);
    this.api.get<AdminVenueItem[]>('venues', { status: '' }).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.venues.set(res.data);
          this.applyFilter();
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  applyFilter(): void {
    let result = this.venues();
    const st = this.selectedStatus();
    if (st !== null) {
      result = result.filter(v => v.status === st);
    }

    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase().trim();
      result = result.filter(v =>
        v.name.toLowerCase().includes(q) ||
        v.address.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q)
      );
    }

    this.filteredVenues.set(result);
  }

  openCreateModal(): void {
    this.generateGrid();
    this.isCreateModalOpen.set(true);
  }

  startDragging(seat: PainterSeatItem, event: MouseEvent): void {
    event.preventDefault();
    this.isDragging = true;
    this.paintSeat(seat);
  }

  onSeatMouseEnter(seat: PainterSeatItem): void {
    if (this.isDragging) {
      this.paintSeat(seat);
    }
  }

  stopDragging(): void {
    this.isDragging = false;
  }

  onDimensionChange(): void {
    this.generateGrid();
  }

  generateGrid(): void {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const rows = Math.min(Math.max(1, Number(this.gridRowsCount) || 1), 26);
    const cols = Math.min(Math.max(4, Number(this.gridColsCount) || 4), 30);
    this.gridRowsCount = rows;
    this.gridColsCount = cols;

    // Preserve existing painted zones when expanding or resizing
    const existingMap: Record<string, PainterSeatItem['zone']> = {};
    for (const s of this.paintedSeats()) {
      existingMap[s.id] = s.zone;
    }

    const seats: PainterSeatItem[] = [];
    for (let r = 0; r < rows; r++) {
      const rowName = alphabet[r];
      const isFrontRow = r < 2;

      for (let c = 1; c <= cols; c++) {
        const numStr = c.toString().padStart(2, '0');
        const id = `${rowName}${numStr}`;
        const existingZone = existingMap[id];
        seats.push({
          id,
          row: rowName,
          number: numStr,
          zone: existingZone || (isFrontRow ? 'VIP Zone' : 'Standard Zone')
        });
      }
    }

    this.paintedSeats.set(seats);
  }

  getSeatsByRow(rowName: string): PainterSeatItem[] {
    return this.paintedSeats().filter(s => s.row === rowName);
  }

  paintSeat(seat: PainterSeatItem): void {
    const brush = this.currentBrush();
    const list = [...this.paintedSeats()];
    const idx = list.findIndex(s => s.id === seat.id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], zone: brush };
      this.paintedSeats.set(list);
    }
  }

  applyTheaterPreset(): void {
    this.gridRowsCount = 7;
    this.gridColsCount = 14;
    this.generateGrid();

    // Theater Proscenium: Center aisle at column 7, center VIP on rows A, B, C (cols 04-11)
    const updated = this.paintedSeats().map(s => {
      const colNum = parseInt(s.number, 10);
      if (colNum === 7) {
        return { ...s, zone: 'Space' as const };
      }
      const isVipRow = s.row === 'A' || s.row === 'B' || s.row === 'C';
      const isCenter = colNum >= 4 && colNum <= 11;
      return {
        ...s,
        zone: (isVipRow && isCenter ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone'
      };
    });
    this.paintedSeats.set(updated);
  }

  applyArena3BlockPreset(): void {
    this.gridRowsCount = 8;
    this.gridColsCount = 18;
    this.generateGrid();

    // Arena: 2 aisles at cols 06 and 13 dividing into 3 blocks (Left, Center VIP, Right)
    const updated = this.paintedSeats().map(s => {
      const colNum = parseInt(s.number, 10);
      if (colNum === 6 || colNum === 13) {
        return { ...s, zone: 'Space' as const };
      }
      const isCenterBlock = colNum >= 7 && colNum <= 12;
      const isFrontRows = ['A', 'B', 'C', 'D'].includes(s.row);
      return {
        ...s,
        zone: (isCenterBlock && isFrontRows ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone'
      };
    });
    this.paintedSeats.set(updated);
  }

  applyCatwalkPreset(): void {
    this.gridRowsCount = 8;
    this.gridColsCount = 16;
    this.generateGrid();

    // Catwalk Stage: Runway extends down cols 8-9 for rows A..E
    const updated = this.paintedSeats().map(s => {
      const colNum = parseInt(s.number, 10);
      const isRunway = (colNum === 8 || colNum === 9) && ['A', 'B', 'C', 'D', 'E'].includes(s.row);
      if (isRunway) {
        return { ...s, zone: 'Space' as const };
      }
      // VIP seats hugging the catwalk runway
      const isNearCatwalk = (colNum === 6 || colNum === 7 || colNum === 10 || colNum === 11) && ['A', 'B', 'C', 'D', 'E'].includes(s.row);
      return {
        ...s,
        zone: (isNearCatwalk ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone'
      };
    });
    this.paintedSeats.set(updated);
  }

  applyAcousticClubPreset(): void {
    this.gridRowsCount = 4;
    this.gridColsCount = 10;
    this.generateGrid();

    const updated = this.paintedSeats().map(s => ({
      ...s,
      zone: (s.row === 'A' ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone'
    }));
    this.paintedSeats.set(updated);
  }

  resetAllToStandard(): void {
    const updated = this.paintedSeats().map(s => ({
      ...s,
      zone: 'Standard Zone' as const
    }));
    this.paintedSeats.set(updated);
  }

  openLayoutModal(v: AdminVenueItem): void {
    this.activeVenueModal.set(v);
    if (!v.masterLayoutJson) {
      this.api.get<AdminVenueItem>(`venues/${v.id}`).subscribe({
        next: res => {
          if (res.success && res.data?.masterLayoutJson) {
            try {
              this.parsedLayout.set(JSON.parse(res.data.masterLayoutJson));
            } catch {
              this.parsedLayout.set(null);
            }
          }
        }
      });
      return;
    }

    try {
      this.parsedLayout.set(JSON.parse(v.masterLayoutJson));
    } catch {
      this.parsedLayout.set(null);
    }
  }

  approveVenue(v: AdminVenueItem, isApproved: boolean): void {
    const actionText = isApproved ? 'PHÊ DUYỆT cho phép địa điểm này hoạt động trên sàn' : 'TẠM DỪNG hoạt động của địa điểm này';
    if (!confirm(`Bạn có chắc chắn muốn ${actionText}?`)) return;

    this.actionLoading.set(true);
    this.api.patch(`venues/${v.id}/approve`, { isApproved }).subscribe({
      next: res => {
        this.actionLoading.set(false);
        alert(res.message || 'Cập nhật trạng thái địa điểm thành công.');
        this.loadVenues();
      },
      error: err => {
        this.actionLoading.set(false);
        alert(err.message || 'Lỗi khi cập nhật trạng thái địa điểm.');
      }
    });
  }

  saveNewVenue(): void {
    const fv = this.createVenueForm.getRawValue();
    const type = Number(fv.venueType) || 1;
    const standingCap = Number(fv.standingCapacity) || 0;
    const seatedCap = type === 2 ? 0 : this.sellableCapacity();
    const totalCap = type === 1 ? seatedCap : (type === 2 ? standingCap : seatedCap + standingCap);

    if (this.createVenueForm.invalid || totalCap <= 0) {
      alert('Vui lòng điền đầy đủ thông tin và đảm bảo sức chứa lớn hơn 0.');
      return;
    }

    this.creatingVenue.set(true);

    const masterLayoutJson = type === 2 ? "{}" : JSON.stringify({
      rows: this.activeRowNames(),
      seatsPerRow: this.gridColsCount,
      zones: [
        { name: 'VIP Zone', colorHex: '#a855f7' },
        { name: 'Standard Zone', colorHex: '#3b82f6' }
      ],
      seats: this.paintedSeats()
    });

    const payload = {
      name: fv.name,
      address: fv.address,
      city: fv.city,
      imageUrl: fv.imageUrl,
      description: fv.description,
      venueType: type,
      seatedCapacity: seatedCap,
      standingCapacity: standingCap,
      totalCapacity: totalCap,
      masterLayoutJson
    };

    this.api.post('venues', payload).subscribe({
      next: res => {
        this.creatingVenue.set(false);
        if (res.success) {
          alert(`Đăng ký địa điểm "${fv.name}" thành công! Tổng sức chứa: ${totalCap} chỗ.`);
          this.isCreateModalOpen.set(false);
          this.createVenueForm.reset({
            name: '',
            address: '',
            city: 'Hà Nội',
            imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200',
            description: 'Trung tâm tổ chức sự kiện tiêu chuẩn quốc tế với đầy đủ tiện ích và hệ thống ghế ngồi hiện đại.',
            venueType: 1,
            standingCapacity: 0
          });
          this.loadVenues();
        }
      },
      error: err => {
        this.creatingVenue.set(false);
        alert(err.message || 'Lỗi khi đăng ký địa điểm.');
      }
    });
  }
}
