import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { Body, Controller, Get, Param, Patch, HttpCode, Post, Query } from '@nestjs/common';
import { ProductosService } from './productos.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { ConsultarProductoDto } from './dto/consultar-producto.dto';
import { ImportarProductosDto } from './dto/importar-productos.dto';

@Controller('productos')
export class ProductosController {
  constructor(private readonly productosService: ProductosService) {}

  @Post()
  create(@Body() createProductoDto: CreateProductoDto) {
    return this.productosService.create(createProductoDto);
  }

  @Get()
  findAll(@Query() consulta: ConsultarProductoDto) {
    return this.productosService.findAll(consulta.usuarioId);
  }

  // Importación desde la planilla de Tango (solo Administración). Con simular: true no guarda nada.
  @Post('importar')
  @HttpCode(200)
  importar(@Body() dto: ImportarProductosDto) {
    return this.productosService.importar(dto);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() consulta: ConsultarProductoDto,
  ) {
    return this.productosService.findOne(id, consulta.usuarioId);
  }

  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateProductoDto: UpdateProductoDto,
  ) {
    return this.productosService.update(id, updateProductoDto);
  }
}