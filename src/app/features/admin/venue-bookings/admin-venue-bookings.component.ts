import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { VenueApiService } from '../../../core/services/api/venue-api.service';
import { EventApiService } from '../../../core/services/api/event-api.service';
import {
  ParsedMasterLayout,
  SlotAvailabilityResult,
  TicketingMode,
  VenueBookingItem,
  VenueBookingStatus,
  VenueItem,
  VenueStatus,
  VenueType
} from '../../../core/models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmModalService } from '../../../shared/ui/confirm-modal/confirm-modal.service';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { AuthService } from '../../../core/services/auth.service';
import { ModalA11yDirective } from '../../../shared/directives/modal-a11y.directive';

@Component({
  selector: 'app-admin-venue-bookings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    StatusBadgeComponent,
    LoadingStateComponent,
    ErrorStateComponent,
    PaginationComponent,
    ModalA11yDirective
  ],
  template: `
    <div class="space-y-6 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 uppercase tracking-wider">
              📅 ĐIỀU PHỐI & THUÊ MẶT BẰNG
            </span>
            <span class="text-xs text-slate-400">• {{ bookings().length }} đơn đặt lịch</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-black text-white tracking-tight">Lịch Đặt Thuê Địa Điểm</h1>
          <p class="text-xs text-slate-400">Kiểm soát xung đột khung giờ và phê duyệt cho thuê mặt bằng giữa BTC và Chủ địa điểm</p>
        </div>

        <div class="flex items-center gap-3">
          <button type="button" (click)="loadBookings()" [disabled]="loading()"
            class="btn-glass px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2">
            <span>🔄</span>
            <span>{{ loading() ? 'Đang tải...' : 'Làm mới' }}</span>
          </button>

          @if (canRequestBookings()) {
            <button type="button" (click)="openRequestModal()"
              class="btn-primary-glow px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2">
              <span>➕</span>
              <span>Đặt Thuê Địa Điểm</span>
            </button>
          }
        </div>
      </div>

      <!-- Filters Bar -->
      <div class="p-4 glass-panel rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-2 flex-1 min-w-[240px]">
          <span class="text-slate-400 text-sm" aria-hidden="true">🔍</span>
          <input
            type="text"
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearchChange($event)"
            aria-label="Tìm kiếm đơn đặt thuê địa điểm"
            placeholder="Tìm theo mã đơn VBK, tên địa điểm, ban tổ chức..."
            class="input-glow w-full rounded-xl px-3.5 py-2 text-xs" />
        </div>

        <!-- Status Filter Tabs -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button type="button" (click)="onStatusChange(null)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === null ? 'bg-brand-cyan text-canvas font-black shadow-glow-cyan' : 'btn-glass'">
            Tất cả
          </button>
          <button type="button" (click)="onStatusChange(VenueBookingStatus.Pending)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === VenueBookingStatus.Pending ? 'bg-brand-amber text-canvas font-black' : 'btn-glass'">
            <span class="w-2 h-2 rounded-full bg-brand-amber animate-pulse"></span>
            Chờ duyệt
          </button>
          <button type="button" (click)="onStatusChange(VenueBookingStatus.Confirmed)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === VenueBookingStatus.Confirmed ? 'bg-brand-emerald text-canvas font-black' : 'btn-glass'">
            <span class="w-2 h-2 rounded-full bg-brand-emerald"></span>
            Đã xác nhận
          </button>
          <button type="button" (click)="onStatusChange(VenueBookingStatus.Rejected)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === VenueBookingStatus.Rejected ? 'bg-brand-coral text-white font-black' : 'btn-glass'">
            Đã từ chối
          </button>
        </div>
      </div>

      <!-- Content -->
      @if (errorMessage()) {
        <app-error-state
          title="Không thể tải danh sách đặt thuê"
          [message]="errorMessage()!"
          (retry)="loadBookings()" />
      } @else {
        <div class="glass-card rounded-3xl overflow-hidden shadow-2xl">
          @if (loading()) {
            <app-loading-state message="Đang nạp danh sách đặt thuê địa điểm..." />
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="bg-canvas-card text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                  <tr>
                    <th class="py-3.5 px-4">Mã đơn & Show</th>
                    <th class="py-3.5 px-4">Địa điểm thuê</th>
                    <th class="py-3.5 px-4">Đơn vị tổ chức (BTC)</th>
                    <th class="py-3.5 px-4">Khung giờ thuê</th>
                    <th class="py-3.5 px-4">Giá thuê đề xuất</th>
                    <th class="py-3.5 px-4">Trạng thái</th>
                    <th class="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-white/5 text-slate-300">
                  @if (paginatedBookings().length === 0) {
                    <tr>
                      <td colspan="7" class="py-12 text-center text-slate-400">
                        Không tìm thấy đơn đặt lịch nào phù hợp với bộ lọc.
                      </td>
                    </tr>
                  } @else {
                    @for (b of paginatedBookings(); track b.id) {
                      <tr class="hover:bg-white/[0.03] transition">
                        <!-- Code & Event Title -->
                        <td class="py-3.5 px-4">
                          <span class="font-mono font-bold text-white text-xs">{{ b.bookingCode }}</span>
                          @if (b.eventTitle) {
                            <p class="text-[11px] font-semibold text-brand-cyan line-clamp-1 mt-0.5">Show: {{ b.eventTitle }}</p>
                          } @else {
                            <p class="text-[10px] text-slate-400 mt-0.5">Chưa liên kết show</p>
                          }
                          @if (b.note) {
                            <p class="text-[10px] text-slate-400 italic line-clamp-1 mt-0.5">"{{ b.note }}"</p>
                          }
                        </td>

                        <!-- Venue -->
                        <td class="py-3.5 px-4">
                          <p class="font-bold text-white">{{ b.venueName }}</p>
                          <p class="text-[10px] text-slate-400 truncate max-w-[160px]">{{ b.venueAddress }}, {{ b.venueCity }}</p>
                        </td>

                        <!-- Organizer -->
                        <td class="py-3.5 px-4">
                          <p class="font-semibold text-white">{{ b.organizerName }}</p>
                          <span class="text-[10px] text-slate-400">Ban tổ chức</span>
                        </td>

                        <!-- Time Slot -->
                        <td class="py-3.5 px-4 whitespace-nowrap">
                          <p class="font-medium text-slate-200">{{ b.startTime | date:'dd/MM/yyyy' }}</p>
                          <span class="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-canvas text-slate-300 border border-white/10">
                            {{ b.startTime | date:'HH:mm' }} - {{ b.endTime | date:'HH:mm' }}
                          </span>
                        </td>

                        <!-- Price Quote -->
                        <td class="py-3.5 px-4 whitespace-nowrap">
                          <p class="font-black text-brand-cyan font-mono text-xs">{{ b.priceQuote | number:'1.0-0' }} ₫</p>
                        </td>

                        <!-- Status -->
                        <td class="py-3.5 px-4 whitespace-nowrap">
                          @switch (b.status) {
                            @case (VenueBookingStatus.Confirmed) {
                              <app-status-badge label="Đã xác nhận" tone="emerald" />
                            }
                            @case (VenueBookingStatus.Pending) {
                              <app-status-badge label="Chờ duyệt" tone="amber" [pulse]="true" />
                            }
                            @case (VenueBookingStatus.Rejected) {
                              <div>
                                <app-status-badge label="Đã từ chối" tone="coral" />
                                @if (b.rejectionReason) {
                                  <p class="text-[10px] text-brand-coral/80 truncate max-w-[140px] mt-0.5" [title]="b.rejectionReason">
                                    {{ b.rejectionReason }}
                                  </p>
                                }
                              </div>
                            }
                            @case (4) {
                              <app-status-badge label="Đã hủy" tone="slate" />
                            }
                            @default {
                              <app-status-badge [label]="'Status ' + b.status" tone="slate" />
                            }
                          }
                        </td>

                        <!-- Action Buttons -->
                        <td class="py-3.5 px-4 text-right whitespace-nowrap">
                          @if (b.status === VenueBookingStatus.Pending && canRespondBookings()) {
                            <div class="flex items-center justify-end gap-1.5">
                              <button type="button" (click)="respondBooking(b, true)" [disabled]="actionLoading()"
                                class="px-2.5 py-1 rounded-lg bg-brand-emerald/20 hover:bg-brand-emerald text-brand-emerald hover:text-canvas border border-brand-emerald/40 font-bold text-[11px] transition">
                                ✅ Chấp thuận
                              </button>
                              <button type="button" (click)="respondBooking(b, false)" [disabled]="actionLoading()"
                                class="btn-danger-glow px-2.5 py-1 rounded-lg font-bold text-[11px]">
                                ❌ Từ chối
                              </button>
                            </div>
                          } @else if (b.status === VenueBookingStatus.Pending) {
                            <span class="text-[11px] text-brand-amber italic">Chờ chủ địa điểm</span>
                          } @else if (b.status === VenueBookingStatus.Confirmed && !b.eventId && canCreateEventFromBooking(b)) {
                            <button type="button" (click)="openCreateEventModal(b)" [disabled]="actionLoading()"
                              class="btn-primary-glow px-3 py-1 rounded-lg font-black text-[11px]">
                              🎪 Tạo Show
                            </button>
                          } @else {
                            <span class="text-[11px] text-slate-400 italic">Đã hoàn tất</span>
                          }
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <app-pagination
              [totalItems]="filteredBookings().length"
              [currentPage]="currentPage()"
              [pageSize]="pageSize()"
              (pageChange)="currentPage.set($event)"
              (pageSizeChange)="pageSize.set($event)" />
          }
        </div>
      }

      <!-- REQUEST VENUE BOOKING MODAL -->
      @if (isRequestModalOpen()) {
        <div
          appModalA11y
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-booking-title"
          (click)="closeRequestModal()">
          <div
            class="glass-panel rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-5 border border-white/15 max-h-[92vh] overflow-y-auto"
            (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 id="request-booking-title" class="text-base font-black text-white">Gửi Yêu Cầu Đặt Thuê Địa Điểm</h3>
                <p class="text-xs text-brand-cyan">Kiểm tra chống trùng lịch theo thời gian thực trước khi gửi chủ mặt bằng</p>
              </div>
              <button type="button" (click)="closeRequestModal()" aria-label="Đóng" class="text-slate-400 hover:text-white text-lg">✕</button>
            </div>

            <form [formGroup]="bookingForm" (ngSubmit)="submitBookingRequest()" class="space-y-4 text-xs">
              <div>
                <label for="vb-venue-id" class="block text-slate-300 font-semibold mb-1.5">Chọn Địa điểm đã duyệt *</label>
                <select id="vb-venue-id" formControlName="venueId" (change)="clearSlotCheck()"
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl bg-canvas">
                  <option value="">-- Chọn nhà hát / sân vận động --</option>
                  @for (v of approvedVenues(); track v.id) {
                    <option [value]="v.id">{{ v.name }} — {{ v.city }} ({{ v.totalCapacity | number }} chỗ)</option>
                  }
                </select>
                @if (bookingForm.controls.venueId.touched && bookingForm.controls.venueId.invalid) {
                  <p class="text-[11px] text-brand-coral mt-1">Vui lòng chọn địa điểm muốn thuê.</p>
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="vb-start-time" class="block text-slate-300 font-semibold mb-1.5">Thời gian bắt đầu *</label>
                  <input id="vb-start-time" type="datetime-local" formControlName="startTime" (change)="clearSlotCheck()"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono" />
                  @if (bookingForm.controls.startTime.touched && bookingForm.controls.startTime.invalid) {
                    <p class="text-[11px] text-brand-coral mt-1">Vui lòng chọn giờ bắt đầu.</p>
                  }
                </div>
                <div>
                  <label for="vb-end-time" class="block text-slate-300 font-semibold mb-1.5">Thời gian kết thúc *</label>
                  <input id="vb-end-time" type="datetime-local" formControlName="endTime" (change)="clearSlotCheck()"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono" />
                  @if (bookingForm.controls.endTime.touched && bookingForm.controls.endTime.invalid) {
                    <p class="text-[11px] text-brand-coral mt-1">Vui lòng chọn giờ kết thúc.</p>
                  }
                </div>
              </div>

              @if (timeRangeError()) {
                <p class="text-[11px] text-brand-coral font-semibold">⚠️ {{ timeRangeError() }}</p>
              }

              <!-- Slot Check Trigger & Result -->
              <div class="p-3.5 rounded-2xl bg-canvas-card/70 border border-white/10 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] font-bold text-slate-300">Kiểm tra trùng lịch (Anti-collision Check)</span>
                  <button type="button" (click)="checkSlotAvailability()" [disabled]="checkingSlot()"
                    class="btn-glass px-3 py-1.5 rounded-xl text-[11px] font-bold text-brand-cyan">
                    {{ checkingSlot() ? 'Đang kiểm tra...' : '🔍 Kiểm tra trùng lịch' }}
                  </button>
                </div>

                @if (slotCheckResult(); as check) {
                  <div class="p-2.5 rounded-xl text-[11px] font-semibold border"
                    [ngClass]="check.isAvailable
                      ? 'bg-brand-emerald/15 border-brand-emerald/40 text-brand-emerald'
                      : 'bg-brand-coral/15 border-brand-coral/40 text-brand-coral'">
                    <span>{{ check.isAvailable ? '✅' : '🚫' }} {{ check.message }}</span>
                    @if (check.conflictingBookingCode) {
                      <span class="ml-1 font-mono underline">({{ check.conflictingBookingCode }})</span>
                    }
                  </div>
                }
              </div>

              <div>
                <label for="vb-price-quote" class="block text-slate-300 font-semibold mb-1.5">Ngân sách / Giá thuê đề xuất (₫) *</label>
                <input id="vb-price-quote" type="number" formControlName="priceQuote" min="0" step="500000"
                  placeholder="VD: 50000000"
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono font-bold" />
                @if (bookingForm.controls.priceQuote.touched && bookingForm.controls.priceQuote.invalid) {
                  <p class="text-[11px] text-brand-coral mt-1">Giá thuê đề xuất phải lớn hơn hoặc bằng 0.</p>
                }
              </div>

              <div>
                <label for="vb-note" class="block text-slate-300 font-semibold mb-1.5">Ghi chú gửi Chủ địa điểm</label>
                <textarea id="vb-note" rows="2" formControlName="note"
                  placeholder="VD: Thuê setup âm thanh ánh sáng trước 4 tiếng cho live concert..."
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl"></textarea>
              </div>

              <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                <button type="button" (click)="closeRequestModal()" class="btn-glass px-4 py-2.5 rounded-xl text-xs font-bold">
                  Hủy
                </button>
                <button type="submit" [disabled]="submittingBooking()"
                  class="btn-primary-glow px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider">
                  {{ submittingBooking() ? 'Đang gửi...' : '📨 Gửi Yêu Cầu Thuê' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- CREATE EVENT FROM CONFIRMED BOOKING MODAL -->
      @if (activeBookingForEvent(); as bookingModal) {
        <div
          appModalA11y
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-event-booking-title"
          (click)="closeCreateEventModal()">
          <div
            class="glass-panel rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-5 border border-white/15 max-h-[92vh] overflow-y-auto"
            (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 id="create-event-booking-title" class="text-base font-black text-white">Tạo Show Diễn Từ Đơn Thuê Đã Duyệt</h3>
                <p class="text-xs text-brand-cyan">
                  {{ bookingModal.bookingCode }} • {{ bookingModal.venueName }} ({{ bookingModal.startTime | date:'HH:mm dd/MM/yyyy' }})
                </p>
              </div>
              <button type="button" (click)="closeCreateEventModal()" aria-label="Đóng" class="text-slate-400 hover:text-white text-lg">✕</button>
            </div>

            <form [formGroup]="createEventForm" (ngSubmit)="submitCreateEventFromBooking()" class="space-y-4 text-xs">
              <div>
                <label for="vb-ev-title" class="block text-slate-300 font-semibold mb-1">Tên Show Diễn *</label>
                <input id="vb-ev-title" type="text" formControlName="title" placeholder="VD: Live Concert Mùa Hạ 2026"
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl" />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="vb-ev-banner" class="block text-slate-300 font-semibold mb-1">Ảnh Banner (URL)</label>
                  <input id="vb-ev-banner" type="text" formControlName="bannerUrl" class="input-glow w-full px-3.5 py-2.5 rounded-xl" />
                </div>
                <div>
                  <span class="block text-slate-300 font-semibold mb-1">Mô hình vé</span>
                  <div class="flex flex-wrap gap-1.5 pt-1">
                    @if (bookingVenueType() !== VenueType.StandingOnly) {
                      <button type="button" (click)="setBookingTicketingMode(TicketingMode.SeatedOnly)"
                        class="px-3 py-1.5 rounded-xl text-[11px] font-bold border transition"
                        [ngClass]="createEventTicketingMode() === TicketingMode.SeatedOnly ? 'bg-brand-cyan text-canvas border-brand-cyan' : 'btn-glass'">
                        🪑 Ghế ngồi
                      </button>
                    }
                    @if (bookingVenueType() !== VenueType.SeatedOnly) {
                      <button type="button" (click)="setBookingTicketingMode(TicketingMode.StandingOnly)"
                        class="px-3 py-1.5 rounded-xl text-[11px] font-bold border transition"
                        [ngClass]="createEventTicketingMode() === TicketingMode.StandingOnly ? 'bg-brand-blue text-canvas font-black border-brand-blue' : 'btn-glass'">
                        🟢 Vé đứng
                      </button>
                    }
                    @if (bookingVenueType() === VenueType.Hybrid) {
                      <button type="button" (click)="setBookingTicketingMode(TicketingMode.Hybrid)"
                        class="px-3 py-1.5 rounded-xl text-[11px] font-bold border transition"
                        [ngClass]="createEventTicketingMode() === TicketingMode.Hybrid ? 'bg-brand-emerald text-canvas border-brand-emerald' : 'btn-glass'">
                        🏟️ Hỗn hợp
                      </button>
                    }
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="vb-ev-sales-start" class="block text-slate-300 font-semibold mb-1">Mở cổng bán vé *</label>
                  <input id="vb-ev-sales-start" type="datetime-local" formControlName="salesStartTime" class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono" />
                </div>
                <div>
                  <label for="vb-ev-sales-end" class="block text-slate-300 font-semibold mb-1">Đóng cổng bán vé *</label>
                  <input id="vb-ev-sales-end" type="datetime-local" formControlName="salesEndTime" class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono" />
                </div>
              </div>

              <div>
                <label for="vb-ev-desc" class="block text-slate-300 font-semibold mb-1">Mô tả chương trình</label>
                <textarea id="vb-ev-desc" rows="2" formControlName="description" class="input-glow w-full px-3.5 py-2 rounded-xl"></textarea>
              </div>

              <!-- Dynamic Zone Pricing -->
              <div class="p-4 rounded-2xl bg-canvas-card/70 border border-white/10 space-y-3">
                <p class="text-[11px] font-bold text-brand-cyan uppercase tracking-wider">Cấu hình Giá vé theo Phân khu Địa điểm</p>
                @if (loadingVenueZones()) {
                  <p class="text-slate-400 text-xs">Đang đọc sơ đồ khu vực từ địa điểm...</p>
                } @else {
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    @for (zp of zonePricings(); track zp.zoneName; let idx = $index) {
                      <div class="p-3 rounded-xl bg-canvas border border-white/10 space-y-1.5">
                        <div class="flex items-center gap-2">
                          <span class="w-2.5 h-2.5 rounded-full" [style.backgroundColor]="zp.colorHex"></span>
                          <span class="font-bold text-white">{{ zp.label }}</span>
                        </div>
                        <input type="number" min="0" step="50000"
                          [attr.aria-label]="'Giá vé phân khu ' + zp.label"
                          [ngModel]="zp.price" [ngModelOptions]="{ standalone: true }"
                          (ngModelChange)="updateZonePrice(idx, $event)"
                          class="input-glow w-full px-3 py-1.5 rounded-lg font-mono font-bold" />
                      </div>
                    }
                  </div>
                }
              </div>

              <label class="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input type="checkbox" formControlName="submitForApproval" class="w-4 h-4 accent-brand-cyan rounded" />
                <span>Gửi Admin phê duyệt mở bán ngay sau khi tạo</span>
              </label>

              <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                <button type="button" (click)="closeCreateEventModal()" class="btn-glass px-4 py-2.5 rounded-xl text-xs font-bold">
                  Hủy
                </button>
                <button type="submit" [disabled]="creatingEventFromBooking() || loadingVenueZones()"
                  class="btn-primary-glow px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider">
                  {{ creatingEventFromBooking() ? 'Đang khởi tạo show...' : '🎪 Khởi Tạo Show Diễn' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminVenueBookingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly venueApi = inject(VenueApiService);
  private readonly eventApi = inject(EventApiService);
  private readonly toast = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  readonly auth = inject(AuthService);

  readonly VenueBookingStatus = VenueBookingStatus;
  readonly TicketingMode = TicketingMode;
  readonly VenueType = VenueType;
  readonly loading = signal(false);
  readonly actionLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bookings = signal<VenueBookingItem[]>([]);
  readonly approvedVenues = signal<VenueItem[]>([]);
  readonly selectedStatus = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly isRequestModalOpen = signal(false);
  readonly checkingSlot = signal(false);
  readonly submittingBooking = signal(false);
  readonly slotCheckResult = signal<SlotAvailabilityResult | null>(null);

  readonly activeBookingForEvent = signal<VenueBookingItem | null>(null);
  readonly loadingVenueZones = signal(false);
  readonly creatingEventFromBooking = signal(false);
  readonly bookingVenueType = signal<VenueType>(VenueType.SeatedOnly);
  readonly createEventTicketingMode = signal<TicketingMode>(TicketingMode.SeatedOnly);
  readonly zonePricings = signal<Array<{ zoneName: string; label: string; price: number; colorHex: string }>>([]);

  readonly canRespondBookings = computed(() => this.auth.isAdmin() || this.auth.isVenueOwner());
  readonly canRequestBookings = computed(() => this.auth.isAdmin() || this.auth.isOrganizer());

  canCreateEventFromBooking(b: VenueBookingItem): boolean {
    if (this.auth.isAdmin()) return true;
    return this.auth.isOrganizer() && b.organizerId === this.auth.currentUser()?.userId;
  }

  readonly createEventForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(4)]],
    description: ['Chương trình nghệ thuật đặc sắc được tổ chức tại địa điểm đối tác chính thức của TicketShow.'],
    bannerUrl: ['https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1200'],
    salesStartTime: [this.defaultDateTimeLocal(0, 8), [Validators.required]],
    salesEndTime: [this.defaultDateTimeLocal(1, 17), [Validators.required]],
    submitForApproval: [true]
  });

  readonly filteredBookings = computed(() => {
    let result = this.bookings();
    const st = this.selectedStatus();
    if (st !== null) {
      result = result.filter(b => b.status === st);
    }

    const q = this.searchTerm().toLowerCase().trim();
    if (q) {
      result = result.filter(b =>
        b.bookingCode.toLowerCase().includes(q) ||
        b.venueName.toLowerCase().includes(q) ||
        b.organizerName.toLowerCase().includes(q) ||
        (b.eventTitle && b.eventTitle.toLowerCase().includes(q))
      );
    }
    return result;
  });

  readonly paginatedBookings = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredBookings().slice(start, start + this.pageSize());
  });

  readonly bookingForm = this.fb.group({
    venueId: ['', [Validators.required]],
    startTime: [this.defaultDateTimeLocal(1, 18), [Validators.required]],
    endTime: [this.defaultDateTimeLocal(1, 22), [Validators.required]],
    priceQuote: [50000000, [Validators.required, Validators.min(0)]],
    note: ['']
  });

  private cachedVenueLayout: ParsedMasterLayout | null = null;
  private createEventRequestSeq = 0;

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.activeBookingForEvent()) {
      this.closeCreateEventModal();
    } else if (this.isRequestModalOpen()) {
      this.closeRequestModal();
    }
  }

  ngOnInit(): void {
    this.loadBookings();
  }

  onSearchChange(val: string): void {
    this.searchTerm.set(val);
    this.currentPage.set(1);
  }

  onStatusChange(status: number | null): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
  }

  loadBookings(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.venueApi.getBookings().subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.bookings.set(res.data);
          this.currentPage.set(1);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải danh sách đơn đặt thuê địa điểm.');
      }
    });
  }

  openRequestModal(): void {
    this.slotCheckResult.set(null);
    this.bookingForm.reset({
      venueId: '',
      startTime: this.defaultDateTimeLocal(2, 18),
      endTime: this.defaultDateTimeLocal(2, 22),
      priceQuote: 50000000,
      note: ''
    });
    this.isRequestModalOpen.set(true);

    if (this.approvedVenues().length === 0) {
      this.venueApi.getVenues({ status: VenueStatus.Approved }).subscribe({
        next: res => {
          if (res.success && res.data) {
            this.approvedVenues.set(res.data);
          }
        },
        error: err => {
          this.toast.error(err?.message || 'Không thể tải danh sách địa điểm đã duyệt.');
        }
      });
    }
  }

  closeRequestModal(): void {
    this.isRequestModalOpen.set(false);
    this.slotCheckResult.set(null);
  }

  clearSlotCheck(): void {
    this.slotCheckResult.set(null);
  }

  timeRangeError(): string | null {
    const startVal = this.bookingForm.controls.startTime.value;
    const endVal = this.bookingForm.controls.endTime.value;
    if (!startVal || !endVal) return null;
    const start = new Date(startVal);
    const end = new Date(endVal);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 'Định dạng thời gian không hợp lệ.';
    if (start <= new Date()) return 'Thời gian bắt đầu thuê phải ở tương lai.';
    if (end <= start) return 'Thời gian kết thúc phải sau thời gian bắt đầu.';
    return null;
  }

  checkSlotAvailability(): void {
    const fv = this.bookingForm.getRawValue();
    if (!fv.venueId || !fv.startTime || !fv.endTime) {
      this.bookingForm.markAllAsTouched();
      this.toast.warning('Vui lòng chọn địa điểm và khung giờ trước khi kiểm tra.');
      return;
    }
    const rangeErr = this.timeRangeError();
    if (rangeErr) {
      this.toast.warning(rangeErr);
      return;
    }

    this.checkingSlot.set(true);
    this.venueApi.checkSlot(
      fv.venueId,
      new Date(fv.startTime).toISOString(),
      new Date(fv.endTime).toISOString()
    ).subscribe({
      next: res => {
        this.checkingSlot.set(false);
        if (res.success && res.data) {
          this.slotCheckResult.set(res.data);
        }
      },
      error: err => {
        this.checkingSlot.set(false);
        this.toast.error(err?.message || 'Không thể kiểm tra lịch địa điểm.');
      }
    });
  }

  submitBookingRequest(): void {
    this.bookingForm.markAllAsTouched();
    const rangeErr = this.timeRangeError();
    if (this.bookingForm.invalid || rangeErr) {
      this.toast.warning(rangeErr || 'Vui lòng điền đầy đủ thông tin yêu cầu thuê.');
      return;
    }

    const check = this.slotCheckResult();
    if (check && !check.isAvailable) {
      this.toast.warning('Khung giờ này đang bị trùng lịch. Vui lòng chọn khung giờ khác.');
      return;
    }

    const fv = this.bookingForm.getRawValue();
    this.submittingBooking.set(true);
    this.venueApi.requestBooking({
      venueId: fv.venueId!,
      startTime: new Date(fv.startTime!).toISOString(),
      endTime: new Date(fv.endTime!).toISOString(),
      priceQuote: Number(fv.priceQuote) || 0,
      note: fv.note?.trim() || undefined
    }).subscribe({
      next: res => {
        this.submittingBooking.set(false);
        if (res.success) {
          this.toast.success(res.message || 'Đã gửi yêu cầu thuê địa điểm thành công!');
          this.closeRequestModal();
          this.loadBookings();
        }
      },
      error: err => {
        this.submittingBooking.set(false);
        this.toast.error(err?.message || 'Không thể tạo yêu cầu thuê địa điểm.');
      }
    });
  }

  async respondBooking(b: VenueBookingItem, accept: boolean): Promise<void> {
    let reason: string | undefined = undefined;
    if (!accept) {
      const input = await this.confirmModal.prompt({
        title: 'Từ Chối Yêu Cầu Thuê Địa Điểm',
        message: `Nhập lý do từ chối đơn thuê "${b.bookingCode}" của ${b.organizerName}:`,
        promptPlaceholder: 'Ví dụ: Trùng lịch bảo trì âm thanh...',
        confirmText: 'Từ Chối Đơn',
        danger: true
      });
      if (input === null) return;
      reason = input.trim() || 'Chủ địa điểm bận lịch không thể cho thuê.';
    } else {
      const confirmed = await this.confirmModal.confirm({
        title: 'Chấp Thuận Cho Thuê',
        message: `Xác nhận CHẤP THUẬN cho đơn vị "${b.organizerName}" thuê địa điểm "${b.venueName}"?`,
        confirmText: 'Chấp Thuận'
      });
      if (!confirmed) return;
    }

    this.actionLoading.set(true);
    this.venueApi.respondBooking(b.id, accept, reason).subscribe({
      next: res => {
        this.actionLoading.set(false);
        this.toast.success(res.message || 'Xử lý yêu cầu thuê địa điểm thành công.');
        this.loadBookings();
      },
      error: err => {
        this.actionLoading.set(false);
        this.toast.error(err?.message || 'Lỗi khi xử lý đơn thuê địa điểm.');
      }
    });
  }

  openCreateEventModal(b: VenueBookingItem): void {
    const seq = ++this.createEventRequestSeq;
    this.activeBookingForEvent.set(b);
    this.cachedVenueLayout = null;
    this.createEventForm.reset({
      title: `${b.venueName} Live Show`,
      description: 'Chương trình nghệ thuật đặc sắc được tổ chức tại địa điểm đối tác chính thức của TicketShow.',
      bannerUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1200',
      salesStartTime: this.toDateTimeLocalInput(new Date()),
      salesEndTime: this.toDateTimeLocalInput(new Date(b.startTime)),
      submitForApproval: true
    });

    this.loadingVenueZones.set(true);
    this.venueApi.getVenueDetail(b.venueId).subscribe({
      next: res => {
        if (seq !== this.createEventRequestSeq || this.activeBookingForEvent()?.id !== b.id) return;
        this.loadingVenueZones.set(false);
        const detail = res.success ? res.data : undefined;
        const vType = detail?.venueType ?? VenueType.SeatedOnly;
        this.bookingVenueType.set(vType);

        if (detail?.masterLayoutJson) {
          try {
            this.cachedVenueLayout = JSON.parse(detail.masterLayoutJson) as ParsedMasterLayout;
          } catch {
            this.cachedVenueLayout = null;
          }
        }

        const defaultMode = vType === VenueType.StandingOnly
          ? TicketingMode.StandingOnly
          : (vType === VenueType.Hybrid ? TicketingMode.Hybrid : TicketingMode.SeatedOnly);
        this.createEventTicketingMode.set(defaultMode);
        this.rebuildBookingZones(defaultMode);
      },
      error: () => {
        if (seq !== this.createEventRequestSeq || this.activeBookingForEvent()?.id !== b.id) return;
        this.loadingVenueZones.set(false);
        this.bookingVenueType.set(VenueType.SeatedOnly);
        this.createEventTicketingMode.set(TicketingMode.SeatedOnly);
        this.rebuildBookingZones(TicketingMode.SeatedOnly);
      }
    });
  }

  closeCreateEventModal(): void {
    this.createEventRequestSeq++;
    this.activeBookingForEvent.set(null);
    this.loadingVenueZones.set(false);
  }

  setBookingTicketingMode(mode: TicketingMode): void {
    this.createEventTicketingMode.set(mode);
    this.rebuildBookingZones(mode);
  }

  updateZonePrice(index: number, price: number): void {
    const safePrice = Math.max(0, Number(price) || 0);
    this.zonePricings.update(list => list.map((item, idx) => idx === index ? { ...item, price: safePrice } : item));
  }

  private rebuildBookingZones(mode: TicketingMode): void {
    if (mode === TicketingMode.StandingOnly) {
      this.zonePricings.set([
        { zoneName: 'Standing General Admission', label: 'Standing General Admission (Vé Đứng)', price: 500000, colorHex: '#0284c7' }
      ]);
      return;
    }

    const zones = new Map<string, { zoneName: string; label: string; price: number; colorHex: string }>();
    const layout = this.cachedVenueLayout;
    if (layout?.seats && layout.seats.length > 0) {
      for (const s of layout.seats) {
        const zName = (s.zone || 'Standard Zone').trim();
        if (zName.toLowerCase().includes('space') || zName.toLowerCase().includes('aisle')) continue;
        if (!zones.has(zName.toLowerCase())) {
          const isVip = zName.toLowerCase().includes('vip');
          zones.set(zName.toLowerCase(), {
            zoneName: zName,
            label: zName,
            price: isVip ? 1200000 : 600000,
            colorHex: isVip ? '#00f0ff' : '#0284c7'
          });
        }
      }
    } else if (layout?.zones && layout.zones.length > 0) {
      for (const z of layout.zones) {
        const isVip = z.name.toLowerCase().includes('vip');
        zones.set(z.name.toLowerCase(), {
          zoneName: z.name,
          label: z.name,
          price: isVip ? 1200000 : 600000,
          colorHex: z.colorHex || (isVip ? '#00f0ff' : '#0284c7')
        });
      }
    }

    if (zones.size === 0) {
      zones.set('general admission', {
        zoneName: 'General Admission',
        label: 'General Admission',
        price: 500000,
        colorHex: '#00f0ff'
      });
    }

    if (mode === TicketingMode.Hybrid) {
      zones.set('fanzone', {
        zoneName: 'Fanzone',
        label: 'Fanzone Sân Cỏ (Vé Đứng)',
        price: 550000,
        colorHex: '#10b981'
      });
    }

    this.zonePricings.set(Array.from(zones.values()));
  }

  submitCreateEventFromBooking(): void {
    const b = this.activeBookingForEvent();
    if (!b) return;

    this.createEventForm.markAllAsTouched();
    const fv = this.createEventForm.getRawValue();
    if (this.createEventForm.invalid || !fv.title?.trim()) {
      this.toast.warning('Vui lòng nhập đầy đủ Tên Show và thời gian mở/đóng cổng bán vé.');
      return;
    }

    const salesStart = new Date(fv.salesStartTime!);
    const salesEnd = new Date(fv.salesEndTime!);
    if (isNaN(salesStart.getTime()) || isNaN(salesEnd.getTime()) || salesEnd <= salesStart) {
      this.toast.warning('Thời gian đóng cổng bán vé phải sau thời gian mở cổng bán vé.');
      return;
    }

    if (salesEnd > new Date(b.startTime)) {
      this.toast.warning('Thời gian đóng cổng bán vé không được sau giờ bắt đầu sự kiện.');
      return;
    }

    this.creatingEventFromBooking.set(true);
    this.eventApi.createEventFromBooking({
      venueBookingId: b.id,
      title: fv.title.trim(),
      description: fv.description?.trim() || undefined,
      bannerUrl: fv.bannerUrl?.trim() || undefined,
      salesStartTime: salesStart.toISOString(),
      salesEndTime: salesEnd.toISOString(),
      zonePricings: this.zonePricings().map(z => ({
        zoneName: z.zoneName,
        price: z.price,
        colorHex: z.colorHex
      })),
      ticketingMode: this.createEventTicketingMode(),
      submitForApproval: Boolean(fv.submitForApproval)
    }).subscribe({
      next: res => {
        this.creatingEventFromBooking.set(false);
        if (res.success) {
          this.toast.success(res.message || 'Khởi tạo show diễn từ đơn thuê mặt bằng thành công!');
          this.closeCreateEventModal();
          this.loadBookings();
        }
      },
      error: err => {
        this.creatingEventFromBooking.set(false);
        this.toast.error(err?.message || 'Không thể khởi tạo show diễn từ đơn thuê này.');
      }
    });
  }

  private defaultDateTimeLocal(daysFromNow: number, hour: number): string {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    d.setHours(hour, 0, 0, 0);
    return this.toDateTimeLocalInput(d);
  }

  private toDateTimeLocalInput(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
