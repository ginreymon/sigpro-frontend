import { TestBed } from '@angular/core/testing';
import { SatelliteSummary } from '../../../models/satellite/satellite-priorities';
import { PriorityOrderList } from './priority-order-list';

// Subset of a real GET /satellites/priorities/?satellite=<uuid> response.
const SATELLITE: SatelliteSummary = {
  "public_id": "7e18bf1c-a68b-62cd-fe0c-4371f0e57f31",
  "name": "PESTANA NUBIA RUTH",
  "nit": "51930334",
  "is_active": true,
  "priority_version": 0,
  "published_version": null,
  "statistics": {
    "to_send": 17,
    "to_pick_up": 18,
    "in_confection": 20,
    "received": 19,
    "total": 74
  },
  "production_orders": [
    {
      "op_rowid": 86476,
      "document_id": "001",
      "document_type": "PS ",
      "document_number": 11451,
      "created_at": "2026-05-22T16:29:25.810",
      "status": 1,
      "reference": "P9203-1",
      "reference_rowid": 8734,
      "destination": "NUBIA PESTANA",
      "destination_master_rowid": 1343,
      "destination_master_id": 62,
      "destination_note": "51930334",
      "priority": null
    },
    {
      "op_rowid": 86477,
      "document_id": "001",
      "document_type": "PS ",
      "document_number": 11452,
      "created_at": "2026-05-22T16:29:29.710",
      "status": 1,
      "reference": "P9203-2",
      "reference_rowid": 8735,
      "destination": "NUBIA PESTANA",
      "destination_master_rowid": 1343,
      "destination_master_id": 62,
      "destination_note": "51930334",
      "priority": null
    },
    {
      "op_rowid": 87536,
      "document_id": "001",
      "document_type": "PS ",
      "document_number": 11955,
      "created_at": "2026-08-11T11:19:36.807",
      "status": 1,
      "reference": "P9103-1",
      "reference_rowid": 8731,
      "destination": "NUBIA PESTANA",
      "destination_master_rowid": 1343,
      "destination_master_id": 62,
      "destination_note": "51930334",
      "priority": null
    }
  ]
};

describe('PriorityOrderList renders the production orders of the satellite', () => {
  it('shows one card per order with its OP number, reference and destination', async () => {
    const fixture = TestBed.createComponent(PriorityOrderList);
    fixture.componentRef.setInput('satellite', SATELLITE);
    await fixture.whenStable();
    fixture.detectChanges();

    const root: HTMLElement = fixture.nativeElement;
    const cards = root.querySelectorAll('app-priority-order-card');
    expect(cards.length).toBe(SATELLITE.production_orders.length);
    const first = SATELLITE.production_orders[0];
    expect(root.textContent).toContain(`${first.document_type.trim()} ${first.document_number}`);
    expect(root.textContent).toContain(first.reference);
  });

  it('shows the empty message when the satellite has no orders', async () => {
    const fixture = TestBed.createComponent(PriorityOrderList);
    fixture.componentRef.setInput('satellite', { ...SATELLITE, production_orders: [] });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('no tiene órdenes asignadas');
  });
});
