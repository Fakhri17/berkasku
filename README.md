# berkasku.cv

[Buka aplikasi](https://berkasku-cv.netlify.app/) untuk mengelola dokumen, PDF, dan foto untuk kerja, kuliah, atau keperluan sehari-hari. Semua berkas diproses langsung di browser tanpa perlu akun.

| Halaman | Cara pakai |
| --- | --- |
| [Kompres Dokumen](https://berkasku-cv.netlify.app/kompres) | Pilih satu atau beberapa JPG/PNG. Urutkan, putar, atau hapus gambar. Unduh JPG per gambar atau satu PDF gabungan. |
| [Pas Foto](https://berkasku-cv.netlify.app/pas-foto) | Pilih foto dari galeri atau kamera HP. Geser dan perbesar foto, pilih ukuran cetak dan latar, lalu unduh JPG hingga 600 DPI. |
| [Watermark](https://berkasku-cv.netlify.app/watermark) | Atur teks, warna, ukuran, transparansi, sudut, dan pengulangan. Pilih **Blok area** dan tarik kotak hitam di atas data yang ingin ditutup. |
| [Scan Dokumen](https://berkasku-cv.netlify.app/scan) | Ambil foto atau pilih JPG/PNG. Geser empat sudut, pilih proporsi otomatis, A4 atau KTP, atur rotasi dan filter, lalu unduh JPG atau PDF satu halaman. |
| [Atur PDF](https://berkasku-cv.netlify.app/atur-pdf) | Susun beberapa file, pilih halaman tiap PDF (misalnya `3, 1-2, 5` atau `4-1`), dan putar pilihan. Kosongkan kolom untuk memilih semua halaman. |
| [Cetak Pas Foto](https://berkasku-cv.netlify.app/cetak) | Gunakan JPG/PNG atau teruskan hasil Pas Foto. Campur ukuran 2×3, 3×4 dan 4×6 cm, periksa setiap lembar, lalu cetak PDF pada skala 100%. |

## Edit dan pratinjau

- **Scan:** lihat perubahan sudut, rotasi, proporsi, filter, kecerahan dan kontras langsung pada pratinjau ringan. **Tinjau hasil akhir** menampilkan gambar yang sudah dikompresi sesuai batas unduhan. Periksa tulisan kecil pada ukuran asli.
- **Atur PDF:** lompat ke nomor halaman hasil, perbesar, putar, salin, hapus atau geser halaman di dalam file. Gunakan daftar file untuk mengatur urutan antarfile. Mengetik rentang baru mengatur ulang rotasi individual. **Tinjau PDF akhir** membuka pratinjau PDF gabungan.
- **Cetak:** pilih ukuran yang memiliki salinan lalu geser, cubit atau atur zoom. Posisi diatur terpisah untuk setiap ukuran. Periksa setiap lembar pada PDF akhir sebelum mengunduh.
- PDF.js dimuat saat pratinjau PDF dibutuhkan. Aplikasi merender satu halaman per pratinjau; worker, font dan aset pendukung disajikan dari situs yang sama. Dokumen tetap di perangkat.

## Ukuran dan kualitas

- **Low** mempertahankan lebih banyak detail, **Medium** menjadi pilihan awal, dan **High** mengutamakan ukuran kecil. Aktifkan **Batasi ukuran file** jika portal menetapkan batas tertentu.
- 1 KB = 1.024 byte. Batas berlaku untuk setiap JPG atau keseluruhan PDF. Aplikasi memeriksa ukuran hasil sebelum menyediakan unduhan.
- Util `src/utils/jpeg.ts` mencari kualitas JPEG dengan pencarian biner. Jika perlu, kompresi dokumen juga mengurangi dimensi. Batas keterbacaan merupakan perkiraan. Periksa teks kecil di pratinjau.
- Pas foto mempertahankan ukuran cetak 2×3, 3×4, atau 4×6 cm. Mode **Otomatis** memilih 300–600 DPI sesuai resolusi area yang dipotong. Jika batas file terlalu ketat, aplikasi mencoba 300 DPI. Pilih **300 DPI** untuk dimensi tetap (236×354, 354×472, atau 472×709 piksel).
- Watermark dan blok menyatu dengan piksel hasil. Format dan dimensi gambar dipertahankan. Area transparan pada PNG diberi latar putih. Periksa hasil unduhan dan pastikan seluruh bagian sensitif tertutup sebelum membagikannya.
- Scan mengoreksi perspektif di Web Worker dengan sisi terpanjang 3.000 piksel dan sekitar 6 megapiksel maksimum. A4 dan KTP mengatur rasio gambar. Filter Teks menyesuaikan kontras lokal dan dapat menghilangkan tulisan tipis. Scan tidak melakukan OCR.
- Atur PDF menerima total 50 MB dan menghasilkan maksimal 500 halaman. Gunakan file tepercaya tanpa sandi. Halaman disalin tanpa mengodekan ulang gambar. Periksa anotasi, tautan, formulir dan tanda tangan digital; penggabungan tidak menjamin fitur interaktif atau keabsahan tanda tangan. Pemilihan halaman bukan cara menghapus data rahasia secara aman.
- Cetak memakai kertas 3R (89×127 mm), 4R (102×152 mm) atau A4 (210×297 mm), tepi 5 mm dan jarak 3 mm. PDF memakai ulang satu gambar per ukuran. Foto dipotong dari tengah sesuai rasio masing-masing. Pilih ukuran kertas yang sama di printer dan matikan penyesuaian skala otomatis.

## Privasi dan kompatibilitas

File, foto, dan teks watermark diproses di memori perangkat. Aplikasi tidak mengunggahnya atau menyimpannya di `localStorage` maupun `IndexedDB`. Unduh hasil sebelum berpindah halaman atau memuat ulang. Salinan yang diunduh tetap ada di perangkat.

Gunakan browser modern dengan JavaScript, Canvas, dan `createImageBitmap`. Kamera mengikuti dukungan browser dan sistem operasi HP. Penghapusan latar memerlukan WebAssembly dan dukungan grafis browser. Periksa bagian rambut dan bahu setelah mengganti latar.

Browser mengambil aset aplikasi dari situs yang sama. `pdf-lib` dimuat saat membaca atau membuat PDF. Saat pengguna memilih latar berwarna, MediaPipe Image Segmenter memuat [model Selfie Segmenter](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite) dari `public/selfie_segmenter.tflite`. Vite menyertakan berkas WASM dari `@mediapipe/tasks-vision` di `dist/assets/`.

## Pengembangan lokal

Gunakan Node.js 24.12 atau lebih baru dan npm. Project ini memakai Vue 3, Vue Router, TypeScript, dan Vite.

```sh
npm ci
npm run dev
```

Untuk memeriksa tipe, membuat build produksi, dan meninjau hasilnya:

```sh
npm run build
npm run preview
```

`npm run lint` menjalankan Oxlint dan ESLint dengan perbaikan otomatis. `npm run format` memformat `src/` dengan Prettier.

## Pemeriksaan sebelum rilis

1. Jalankan `node --test tests/tools.test.mjs`. Gunakan file contoh tanpa data pribadi. Pada lebar 360 piksel, buka dan muat ulang `/`, `/kompres`, `/pas-foto`, `/watermark`, `/scan`, `/atur-pdf`, dan `/cetak`. Pastikan tidak ada halaman 404 atau gulir horizontal pada halaman.
2. Uji dua gambar dengan urutan dan rotasi berbeda. Bandingkan ukuran JPG dan PDF dalam byte dengan batas KB × 1.024. Uji juga batas 1 KB untuk memeriksa peringatan.
3. Uji kamera di HP, ketiga ukuran cetak, zoom, dan latar asli, merah, biru, serta putih. Periksa dimensi dan metadata DPI JPG.
4. Uji watermark tunggal dan berulang. Gambar dua blok, batalkan satu, lalu buka kembali hasil unduhan.
5. Di panel **Network** browser pada build produksi, pastikan hanya aset aplikasi yang diminta dan tidak ada permintaan yang memuat data pengguna.

## Deploy ke Netlify

`netlify.toml` menentukan perintah `npm run build`, direktori publik `dist/`, versi Node.js, serta kebijakan keamanan dan cache. `public/_redirects` menyediakan fallback Vue Router. Vite membuat HTML dengan metadata tiap halaman, `robots.txt`, dan `sitemap.xml` dari `src/seo.ts`.

Untuk deploy manual, gunakan Netlify CLI yang sudah masuk ke akun pemilik situs. Periksa situs tujuan sebelum menerbitkan:

```sh
netlify link --name berkasku-cv
netlify status
npm run build
netlify deploy --dir dist --no-build --prod
```

Lewati `netlify link` jika folder sudah terhubung. Jika memakai domain khusus, aktifkan HTTPS di Netlify, ubah `siteUrl` di `src/seo.ts` dan tautan di README, lalu build dan deploy ulang.
