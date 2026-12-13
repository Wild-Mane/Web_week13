require("dotenv/config");
const { PrismaClient } = require("@prisma/client");

// Verifikasi target dengan kueri baca sebelum mengizinkan migrasi.
async function checkDatabase() {
  const url = new URL(process.env.DATABASE_URL);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.hostname !== "localhost" ||
    url.port !== "5432" ||
    url.username !== "postgres" ||
    url.pathname !== "/taskmate_db" ||
    url.searchParams.get("schema") !== "public"
  ) {
    console.error(
      "Periksa target DATABASE_URL di backend/.env sesuai .env.example.",
    );
    process.exitCode = 1;
    return;
  }
  if (!url.password || url.password === "ISI_PASSWORD_ANDA") {
    console.error("Isi password postgres pada DATABASE_URL di backend/.env.");
    process.exitCode = 1;
    return;
  }

  const db = new PrismaClient();
  try {
    const [target] = await db.$queryRaw`
      SELECT current_database() AS db, current_schema() AS schema,
             current_user AS username
    `;
    if (
      target.db !== "taskmate_db" ||
      target.schema !== "public" ||
      target.username !== "postgres"
    ) {
      console.error(
        "Database, schema atau pengguna tidak sesuai. Migrasi dibatalkan.",
      );
      process.exitCode = 1;
      return;
    }
    console.log(
      "Koneksi berhasil ke localhost:5432/taskmate_db, schema public.",
    );
  } finally {
    await db.$disconnect();
  }
}

checkDatabase().catch((error) => {
  const messages = {
    P1000: "Autentikasi gagal. Periksa password postgres di backend/.env.",
    P1001: "Periksa layanan PostgreSQL Windows pada localhost:5432.",
    P1003: "Database taskmate_db tidak ditemukan. Periksa server di pgAdmin 4.",
  };
  console.error(
    messages[error.errorCode ?? error.code] ??
      "Koneksi gagal. Periksa DATABASE_URL, izin dan schema public di pgAdmin 4.",
  );
  process.exitCode = 1;
});
