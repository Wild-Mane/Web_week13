import "dotenv/config";
import "reflect-metadata";
import {
  Module,
  ValidationPipe,
  HttpException,
  ArgumentsHost,
  Controller,
  Get,
  Catch,
  ExceptionFilter,
} from "@nestjs/common";
import { NestFactory, APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { JwtModule } from "@nestjs/jwt";
import cookieParser from "cookie-parser";
import { Request, Response, NextFunction } from "express";
import { Db } from "./db";
import { AuthController } from "./auth/auth.controller";
import { JwtStrategy } from "./auth/guards/jwt-auth.guard";
import { TasksController } from "./tasks/tasks.controller";
import { AiModule } from "./ai/ai.module";

@Catch()
class SafeErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const code = (error as { code?: string })?.code;
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : code === "P2002"
          ? 409
          : code === "P2025"
            ? 404
            : 503;
    const messages: Record<number, string> = {
      400: "Data tidak valid. Periksa kembali isian.",
      401: "Sesi berakhir. Silakan masuk kembali.",
      404: "Data tidak ditemukan.",
      409: "Email sudah terdaftar.",
      429: "Terlalu banyak permintaan. Coba beberapa saat lagi.",
    };
    let message =
      messages[status] || "Layanan data tidak tersedia. Silakan coba kembali.";
    if (
      error instanceof HttpException &&
      (status === 503 ||
        status === 504 ||
        error.message.startsWith("Email ") ||
        error.message.startsWith("Periksa "))
    )
      message = error.message;
    if (status === 429 && ctx.getRequest<Request>().path.startsWith("/ai"))
      message =
        "Batas penggunaan AI telah tercapai. Silakan coba beberapa saat lagi.";
    ctx.getResponse<Response>().status(status).json({ message });
  }
}
@Controller()
class HealthController {
  @Get("health")
  health() {
    return { service: "TaskMate AI", status: "ok" };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({ secret: process.env.JWT_SECRET }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    AiModule,
  ],
  controllers: [HealthController, AuthController, TasksController],
  providers: [
    Db,
    JwtStrategy,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
class AppModule {}
export async function createApp(factory = NestFactory) {
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    process.env.JWT_SECRET.startsWith("replace_with")
  )
    throw Error("Atur JWT_SECRET acak minimal 32 karakter.");
  const app = await factory.create(AppModule, { logger: false });
  const production = process.env.NODE_ENV === "production";
  const origin = process.env.FRONTEND_URL || (production ? "" : "http://localhost:5173");
  if (!origin || new URL(origin).origin !== origin ||
      (production && !origin.startsWith("https://"))) {
    throw Error("FRONTEND_URL harus berupa origin yang valid tanpa garis miring akhir.");
  }
  if (process.env.VERCEL === "1") {
    app.getHttpAdapter().getInstance().set("trust proxy", 1);
  }
  app.enableCors({
    origin,
    credentials: true,
    allowedHeaders: ["Content-Type", "X-TaskMate"],
  });
  app.use(cookieParser());
  // Permintaan perubahan dari browser wajib melewati preflight dan pemeriksaan origin.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (
      !["GET", "OPTIONS", "HEAD"].includes(req.method) &&
      (req.get("Origin") !== origin || req.get("X-TaskMate") !== "1")
    )
      return res
        .status(403)
        .json({ message: "Asal permintaan tidak diizinkan." });
    next();
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new SafeErrors());
  return app;
}
