import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsMongoId, IsBoolean, IsOptional } from 'class-validator';
import { CreateProductoDto } from './create-producto.dto';


export class UpdateProductoDto extends PartialType(
  OmitType(CreateProductoDto, ['usuarioId'] as const),
) {
  @IsMongoId()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
  usuarioId: string;
}