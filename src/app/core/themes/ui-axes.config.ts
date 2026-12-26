import {
  UiCornerShape,
  UiFontScale,
  UiPaletteOption,
  UiPreferences,
  UiStyleOption
} from './ui-theme.types';

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
  style: 'modern-stage',
  palette: 'cyber-cyan',
  headerStyle: 'auto',
  backdrop: 'auto',
  heroLayout: 'auto',
  cardLayout: 'auto',
  fontStyle: 'auto',
  shape: 'auto',
  fontScale: 'normal',
  reducedMotion: false,
  highContrast: false
};

export const UI_STYLE_OPTIONS: readonly UiStyleOption[] = [
  {
    id: 'modern-stage',
    label: 'Sân Khấu Hiện Đại',
    vibe: 'Đảo nổi • Lưới 3 cột kính hiện đại',
    defaultPalette: 'cyber-cyan',
    previewRadiusClass: 'rounded-xl'
  },
  {
    id: 'brutalist-grid',
    label: 'Góc Cạnh Cứng Nhắc',
    vibe: 'Header tràn viền • Lưới Blueprint • Vé ngang',
    defaultPalette: 'arctic-ice',
    previewRadiusClass: 'rounded-none'
  },
  {
    id: 'edm-festival',
    label: 'EDM / Rave Festival',
    vibe: 'Laser HUD • Equalizer • Bento Headliner',
    defaultPalette: 'royal-violet',
    previewRadiusClass: 'rounded-2xl'
  },
  {
    id: 'rock-metal',
    label: 'Rock / Metal',
    vibe: 'Tour Bar • Nền chéo • Thẻ Áp-phích góc vát',
    defaultPalette: 'crimson-rock',
    previewRadiusClass: 'rounded-sm'
  },
  {
    id: 'acoustic-lounge',
    label: 'Acoustic / Indie',
    vibe: 'Editorial 2 cột • Đĩa than • Thẻ ngang ấm',
    defaultPalette: 'sunset-amber',
    previewRadiusClass: 'rounded-3xl'
  },
  {
    id: 'classical-symphony',
    label: 'Giao Hưởng / Opera',
    vibe: 'Masthead vàng kim • Serif • Khung Playbill',
    defaultPalette: 'champagne-gold',
    previewRadiusClass: 'rounded-md'
  }
];

export const UI_PALETTE_OPTIONS: readonly UiPaletteOption[] = [
  { id: 'cyber-cyan', label: 'Electric Cyan', swatchHex: '#00f0ff', secondaryHex: '#38bdf8' },
  { id: 'royal-violet', label: 'Tím Neon', swatchHex: '#d8b4fe', secondaryHex: '#a78bfa' },
  { id: 'crimson-rock', label: 'Đỏ San Hô', swatchHex: '#ff6b8b', secondaryHex: '#fb7185' },
  { id: 'sunset-amber', label: 'Vàng Hổ Phách', swatchHex: '#fcd34d', secondaryHex: '#f59e0b' },
  { id: 'champagne-gold', label: 'Vàng Kim', swatchHex: '#fde047', secondaryHex: '#eab308' },
  { id: 'emerald-pulse', label: 'Xanh Ngọc', swatchHex: '#34d399', secondaryHex: '#2dd4bf' },
  { id: 'arctic-ice', label: 'Bạc Băng', swatchHex: '#f1f5f9', secondaryHex: '#cbd5e1' }
];

export const UI_SHAPE_OPTIONS: readonly { id: UiCornerShape; label: string }[] = [
  { id: 'auto', label: 'Theo style' },
  { id: 'sharp', label: 'Vuông cứng' },
  { id: 'balanced', label: 'Cân bằng' },
  { id: 'pill', label: 'Bo mềm' }
];

export const UI_FONT_OPTIONS: readonly { id: UiFontScale; label: string }[] = [
  { id: 'normal', label: 'Chuẩn' },
  { id: 'large', label: 'Lớn' },
  { id: 'xlarge', label: 'Rất lớn' }
];

export const VALID_UI_STYLES: ReadonlySet<string> = new Set(UI_STYLE_OPTIONS.map(o => o.id));
export const VALID_UI_PALETTES: ReadonlySet<string> = new Set(UI_PALETTE_OPTIONS.map(o => o.id));
export const VALID_UI_HEADERS: ReadonlySet<string> = new Set(['auto', 'floating', 'stage-hud', 'edge-bar', 'opera-double']);
export const VALID_UI_BACKDROPS: ReadonlySet<string> = new Set(['auto', 'ambient', 'blueprint', 'diagonal', 'laser', 'clean']);
export const VALID_UI_HERO_LAYOUTS: ReadonlySet<string> = new Set([
  'auto', 'spotlight', 'brutalist-split', 'edm-stage', 'rock-poster', 'acoustic-editorial', 'symphony-playbill'
]);
export const VALID_UI_CARD_LAYOUTS: ReadonlySet<string> = new Set([
  'auto', 'grid-3', 'ticket-strip', 'bento-headliner', 'rock-poster', 'editorial-split', 'opera-program'
]);
export const VALID_UI_FONT_STYLES: ReadonlySet<string> = new Set(['auto', 'sans', 'mono', 'serif']);
export const VALID_UI_SHAPES: ReadonlySet<string> = new Set(UI_SHAPE_OPTIONS.map(o => o.id));
export const VALID_UI_FONTS: ReadonlySet<string> = new Set(UI_FONT_OPTIONS.map(o => o.id));

export const UI_AXIS_VALUE_LABELS: Readonly<Record<string, string>> = {
  auto: 'Theo phong cách',
  default: 'Tự nhiên',
  floating: 'Đảo nổi bo tròn',
  'stage-hud': 'Đảo nổi Laser HUD',
  'edge-bar': 'Thanh tràn viền',
  'opera-double': 'Viền kép cổ điển',
  ambient: 'Quầng sáng dịu',
  blueprint: 'Lưới Blueprint',
  diagonal: 'Sọc chéo Rock',
  laser: 'Tia sáng Laser',
  clean: 'Nền trơn tối giản',
  spotlight: 'Spotlight giữa',
  'brutalist-split': '2 cột Thông số',
  'edm-stage': 'Mainstage Equalizer',
  'rock-poster': 'Áp-phích Rock',
  'acoustic-editorial': 'Editorial Đĩa than',
  'symphony-playbill': 'Khung Playbill',
  'grid-3': 'Lưới 3 cột',
  'ticket-strip': 'Dải vé ngang',
  'bento-headliner': 'Bento Headliner',
  'editorial-split': 'Tạp chí 2 cột',
  'opera-program': 'Khung Opera',
  sans: 'Sans Hiện đại',
  mono: 'Mono Kỹ thuật',
  serif: 'Serif Cổ điển',
  sharp: 'Vuông cứng',
  balanced: 'Cân bằng',
  pill: 'Bo mềm',
  normal: 'Chuẩn',
  large: 'Lớn',
  xlarge: 'Rất lớn'
};
