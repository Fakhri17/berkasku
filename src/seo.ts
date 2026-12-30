import type { tools } from './tools'

export const siteUrl = 'https://berkasku-cv.netlify.app'

export type PagePath = '/' | (typeof tools)[number]['path']

export const pages: Record<PagePath, { title: string; description: string }> = {
  '/': {
    title: 'berkasku.cv – Siapkan Berkas Lamaran Kerja dan CPNS',
    description:
      'Scan dan kompres dokumen, atur PDF, buat dan cetak pas foto, serta tambahkan watermark KTP untuk lamaran kerja atau CPNS. Semua diproses di perangkatmu.',
  },
  '/kompres': {
    title: 'Kompres JPG dan PNG atau Gabungkan Jadi PDF | berkasku.cv',
    description:
      'Kecilkan ukuran gambar JPG dan PNG atau gabungkan beberapa gambar menjadi PDF. Pilih tingkat kompresi atau tentukan batas ukuran dalam KB.',
  },
  '/pas-foto': {
    title: 'Buat Pas Foto 2×3, 3×4, dan 4×6 cm | berkasku.cv',
    description:
      'Potong pas foto dan ganti latar menjadi merah, biru, atau putih di perangkatmu. Unduh JPG siap cetak hingga 600 DPI dengan batas ukuran opsional.',
  },
  '/watermark': {
    title: 'Watermark KTP dan Dokumen | berkasku.cv',
    description:
      'Tambahkan watermark pada KTP atau dokumen JPG dan PNG. Atur teks, warna, sudut, dan transparansi, lalu tutupi data sensitif dengan blok solid.',
  },
  '/scan': {
    title: 'Scan Dokumen dan KTP ke JPG atau PDF | berkasku.cv',
    description:
      'Luruskan perspektif foto dokumen, pilih warna atau hitam putih, lalu simpan JPG atau PDF dengan batas ukuran dalam KB. Diproses di perangkatmu.',
  },
  '/atur-pdf': {
    title: 'Gabung, Pilih, dan Putar Halaman PDF | berkasku.cv',
    description:
      'Ambil rentang halaman, ubah urutan, putar, dan gabungkan beberapa PDF di browser. Teks dan gambar disalin langsung tanpa mengunggah dokumen.',
  },
  '/cetak': {
    title: 'Cetak Pas Foto 2×3, 3×4, dan 4×6 di Satu Lembar | berkasku.cv',
    description:
      'Susun beberapa ukuran pas foto di kertas 3R, 4R, atau A4. Atur jumlah salinan dan garis potong, lalu unduh PDF siap cetak.',
  },
}
