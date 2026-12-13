const fs = require("node:fs");
const { randomBytes } = require("node:crypto");
const { parse } = require("dotenv");

const template = fs.readFileSync(".env.example", "utf8");
const exists = fs.existsSync(".env");
const original = exists ? fs.readFileSync(".env", "utf8") : "";
let content = original;
const current = parse(original);
const defaults = parse(template);
const newline = original.includes("\r\n") ? "\r\n" : "\n";

// Hanya tambahkan variabel yang hilang atau buat secret jika masih kosong.
for (const [key, value] of Object.entries(defaults)) {
  if (key === "JWT_SECRET" && (!current[key] || current[key] === value)) {
    const line = "JWT_SECRET=" + randomBytes(48).toString("hex");
    if (key in current) {
      content = content.replace(
        /^[ \t]*(?:export[ \t]+)?JWT_SECRET[ \t]*=[^\r\n]*/gm,
        line,
      );
    } else {
      if (content && !content.endsWith("\n")) content += newline;
      content += line + newline;
    }
  } else if (!(key in current)) {
    if (content && !content.endsWith("\n")) content += newline;
    content += key + "=" + value + newline;
  }
}

for (const key of ["DATABASE_URL", "GROQ_API_KEY"]) {
  const note = template.match(
    new RegExp("^(# Isi sendiri: [^\\r\\n]+)\\r?\\n" + key + "=", "m"),
  )?.[1];
  if (note && !content.includes(note)) {
    content = content.replace(
      new RegExp("^" + key + "\\s*=", "m"),
      note + newline + "$&",
    );
  }
}

const result = parse(content);
for (const [key, value] of Object.entries(current)) {
  if (key === "JWT_SECRET" && value === defaults.JWT_SECRET) continue;
  if (value && value !== result[key]) {
    throw new Error("Perubahan nilai lama dibatalkan.");
  }
}
if (content !== original)
  fs.writeFileSync(".env", content, { flag: exists ? "w" : "wx" });
console.log("backend/.env siap. Nilai yang sudah terisi dipertahankan.");
