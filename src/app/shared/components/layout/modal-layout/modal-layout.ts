import { UiModalBadge } from '../../../elements/ui-modal-badge/ui-modal-badge';
import { ModalPurpose } from '../../../../common/const/modal-purpose';
import { Component, Input, Signal, inject } from '@angular/core';
import { LoaderService } from '../../../../services/common/loader-service';
import { UiButton } from '../../../elements/ui-button/ui-button';
import { UiCloseButton } from '../../../elements/ui-close-button/ui-close-button';
import { ModalBase } from '../../../../common/classes/modal-base';
import { DialogFocus } from '../../../../directives/dialog-focus';
import { TitleCasePipe } from '@angular/common';

@Component({
  selector: 'app-modal-layout',
  imports: [DialogFocus, UiButton, UiCloseButton, UiModalBadge, TitleCasePipe],
  templateUrl: './modal-layout.html',
  styleUrl: './modal-layout.css',
})
export class ModalLayout extends ModalBase{
  protected readonly loaderService = inject(LoaderService);
  private static nextId = 0;
  protected readonly titleId = `modal-title-${ModalLayout.nextId++}`;
  @Input() classNames: string | null = null;  
  // El título pasa por titlecase; esto lo muestra en mayúsculas (solo estilo).
  @Input() uppercaseTitle: boolean = false;
  // Optional header context: short description and create/edit chip. Omitted = header unchanged.
  @Input() subtitle: string | null = null;
  // Purpose badge (NUEVO, EDITAR, VER DETALLES...); omitted = no badge.
  @Input() mode: ModalPurpose | null | undefined = null;
  // Disables the accept button (the parent shows why, e.g. with an alert in `modal-top`).
  @Input() acceptDisabled: boolean = false;
  protected override serviceVisible?: Signal<boolean> = this.dialogService.modalVisible;
}
