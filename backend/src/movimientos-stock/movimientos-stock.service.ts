import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  MovimientoStock,
  MovimientoStockDocument,
} from './schemas/movimiento-stock.schema';
import { TipoMovimiento } from './enums/tipo-movimiento.enum';
import { CrearMovimientoDto } from './dto/crear-movimiento.dto';
import { ROLES_MOVIMIENTO_MANUAL } from './roles-movimientos';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  Producto,
  ProductoDocument,
} from '../productos/schemas/producto.schema';
import { Unidad } from '../productos/enums/unidad.enum';
import { redondear2, validarCantidad } from '../common/cantidades';

@Injectable()
export class MovimientosStockService {
  constructor(
    @InjectModel(MovimientoStock.name)
    private movimientoModel: Model<MovimientoStockDocument>,
    @InjectModel(Producto.name) private productoModel: Model<ProductoDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  // Suma `delta` al stock y redondea a 2 decimales en una sola operación atómica.
  // Con `exigirStock`, solo descuenta si alcanza; si no, devuelve null.
  private sumarStock(
    productoId: Types.ObjectId,
    delta: number,
    exigirStock = delta < 0,
  ) {
    const filtro = exigirStock
      ? { _id: productoId, stockActual: { $gte: -delta } }
      : { _id: productoId };
     return this.productoModel.findOneAndUpdate(
      filtro,
      [
        {
          $set: {
            stockActual: { $round: [{ $add: ['$stockActual', delta] }, 2] },
          },
        },
      ],
      { new: true, updatePipeline: true },
    );
  }

  async registrarManual(dto: CrearMovimientoDto) {
    const usuario = await this.userModel.findById(dto.usuarioId);
    if (!usuario || !usuario.activo) {
      throw new ForbiddenException('Usuario inexistente o inactivo');
    }
    if (!ROLES_MOVIMIENTO_MANUAL.includes(usuario.rol)) {
      throw new ForbiddenException(
        `El rol "${usuario.rol}" no puede registrar movimientos de stock`,
      );
    }

    if (dto.cantidad === 0) {
      throw new BadRequestException('La cantidad no puede ser cero');
    }

    const producto = await this.productoModel.findById(dto.productoId);
    if (!producto) {
      throw new NotFoundException(`Producto ${dto.productoId} no encontrado`);
    }

    // M2 admite hasta 2 decimales; PZ, solo enteros
    const errorCantidad = validarCantidad(
      Math.abs(dto.cantidad),
      producto.unidad ?? Unidad.PZ,
    );
    if (errorCantidad) {
      throw new BadRequestException(`${producto.nombre}: ${errorCantidad}`);
    }

    if (dto.tipo === TipoMovimiento.MIGRACION_INICIAL) {
      if (dto.cantidad < 0) {
        throw new BadRequestException(
          'La migración inicial debe tener cantidad positiva',
        );
      }
      const yaMigrado = await this.movimientoModel.exists({
        productoId: producto._id,
        tipo: TipoMovimiento.MIGRACION_INICIAL,
      });
      if (yaMigrado) {
        throw new BadRequestException(
          'Este producto ya tiene una migración inicial cargada',
        );
      }
    }

    // Una sola operación atómica: si es un egreso, solo se aplica si alcanza el stock
    const actualizado = await this.sumarStock(producto._id, dto.cantidad);
    if (!actualizado) {
      throw new BadRequestException(
        `Stock insuficiente: hay ${producto.stockActual} y se intenta descontar ${-dto.cantidad}`,
      );
    }

    try {
      const movimiento = await new this.movimientoModel({
        productoId: producto._id,
        tipo: dto.tipo,
        cantidad: redondear2(dto.cantidad),
        usuarioId: usuario._id,
        motivo: dto.motivo,
        fecha: new Date(),
      }).save();
      return { movimiento, stockActual: actualizado.stockActual };
    } catch (error) {
      // Si no se pudo registrar el movimiento, se deshace el cambio de stock
      await this.sumarStock(producto._id, -dto.cantidad, false);
      throw error;
    }
  }

  async listarPorProducto(productoId: string, usuarioId: string) {
    const usuario = await this.userModel.findById(usuarioId);
    if (!usuario || !usuario.activo) {
      throw new ForbiddenException('Usuario inexistente o inactivo');
    }
    if (!ROLES_MOVIMIENTO_MANUAL.includes(usuario.rol)) {
      throw new ForbiddenException(
        `El rol "${usuario.rol}" no puede ver movimientos de stock`,
      );
    }

    const producto = await this.productoModel.findById(productoId);
    if (!producto) {
      throw new NotFoundException(`Producto ${productoId} no encontrado`);
    }

    return this.movimientoModel
      .find({ productoId: producto._id })
      .sort({ fecha: -1 })
      .exec();
  }

  // Aplica el stock de todos los ítems de un ticket (descuento al facturar o reintegro al anular).
  // Es todo o nada: si un ítem falla, se deshacen los ya aplicados.
  async aplicarPorTicket(
    ticketId: Types.ObjectId,
    items: {
      productoId: Types.ObjectId;
      productoNombre: string;
      cantidad: number;
    }[],
    tipo:
      TipoMovimiento.DESCUENTO_FACTURACION | TipoMovimiento.REINTEGRO_ANULACION,
    usuarioId: Types.ObjectId,
  ) {
    const signo = tipo === TipoMovimiento.DESCUENTO_FACTURACION ? -1 : 1;
    const aplicados: typeof items = [];

    try {
      for (const item of items) {
        const delta = signo * item.cantidad;
        const actualizado = await this.sumarStock(item.productoId, delta);
        if (!actualizado) {
          throw new BadRequestException(
            `Stock insuficiente para "${item.productoNombre}" (se necesitan ${item.cantidad})`,
          );
        }
        aplicados.push(item);
      }

      await this.movimientoModel.insertMany(
        items.map((item) => ({
          productoId: item.productoId,
          tipo,
          cantidad: redondear2(signo * item.cantidad),
          usuarioId,
          ticketId,
          fecha: new Date(),
        })),
      );
    } catch (error) {
      // Se deshacen los ítems que ya se habían aplicado
      await Promise.all(
        aplicados.map((item) =>
          this.sumarStock(item.productoId, -signo * item.cantidad, false),
        ),
      );
      throw error;
    }
  }

  // Compensación: deshace los movimientos de un ticket si algo falló después de aplicarlos
  async deshacerPorTicket(ticketId: Types.ObjectId, tipo: TipoMovimiento) {
    const movimientos = await this.movimientoModel.find({ ticketId, tipo });
    await Promise.all(
      movimientos.map((m) => this.sumarStock(m.productoId, -m.cantidad, false)),
    );
    await this.movimientoModel.deleteMany({ ticketId, tipo });
  }
}