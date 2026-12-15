import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../users/schemas/user.schema';
import { Role } from '../users/enums/role.enum';
import { Producto } from '../productos/schemas/producto.schema';
import { Ticket } from '../tickets/schemas/ticket.schema';
import { MovimientoStock } from '../movimientos-stock/schemas/movimiento-stock.schema';
import { EstadoTicket } from '../tickets/enums/estado-ticket.enum';
import { Unidad } from '../productos/enums/unidad.enum';

// Mismo umbral que usa el Inventario del frontend
const UMBRAL_STOCK_BAJO = { M2: 10, PZ: 20 };
const DIAS_DEMORA = 3;
const ESTADOS_EN_CURSO: EstadoTicket[] = [
  EstadoTicket.CREADO,
  EstadoTicket.EN_REVISION,
  EstadoTicket.EN_PREPARACION,
  EstadoTicket.LISTO_PARA_FACTURAR,
  EstadoTicket.FACTURADO,
  EstadoTicket.ENTREGADO,
];

@Injectable()
export class ResumenService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Producto.name) private readonly productoModel: Model<Producto>,
    @InjectModel(Ticket.name) private readonly ticketModel: Model<Ticket>,
    @InjectModel(MovimientoStock.name)
    private readonly movimientoModel: Model<MovimientoStock>,
  ) {}

  async obtener(usuarioId: string) {
    const usuario = await this.userModel.findById(usuarioId);
    if (!usuario || !usuario.activo || usuario.rol !== Role.ADMINISTRACION) {
      throw new ForbiddenException('Solo Administración puede ver el resumen');
    }

    const limiteDemora = new Date(Date.now() - DIAS_DEMORA * 24 * 60 * 60 * 1000);
    const filtroDemorados = {
      estado: { $in: ESTADOS_EN_CURSO },
      updatedAt: { $lt: limiteDemora },
    };
    const activos = { activo: true };

    const [
      porRevisar,
      listosParaFacturar,
      entregadosSinCerrar,
      rechazadosSinReemplazo,
      facturadosDelMes,
      totalDemorados,
      demorados,
      productosActivos,
      sinStock,
      stockBajo,
      sinPrecio,
      valor,
      ultimosMovimientos,
    ] = await Promise.all([
      this.ticketModel.countDocuments({ estado: EstadoTicket.CREADO }),
      this.ticketModel.countDocuments({ estado: EstadoTicket.LISTO_PARA_FACTURAR }),
      this.ticketModel.countDocuments({ estado: EstadoTicket.ENTREGADO }),
      this.ticketModel.countDocuments({
        estado: EstadoTicket.RECHAZADO,
        $or: [
          { ticketsReemplazoIds: { $exists: false } },
          { ticketsReemplazoIds: { $size: 0 } },
        ],
      }),
      this.ticketModel.countDocuments({
        historial: {
          $elemMatch: { estado: EstadoTicket.FACTURADO, fecha: { $gte: inicioDelMes() } },
        },
      }),
      this.ticketModel.countDocuments(filtroDemorados),
      this.ticketModel
        .find(filtroDemorados)
        .sort({ updatedAt: 1 })
        .limit(5)
        .select('cliente estado updatedAt'),
      this.productoModel.countDocuments(activos),
      this.productoModel.countDocuments({ ...activos, stockActual: 0 }),
      this.productoModel.countDocuments({
        ...activos,
        $or: [
          { unidad: Unidad.M2, stockActual: { $gt: 0, $lte: UMBRAL_STOCK_BAJO.M2 } },
          { unidad: { $ne: Unidad.M2 }, stockActual: { $gt: 0, $lte: UMBRAL_STOCK_BAJO.PZ } },
        ],
      }),
      this.productoModel.countDocuments({ ...activos, precio: null }),
      this.productoModel.aggregate<{ total: number }>([
        { $match: activos },
        {
          $group: {
            _id: null,
            total: {
              $sum: { $multiply: ['$stockActual', { $ifNull: ['$precioCosto', 0] }] },
            },
          },
        },
      ]),
      this.movimientoModel
        .find()
        .sort({ fecha: -1 })
        .limit(5)
        .populate('productoId', 'codigo nombre unidad')
        .populate('usuarioId', 'nombre'),
    ]);

    return {
      pedidos: {
        porRevisar,
        listosParaFacturar,
        entregadosSinCerrar,
        rechazadosSinReemplazo,
        facturadosDelMes,
      },
      demorados: { dias: DIAS_DEMORA, total: totalDemorados, pedidos: demorados },
      stock: {
        productosActivos,
        sinStock,
        stockBajo,
        sinPrecio,
        valorAlCosto: Math.round((valor[0]?.total ?? 0) * 100) / 100,
      },
      ultimosMovimientos,
    };
  }
}

// Primer día del mes en hora de Argentina (UTC-3), expresado en UTC
function inicioDelMes(): Date {
  const ahoraArgentina = new Date(Date.now() - 3 * 60 * 60 * 1000);
  return new Date(
    Date.UTC(ahoraArgentina.getUTCFullYear(), ahoraArgentina.getUTCMonth(), 1, 3, 0, 0),
  );
}