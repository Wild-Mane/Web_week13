import { createApp } from "./app";

async function bootstrap() {
  const app = await createApp();
  const host = process.env.HOST || "0.0.0.0";
  await app.listen(Number(process.env.PORT) || 3000, host);
}

void bootstrap();
