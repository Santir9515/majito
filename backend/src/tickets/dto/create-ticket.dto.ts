import { Type } from 'class-transformer';
import {
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ItemPedidoDto {
  @IsNotEmpty()
  @IsMongoId()
  productoId: string;

  // Hasta 2 decimales; la regla de enteros para piezas se valida en el servicio.
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  cantidad: number;
}

export class CreateTicketDto {
  @IsNotEmpty()
  @IsString()
  cliente: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items: ItemPedidoDto[];

  @IsOptional()
  @IsString()
  notas?: string;

  @IsNotEmpty()
  @IsMongoId()
  creadoPor: string;
}