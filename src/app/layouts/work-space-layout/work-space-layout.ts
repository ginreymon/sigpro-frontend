import { Component, computed, effect, Input, OnDestroy, Signal, signal } from '@angular/core';
import { LoaderService } from '../../services/common/loader-service';
import { LocationOption } from '../../common/classes/location-option';
import { WorkSpaceLoaderService } from '../../services/common/work-space-loader-service';
import { toSignal } from '@angular/core/rxjs-interop';
import { UiCloseButton } from '../../shared/elements/ui-close-button/ui-close-button';
import { WorkSpaceLayoutService } from '../../services/common/work-space-layout-service';
import { TitleCasePipe } from '@angular/common';
import { fromEvent, Subscription } from 'rxjs';

@Component({
  selector: 'app-work-space-layout',
  imports: [UiCloseButton, TitleCasePipe],
  templateUrl: './work-space-layout.html',
  styleUrl: './work-space-layout.css',
})
export class WorkSpaceLayout extends LocationOption implements OnDestroy {
  isLoading: Signal<boolean>;
  showHeader: Signal<boolean>;
  showSideContent = signal(false);
  showBackground = signal(true);
  isLargeScreen = signal(window.innerWidth >= 1024);
  activeTab = signal<'main' | 'aside'>('main');

  private resizeSub: Subscription;

  @Input() headerVisible: boolean = false; // Esta variable se pone en true pa habilitar la visualización del header de la sección
  @Input() mainTabLabel: string = 'Formulario';
  @Input() asideTabLabel: string = 'Detalle';

  @Input()
  set backgroundVisible(value: boolean) {
    this.showBackground.set(value);
  }

  @Input()
  set sideContentVisible(value: boolean) {
    this.showSideContent.set(value);
  }

  /** True once the first load finished; later loads show the app loader instead of the skeleton. */
  private initialLoaded = signal(false);
  private backgroundLoaderShown = false;
  /** Skeleton is reserved for the initial load of the page. */
  showSkeleton = computed(() => this.isLoading() && !this.initialLoaded());

  constructor(
    private wslService: WorkSpaceLoaderService,
    private wsLayoutService: WorkSpaceLayoutService,
    private loaderService: LoaderService,
  ) {
    super();

    this.isLoading = toSignal(this.wslService.isLoading$, {
      initialValue: false,
    });

    effect(() => {
      if (this.isLoading()) {
        if (this.initialLoaded() && !this.backgroundLoaderShown) {
          this.backgroundLoaderShown = true;
          this.loaderService.showLoader();
        }
        return;
      }
      this.initialLoaded.set(true);
      this.releaseBackgroundLoader();
    });

    this.showHeader = toSignal(this.wsLayoutService.showHeader$, {
      initialValue: true,
    });

    this.resizeSub = fromEvent(window, 'resize').subscribe(() => {
      this.isLargeScreen.set(window.innerWidth >= 1024);
    });
  }

  ngOnDestroy() {
    this.resizeSub.unsubscribe();
    this.releaseBackgroundLoader();
  }

  private releaseBackgroundLoader() {
    if (!this.backgroundLoaderShown) return;
    this.backgroundLoaderShown = false;
    this.loaderService.hideLoader();
  }

  toggleHeader() {
    this.wsLayoutService.toggleHeader();
  }
}
