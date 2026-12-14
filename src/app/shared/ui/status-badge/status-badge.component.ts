import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type BadgeTone = 'cyan' | 'emerald' | 'amber' | 'coral' | 'slate';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border"
      [ngClass]="toneClass()">
      @if (pulse()) {
        <span class="w-1.5 h-1.5 rounded-full animate-pulse" [ngClass]="dotClass()"></span>
      }
      <span>{{ label() }}</span>
    </span>
  `
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('cyan');
  readonly pulse = input<boolean>(false);

  toneClass(): string {
    switch (this.tone()) {
      case 'emerald': return 'bg-brand-emerald/15 text-brand-emerald border-brand-emerald/40';
      case 'amber': return 'bg-brand-amber/15 text-brand-amber border-brand-amber/40';
      case 'coral': return 'bg-brand-coral/15 text-brand-coral border-brand-coral/40';
      case 'slate': return 'bg-slate-800/80 text-slate-400 border-white/10';
      default: return 'bg-brand-cyan/15 text-brand-cyan border-brand-cyan/40';
    }
  }

  dotClass(): string {
    switch (this.tone()) {
      case 'emerald': return 'bg-brand-emerald';
      case 'amber': return 'bg-brand-amber';
      case 'coral': return 'bg-brand-coral';
      case 'slate': return 'bg-slate-400';
      default: return 'bg-brand-cyan';
    }
  }
}
