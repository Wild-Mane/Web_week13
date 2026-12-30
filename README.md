# TaskMate AI | Pemrograman Web Pekan 14

Aplikasi pengelolaan tugas kuliah dari proyek Pekan 13. Frontend React dan backend NestJS berjalan di dua proyek Vercel. PostgreSQL di Neon menyimpan data pengguna serta tugas. Hanya backend yang berkomunikasi dengan Groq.

## Alamat produksi

- [TaskMate AI](https://taskmate-7d27dfc9.vercel.app)
- [Pendaftaran](https://taskmate-7d27dfc9.vercel.app/register)
- [Status API](https://taskmate-7d27dfc9-api.vercel.app/health)

Masuk dengan akun yang sudah dibuat di website atau daftar terlebih dahulu. Untuk menguji AI, buka menu AI Assistant dan masukkan pengumuman tugas tanpa data pribadi. Periksa kembali hasilnya sebelum memilih Simpan Tugas.

Pada 30 Desember 2026, pengujian produksi melalui Chrome berhasil melakukan registrasi, login, ekstraksi tugas dengan Groq, penyimpanan, dan pemuatan ulang dashboard. Migrasi 20261213081635_init terverifikasi selesai pada PostgreSQL Neon. Sebanyak 43 tes backend juga lulus di lingkungan lokal.

## Masuk dan jalankan ulang deployment

Buka PowerShell di folder ini. Di laptop yang digunakan untuk pengujian, Node.js 24, Python, Chrome, Playwright, PyMuPDF dan dependensi aplikasi sudah tersedia. Jalankan perintah berikut bila diminta masuk ulang.

    python scripts/deploy.py --login

Selesaikan login Vercel di browser dengan akun pribadi. Saat masuk Neon, segera setujui permintaan resmi sebelum 60 detik. Gunakan organisasi pada paket gratis. Jangan memasukkan token ke chat atau Git. Bila hanya login Neon yang kedaluwarsa, perintah di atas dapat dijalankan kembali.

Untuk menerbitkan proyek dari komputer ini dengan akun yang sudah masuk, gunakan perintah berikut setelah memastikan paket akun gratis.

    python scripts/deploy.py --publish

Skrip menggunakan kembali proyek yang tercatat di .local/projects.json pada laptop asal. Pada salinan baru tanpa data tersebut, skrip membuat proyek lain di Neon dan Vercel. Skrip menyiapkan PostgreSQL di Singapura, menjalankan migrasi melalui koneksi langsung, lalu mengatur koneksi pool, alamat frontend, kunci sesi baru dan kunci Groq dari backend/.env untuk backend Vercel. Frontend hanya menerima VITE_API_URL. Nilai sensitif dikirim melalui masukan standar CLI. Tidak perlu memindahkan data PostgreSQL lokal. Jangan menghapus .local dan .vercel saat melanjutkan deployment karena folder ini menyimpan identitas proyek lokal.

Untuk mengulang pengujian dan membuat laporan setelah deployment yang berhasil, gunakan perintah ini.

    python scripts/deploy.py --proof

Pengujian browser membuat akun contoh baru, mengirim satu pengumuman contoh ke Groq, lalu menyimpan draf sebagai tugas. Periksa gambar CORS, URL, dan hasil AI pada folder Bukti-Publik sebelum pengumpulan. PDF publik baru dibuat setelah respons API dan penyimpanan berhasil. Draf dengan bukti lokal hanya untuk pemeriksaan. Perintah penerbitan memerlukan akses akun dan kuota yang tersedia.

## Konfigurasi

- Backend memakai DATABASE_URL, JWT_SECRET, GROQ_API_KEY, GROQ_MODEL, FRONTEND_URL, PORT dan HOST. Pastikan NODE_ENV bernilai production di server. Sediakan origin HTTPS tanpa path atau garis miring akhir.
- Migrasi memakai MIGRATION_HOST dan MIGRATION_DB. Untuk Neon, gunakan koneksi langsung dengan TLS. Skrip menetapkan nilai ini untuk operasi migrasi.
- Frontend membaca VITE_API_URL saat build. Alamat ini boleh dilihat pengguna. Perubahan URL memerlukan build ulang.
- GET /health memeriksa apakah NestJS menjawab. Uji login dan simpan tugas untuk memeriksa database. Periksa POST /ai/parse-task di DevTools untuk memeriksa integrasi AI.
- Jika ada beberapa organisasi Neon, pilih ID organisasi pribadi yang sesuai lewat variabel NEON_ORG_ID. Jangan membuat sumber daya berbayar tanpa persetujuan.

## Menjalankan aplikasi lokal

Gunakan dua terminal pada direktori ini. Instal dependensi masing-masing dengan npm ci bila memakai salinan baru. Buat berkas .env berdasarkan .env.example. Di komputer pengembangan, file lokal sudah disiapkan. Jalankan npm run start:dev dari backend dan npm run dev dari frontend. Buka http://localhost:5173. Uji frontend produksi memerlukan alamat API HTTPS. Untuk tes backend, buat build frontend dahulu dan jalankan npm test di backend.

## Referensi

- [NestJS di Vercel](https://vercel.com/docs/frameworks/backend/nestjs)
- [Neon CLI](https://neon.com/docs/reference/cli-auth)
- [Cookie sesi](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)
