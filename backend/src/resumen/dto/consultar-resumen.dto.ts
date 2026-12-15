import { IsMongoId } from 'class-validator';

export class ConsultarResumenDto {
  @IsMongoId()
  usuarioId: string;
}