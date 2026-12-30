import { NestFactory } from "@nestjs/core";
import { createApp } from "./bootstrap";

async function bootstrap() {
  const app = await createApp(NestFactory);
  const host = process.env.HOST || "0.0.0.0";
  await app.listen(Number(process.env.PORT) || 3000, host);
}

void bootstrap();
