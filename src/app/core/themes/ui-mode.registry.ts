import {
  HomeCardLayout,
  HomeHeroLayout,
  ResolvedBackdropStyle,
  ResolvedCornerShape,
  ResolvedFontStyle,
  ResolvedHeaderStyle,
  UiColorPalette,
  UiStylePreset
} from './ui-theme.types';

export interface UiModeDefaults {
  palette: UiColorPalette;
  headerStyle: ResolvedHeaderStyle;
  backdrop: ResolvedBackdropStyle;
  heroLayout: HomeHeroLayout;
  cardLayout: HomeCardLayout;
  fontStyle: ResolvedFontStyle;
  shape: ResolvedCornerShape;
}

export interface UiModeBlueprint {
  id: UiStylePreset;
  defaults: UiModeDefaults;
  heroLayout: HomeHeroLayout;
  cardLayout: HomeCardLayout;
  badgeText: string;
  heroLine1: string;
  heroHighlight: string;
  heroSubtitle: string;
  sectionTitle: string;
  sectionSubtitle: string;
  ctaSeatedLabel: string;
  ctaStandingLabel: string;
}

const MODE_BLUEPRINTS: Record<UiStylePreset, UiModeBlueprint> = {
  'modern-stage': {
    id: 'modern-stage',
    defaults: {
      palette: 'cyber-cyan',
      headerStyle: 'floating',
      backdrop: 'ambient',
      heroLayout: 'spotlight',
      cardLayout: 'grid-3',
      fontStyle: 'sans',
      shape: 'default'
    },
    heroLayout: 'spotlight',
    cardLayout: 'grid-3',
    badgeText: 'HỆ THỐNG PHÂN PHỐI VÉ ĐỘC QUYỀN 2026',
    heroLine1: 'Đại Nhạc Hội &',
    heroHighlight: 'Live Concert Đỉnh Cao',
    heroSubtitle:
      'Đặt vé sự kiện thời gian thực với khóa giữ chỗ nguyên tử Redis Atomic Lock. Loại bỏ 100% tình trạng quá tải, trùng ghế và vé giả với mã QR ký số HMAC.',
    sectionTitle: 'Sự Kiện Đang Mở Bán',
    sectionSubtitle: 'Vé bán ra được khóa giữ chỗ độc quyền trong 5 phút',
    ctaSeatedLabel: 'Chọn Ghế',
    ctaStandingLabel: 'Đặt Vé'
  },
  'brutalist-grid': {
    id: 'brutalist-grid',
    defaults: {
      palette: 'arctic-ice',
      headerStyle: 'edge-bar',
      backdrop: 'blueprint',
      heroLayout: 'brutalist-split',
      cardLayout: 'ticket-strip',
      fontStyle: 'mono',
      shape: 'sharp'
    },
    heroLayout: 'brutalist-split',
    cardLayout: 'ticket-strip',
    badgeText: 'SYSTEM // TICKETSHOW.OS v2026',
    heroLine1: 'CỔNG PHÁT HÀNH VÉ',
    heroHighlight: 'KỸ THUẬT TỐC ĐỘ CAO',
    heroSubtitle:
      'Giao diện lưới tọa độ tối giản, độ tương phản sắc cạnh. Khóa ghế nguyên tử 5 phút, tra cứu vé QR tức thì, không rườm rà.',
    sectionTitle: 'DANH MỤC VÉ TRỰC TUYẾN',
    sectionSubtitle: 'Hiển thị dạng dải vé ngang — đối chiếu giá & tồn kho tức thì',
    ctaSeatedLabel: 'CHỌN GHẾ',
    ctaStandingLabel: 'ĐẶT VÉ'
  },
  'edm-festival': {
    id: 'edm-festival',
    defaults: {
      palette: 'royal-violet',
      headerStyle: 'stage-hud',
      backdrop: 'laser',
      heroLayout: 'edm-stage',
      cardLayout: 'bento-headliner',
      fontStyle: 'sans',
      shape: 'default'
    },
    heroLayout: 'edm-stage',
    cardLayout: 'bento-headliner',
    badgeText: 'MAIN STAGE LIVE • RAVE & ELECTRONIC 2026',
    heroLine1: 'Bùng Nổ Năng Lượng',
    heroHighlight: 'Lễ Hội Âm Nhạc EDM',
    heroSubtitle:
      'Săn vé Fanzone & VIP cực nhanh trước giờ drop. Sơ đồ ghế real-time SignalR và vé QR chống giả mạo cho mọi đêm hội ánh sáng.',
    sectionTitle: 'Headliner & Đêm Hội Nổi Bật',
    sectionSubtitle: 'Show mở màn nổi bật nhất được đặt lên đầu sân khấu Bento',
    ctaSeatedLabel: 'Vào Sơ Đồ',
    ctaStandingLabel: 'Săn Vé Ngay'
  },
  'rock-metal': {
    id: 'rock-metal',
    defaults: {
      palette: 'crimson-rock',
      headerStyle: 'edge-bar',
      backdrop: 'diagonal',
      heroLayout: 'rock-poster',
      cardLayout: 'rock-poster',
      fontStyle: 'sans',
      shape: 'sharp'
    },
    heroLayout: 'rock-poster',
    cardLayout: 'rock-poster',
    badgeText: 'UNDERGROUND TOUR • LIVE LOUD 2026',
    heroLine1: 'SÂN KHẤU ROCK &',
    heroHighlight: 'ĐÊM DIỄN CHÁY HẾT MÌNH',
    heroSubtitle:
      'Không phe vé, không trùng ghế. Giữ chỗ siêu tốc 5 phút, cầm mã QR vào thẳng khu vực trình diễn.',
    sectionTitle: 'LỊCH TOUR & ĐÊM DIỄN SẮP TỚI',
    sectionSubtitle: 'Khung áp-phích tương phản cao cho từng đêm diễn đang mở cổng',
    ctaSeatedLabel: 'CHỐT GHẾ',
    ctaStandingLabel: 'CHIẾN NGAY'
  },
  'acoustic-lounge': {
    id: 'acoustic-lounge',
    defaults: {
      palette: 'sunset-amber',
      headerStyle: 'edge-bar',
      backdrop: 'ambient',
      heroLayout: 'acoustic-editorial',
      cardLayout: 'editorial-split',
      fontStyle: 'sans',
      shape: 'pill'
    },
    heroLayout: 'acoustic-editorial',
    cardLayout: 'editorial-split',
    badgeText: 'PHÒNG TRÀ & ACOUSTIC LOUNGE',
    heroLine1: 'Lắng Đọng Giai Điệu',
    heroHighlight: 'Đêm Nhạc Mộc & Indie',
    heroSubtitle:
      'Không gian ấm áp, nhẹ nhàng để bạn chọn những vị trí ngồi đẹp nhất cho buổi hẹn tối nay cùng âm nhạc trực tiếp.',
    sectionTitle: 'Gợi Ý Đêm Nhạc Tuyển Chọn',
    sectionSubtitle: 'Trình bày thoáng mắt theo phong cách tạp chí âm nhạc',
    ctaSeatedLabel: 'Chọn Chỗ Ngồi',
    ctaStandingLabel: 'Đặt Chỗ'
  },
  'classical-symphony': {
    id: 'classical-symphony',
    defaults: {
      palette: 'champagne-gold',
      headerStyle: 'opera-double',
      backdrop: 'ambient',
      heroLayout: 'symphony-playbill',
      cardLayout: 'opera-program',
      fontStyle: 'serif',
      shape: 'default'
    },
    heroLayout: 'symphony-playbill',
    cardLayout: 'opera-program',
    badgeText: 'NHÀ HÁT GIAO HƯỞNG • MÙA DIỄN 2026',
    heroLine1: 'Chương Trình Hòa Nhạc &',
    heroHighlight: 'Nghệ Thuật Sân Khấu Cổ Điển',
    heroSubtitle:
      'Trải nghiệm chọn vị trí khán phòng trang trọng, xác thực vé điện tử tinh tế với chữ ký mật mã chuẩn quốc tế.',
    sectionTitle: 'Chương Trình Biểu Diễn Mùa Này',
    sectionSubtitle: 'Khung chương trình cổ điển — chọn hạng ghế khán phòng trực tuyến',
    ctaSeatedLabel: 'Chọn Hạng Ghế',
    ctaStandingLabel: 'Đăng Ký Vé'
  }
};

export function getUiModeBlueprint(style: UiStylePreset): UiModeBlueprint {
  return MODE_BLUEPRINTS[style] ?? MODE_BLUEPRINTS['modern-stage'];
}
