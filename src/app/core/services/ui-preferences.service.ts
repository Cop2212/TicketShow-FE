import { Injectable, computed, signal } from '@angular/core';
import {
  DEFAULT_UI_PREFERENCES,
  UI_AXIS_VALUE_LABELS,
  UI_PALETTE_OPTIONS,
  UI_STYLE_OPTIONS,
  UiBackdropStyle,
  UiCardLayout,
  UiColorPalette,
  UiCornerShape,
  UiFontScale,
  UiFontStyle,
  UiHeaderStyle,
  UiHeroLayout,
  UiPreferenceAction,
  UiPreferences,
  UiStylePreset,
  VALID_UI_BACKDROPS,
  VALID_UI_CARD_LAYOUTS,
  VALID_UI_FONTS,
  VALID_UI_FONT_STYLES,
  VALID_UI_HEADERS,
  VALID_UI_HERO_LAYOUTS,
  VALID_UI_PALETTES,
  VALID_UI_SHAPES,
  VALID_UI_STYLES,
  resolveEffectivePreferences,
  syncUiPreferencesToDom
} from '../themes';

export const UI_PREFERENCES_STORAGE_KEY = 'ticketshow_ui_prefs_v1';

@Injectable({
  providedIn: 'root'
})
export class UiPreferencesService {
  private readonly state = signal<UiPreferences>(this.loadFromStorage());
  private readonly previousState = signal<UiPreferences | null>(null);

  readonly prefs = this.state.asReadonly();
  readonly effectivePrefs = computed(() => resolveEffectivePreferences(this.state()));
  readonly canUndo = computed(() => this.previousState() !== null);

  readonly isDefault = computed(() => {
    const p = this.state();
    return (
      p.style === DEFAULT_UI_PREFERENCES.style &&
      p.palette === DEFAULT_UI_PREFERENCES.palette &&
      p.headerStyle === DEFAULT_UI_PREFERENCES.headerStyle &&
      p.backdrop === DEFAULT_UI_PREFERENCES.backdrop &&
      p.heroLayout === DEFAULT_UI_PREFERENCES.heroLayout &&
      p.cardLayout === DEFAULT_UI_PREFERENCES.cardLayout &&
      p.fontStyle === DEFAULT_UI_PREFERENCES.fontStyle &&
      p.shape === DEFAULT_UI_PREFERENCES.shape &&
      p.fontScale === DEFAULT_UI_PREFERENCES.fontScale &&
      p.reducedMotion === DEFAULT_UI_PREFERENCES.reducedMotion &&
      p.highContrast === DEFAULT_UI_PREFERENCES.highContrast
    );
  });

  constructor() {
    syncUiPreferencesToDom(this.effectivePrefs());
  }

  applyAction(action: UiPreferenceAction | null | undefined): string | null {
    if (!action) {
      return null;
    }

    const current = this.state();

    if (action.resetToDefault) {
      this.commit(current, { ...DEFAULT_UI_PREFERENCES });
      return 'Đã khôi phục giao diện mặc định (Sân Khấu Hiện Đại • Electric Cyan)';
    }

    const next: UiPreferences = { ...current };
    const summaryParts: string[] = [];

    const validStyle = pickValid<UiStylePreset>(action.style, VALID_UI_STYLES);
    const validPalette = pickValid<UiColorPalette>(action.palette, VALID_UI_PALETTES);
    const validHeader = pickValid<UiHeaderStyle>(action.headerStyle, VALID_UI_HEADERS);
    const validBackdrop = pickValid<UiBackdropStyle>(action.backdrop, VALID_UI_BACKDROPS);
    const validHero = pickValid<UiHeroLayout>(action.heroLayout, VALID_UI_HERO_LAYOUTS);
    const validCard = pickValid<UiCardLayout>(action.cardLayout, VALID_UI_CARD_LAYOUTS);
    const validFontStyle = pickValid<UiFontStyle>(action.fontStyle, VALID_UI_FONT_STYLES);
    const validShape = pickValid<UiCornerShape>(action.shape, VALID_UI_SHAPES);
    const validFontScale = pickValid<UiFontScale>(action.fontScale, VALID_UI_FONTS);

    // Khi đổi Preset mẫu: reset các trục phụ về 'auto' trừ trục được truyền tường minh ngay trong cùng action
    if (validStyle) {
      next.style = validStyle;
      next.headerStyle = validHeader ?? 'auto';
      next.backdrop = validBackdrop ?? 'auto';
      next.heroLayout = validHero ?? 'auto';
      next.cardLayout = validCard ?? 'auto';
      next.fontStyle = validFontStyle ?? 'auto';
      next.shape = validShape ?? 'auto';

      const styleMeta = UI_STYLE_OPTIONS.find(o => o.id === validStyle);
      if (styleMeta) {
        summaryParts.push(`Phong cách ${styleMeta.label}`);
        if (!validPalette) {
          next.palette = styleMeta.defaultPalette;
          const autoPalette = UI_PALETTE_OPTIONS.find(p => p.id === styleMeta.defaultPalette);
          if (autoPalette) {
            summaryParts.push(`Màu ${autoPalette.label}`);
          }
        }
      }
    }

    if (validPalette) {
      next.palette = validPalette;
      const paletteMeta = UI_PALETTE_OPTIONS.find(p => p.id === validPalette);
      if (paletteMeta) {
        summaryParts.push(`Màu ${paletteMeta.label}`);
      }
    }

    if (validHeader) {
      next.headerStyle = validHeader;
      summaryParts.push(`Thanh menu: ${labelFor(validHeader)}`);
    }

    if (validBackdrop) {
      next.backdrop = validBackdrop;
      summaryParts.push(`Nền: ${labelFor(validBackdrop)}`);
    }

    if (validHero) {
      next.heroLayout = validHero;
      summaryParts.push(`Hero: ${labelFor(validHero)}`);
    }

    if (validCard) {
      next.cardLayout = validCard;
      summaryParts.push(`Danh sách Show: ${labelFor(validCard)}`);
    }

    if (validFontStyle) {
      next.fontStyle = validFontStyle;
      summaryParts.push(`Kiểu chữ: ${labelFor(validFontStyle)}`);
    }

    if (validShape) {
      next.shape = validShape;
      summaryParts.push(`Hình khối: ${labelFor(validShape)}`);
    }

    if (validFontScale) {
      next.fontScale = validFontScale;
      summaryParts.push(`Cỡ chữ ${labelFor(validFontScale)}`);
    }

    if (typeof action.reducedMotion === 'boolean') {
      next.reducedMotion = action.reducedMotion;
      summaryParts.push(action.reducedMotion ? 'Bật giảm hiệu ứng' : 'Bật hiệu ứng chuẩn');
    }

    if (typeof action.highContrast === 'boolean') {
      next.highContrast = action.highContrast;
      summaryParts.push(action.highContrast ? 'Bật tương phản cao' : 'Tương phản chuẩn');
    }

    if (summaryParts.length === 0) {
      return null;
    }

    this.commit(current, next);
    return summaryParts.join(' • ');
  }

  setAxis<K extends keyof UiPreferences>(key: K, value: UiPreferences[K]): void {
    this.applyAction({ [key]: value } as UiPreferenceAction);
  }

  setStyle(style: UiStylePreset): void {
    this.applyAction({ style });
  }

  setPalette(palette: UiColorPalette): void {
    this.applyAction({ palette });
  }

  setShape(shape: UiCornerShape): void {
    this.applyAction({ shape });
  }

  setFontScale(fontScale: UiFontScale): void {
    this.applyAction({ fontScale });
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.applyAction({ reducedMotion });
  }

  setHighContrast(highContrast: boolean): void {
    this.applyAction({ highContrast });
  }

  undo(): boolean {
    const prev = this.previousState();
    if (!prev) {
      return false;
    }

    this.previousState.set(null);
    this.state.set(prev);
    syncUiPreferencesToDom(resolveEffectivePreferences(prev));
    this.saveToStorage(prev);
    return true;
  }

  reset(): void {
    this.applyAction({ resetToDefault: true });
  }

  private commit(previous: UiPreferences, next: UiPreferences): void {
    this.previousState.set(previous);
    this.state.set(next);
    syncUiPreferencesToDom(resolveEffectivePreferences(next));
    this.saveToStorage(next);
  }

  private loadFromStorage(): UiPreferences {
    try {
      const raw = localStorage.getItem(UI_PREFERENCES_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_UI_PREFERENCES };
      }

      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return { ...DEFAULT_UI_PREFERENCES };
      }

      const r = parsed as Record<string, unknown>;
      return {
        style: pickValid<UiStylePreset>(r['style'], VALID_UI_STYLES) ?? DEFAULT_UI_PREFERENCES.style,
        palette: pickValid<UiColorPalette>(r['palette'], VALID_UI_PALETTES) ?? DEFAULT_UI_PREFERENCES.palette,
        headerStyle: pickValid<UiHeaderStyle>(r['headerStyle'], VALID_UI_HEADERS) ?? 'auto',
        backdrop: pickValid<UiBackdropStyle>(r['backdrop'], VALID_UI_BACKDROPS) ?? 'auto',
        heroLayout: pickValid<UiHeroLayout>(r['heroLayout'], VALID_UI_HERO_LAYOUTS) ?? 'auto',
        cardLayout: pickValid<UiCardLayout>(r['cardLayout'], VALID_UI_CARD_LAYOUTS) ?? 'auto',
        fontStyle: pickValid<UiFontStyle>(r['fontStyle'], VALID_UI_FONT_STYLES) ?? 'auto',
        shape: pickValid<UiCornerShape>(r['shape'], VALID_UI_SHAPES) ?? 'auto',
        fontScale: pickValid<UiFontScale>(r['fontScale'], VALID_UI_FONTS) ?? DEFAULT_UI_PREFERENCES.fontScale,
        reducedMotion: r['reducedMotion'] === true,
        highContrast: r['highContrast'] === true
      };
    } catch {
      return { ...DEFAULT_UI_PREFERENCES };
    }
  }

  private saveToStorage(prefs: UiPreferences): void {
    try {
      localStorage.setItem(UI_PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }
}

function pickValid<T extends string>(value: unknown, validSet: ReadonlySet<string>): T | null {
  return typeof value === 'string' && validSet.has(value) ? (value as T) : null;
}

function labelFor(value: string): string {
  return UI_AXIS_VALUE_LABELS[value] ?? value;
}
