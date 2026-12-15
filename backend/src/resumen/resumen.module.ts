import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Producto, ProductoSchema } from '../productos/schemas/producto.schema';
import { Ticket, TicketSchema } from '../tickets/schemas/ticket.schema';
import {
  MovimientoStock,
  MovimientoStockSchema,
} from '../movimientos-stock/schemas/movimiento-stock.schema';
import { ResumenController } from './resumen.controller';
import { ResumenService } from './resumen.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Producto.name, schema: ProductoSchema },
      { name: Ticket.name, schema: TicketSchema },
      { name: MovimientoStock.name, schema: MovimientoStockSchema },
    ]),
  ],
  controllers: [ResumenController],
  providers: [ResumenService],
})
export class ResumenModule {}