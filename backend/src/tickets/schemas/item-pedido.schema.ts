import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Unidad } from '../../productos/enums/unidad.enum';

@Schema({ _id: false })
export class ItemPedido {
  @Prop({ type: Types.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ required: true })
  productoNombre: string;

  @Prop({ required: true })
  productoCodigo: string;

  @Prop({ required: true, min: 1 })
  cantidad: number;

  @Prop({ enum: Unidad })
  productoUnidad?: Unidad;
}

export const ItemPedidoSchema = SchemaFactory.createForClass(ItemPedido);
