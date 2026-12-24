import fileUi from '../extensions/nocobase-file-component-ui/locales/id-ID.js';
import type { AppResource } from './en-US.js';
import { crmIdID } from './crm/id-ID.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsIdID from './settings/id-ID.js';
import databaseExplorer from './database-explorer/id-ID.js';

// The pages in id-ID: the template's copy (./system/) and the CRM's own
// (./crm/id-ID.ts), with the same keys as ./en-US.ts. The template ships no
// id-ID, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const idID: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    'Kata sandi Anda telah diatur ulang. Masuk dengan kata sandi baru Anda.',
  'auth.requestNewResetLink': 'Minta tautan atur ulang baru',
  'network.offline': 'Anda sedang offline. Periksa koneksi jaringan Anda.',
  'network.unstable':
    'Koneksi jaringan tidak stabil, sehingga halaman belum dapat diperbarui otomatis. Menyambungkan kembali…',
  'network.retry': 'Coba lagi sekarang',
  'network.showMore': 'Tampilkan pemberitahuan lengkap',
  'network.showLess': 'Tampilkan lebih sedikit',
  'navigation.contentFailed': 'Tidak dapat memuat navigasi ini.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: 'Menunggu dimulai',
    running: 'Sedang berjalan',
    completed: 'Selesai',
    failed: 'Gagal',
    canceled: 'Dibatalkan',
    count: '{{processed}} dari {{total}}',
    processed: '{{processed}} diproses',
    background: 'Tetap berjalan meskipun Anda meninggalkan halaman ini.',
  },
  pendingFeedback: {
    working: 'Memproses…',
    longWait:
      'Ini memakan waktu lebih lama dari biasanya. Anda dapat terus menunggu.',
  },
  listFeedback: {
    loading: 'Memuat',
    empty: 'Belum ada data',
    noResults: 'Tidak ada hasil',
    forbidden: 'Akses ditolak',
    unauthenticated: 'Sesi telah berakhir',
    failed: 'Tidak dapat memuat daftar',
    refreshFailed: 'Gagal memuat ulang; menampilkan data sebelumnya',
    retry: 'Coba lagi',
    retrying: 'Mencoba lagi…',
    clear: 'Hapus filter',
    signIn: 'Masuk',
  },
  formFeedback: {
    required: 'Isi kolom ini.',
    invalidValue: 'Periksa nilai ini.',
    field: 'Nilai ini ditolak. Periksa lalu coba lagi.',
    invalid: 'Periksa kolom yang ditandai lalu coba lagi.',
    failed: 'Tidak dapat menyimpan. Masukan Anda tetap tersimpan. Coba lagi.',
    network:
      'Tidak dapat terhubung. Periksa koneksi Anda lalu coba lagi. Masukan Anda tetap tersimpan.',
    denied:
      'Akses Anda saat ini tidak memungkinkan pengiriman formulir ini. Masukan Anda tetap tersimpan.',
  },
  'deviceApproval.title': 'Otorisasi perangkat',
  'deviceApproval.description':
    'Baris perintah atau perangkat lain meminta untuk masuk sebagai Anda. Setujui hanya jika Anda sendiri yang memulai proses masuk ini.',
  'deviceApproval.enterCode': 'Masukkan kode yang ditampilkan perangkat Anda.',
  'deviceApproval.codeLabel': 'Kode',
  'deviceApproval.continue': 'Lanjutkan',
  'deviceApproval.checking': 'Memeriksa kode…',
  'deviceApproval.confirm':
    'Pastikan kode ini sama dengan yang ditampilkan perangkat Anda.',
  'deviceApproval.client': 'Diminta oleh {{client}}',
  'deviceApproval.approve': 'Setujui',
  'deviceApproval.approving': 'Menyetujui…',
  'deviceApproval.deny': 'Tolak',
  'deviceApproval.denying': 'Menolak…',
  'deviceApproval.approved':
    'Perangkat disetujui. Kembali ke terminal Anda untuk melanjutkan; Anda dapat menutup halaman ini.',
  'deviceApproval.denied':
    'Permintaan ditolak. Perangkat tidak masuk; Anda dapat menutup halaman ini.',
  'deviceApproval.expired':
    'Kode ini sudah kedaluwarsa. Mulai lagi proses masuk di perangkat Anda.',
  'deviceApproval.invalid':
    'Kode ini tidak valid. Cocokkan dengan perangkat Anda dan coba lagi.',
  'deviceApproval.notYours': 'Kode ini sedang disetujui oleh akun lain.',
  'deviceApproval.error': 'Terjadi kesalahan. Coba lagi.',
  'deviceApproval.retry': 'Coba lagi',
  'deviceApproval.otherCode': 'Masukkan kode lain',
  'auth.welcome': 'Selamat datang kembali',
  'auth.loginDescription':
    'Masuk dengan nama pengguna atau email dan kata sandi Anda.',
  'auth.registerTitle': 'Buat akun',
  'auth.registerDescription': 'Buat akun untuk memulai.',
  'auth.registrationAccepted': 'Permintaan pendaftaran dikirim',
  'auth.registrationGuidance':
    'Coba masuk dengan nama pengguna dan kata sandi yang Anda kirim. Jika email ini sudah memiliki akun, data baru tidak akan berlaku. Masuk dengan akun asli Anda atau pulihkan kata sandi. Ikuti petunjuk verifikasi dari aplikasi sebelum masuk.',
  'auth.forgotTitle': 'Lupa kata sandi',
  'auth.forgotDescription':
    'Masukkan email Anda dan kami akan mengirim tautan atur ulang jika akunnya ada.',
  'auth.passwordResetUnavailable':
    'Atur ulang kata sandi mandiri tidak diaktifkan. Hubungi administrator untuk mengatur ulang kata sandi Anda.',
  'auth.capabilityLoadFailed':
    'Tidak dapat memeriksa ketersediaan atur ulang kata sandi.',
  'auth.retry': 'Coba lagi',
  'auth.loading': 'Memuat',
  'auth.resetDescription': 'Pilih kata sandi baru untuk akun Anda.',
  'auth.resetTitle': 'Atur ulang kata sandi',
  'auth.identifier': 'Nama pengguna atau email',
  'auth.password': 'Kata sandi',
  'auth.signIn': 'Masuk',
  'auth.signingIn': 'Sedang masuk…',
  'auth.hidePassword': 'Sembunyikan kata sandi',
  'auth.showPassword': 'Tampilkan kata sandi',
  'auth.forgotLink': 'Lupa kata sandi?',
  'auth.noAccount': 'Belum punya akun?',
  'auth.signUp': 'Daftar',
  'auth.createAccount': 'Buat akun',
  'auth.creatingAccount': 'Membuat akun…',
  'auth.name': 'Nama',
  'auth.username': 'Nama pengguna',
  'auth.email': 'Email',
  'auth.confirmPassword': 'Konfirmasi kata sandi',
  'auth.existingAccount': 'Sudah punya akun?',
  'auth.passwordMismatch': 'Kata sandi tidak cocok.',
  'auth.resetting': 'Mengatur ulang…',
  'auth.newPassword': 'Kata sandi baru',
  'auth.confirmNewPassword': 'Konfirmasi kata sandi baru',
  'auth.invalidResetLink':
    'Tautan atur ulang kata sandi ini tidak valid atau sudah kedaluwarsa.',
  'auth.backToSignIn': 'Kembali ke halaman masuk',
  'auth.sendResetLink': 'Kirim tautan atur ulang',
  'auth.sending': 'Mengirim…',
  'auth.resetSent': 'Jika akunnya ada, tautan atur ulang telah dikirim.',
  'auth.rememberPassword': 'Ingat kata sandi Anda?',
  'auth.methods': 'Metode masuk',
  'auth.or': 'Atau lanjutkan dengan',
  'auth.continueWith': 'Lanjutkan dengan {provider}',
  'auth.about': 'Tentang aplikasi ini',
  'auth.platform': 'Platform aplikasi berbasis AI',
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    'Beri AI kerangka frontend yang fleksibel untuk membentuk setiap pengalaman, sementara NocoBase mengamankan data, izin, dan tata kelola di bawahnya.',
  'auth.frontend': 'Frontend berbasis AI',
  'auth.frontendDescription':
    'Susun antarmuka dengan bebas di atas kerangka yang fleksibel.',
  'auth.foundation': 'Fondasi NocoBase',
  'auth.foundationDescription':
    'Data, kontrol akses, dan tata kelola yang andal.',
  'auth.extensible': 'Dapat diperluas',
  'auth.extensibleDescription':
    'Sesuaikan lewat konfigurasi, titik ekstensi, plugin, atau dengan mengambil alih sebagian kode sumber.',
  'auth.marketingFooter': 'Bebas di atas. Yakin di bawah.',
  'status.loading': 'Memuat',
  'status.loadingPage': 'Memuat halaman',
  'status.denied': 'Akses ditolak',
  'status.pageFailed': 'Tidak dapat memuat halaman',
  'status.retry': 'Coba lagi',
  'status.refreshing': 'Memperbarui',
  'status.reloadPage': 'Muat ulang halaman',
  'status.retryFailedDescription':
    'Masih belum dapat dimuat. Memuat ulang seluruh halaman mungkin membantu; perubahan yang belum disimpan di halaman ini bisa hilang.',
  'navigation.brandHome': 'Beranda NocoCRM',
  'routeOverlay.close': 'Tutup',
  'routeOverlay.discardTitle': 'Buang perubahan?',
  'routeOverlay.discardDescription':
    'Perubahan Anda belum disimpan dan akan hilang.',
  'routeOverlay.keepEditing': 'Lanjutkan mengedit',
  'routeOverlay.discard': 'Buang',
  'status.deniedDescription':
    'Anda tidak memiliki izin untuk mengakses {{label}}.',
  'status.deniedPage': 'Anda tidak memiliki izin untuk mengakses halaman ini.',
  'status.routeFailedDescription':
    'Rute {{label}} dari {{packageName}} tidak dapat dimuat.',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: 'Berdasarkan template {{name}} v{{version}}',
  },
  appearance: {
    saveFailed: 'Tidak dapat menyimpan preferensi Anda. Silakan coba lagi.',
    title: 'Tampilan',
    mode: 'Mode warna',
    preset: 'Tema',
    light: 'Terang',
    dark: 'Gelap',
    system: 'Sistem',
    themes: {
      default: 'Lega',
      compact: 'Ringkas',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: 'Tutup',
    done: 'Selesai',
    save: 'Simpan',
    cancel: 'Batal',
    confirm: 'Konfirmasi',
    language: 'Bahasa',
  },
  notices: {
    serverLocaleFallback:
      'Server tidak mendukung bahasa ini, jadi pesan server akan menggunakan bahasa Inggris.',
    languageChangeFailed:
      'Tidak dapat menyelesaikan penggantian bahasa. Silakan coba lagi.',
  },
  account: {
    signOutFailed: 'Tidak dapat keluar. Silakan coba lagi.',
    openMenu: 'Buka menu akun',
    fallback: 'Akun',
    signOut: 'Keluar',
    signingOut: 'Sedang keluar…',
  },
  listToolbar: {
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}} diterapkan)',
    removeFilter: 'Hapus filter {{name}}',
    clear: 'Hapus semua filter',
    keyword: 'Kata kunci',
    noMatches: 'Tidak ada yang cocok',
    searchPeople: 'Cari orang',
  },
  navigation: {
    home: 'Beranda',
    resources: 'Sumber daya',
    open: 'Buka navigasi',
    close: 'Tutup navigasi',
    expand: 'Bentangkan navigasi',
    collapse: 'Ciutkan navigasi',
    toggle: 'Bentangkan atau ciutkan navigasi',
    label: 'Navigasi aplikasi',
    description: 'Buka halaman aplikasi ini.',
    breadcrumb: 'Jejak navigasi',
    breadcrumbMore: 'Tampilkan tingkat di antaranya',
    back: 'Kembali',
    backTo: 'Kembali ke {{label}}',
    moreActions: 'Tindakan lainnya',
  },
  dataTable: {
    noResults: 'Tidak ada hasil.',
    sortAscending: 'Naik',
    sortDescending: 'Turun',
    sort: 'Urutkan',
    sortBy: 'Urutkan menurut',
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}})',
    selectPage: 'Pilih semua di halaman ini',
    hideColumn: 'Sembunyikan',
    view: 'Tampilan',
    toggleColumns: 'Tampilkan/sembunyikan kolom',
    selectedCount: '{{selected}} dari {{total}} baris dipilih.',
    rowsPerPage: 'Baris per halaman',
    pageOf: 'Halaman {{page}} dari {{pageCount}}',
    firstPage: 'Ke halaman pertama',
    previousPage: 'Ke halaman sebelumnya',
    nextPage: 'Ke halaman berikutnya',
    lastPage: 'Ke halaman terakhir',
  },
  datePicker: {
    placeholder: 'Pilih tanggal',
    rangePlaceholder: 'Pilih rentang tanggal',
    clear: 'Hapus',
  },
  flowDiagram: {
    controls: 'Kontrol diagram',
    fitView: 'Sesuaikan tampilan',
    fullscreen: 'Layar penuh',
    exitFullscreen: 'Keluar dari layar penuh',
    escapeHint: 'Tekan Esc untuk keluar',
    leavesTo: 'Menuju ke',
    arrivesFrom: 'Datang dari',
    otherRoutes: 'Jalur lain',
    minimap: 'Ikhtisar diagram',
    configure: 'Konfigurasi',
    overview: 'Ikhtisar diagram',
    actualSize: 'Ukuran asli',
    states: 'Status',
    transitions: 'Transisi',
    configurable: 'Parameter',
    current: 'Saat ini',
    visited: 'Sudah dilalui',
    initial: 'Awal',
    final: 'Akhir',
    state: 'Status',
    zoomOut: 'Perkecil',
    zoomIn: 'Perbesar',
    fit: 'Sesuaikan tampilan',
    empty: 'Tidak ada status untuk ditampilkan.',
    loading: 'Menyusun diagram…',
    failed: 'Tidak dapat menyusun diagram ini.',
    nodeHelp: 'Tekan Enter atau Spasi untuk memilih status.',
    edgeHelp: 'Tekan Enter atau Spasi untuk memilih transisi.',
  },
  loginActivity: {
    heading: 'Dari prospek pertama hingga kesepakatan yang ditandatangani.',
    description:
      'Tim penjualan AI Anda menindaklanjuti setiap prospek dan peluang, mempersiapkan setiap rapat dan setiap persetujuan, dan Anda yang memutuskan.',
    phases: {
      lead: 'Prospek',
      deal: 'Peluang',
      won: 'Ditutup',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'Tindak lanjut prospek AI',
      prepAgent: 'Persiapan tugas AI',
      dealAgent: 'Tindak lanjut peluang AI',
      approvalAgent: 'Peninjauan persetujuan AI',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'Penangkapan AI',
      followUp: 'Tindak lanjut AI',
      pipeline: 'Pipeline',
      prep: 'Persiapan tugas',
      mail: 'Email',
      approval: 'Persetujuan',
    },
    timeline: 'Linimasa',
    lead: {
      kind: 'Prospek',
      title: 'Emma Walsh / Northwind Logistics',
      need: 'Dispatch armada, 200 truk · dari email',
      grade: 'Kelas A',
    },
    deal: {
      kind: 'Peluang',
      title: 'Platform dispatch armada (Enterprise)',
      company: 'Northwind Logistics',
      amount: '$48,000',
      owner: 'Sophie Bennett',
      won: 'Menang',
    },
    leadStatuses: {
      new: 'Baru',
      working: 'Ditindaklanjuti',
      converted: 'Dikonversi',
    },
    stages: {
      qualification: 'Kualifikasi',
      proposal: 'Proposal',
      negotiation: 'Negosiasi',
      won: 'Menang',
    },
    steps: {
      captured: {
        who: 'AI',
        what: 'menyusun prospek dari sebuah email',
      },
      leadFollowUp: {
        who: 'Tindak lanjut AI',
        what: 'kelas A, telepon hari ini pukul 15.00',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'mengonversi prospek menjadi peluang',
      },
      prepared: {
        who: 'AI',
        what: 'menyiapkan demo besok dengan rute milik pelanggan',
      },
      replied: {
        who: 'Emma Walsh',
        what: 'bisakah kami membayar 60 hari setelah faktur?',
      },
      dealFollowUp: {
        who: 'Tindak lanjut AI',
        what: 'lanjut ke negosiasi; 60 hari perlu persetujuan',
      },
      reviewed: {
        who: 'Tinjauan AI',
        what: 'setujui dengan syarat',
      },
      approved: {
        who: 'Daniel Brooks',
        what: 'menyetujui ketentuan 60 hari',
      },
      won: {
        who: 'Sophie Bennett',
        what: 'kontrak yang ditandatangani sudah kembali',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsIdID,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: 'Konfigurasi bisnis' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription: 'Kelola akun, akses, dan sesi aktif.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: 'Apa yang bisa Pakar Penjualan lakukan untuk Anda?' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmIdID),
};

export default idID;
