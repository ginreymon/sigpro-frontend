import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../../../shared/components/layout/page-header/page-header';
import { PanelLayout } from '../../../shared/components/layout/panel-layout/panel-layout';
import { SatellitePicker } from './satellite-picker';
import { satelliteUuidParam } from './satellite-uuid';

export type SatelliteSection = 'home' | 'statistics' | 'deliveries' | 'documents';

const TABS: { key: SatelliteSection; label: string }[] = [
  { key: 'home', label: 'Inicio' },
  { key: 'statistics', label: 'Estadísticas' },
  { key: 'deliveries', label: 'Entregas' },
  { key: 'documents', label: 'Documentos' },
];

/**
 * Common frame of the four satellite pages: title, tabs that keep the selected satellite UUID,
 * and the page content. Without a valid UUID in the route it shows the satellite picker instead.
 */
@Component({
  selector: 'app-satellite-shell',
  imports: [NgTemplateOutlet, PanelLayout, PageHeader, RouterLink, SatellitePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #body>
      @if (uuid() || autoResolve()) {
        <ng-content></ng-content>
      } @else {
        <app-satellite-picker [section]="section()"></app-satellite-picker>
      }
    </ng-template>

    @if (showHeader()) {
      <app-panel-layout [padded]="padded()">
        <app-page-header panel-header [title]="title()" [subtitle]="subtitle()">
          @if (uuid(); as id) {
            <nav header-toolbar class="flex w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 sm:w-fit" aria-label="Secciones del satélite">
              @for (tab of tabs; track tab.key) {
                <a
                  [routerLink]="['/satellites', tab.key, id]"
                  [attr.aria-current]="tab.key === section() ? 'page' : null"
                  [class]="'flex-1 whitespace-nowrap rounded-md px-4 py-2.5 text-center text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-200 sm:flex-none sm:py-1.5 ' + (tab.key === section() ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-800')">
                  {{ tab.label }}
                </a>
              }
            </nav>
          }
        </app-page-header>
        <div panel-content class="h-full">
          <ng-container *ngTemplateOutlet="body"></ng-container>
        </div>
      </app-panel-layout>
    } @else {
      <!-- Home view: app-home already provides the frame, so no nested panel-layout. -->
      <ng-container *ngTemplateOutlet="body"></ng-container>
    }
  `,
})
export class SatelliteShell {
  readonly section = input.required<SatelliteSection>();
  readonly title = input('');
  readonly subtitle = input('');
  /** Home view: no header, tabs or own frame (app-home provides them). */
  readonly showHeader = input(true);
  /** Horizontal padding of the frame; off when the host page already pads its content. */
  readonly padded = input(true);

  readonly tabs = TABS;
  /** UUID the page resolved itself (the user's own satellite) when the route carries none. */
  readonly resolvedUuid = input<string | null>(null);
  /** The page resolves the satellite itself, so the picker is never offered. */
  readonly autoResolve = input(false);

  private routeUuid = satelliteUuidParam();
  readonly uuid = computed(() => this.routeUuid() ?? this.resolvedUuid());
}
