import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: 'Bersihkan tanda terima pengiriman',
      description:
        'Menghapus tanda terima kedaluwarsa yang digunakan untuk mencegah pengiriman ganda.',
    },
    leadSignals: {
      title: 'Pemeriksaan prospek harian',
      description:
        'AI menindaklanjuti prospek yang belum dihubungi, macet, atau sudah waktunya ditinjau pembinaannya. Penanggung jawab memutuskan sarannya.',
    },
    leadPoolRecall: {
      title: 'Penarikan harian ke kolam prospek',
      description:
        'Mengembalikan prospek yang macet ke kolam prospek dan memberi tahu penanggung jawabnya sehari sebelumnya. Hanya berjalan jika diaktifkan di pengaturan bisnis.',
    },
    dealSignals: {
      title: 'Pemeriksaan peluang harian',
      description:
        'AI menindaklanjuti peluang yang macet, mendekati atau melewati perkiraan tanggal penutupan, atau sudah waktunya dilanjutkan. Penanggung jawab memutuskan sarannya.',
    },
    fileSweep: {
      title: 'Pembersihan lampiran harian',
      description:
        'Menghapus lampiran yang tidak digunakan catatan atau komentar mana pun selama 7 hari.',
    },
    searchAnswerSweep: {
      title: 'Pembersihan jawaban pencarian harian',
      description:
        'Menghapus jawaban AI dari pencarian global yang tidak dilanjutkan.',
    },
    taskPreparation: {
      title: 'Persiapan tugas harian',
      description:
        'AI menyiapkan tugas hari ini yang memiliki jam dan terkait dengan prospek, peluang, atau perusahaan. Hanya penanggung jawab dan peserta yang melihat hasilnya.',
    },
    companySignals: {
      title: 'Pemeriksaan sinyal perusahaan harian',
      description:
        'AI mencari berita di web tentang perusahaan yang memiliki peluang terbuka atau dipantau, paling banyak sekali seminggu untuk setiap perusahaan. Memerlukan model yang dapat mencari di web.',
    },
  },
};

export default locale;
