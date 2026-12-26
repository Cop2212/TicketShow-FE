import { getUiModeBlueprint } from './ui-mode.registry';
import { EffectiveUiPreferences, UiPreferences } from './ui-theme.types';

/**
 * Giải phân giải duy nhất mọi giá trị 'auto' sang giá trị thực dựa trên phong cách mẫu đang chọn.
 * Mọi tầng CSS và HomeComponent chỉ đọc từ kết quả này → không bao giờ có xung đột specificity.
 */
export function resolveEffectivePreferences(prefs: UiPreferences): EffectiveUiPreferences {
  const defaults = getUiModeBlueprint(prefs.style).defaults;

  return {
    style: prefs.style,
    palette: prefs.palette,
    headerStyle: prefs.headerStyle === 'auto' ? defaults.headerStyle : prefs.headerStyle,
    backdrop: prefs.backdrop === 'auto' ? defaults.backdrop : prefs.backdrop,
    heroLayout: prefs.heroLayout === 'auto' ? defaults.heroLayout : prefs.heroLayout,
    cardLayout: prefs.cardLayout === 'auto' ? defaults.cardLayout : prefs.cardLayout,
    fontStyle: prefs.fontStyle === 'auto' ? defaults.fontStyle : prefs.fontStyle,
    shape: prefs.shape === 'auto' ? defaults.shape : prefs.shape,
    fontScale: prefs.fontScale,
    reducedMotion: prefs.reducedMotion,
    highContrast: prefs.highContrast
  };
}

export function syncUiPreferencesToDom(effective: EffectiveUiPreferences): void {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  root.setAttribute('data-ui-style', effective.style);
  root.setAttribute('data-ui-palette', effective.palette);
  root.setAttribute('data-ui-header', effective.headerStyle);
  root.setAttribute('data-ui-backdrop', effective.backdrop);
  root.setAttribute('data-ui-font-style', effective.fontStyle);

  if (effective.shape === 'default') {
    root.removeAttribute('data-ui-shape');
    root.removeAttribute('data-ui-radius');
  } else {
    root.setAttribute('data-ui-shape', effective.shape);
    root.setAttribute('data-ui-radius', '1');
  }

  if (effective.fontScale === 'normal') {
    root.removeAttribute('data-ui-font');
  } else {
    root.setAttribute('data-ui-font', effective.fontScale);
  }

  if (effective.reducedMotion) {
    root.setAttribute('data-ui-motion', 'reduced');
  } else {
    root.removeAttribute('data-ui-motion');
  }

  if (effective.highContrast) {
    root.setAttribute('data-ui-contrast', 'high');
  } else {
    root.removeAttribute('data-ui-contrast');
  }
}
