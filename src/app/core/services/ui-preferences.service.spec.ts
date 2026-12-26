import { TestBed } from '@angular/core/testing';
import { UI_PREFERENCES_STORAGE_KEY, UiPreferencesService } from './ui-preferences.service';
import { DEFAULT_UI_PREFERENCES } from '../models';

describe('UiPreferencesService', () => {
  const domAttrs = [
    'data-ui-style',
    'data-ui-palette',
    'data-ui-header',
    'data-ui-backdrop',
    'data-ui-font-style',
    'data-ui-shape',
    'data-ui-radius',
    'data-ui-font',
    'data-ui-motion',
    'data-ui-contrast'
  ];

  beforeEach(() => {
    localStorage.removeItem(UI_PREFERENCES_STORAGE_KEY);
    domAttrs.forEach(a => document.documentElement.removeAttribute(a));
  });

  afterEach(() => {
    localStorage.removeItem(UI_PREFERENCES_STORAGE_KEY);
  });

  it('should initialize defaults and sync resolved effective data-ui-* attributes to documentElement', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(UiPreferencesService);

    expect(service.prefs()).toEqual(DEFAULT_UI_PREFERENCES);
    expect(service.isDefault()).toBeTrue();
    expect(document.documentElement.getAttribute('data-ui-style')).toBe('modern-stage');
    expect(document.documentElement.getAttribute('data-ui-palette')).toBe('cyber-cyan');
    expect(document.documentElement.getAttribute('data-ui-header')).toBe('floating');
    expect(document.documentElement.getAttribute('data-ui-backdrop')).toBe('ambient');
    expect(document.documentElement.getAttribute('data-ui-font-style')).toBe('sans');
    expect(document.documentElement.getAttribute('data-ui-shape')).toBeNull();
  });

  it('should support Mix-and-Match independent axes, Preset + explicit override, undo and reset', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(UiPreferencesService);

    // Preset + explicit override in single command
    const summary = service.applyAction({
      style: 'rock-metal',
      fontStyle: 'serif',
      fontScale: 'large',
      reducedMotion: true
    });

    expect(summary).toContain('Rock / Metal');
    expect(summary).toContain('Đỏ San Hô');
    expect(summary).toContain('Serif Cổ điển');
    expect(service.prefs().style).toBe('rock-metal');
    expect(service.prefs().palette).toBe('crimson-rock');
    expect(service.prefs().fontStyle).toBe('serif');
    expect(service.effectivePrefs().headerStyle).toBe('edge-bar');
    expect(service.effectivePrefs().backdrop).toBe('diagonal');
    expect(service.effectivePrefs().shape).toBe('sharp');
    expect(document.documentElement.getAttribute('data-ui-font-style')).toBe('serif');
    expect(document.documentElement.getAttribute('data-ui-shape')).toBe('sharp');
    expect(document.documentElement.getAttribute('data-ui-radius')).toBe('1');

    // Pure Mix & Match without changing style or palette
    service.applyAction({
      headerStyle: 'floating',
      backdrop: 'blueprint',
      cardLayout: 'ticket-strip'
    });
    expect(service.prefs().style).toBe('rock-metal');
    expect(service.prefs().palette).toBe('crimson-rock');
    expect(service.effectivePrefs().headerStyle).toBe('floating');
    expect(service.effectivePrefs().backdrop).toBe('blueprint');
    expect(service.effectivePrefs().cardLayout).toBe('ticket-strip');
    expect(document.documentElement.getAttribute('data-ui-header')).toBe('floating');
    expect(document.documentElement.getAttribute('data-ui-backdrop')).toBe('blueprint');

    // Undo restores previous snapshot
    expect(service.undo()).toBeTrue();
    expect(service.effectivePrefs().headerStyle).toBe('edge-bar');
    expect(service.effectivePrefs().backdrop).toBe('diagonal');

    // Single sub-axis change makes isDefault false
    service.reset();
    expect(service.isDefault()).toBeTrue();
    service.setAxis('cardLayout', 'bento-headliner');
    expect(service.isDefault()).toBeFalse();
  });

  it('should safely migrate legacy 6-key localStorage JSON and ignore corrupted values', () => {
    localStorage.setItem(
      UI_PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        style: 'classical-symphony',
        palette: 'champagne-gold',
        shape: 'auto',
        fontScale: 'normal',
        reducedMotion: false,
        highContrast: false
      })
    );

    TestBed.configureTestingModule({});
    const service = TestBed.inject(UiPreferencesService);

    expect(service.prefs().style).toBe('classical-symphony');
    expect(service.prefs().headerStyle).toBe('auto');
    expect(service.prefs().backdrop).toBe('auto');
    expect(service.effectivePrefs().headerStyle).toBe('opera-double');
    expect(service.effectivePrefs().fontStyle).toBe('serif');
    expect(document.documentElement.getAttribute('data-ui-header')).toBe('opera-double');

    expect(service.applyAction({ style: 'invalid-style', backdrop: 'nope' })).toBeNull();
  });
});
