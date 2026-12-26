export type UiStylePreset =
  | 'modern-stage'
  | 'brutalist-grid'
  | 'edm-festival'
  | 'rock-metal'
  | 'acoustic-lounge'
  | 'classical-symphony';

export type UiColorPalette =
  | 'cyber-cyan'
  | 'royal-violet'
  | 'crimson-rock'
  | 'sunset-amber'
  | 'champagne-gold'
  | 'emerald-pulse'
  | 'arctic-ice';

export type ResolvedHeaderStyle = 'floating' | 'stage-hud' | 'edge-bar' | 'opera-double';
export type UiHeaderStyle = 'auto' | ResolvedHeaderStyle;

export type ResolvedBackdropStyle = 'ambient' | 'blueprint' | 'diagonal' | 'laser' | 'clean';
export type UiBackdropStyle = 'auto' | ResolvedBackdropStyle;

export type HomeHeroLayout =
  | 'spotlight'
  | 'brutalist-split'
  | 'edm-stage'
  | 'rock-poster'
  | 'acoustic-editorial'
  | 'symphony-playbill';
export type UiHeroLayout = 'auto' | HomeHeroLayout;

export type HomeCardLayout =
  | 'grid-3'
  | 'ticket-strip'
  | 'bento-headliner'
  | 'rock-poster'
  | 'editorial-split'
  | 'opera-program';
export type UiCardLayout = 'auto' | HomeCardLayout;

export type ResolvedFontStyle = 'sans' | 'mono' | 'serif';
export type UiFontStyle = 'auto' | ResolvedFontStyle;

export type ResolvedCornerShape = 'default' | 'sharp' | 'balanced' | 'pill';
export type UiCornerShape = 'auto' | 'sharp' | 'balanced' | 'pill';

export type UiFontScale = 'normal' | 'large' | 'xlarge';

export interface UiPreferences {
  style: UiStylePreset;
  palette: UiColorPalette;
  headerStyle: UiHeaderStyle;
  backdrop: UiBackdropStyle;
  heroLayout: UiHeroLayout;
  cardLayout: UiCardLayout;
  fontStyle: UiFontStyle;
  shape: UiCornerShape;
  fontScale: UiFontScale;
  reducedMotion: boolean;
  highContrast: boolean;
}

export interface EffectiveUiPreferences {
  style: UiStylePreset;
  palette: UiColorPalette;
  headerStyle: ResolvedHeaderStyle;
  backdrop: ResolvedBackdropStyle;
  heroLayout: HomeHeroLayout;
  cardLayout: HomeCardLayout;
  fontStyle: ResolvedFontStyle;
  shape: ResolvedCornerShape;
  fontScale: UiFontScale;
  reducedMotion: boolean;
  highContrast: boolean;
}

export interface UiPreferenceAction {
  style?: string | null;
  palette?: string | null;
  headerStyle?: string | null;
  backdrop?: string | null;
  heroLayout?: string | null;
  cardLayout?: string | null;
  fontStyle?: string | null;
  shape?: string | null;
  fontScale?: string | null;
  reducedMotion?: boolean | null;
  highContrast?: boolean | null;
  resetToDefault?: boolean;
}

export interface UiStyleOption {
  id: UiStylePreset;
  label: string;
  vibe: string;
  defaultPalette: UiColorPalette;
  previewRadiusClass: string;
}

export interface UiPaletteOption {
  id: UiColorPalette;
  label: string;
  swatchHex: string;
  secondaryHex: string;
}

export type UiCustomizableAxisKey =
  | 'headerStyle'
  | 'backdrop'
  | 'heroLayout'
  | 'cardLayout'
  | 'fontStyle'
  | 'shape'
  | 'fontScale';

export interface UiAxisOption {
  id: string;
  label: string;
}

export interface UiCustomizerGroup {
  key: UiCustomizableAxisKey;
  title: string;
  subtitle: string;
  columnsClass: string;
  options: readonly UiAxisOption[];
}
