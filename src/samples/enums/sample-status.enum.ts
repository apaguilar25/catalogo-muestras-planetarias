import { registerEnumType } from '@nestjs/graphql';

/** Estados posibles de una muestra dentro del proceso de catalogación. */
export enum SampleStatus {
  QUARANTINED = 'Quarantined',
  SCANNING = 'Scanning',
  CATALOGED = 'Cataloged',
  DECOMMISSIONED = 'Decommissioned',
}

registerEnumType(SampleStatus, {
  name: 'SampleStatus',
  description:
    'Estado actual de la muestra dentro del proceso de catalogación.',
});
