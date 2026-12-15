import { IsDateString, IsEnum, IsMongoId, IsNumberString, IsOptional } from 'class-validator';
import { TipoMovimiento } from '../enums/tipo-movimiento.enum';

// Filtros del listado general de movimientos (RF-14). Todo llega por la query.
export class FiltrarMovimientosDto {
  // Interim: hasta tener JWT, el usuario viaja en la query
  @IsMongoId()
  usuarioId: string;

  @IsOptional()
  @IsMongoId()
  productoId?: string;

  @IsOptional()
  @IsEnum(TipoMovimiento)
  tipo?: TipoMovimiento;

  // Fecha y hora en formato ISO, inclusive
  @IsOptional()
  @IsDateString()
  desde?: string;

  @IsOptional()
  @IsDateString()
  hasta?: string;

  @IsOptional()
  @IsNumberString()
  pagina?: string;

  @IsOptional()
  @IsNumberString()
  porPagina?: string;
}