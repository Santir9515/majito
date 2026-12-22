import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Producto, ProductoDocument } from './schemas/producto.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Role } from '../users/enums/role.enum';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import {
  MovimientoStock,
  MovimientoStockDocument,
} from '../movimientos-stock/schemas/movimiento-stock.schema';
import { TipoMovimiento } from '../movimientos-stock/enums/tipo-movimiento.enum';
import { Unidad } from './enums/unidad.enum';
import { redondear2, validarCantidad } from '../common/cantidades';
import {
  FilaImportacion,
  ImportarProductosDto,
} from './dto/importar-productos.dto';

@Injectable()
export class ProductosService {
  constructor(
    @InjectModel(Producto.name) private productoModel: Model<ProductoDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(MovimientoStock.name)
    private movimientoModel: Model<MovimientoStockDocument>,
  ) {}

  // Solo Administración carga y modifica precios (RF-18).
  private async exigirAdministracion(usuarioId: string) {
    const usuario = await this.userModel.findById(usuarioId);
    if (!usuario || !usuario.activo) {
      throw new ForbiddenException('Usuario inexistente o inactivo');
    }
    if (usuario.rol !== Role.ADMINISTRACION) {
      throw new ForbiddenException(
        `El rol "${usuario.rol}" no puede modificar productos ni precios`,
      );
    }
  }

  // El precio de costo es solo para Administración (RNF-09).
  private async puedeVerCosto(usuarioId?: string): Promise<boolean> {
    if (!usuarioId) return false;
    const usuario = await this.userModel.findById(usuarioId);
    return !!usuario && usuario.activo && usuario.rol === Role.ADMINISTRACION;
  }

  // Valida y normaliza una fila de la planilla. Devuelve los datos limpios o el motivo del error.
  private normalizarFila(cruda: FilaImportacion):
    | {
        datos: {
          codigo: string;
          nombre: string;
          unidad: Unidad;
          stock: number;
          precio?: number;
          precioCosto?: number;
        };
        error?: undefined;
      }
    | { datos?: undefined; error: string } {
    const codigo = String(cruda.codigo ?? '').trim();
    const nombre = String(cruda.nombre ?? '').trim().replace(/\s+/g, ' ');
    const unidadTexto = String(cruda.unidad ?? '').trim().toUpperCase();

    if (!codigo) return { error: 'Falta el código' };
    if (!nombre) return { error: 'Falta la descripción' };
    if (!Object.values(Unidad).includes(unidadTexto as Unidad)) {
      return { error: `Unidad desconocida: "${unidadTexto}" (se espera M2 o PZ)` };
    }
    const unidad = unidadTexto as Unidad;

    const stock = cruda.stock;
    if (typeof stock !== 'number' || !Number.isFinite(stock) || stock < 0) {
      return { error: 'El stock tiene que ser un número mayor o igual a cero' };
    }
    if (stock > 0) {
      const errorStock = validarCantidad(stock, unidad);
      if (errorStock) return { error: `Stock ${stock}: ${errorStock}` };
    }

    const precios: { precio?: number; precioCosto?: number } = {};
    for (const campo of ['precio', 'precioCosto'] as const) {
      const valor = cruda[campo];
      if (valor === undefined || valor === null || valor === '') continue;
      if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) {
        return { error: `El ${campo === 'precio' ? 'precio' : 'costo'} tiene que ser un número mayor o igual a cero` };
      }
      precios[campo] = redondear2(valor);
    }

    return { datos: { codigo, nombre, unidad, stock, ...precios } };
  }

  // Suma stock redondeando a 2 decimales en una sola operación atómica.
  private sumarStock(productoId: Types.ObjectId, delta: number) {
    return this.productoModel.updateOne(
      { _id: productoId },
      [
        {
          $set: {
            stockActual: { $round: [{ $add: ['$stockActual', delta] }, 2] },
          },
        },
      ],
      // updatePipeline: esta versión de Mongoose exige habilitarla para actualizar con un pipeline.
      { updatePipeline: true },
    );
  }

  // Importación del catálogo y del stock inicial desde la planilla de Tango (RF-12).
  // Usa el código como clave: crea los productos nuevos, actualiza los existentes y carga
  // el stock inicial solo una vez por producto, así que se puede repetir sin duplicar.
  async importar(dto: ImportarProductosDto) {
    await this.exigirAdministracion(dto.usuarioId);
    const simular = dto.simular ?? false;

    // Productos que ya existen y cuáles ya tienen carga inicial
    const codigos = dto.filas.map((f) => String(f.codigo ?? '').trim());
    const existentes = await this.productoModel.find({ codigo: { $in: codigos } });
    const porCodigo = new Map(existentes.map((p) => [p.codigo, p]));
    const idsMigrados = await this.movimientoModel.distinct('productoId', {
      tipo: TipoMovimiento.MIGRACION_INICIAL,
      productoId: { $in: existentes.map((p) => p._id) },
    });
    const migrados = new Set(idsMigrados.map((id) => String(id)));

    const vistos = new Set<string>();
    const filas: {
      fila: number;
      codigo: string;
      resultado: 'creado' | 'actualizado' | 'error';
      stockCargado: number;
      detalle?: string;
    }[] = [];

    for (const [indice, cruda] of dto.filas.entries()) {
      const numeroFila = indice + 1;
      const { datos, error } = this.normalizarFila(cruda);
      const codigo = datos?.codigo ?? String(cruda.codigo ?? '').trim();

      if (error || !datos) {
        filas.push({ fila: numeroFila, codigo, resultado: 'error', stockCargado: 0, detalle: error });
        continue;
      }
      if (vistos.has(datos.codigo)) {
        filas.push({ fila: numeroFila, codigo, resultado: 'error', stockCargado: 0, detalle: 'Código repetido en el archivo' });
        continue;
      }
      vistos.add(datos.codigo);

      const existente = porCodigo.get(datos.codigo);
      const yaMigrado = !!existente && migrados.has(String(existente._id));
      const cargaStock = datos.stock > 0 && !yaMigrado;
      const detalle = yaMigrado
        ? 'Ya tenía carga inicial: se actualizaron los datos, no el stock'
        : datos.stock === 0
          ? 'Sin stock: se registró sin carga inicial'
          : undefined;

      filas.push({
        fila: numeroFila,
        codigo,
        resultado: existente ? 'actualizado' : 'creado',
        stockCargado: cargaStock ? datos.stock : 0,
        detalle,
      });
      if (simular) continue;

      const { stock, ...campos } = datos;
      const producto = existente
        ? await this.productoModel.findByIdAndUpdate(existente._id, campos, { new: true, runValidators: true })
        : await new this.productoModel(campos).save();
      if (!producto || !cargaStock) continue;

      await this.sumarStock(producto._id, stock);
      try {
        await new this.movimientoModel({
          productoId: producto._id,
          tipo: TipoMovimiento.MIGRACION_INICIAL,
          cantidad: redondear2(stock),
          usuarioId: new Types.ObjectId(dto.usuarioId),
          motivo: 'Importación desde Tango',
          fecha: new Date(),
        }).save();
      } catch (errorMovimiento) {
        // Si no se pudo registrar el movimiento, se deshace la carga de stock
        await this.sumarStock(producto._id, -stock);
        throw errorMovimiento;
      }
    }

    const contar = (r: string) => filas.filter((f) => f.resultado === r).length;
    return {
      simulacion: simular,
      resumen: {
        filas: filas.length,
        creados: contar('creado'),
        actualizados: contar('actualizado'),
        errores: contar('error'),
        conStockCargado: filas.filter((f) => f.stockCargado > 0).length,
      },
      filas,
    };
  }

  // Alta individual de un producto (RF-18). Nace con stock 0: el stock entra
  // después con un ingreso de mercadería y su comprobante.
  async create(dto: CreateProductoDto) {
    const { usuarioId, ...datos } = dto;
    await this.exigirAdministracion(usuarioId);

    // El código de Tango es la clave del producto: no puede repetirse.
    const codigo = datos.codigo.trim();
    if (await this.productoModel.exists({ codigo })) {
      throw new ConflictException(`Ya existe un producto con el código ${codigo}`);
    }

    return new this.productoModel({ ...datos, codigo, nombre: datos.nombre.trim() }).save();
  }

  async findAll(usuarioId?: string) {
    const consulta = this.productoModel.find();
    if (await this.puedeVerCosto(usuarioId)) {
      consulta.select('+precioCosto');
    }
    return consulta.exec();
  }

  async findOne(id: string, usuarioId?: string) {
    const consulta = this.productoModel.findById(id);
    if (await this.puedeVerCosto(usuarioId)) {
      consulta.select('+precioCosto');
    }
    const producto = await consulta.exec();
    if (!producto) {
      throw new NotFoundException('Producto no encontrado');
    }
    return producto;
  }

  async update(id: string, dto: UpdateProductoDto) {
    const { usuarioId, ...cambios } = dto;
    await this.exigirAdministracion(usuarioId);
    const actualizado = await this.productoModel
      .findByIdAndUpdate(id, cambios, { new: true, runValidators: true })
      .select('+precioCosto')
      .exec();
    if (!actualizado) {
      throw new NotFoundException('Producto no encontrado');
    }
    return actualizado;
  }
}