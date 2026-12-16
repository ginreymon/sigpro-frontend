import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DialogService } from '../../../services/common/dialog-service';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { SatelliteShell } from '../satellite-shell/satellite-shell';
import { DOCUMENTS, DocumentRow } from '../satellite-prototype-data';

/** Documentos de entrega of a satellite. Prototype with hardcoded data; the PDF download is not wired yet. */
@Component({
  selector: 'app-satellite-documents',
  imports: [SatelliteShell, UiIcon],
  templateUrl: './satellite-documents.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SatelliteDocuments {
  readonly rows = DOCUMENTS;
  private dialog = inject(DialogService);

  download(d: DocumentRow): void {
    this.dialog.openToast('Descarga no disponible', `El PDF ${d.number} aún no está disponible en este prototipo.`, 'fail', 3000);
  }
}
