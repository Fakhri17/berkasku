import type { tools } from './tools'

export const siteUrl = 'https://berkasku-cv.netlify.app'

export type PagePath = '/' | (typeof tools)[number]['path']

export const pages: Record<PagePath, { title: string; description: string }> = {
  '/': {
    title: 'berkasku.cv – Siapkan Berkas Lamaran Kerja dan CPNS',
    description:
      'Kompres dokumen, buat pas foto hingga 600 DPI, dan tambahkan watermark KTP untuk lamaran kerja atau CPNS. File diproses di perangkatmu tanpa diunggah ke server.',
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
}
