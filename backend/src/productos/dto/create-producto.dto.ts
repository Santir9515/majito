import { IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, Min, IsEnum } from 'class-validator';
import { Unidad } from '../enums/unidad.enum';

export class CreateProductoDto {
  @IsNotEmpty()
  @IsString()
  codigo: string;

  @IsNotEmpty()
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  categoria?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precio?: number;

  @IsOptional()
  @IsEnum(Unidad)
  unidad?: Unidad;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioCosto?: number;

  @IsMongoId()
  usuarioId: string;

}