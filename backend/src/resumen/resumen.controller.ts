import { Controller, Get, Query } from '@nestjs/common';
import { ResumenService } from './resumen.service';
import { ConsultarResumenDto } from './dto/consultar-resumen.dto';

@Controller('resumen')
export class ResumenController {
  constructor(private readonly resumenService: ResumenService) {}

  @Get()
  obtener(@Query() dto: ConsultarResumenDto) {
    return this.resumenService.obtener(dto.usuarioId);
  }
}