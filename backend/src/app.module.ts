import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { TicketsModule } from './tickets/tickets.module';
import { ProductosModule } from './productos/productos.module';
import { MovimientosStockModule } from './movimientos-stock/movimientos-stock.module';
import { AuthModule } from './auth/auth.module'
import { ResumenModule } from './resumen/resumen.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
    }),
    UsersModule,
    TicketsModule,
    ProductosModule,
    MovimientosStockModule,
    AuthModule,
    ResumenModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}