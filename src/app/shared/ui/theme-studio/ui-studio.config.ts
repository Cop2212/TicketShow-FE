import { UiCustomizerGroup } from '../../../core/themes';

/**
 * Cấu hình render động cho Tab 2 ("Tự chỉnh chi tiết") của Studio Giao Diện.
 * Tách riêng file để chỉ lazy chunk ui-theme-studio-component import (không phình Home hay AI Chat).
 */
export const UI_STUDIO_CUSTOMIZER_GROUPS: readonly UiCustomizerGroup[] = [
  {
    key: 'headerStyle',
    title: 'Thanh điều hướng (Header)',
    subtitle: 'Chọn đảo nổi bo tròn hoặc thanh tràn viền cố định',
    columnsClass: 'grid-cols-2 sm:grid-cols-3',
    options: [
      { id: 'auto', label: 'Theo style' },
      { id: 'floating', label: 'Đảo nổi' },
      { id: 'stage-hud', label: 'Laser HUD' },
      { id: 'edge-bar', label: 'Tràn viền' },
      { id: 'opera-double', label: 'Viền kép' }
    ]
  },
  {
    key: 'backdrop',
    title: 'Họa tiết nền không gian',
    subtitle: 'Thay đổi chất liệu nền sân khấu toàn trang',
    columnsClass: 'grid-cols-2 sm:grid-cols-3',
    options: [
      { id: 'auto', label: 'Theo style' },
      { id: 'ambient', label: 'Quầng sáng' },
      { id: 'blueprint', label: 'Lưới Blueprint' },
      { id: 'diagonal', label: 'Sọc chéo Rock' },
      { id: 'laser', label: 'Tia sáng Laser' },
      { id: 'clean', label: 'Nền trơn' }
    ]
  },
  {
    key: 'heroLayout',
    title: 'Bố cục Hero Trang chủ',
    subtitle: 'Đổi kiến trúc khu vực mở màn trang chủ',
    columnsClass: 'grid-cols-2',
    options: [
      { id: 'auto', label: 'Theo style' },
      { id: 'spotlight', label: 'Spotlight giữa' },
      { id: 'brutalist-split', label: '2 cột Thông số' },
      { id: 'edm-stage', label: 'Mainstage Equalizer' },
      { id: 'rock-poster', label: 'Tour Poster' },
      { id: 'acoustic-editorial', label: 'Editorial Đĩa than' },
      { id: 'symphony-playbill', label: 'Khung Playbill' }
    ]
  },
  {
    key: 'cardLayout',
    title: 'Kiểu hiển thị Danh sách Show',
    subtitle: 'Phối độc lập cách trưng bày thẻ sự kiện',
    columnsClass: 'grid-cols-2',
    options: [
      { id: 'auto', label: 'Theo style' },
      { id: 'grid-3', label: 'Lưới 3 cột' },
      { id: 'ticket-strip', label: 'Dải vé ngang' },
      { id: 'bento-headliner', label: 'Bento Headliner' },
      { id: 'rock-poster', label: 'Áp-phích góc vát' },
      { id: 'editorial-split', label: 'Tạp chí 2 cột' },
      { id: 'opera-program', label: 'Khung Opera' }
    ]
  },
  {
    key: 'fontStyle',
    title: 'Kiểu chữ tiêu đề',
    subtitle: 'Đổi sắc thái chữ của các tiêu đề lớn',
    columnsClass: 'grid-cols-2 sm:grid-cols-4',
    options: [
      { id: 'auto', label: 'Theo style' },
      { id: 'sans', label: 'Hiện đại' },
      { id: 'mono', label: 'Mono' },
      { id: 'serif', label: 'Serif' }
    ]
  },
  {
    key: 'shape',
    title: 'Hình khối bo góc',
    subtitle: 'Bảo vệ nguyên vẹn sơ đồ ghế & biểu tượng tròn',
    columnsClass: 'grid-cols-2 sm:grid-cols-4',
    options: [
      { id: 'auto', label: 'Theo style' },
      { id: 'sharp', label: 'Vuông cứng' },
      { id: 'balanced', label: 'Cân bằng' },
      { id: 'pill', label: 'Bo mềm' }
    ]
  },
  {
    key: 'fontScale',
    title: 'Cỡ chữ toàn trang',
    subtitle: 'Phóng to đồng bộ văn bản theo đơn vị rem',
    columnsClass: 'grid-cols-3',
    options: [
      { id: 'normal', label: 'Chuẩn' },
      { id: 'large', label: 'Lớn' },
      { id: 'xlarge', label: 'Rất lớn' }
    ]
  }
];
