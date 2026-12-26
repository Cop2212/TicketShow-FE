import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { UiPreferencesService } from '../../../core/services/ui-preferences.service';
import {
  UI_AXIS_VALUE_LABELS,
  UI_PALETTE_OPTIONS,
  UI_STYLE_OPTIONS,
  UiCustomizableAxisKey,
  UiPreferences
} from '../../../core/themes';
import { UI_STUDIO_CUSTOMIZER_GROUPS } from './ui-studio.config';

@Component({
  selector: 'app-ui-theme-studio',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ui-theme-studio.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiThemeStudioComponent {
  readonly uiPrefs = inject(UiPreferencesService);

  readonly isVisible = input<boolean>(true);
  readonly closed = output<void>();

  @ViewChild('closeBtn') private closeBtn?: ElementRef<HTMLButtonElement>;

  readonly activeTab = signal<'presets' | 'builder'>('presets');
  readonly styleOptions = UI_STYLE_OPTIONS;
  readonly paletteOptions = UI_PALETTE_OPTIONS;
  readonly customizerGroups = UI_STUDIO_CUSTOMIZER_GROUPS;

  constructor() {
    effect(() => {
      if (this.isVisible()) {
        queueMicrotask(() => {
          this.closeBtn?.nativeElement.focus();
        });
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (!this.isVisible()) {
      return;
    }
    this.requestClose();
  }

  requestClose(): void {
    this.closed.emit();
  }

  selectAxisOption(key: UiCustomizableAxisKey, value: string): void {
    this.uiPrefs.setAxis(key, value as UiPreferences[typeof key]);
  }

  getAxisValue(key: UiCustomizableAxisKey): string {
    return this.uiPrefs.prefs()[key];
  }

  getEffectiveAxisLabel(key: UiCustomizableAxisKey): string {
    const val = this.uiPrefs.effectivePrefs()[key];
    return UI_AXIS_VALUE_LABELS[val] ?? val;
  }
}
