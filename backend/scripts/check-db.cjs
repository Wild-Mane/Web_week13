require("dotenv/config");
const { PrismaClient } = require("@prisma/client");

async function checkDatabase() {
  const url = new URL(process.env.DATABASE_URL);
  const production = process.env.NODE_ENV === "production";
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  const expected = production ? process.env.MIGRATION_HOST : "localhost";
  if (!["postgresql:", "postgres:"].includes(url.protocol) || !url.password ||
      !url.username || !url.pathname.slice(1) || url.hostname !== expected ||
      (production && (local || url.pathname.slice(1) !== process.env.MIGRATION_DB ||
        !["require", "verify-full"].includes(url.searchParams.get("sslmode")))) ||
      (!production && !["taskmate_db", "taskmate_week14_test"].includes(url.pathname.slice(1)))) {
    throw Error("Target migrasi belum sesuai.");
  }
  const db = new PrismaClient();
  try {
    const [row] = await db.$queryRaw`SELECT current_database() AS db, current_schema() AS schema`;
    if (row.db !== decodeURIComponent(url.pathname.slice(1)) || row.schema !== "public") {
      throw Error("Database atau skema tidak cocok.");
    }
    console.log("Koneksi dan target migrasi terverifikasi.");
  } finally {
    await db.$disconnect();
  }
}
checkDatabase().catch(() => {
  console.error("Periksa koneksi PostgreSQL, target migrasi, dan mode TLS.");
  process.exitCode = 1;
});
