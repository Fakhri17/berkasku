# berkasku.cv

[Buka aplikasi](https://berkasku-cv.netlify.app/) untuk menyiapkan dokumen lamaran kerja dan seleksi CPNS. Semua pengolahan gambar berlangsung di browser tanpa akun atau backend.

| Halaman | Cara pakai |
| --- | --- |
| [Kompres Dokumen](https://berkasku-cv.netlify.app/kompres) | Pilih satu atau beberapa JPG/PNG. Urutkan, putar, atau hapus gambar. Unduh JPG per gambar atau satu PDF gabungan. |
| [Pas Foto](https://berkasku-cv.netlify.app/pas-foto) | Pilih foto dari galeri atau kamera HP. Geser dan perbesar foto, pilih ukuran cetak dan latar, lalu unduh JPG hingga 600 DPI. |
| [Watermark](https://berkasku-cv.netlify.app/watermark) | Atur teks, warna, ukuran, transparansi, sudut, dan pengulangan. Pilih **Blok area** dan tarik kotak hitam di atas data yang ingin ditutup. |

## Ukuran dan kualitas

- **Low** mempertahankan lebih banyak detail, **Medium** menjadi pilihan awal, dan **High** mengutamakan ukuran kecil. Aktifkan **Batasi ukuran file** jika portal menetapkan batas tertentu.
- 1 KB = 1.024 byte. Batas berlaku untuk setiap JPG atau keseluruhan PDF. Aplikasi memeriksa ukuran hasil sebelum menyediakan unduhan.
- Util `src/utils/jpeg.ts` mencari kualitas JPEG dengan pencarian biner. Jika perlu, kompresi dokumen juga mengurangi dimensi. Batas keterbacaan merupakan perkiraan. Periksa teks kecil di pratinjau.
- Pas foto mempertahankan ukuran cetak 2×3, 3×4, atau 4×6 cm. Mode **Otomatis** memilih 300–600 DPI sesuai resolusi area yang dipotong. Jika batas file terlalu ketat, aplikasi mencoba 300 DPI. Pilih **300 DPI** untuk dimensi tetap (236×354, 354×472, atau 472×709 piksel).
- Watermark dan blok menyatu dengan piksel hasil. Format dan dimensi gambar dipertahankan. Area transparan pada PNG diberi latar putih. Periksa hasil unduhan dan pastikan seluruh bagian sensitif tertutup sebelum membagikannya.

## Privasi dan kompatibilitas

File, foto, dan teks watermark diproses di memori perangkat. Aplikasi tidak mengunggahnya atau menyimpannya di `localStorage` maupun `IndexedDB`. Unduh hasil sebelum berpindah halaman atau memuat ulang. Salinan yang diunduh tetap ada di perangkat.

Gunakan browser modern dengan JavaScript, Canvas, dan `createImageBitmap`. Kamera mengikuti dukungan browser dan sistem operasi HP. Penghapusan latar memerlukan WebAssembly dan dukungan grafis browser. Periksa bagian rambut dan bahu setelah mengganti latar.

Browser mengambil aset aplikasi dari situs yang sama. `pdf-lib` dimuat saat membuat PDF. Saat pengguna memilih latar berwarna, MediaPipe Image Segmenter memuat [model Selfie Segmenter](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite) dari `public/selfie_segmenter.tflite`. Vite menyertakan berkas WASM dari `@mediapipe/tasks-vision` di `dist/assets/`.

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

1. Gunakan gambar contoh tanpa data pribadi. Pada lebar 360 piksel, buka dan muat ulang `/`, `/kompres`, `/pas-foto`, dan `/watermark`. Pastikan tidak ada halaman 404 atau gulir horizontal pada halaman.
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
