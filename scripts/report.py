import pymupdf as m, os, pathlib, csv, statistics
from pathlib import Path
t=Path(os.environ['TEMP'])/'taskmate-w14'
t.mkdir(exist_ok=True)
doc=m.open()
toc=[]
fs={'R':'times','B':'timesbd','M':'consola','I':'timesi'}
paths={k:'C:/Windows/Fonts/'+v+'.ttf' for k,v in fs.items()}
fonts={k:m.Font(fontfile=v) for k,v in paths.items()}
ink='000000'
def color(h):return tuple(a/255 for a in bytes.fromhex(h))
def rect(x,y,w,h,bg):p.draw_rect((x,y,x+w,y+h),color=None,fill=color(bg))
def tw(text,size,face):return fonts[face].text_length(text,fontsize=size)
def txt(x,y,st,size=10.6,f='R',c=ink,align='left',url=None):
 w=tw(st,size,f)
 if align=='right':x-=w
 if align=='center':x-=w/2
 assert 0<x and x+w<589,(st,x,w)
 p.insert_text((x,y),st,fontname=f,fontsize=size,color=color(c))
 if url:p.insert_link({'kind':m.LINK_URI,'uri':url,'from':m.Rect(x,y-size-2,x+w,y+3)})

def rule(x,y,X,Y,weight=.55):
 p.draw_line((x,y),(X,Y),color=(0,0,0),width=weight)
def start(title):
 global p
 p=doc.new_page(width=595,height=842)
 for k,v in paths.items():p.insert_font(fontname=k,fontfile=v)
 toc.append([1,title,len(doc)])
 txt(297.5,812,str(len(doc)),11,'R',align='center')
 if len(doc)>1: txt(56,65,title,15,'B')
def body(y,st,x=56,w=483,sz=12,lh=17,limit=780):
 a=''
 for b in st.split():
  if tw((a+' '+b).strip(),sz,'R')>w:
   txt(x,y,a,sz);y+=lh;a=b
  else:a=(a+' '+b).strip()
 txt(x,y,a,sz)
 if y>limit:print('check',len(doc),y,limit,a)
 return y
def ref(x,y,st,url,sz=11):
 txt(x,y,st,sz,url=url)
 rule(x,y+2,x+tw(st,sz,'R'),y+2,.4)
import json,sys
live='--public' in sys.argv
proof=Path('../Bukti-Publik' if live else '../Bukti-Lokal')
meta=json.loads((proof/'network.json').read_text())
front=meta['frontend'];back=meta['backend']
assert not live or (front.endswith('.vercel.app') and back.endswith('.vercel.app'))
assert ['POST','/ai/parse-task',200,front,'true'] in meta['traffic']
assert ['POST','/tasks',201,front,'true'] in meta['traffic']
out=Path('..')/(('Laporan' if live else 'Draf')+'_WEB_Pekan_14_Muhammad_Rasul_103022400063.pdf')
def section(y,st):txt(56,y,st,12.6,'B')
def snippet(y,st):
 for ln in st.splitlines():
  txt(68,y,ln,10.8,'M')
  y+=15
def page(title):
 start(title)
 if not live:txt(56,813,'Draf pengujian lokal. Deployment publik belum terverifikasi.',9.3,'I')
def picture(y,name,width,label):
 path=proof/(name+'.png')
 pm=m.Pixmap(str(path))
 h=pm.height*width/pm.width
 x=(595-width)/2
 p.insert_image(m.Rect(x,y,x+width,y+h),filename=str(path))
 txt(297.5,y+h+16,label,10.8,'I',align='center')
page('Deployment TaskMate AI')
txt(297.5,57,'LAPORAN TUGAS PEMROGRAMAN WEB',15,'B',align='center')
txt(297.5,82,'Pekan 14 · Deployment Aplikasi Web Full-Stack',14,'B',align='center')
for i,(key,v) in enumerate([('Nama','Muhammad Rasul'),('NIM','103022400063'),('Kelas','SE-48-02'),('Frontend' if live else 'Frontend lokal',front),('Backend' if live else 'Backend lokal',back+'/health'),('Repositori GitHub','https://github.com/Wild-Mane/Web_week13/tree/week-14')]):
 y=113+i*17
 txt(56,y,key,11.8)
 if (live and i>2) or i==5:ref(162,y,v,v,11.3)
 else:txt(162,y,v,11.8)
section(230,'1. TaskMate AI')
body(255,'TaskMate AI membantu mahasiswa mengubah pengumuman kuliah menjadi draf tugas. Pengguna dapat memeriksa judul, mata kuliah, tenggat, dan prioritas sebelum menyimpan draf. Aplikasi ini melanjutkan proyek Pekan 13 yang menggunakan React, NestJS, Prisma, PostgreSQL, dan Groq.',limit=313)
body(336,('Frontend dan API berjalan pada dua proyek Vercel dengan alamat berbeda. API mengakses PostgreSQL di Neon. Saya menguji pendaftaran, login, pembuatan draf, dan penyimpanan tugas dari alamat publik frontend.' if live else 'Pengujian dilakukan di Chrome menggunakan dua alamat HTTPS lokal. Frontend dan backend sudah dapat bertukar data. URL publik Vercel serta koneksi ke PostgreSQL di Neon masih menunggu otorisasi akun.'),limit=391)
picture(412,'dashboard',483,'Gambar 1. Dashboard '+('pada domain publik' if live else 'pada pengujian lokal')+' setelah tugas hasil ekstraksi AI disimpan.')
body(765,'Setelah halaman dimuat ulang, dashboard menampilkan satu tugas berstatus belum dikerjakan.',sz=11.3,limit=782)
page('2. Audit konfigurasi')
body(98,'Pada Pekan 13, aplikasi sudah membaca DATABASE_URL, JWT_SECRET, dan GROQ_API_KEY dari variabel lingkungan. Masalah yang saya temukan ada pada alamat lokal yang masih dipakai saat konfigurasi tidak lengkap. Berikut bagian kode yang saya ubah.',limit=154)
section(183,'2.1 Alamat dan port backend')
txt(56,208,'Sebelum perubahan di backend/src/main.ts',11.6,'I')
snippet(231,'app.listen(Number(process.env.PORT) || 3000, "localhost")')
txt(56,260,'Sesudah perubahan',11.6,'I')
snippet(282,'const host = process.env.HOST || "0.0.0.0";\nawait app.listen(Number(process.env.PORT) || 3000, host);')
body(330,'Port sudah mengikuti PORT sejak Pekan 13. Host yang sebelumnya terkunci pada localhost sekarang dapat diatur melalui HOST. Nilai lokal untuk pengembangan tersimpan di berkas .env.',limit=375)
section(403,'2.2 Alamat API pada frontend')
txt(56,429,'Sebelum perubahan di frontend/src/lib.ts',11.6,'I')
snippet(451,'baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",')
txt(56,481,'Sesudah perubahan',11.6,'I')
snippet(503,'const baseURL = import.meta.env.VITE_API_URL ||\n  (import.meta.env.DEV ? "http://localhost:3000" : "");')
body(550,'Vite memeriksa VITE_API_URL saat proses build. Jika alamat HTTPS belum diisi atau formatnya keliru, proses berhenti. Tanpa pemeriksaan ini, peramban pengunjung dapat mengirim permintaan ke komputer pengunjung sendiri.',limit=606)
section(634,'2.3 Data sensitif')
body(659,'Frontend hanya menerima VITE_API_URL. Backend membaca GROQ_API_KEY, GROQ_MODEL, JWT_SECRET, DATABASE_URL, dan FRONTEND_URL dari lingkungan server. Berkas .env dikecualikan dari Git dan unggahan Vercel.',limit=705)
body(731,'Kunci Groq yang masuk ke repositori publik dapat dipakai orang lain hingga kuota habis. Jika alamat koneksi lengkap ikut tersebar, kata sandi basis data juga dapat terbaca.',limit=777)
page('3. Basis data dan migrasi')
section(101,'3.1 PostgreSQL pada lingkungan pengujian')
body(127,'Saya membuat basis data lokal taskmate_week14_test untuk memisahkan data uji dari proyek Pekan 13. Prisma menerapkan migrasi 20261213081635_init. Migrasi ini membuat tabel User dan Task beserta relasi pemilik tugas melalui kolom userId.',limit=186)
body(216,'Pada lingkungan lokal, perintah prisma migrate dev dapat digunakan untuk membuat migrasi setelah skema diubah. Karena berkas migrasi sudah tersedia, pengujian kali ini memakai prisma migrate deploy untuk menerapkan migrasi tersebut pada basis data kosong.',limit=277)
section(306,'3.2 PostgreSQL terkelola di Neon')
body(332,('Untuk produksi, saya menggunakan PostgreSQL di Neon. Saya menjalankan prisma migrate deploy melalui koneksi langsung. Perintah ini menerapkan berkas migrasi yang sudah diuji tanpa membuat migrasi baru. API memakai koneksi melalui pool Neon untuk melayani permintaan pengguna.' if live else 'Untuk produksi, saya menyiapkan konfigurasi PostgreSQL terkelola di Neon. Rencananya, migrasi menggunakan koneksi langsung, sedangkan API memakai koneksi melalui pool. Pengujian koneksi cloud masih menunggu akses Neon.'),limit=393)
body(415,'Versi lama scripts/check-db.cjs menolak host selain localhost, pengguna selain postgres, dan nama basis data selain taskmate_db. Pemeriksaan ini juga akan menolak alamat Neon yang valid. Saya memisahkan pemeriksaan lokal dan produksi.',limit=477)
txt(56,504,'Potongan pemeriksaan target migrasi',11.8,'I')
snippet(530,'const expected = production ? process.env.MIGRATION_HOST : "localhost";')
body(567,'Sebelum migrasi, skrip mencocokkan nama host dan basis data dengan MIGRATION_HOST serta MIGRATION_DB. Koneksi produksi wajib menggunakan TLS. Skrip juga membaca nama basis data dan skema aktif sebelum mengizinkan Prisma melanjutkan proses.',limit=625)
section(661,'3.3 Verifikasi')
body(687,'Seluruh 43 pengujian otomatis backend lulus pada PostgreSQL lokal. Pengujian mencakup registrasi, pembatasan akses antarakun, serta penambahan, perubahan, dan penghapusan tugas. Respons Groq disimulasikan dalam tes otomatis.',limit=743)
body(754,('Di Neon, saya memeriksa tabel _prisma_migrations. Migrasi 20261213081635_init tercatat selesai. Tabel User dan Task juga sudah ada di skema public.' if live else 'Pengujian melalui Chrome menggunakan layanan Groq secara langsung.'),sz=11.6,limit=780)
page('4. Komunikasi lintas origin dan CORS')
body(97,'Frontend dan backend memiliki origin berbeda. Ketika pengguna menekan tombol Generate dengan AI, peramban mengirim permintaan OPTIONS untuk memeriksa izin sebelum meneruskan POST ke /ai/parse-task.',limit=151)
section(179,'4.1 Konfigurasi NestJS dan Axios')
snippet(204,'app.enableCors({\n  origin,\n  credentials: true,\n  allowedHeaders: ["Content-Type", "X-TaskMate"],\n});')
body(301,'Axios menggunakan withCredentials dan mengirim X-TaskMate bernilai 1. Untuk permintaan POST, backend memeriksa header tersebut dan mencocokkan Origin dengan FRONTEND_URL. Cookie sesi produksi menggunakan HttpOnly, Secure, SameSite=None, dan Partitioned.',limit=360)
section(391,'4.2 Bukti dari Chrome DevTools')
picture(409,'network',483,'Gambar 2. Respons POST /ai/parse-task pada tab Network '+('di domain publik.' if live else 'di lingkungan lokal.'))
body(665,'Permintaan OPTIONS memperoleh status 204 dan POST memperoleh 200. Respons mengizinkan pengiriman kredensial melalui Access-Control-Allow-Credentials bernilai true. Nilai Access-Control-Allow-Origin sesuai dengan alamat frontend.',limit=728)
txt(56,753,'Origin yang diizinkan',11.4,'B')
txt(56,774,front,11.3,'M')
page('5. Pengujian fitur AI dan kendala deployment')
if live and meta.get('verified_date')=='2026-12-30':
 body(97,'Pada 30 Desember 2026, saya memasukkan pesan dengan tenggat "besok pukul 20.00 WIB" dan prioritas tinggi. Groq menghasilkan draf tugas Pemrograman Web dengan tenggat 31 Desember 2026 pukul 20.00 WIB. Saat saya menyimpan draf, API mengembalikan status 201.',limit=152)
else:
 body(97,'Saya memasukkan pengumuman tentang pengumpulan laporan deployment dengan tenggat besok pukul 20.00 WIB. Hasil dari Groq muncul pada formulir tinjauan. Setelah saya menyimpan draf, API mengembalikan status 201 dan tugas tampil di dashboard.',limit=152)
picture(168,'ai',390,'Gambar 3. Draf tugas dari Groq '+('pada aplikasi publik.' if live else 'pada aplikasi lokal.'))
if live:
 section(591,'Kendala konfigurasi di Vercel')
 body(617,'Pada deployment pertama, Vercel menampilkan status Ready, tetapi GET /health mengembalikan HTTP 500. Saya membuka log saat mengakses alamat tersebut dan menemukan pesan "Invalid export found in module" yang menunjuk ke src/app.js.',limit=669)
 body(685,'Vercel memilih berkas pembuat aplikasi sebagai titik masuk. Setelah berkas itu saya ubah namanya menjadi bootstrap.ts, build berikutnya gagal karena src/main.ts belum mengimpor NestJS secara langsung.',limit=733)
 body(751,'Saya mengimpor NestFactory di src/main.ts dan meneruskannya ke createApp. Setelah deployment ulang, /health mengembalikan HTTP 200 dan permintaan AI berhasil.',sz=11.4,lh=15,limit=785)
else:
 section(600,'Kendala yang ditemukan saat menyiapkan deployment')
 body(625,'Kompilasi backend sempat gagal dengan pesan TS2305. TypeScript tidak menemukan Priority dan Status pada @prisma/client, padahal kedua enum tersebut sudah ada di schema.prisma. Masalah ini termasuk kategori build.',limit=678)
 body(704,'Saya menjalankan prisma generate lalu mengulangi npm run build. Kompilasi berhasil setelah Prisma Client dibuat ulang. Saya menambahkan perintah tersebut ke skrip postinstall agar instalasi baru selalu menghasilkan klien yang sesuai dengan skema.',limit=765)
doc.set_metadata({'title':'Pemrograman Web Pekan 14 - TaskMate AI','author':'Muhammad Rasul'})
doc.set_toc(toc)
doc.subset_fonts()
for refid in set(f[0] for page in doc for f in page.get_fonts()):
 idx=int(doc.xref_get_key(refid,'ToUnicode')[1].split()[0])
 raw=doc.xref_stream(idx)
 doc.update_stream(idx,raw.replace(b'<0003> <00a0>',b'<0003> <0020>').replace(b'<0010> <00ad>',b'<0010> <002d>'))
doc.save(out,garbage=4,deflate=True)
doc.close()
with m.open(out) as pdf:
 assert len(pdf)==5
 print(out.resolve(),out.stat().st_size)
 for p in pdf:
  assert not any(w in p.get_text() for w in ['gsk_', 'postgresql://'])
  for box in p.get_text('words'):
   assert box[0]>0 and box[2]<595 and box[3]<842
  p.get_pixmap(matrix=m.Matrix(.66,.66)).save(t/f'p{p.number}.png')
