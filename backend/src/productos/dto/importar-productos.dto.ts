import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsMongoId,
  IsObject,
  IsOptional,
} from 'class-validator';

// Una fila tal como llega de la planilla de Tango, ya leída por el frontend.
// Cada fila se valida en el servicio para informar los errores por separado.
export interface FilaImportacion {
  codigo?: unknown;
  nombre?: unknown;
  unidad?: unknown;
  stock?: unknown;
  precio?: unknown;
  precioCosto?: unknown;
}

export class ImportarProductosDto {
  @IsMongoId()
  usuarioId: string;

  // true: informa qué haría, sin guardar nada
  @IsOptional()
  @IsBoolean()
  simular?: boolean;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5000)
  @IsObject({ each: true })
  @Type(() => Object)
  filas: FilaImportacion[];
}