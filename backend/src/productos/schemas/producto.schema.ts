import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Unidad } from '../enums/unidad.enum';

export type ProductoDocument = HydratedDocument<Producto>;

@Schema({ timestamps: true })
export class Producto {
  @Prop({ required: true, unique: true })
  codigo: string;

  @Prop({ required: true })
  nombre: string;

  @Prop()
  categoria?: string;

  @Prop({ min: 0 })
  precio?: number; // opcional: la lista de precios de Tango se carga aparte

  @Prop({ required: true, enum: Unidad, default: Unidad.PZ })
  unidad: Unidad;

  @Prop({ min: 0, select: false })
  precioCosto?: number;

  @Prop({ required: true, default: 0, min: 0 })
  stockActual: number;

  @Prop({ default: true })
  activo: boolean;

}

export const ProductoSchema = SchemaFactory.createForClass(Producto);