import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsMongoId, IsOptional } from 'class-validator';
import { CreateProductoDto } from './create-producto.dto';

export class UpdateProductoDto extends PartialType(
  OmitType(CreateProductoDto, ['usuarioId'] as const),
) {
  @IsMongoId()
  usuarioId: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}