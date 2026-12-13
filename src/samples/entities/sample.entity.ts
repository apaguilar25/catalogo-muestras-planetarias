import { SampleProperty } from "../enums/sample-property.enum";
import { SampleSector } from "../enums/sample-sector.enum";
import { SampleStatus } from "../enums/sample-status.enum";

/** Forma de una muestra tal como se guarda y se devuelve en la API. */
export class Sample {
  id: string;
  title: string;
  description: string;
  status: SampleStatus;
  properties: SampleProperty[];
  collectionDate: Date;
  sector: SampleSector;
}