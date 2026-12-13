import { registerEnumType } from '@nestjs/graphql';

/** Propiedades que se pueden detectar en una muestra. */
export enum SampleProperty {
  RADIOACTIVE = 'Radioactive',
  ORGANIC = 'Organic',
  CRYSTALLINE = 'Crystalline',
  VOLATILE = 'Volatile',
}

registerEnumType(SampleProperty, {
  name: 'SampleProperty',
  description: 'Propiedades geológicas o biológicas detectadas en una muestra.',
});
