export type Language = "en" | "id";

export interface Translations {
  // Brand & Nav
  previewBadge: string;
  navSection: string;
  overview: string;
  allFiles: string;
  smartStreams: string;
  harbors: string;
  addBtn: string;
  totalOcean: string;
  usedOf: string;
  settingsNav: string;

  // Categories
  catVideo: string;
  catVideoDesc: string;
  catPhoto: string;
  catPhotoDesc: string;
  catDoc: string;
  catDocDesc: string;
  catApp: string;
  catAppDesc: string;
  catOther: string;
  catOtherDesc: string;

  // Topbar
  searchPlaceholder: string;
  syncAll: string;
  connectCloud: string;
  demoModeBanner: string;
  loadDemoBtn: string;
  clearDemoBtn: string;

  // Overview
  unifiedCapacity: string;
  usedFromTotal: string;
  combinedFreeSpace: string;
  acrossAccounts: string;
  connectedLabel: string;
  cloudHarborsSub: string;
  indexedLabel: string;
  totalFilesSub: string;
  occupancyLabel: string;
  healthyStatus: string;
  warningStatus: string;
  categorizeTitle: string;
  categorizeSubtitle: string;
  viewAllFiles: string;
  quotaPerAccountTitle: string;
  quotaPerAccountSubtitle: string;
  addAccountBtn: string;
  activeBadge: string;
  syncLabel: string;
  openBtn: string;
  largestFilesTitle: string;
  largestFilesSubtitle: string;
  moveBtn: string;

  // Explorer
  allFilesUnified: string;
  itemCount: string;
  explorerSubtitleCategory: string;
  explorerSubtitleFolder: string;
  newFolderBtn: string;
  newFolderPlaceholder: string;
  createFolderBtn: string;
  cancelBtn: string;
  sortNewest: string;
  sortLargest: string;
  sortNameAZ: string;
  allAccountsChip: string;
  noFilesTitle: string;
  noFilesSubtitle: string;
  colName: string;
  colCloudSource: string;
  colSize: string;
  colModified: string;
  colActions: string;
  folderLabel: string;
  inspectorTitle: string;
  fieldName: string;
  fieldCloudAccount: string;
  fieldPath: string;
  fieldSize: string;
  fieldCategory: string;
  fieldMimeType: string;
  moveCopyCrossCloud: string;
  renameBtn: string;
  deleteBtn: string;
  itemsSelected: string;
  moveCopyToAnotherCloud: string;

  // Transfer Modal & Tray
  transferTitle: string;
  itemsSelectedSize: string;
  modeMoveTitle: string;
  modeMoveDesc: string;
  modeCopyTitle: string;
  modeCopyDesc: string;
  selectTargetAccount: string;
  remainingLabel: string;
  targetFolderLabel: string;
  startMoveBtn: string;
  startCopyBtn: string;
  transferStreamTitle: string;
  activeCountLabel: string;
  doneLabel: string;
  clearCompletedBtn: string;
  destinationLabel: string;

  // Connect Modal
  connectModalTitle: string;
  connectModalSubtitle: string;
  accountLabelInput: string;
  accountLabelPlaceholder: string;
  accountEmailInput: string;
  oauthNotePrefix: string;
  oauthNoteSuffix: string;
  addAccountSubmit: string;
  oauthAuthorizeBtn: string;
  oauthConfiguredBadge: string;
  oauthNeedsKeysBadge: string;
  goToSettingsBtn: string;
  addSampleHarborBtn: string;
  oauthSuccessToast: string;
  oauthMissingToast: string;
  copyUriBtn: string;
  copiedText: string;
  setupStepsLabel: string;

  // Welcome / Vault Login & Empty Harbor
  welcomeTagline: string;
  welcomeSubtitle: string;
  vaultSetupTitle: string;
  vaultUnlockTitle: string;
  welcomeBackPrefix: string;
  ownerNameLabel: string;
  ownerNamePlaceholder: string;
  protectWithPasscode: string;
  passcodeLabel: string;
  passcodePlaceholder: string;
  enterSeaBtn: string;
  unlockVaultBtn: string;
  invalidPasscodeErr: string;
  passcodeMinErr: string;
  lockVaultBtn: string;
  emptyOceanTitle: string;
  emptyOceanDesc: string;
  emptyOceanDemoHint: string;
  vaultSecurityTitle: string;
  vaultSecurityDesc: string;
  vaultProtectedLabel: string;
  vaultOpenLabel: string;
  updatePasscodeBtn: string;
  disablePasscodeBtn: string;
  vaultUpdatedToast: string;
  editAccountLabelTooltip: string;
  disconnectAccountTooltip: string;
  disconnectConfirmMsg: string;
  confirmDisconnectBtn: string;

  // Upload & Drag-and-Drop
  uploadFileBtn: string;
  dropFilesHereTitle: string;
  dropFilesHereDesc: string;
  uploadingFilesBanner: string;
  chooseUploadTargetTitle: string;
  uploadSuccessToast: string;
  uploadFailedToast: string;

  // Download & Image Preview
  downloadBtn: string;
  previewImageBtn: string;
  imagePreviewLoading: string;
  imagePreviewUnavailable: string;

  // Updates & Version
  updatesTitle: string;
  updatesSubtitle: string;
  currentVersionLabel: string;
  githubRepoLabel: string;
  githubRepoPlaceholder: string;
  saveRepoBtn: string;
  checkUpdatesBtn: string;
  checkingUpdates: string;
  updateAvailableTitle: string;
  upToDateTitle: string;
  downloadUpdateBtn: string;
  repoUnconfiguredMsg: string;
  updateCheckFailed: string;
  updateBadgeText: string;

  // Settings
  langTitle: string;
  langSubtitle: string;
  langEnglish: string;
  langIndonesian: string;
  oauthWizardTitle: string;
  oauthWizardSubtitle: string;
  clientIdLabel: string;
  clientIdPlaceholder: string;
  clientSecretLabel: string;
  saveKeyBtn: string;
  savedKeyToast: string;
  privacyTitle: string;
  privacyDesc: string;
  desktopTitle: string;
  desktopDesc: string;
  redirectUriNotice: string;
  justNow: string;
}

export const DICTIONARY: Record<Language, Translations> = {
  en: {
    previewBadge: "Local Gateway",
    navSection: "Navigation",
    overview: "Ocean Overview",
    allFiles: "All Files",
    smartStreams: "Smart Streams",
    harbors: "Harbors",
    addBtn: "Add",
    totalOcean: "Total Ocean",
    usedOf: "used of",
    settingsNav: "Settings & OAuth Keys",

    catVideo: "Videos",
    catVideoDesc: "MP4, MKV, MOV & footage",
    catPhoto: "Photos",
    catPhotoDesc: "JPG, PNG, HEIC & designs",
    catDoc: "Documents",
    catDocDesc: "PDF, DOCX, XLSX & notes",
    catApp: "Applications",
    catAppDesc: "DMG, EXE, APK & installers",
    catOther: "Archives & Others",
    catOtherDesc: "ZIP, RAR, backups & more",

    searchPlaceholder: "Search files across Google Drive, OneDrive, Dropbox...",
    syncAll: "Sync All",
    connectCloud: "Connect Cloud",
    demoModeBanner: "SQLite local database is active. Manage real files or reset sample harbors anytime.",
    loadDemoBtn: "Seed Sample Data",
    clearDemoBtn: "Clear Sample Data",

    unifiedCapacity: "Unified Ocean Capacity",
    usedFromTotal: "used of total",
    combinedFreeSpace: "Combined free space:",
    acrossAccounts: "across",
    connectedLabel: "Connected",
    cloudHarborsSub: "Cloud Harbors",
    indexedLabel: "Indexed",
    totalFilesSub: "Total Files",
    occupancyLabel: "Occupancy",
    healthyStatus: "Healthy",
    warningStatus: "Getting Full",
    categorizeTitle: "Browse by Category",
    categorizeSubtitle: "Click any stream to view matching files across all connected accounts",
    viewAllFiles: "View All Files",
    quotaPerAccountTitle: "Quota Per Account (Harbors)",
    quotaPerAccountSubtitle: "Track storage usage for each Google Drive, OneDrive, and Dropbox account",
    addAccountBtn: "Add Account",
    activeBadge: "Active",
    syncLabel: "Sync",
    openBtn: "Open",
    largestFilesTitle: "Largest Files Across Clouds",
    largestFilesSubtitle: "Quickly move heavy files from nearly-full accounts to spacious ones",
    moveBtn: "Move",

    allFilesUnified: "All Files (Unified)",
    itemCount: "items",
    explorerSubtitleCategory: "Unified view across Google Drive, OneDrive, and Dropbox",
    explorerSubtitleFolder: "Click a folder to open, or select files to move/copy across accounts",
    newFolderBtn: "New Folder",
    newFolderPlaceholder: "New folder name...",
    createFolderBtn: "Create Folder",
    cancelBtn: "Cancel",
    sortNewest: "Sort: Newest",
    sortLargest: "Sort: Largest",
    sortNameAZ: "Sort: Name A-Z",
    allAccountsChip: "All Accounts",
    noFilesTitle: "No files found",
    noFilesSubtitle: "Try adjusting the account filter or search query above.",
    colName: "Name",
    colCloudSource: "Cloud Source",
    colSize: "Size",
    colModified: "Modified",
    colActions: "Actions",
    folderLabel: "Folder",
    inspectorTitle: "Inspector",
    fieldName: "Name",
    fieldCloudAccount: "Cloud Account",
    fieldPath: "Path",
    fieldSize: "Size",
    fieldCategory: "Category",
    fieldMimeType: "MIME Type",
    moveCopyCrossCloud: "Move / Copy Cross-Cloud",
    renameBtn: "Rename",
    deleteBtn: "Delete",
    itemsSelected: "items selected",
    moveCopyToAnotherCloud: "Move / Copy to Cloud",

    transferTitle: "Cross-Cloud Transfer",
    itemsSelectedSize: "items selected",
    modeMoveTitle: "Move",
    modeMoveDesc: "Copy + verify + delete source",
    modeCopyTitle: "Copy",
    modeCopyDesc: "Keep duplicate at destination",
    selectTargetAccount: "Select Destination Cloud Account",
    remainingLabel: "Free",
    targetFolderLabel: "Destination Folder",
    startMoveBtn: "Start Move",
    startCopyBtn: "Start Copy",
    transferStreamTitle: "Transfer Stream",
    activeCountLabel: "active",
    doneLabel: "Done",
    clearCompletedBtn: "Clear",
    destinationLabel: "Target:",

    connectModalTitle: "Connect New Cloud Harbor",
    connectModalSubtitle: "Add a Google Drive, OneDrive, or Dropbox account to SEA",
    accountLabelInput: "Account Label",
    accountLabelPlaceholder: "e.g. GDrive Archive",
    accountEmailInput: "Account Email",
    oauthNotePrefix: "Click Authorize below to sign in via official",
    oauthNoteSuffix: "OAuth 2.0 + PKCE. Tokens are encrypted locally in SQLite.",
    addAccountSubmit: "Connect Harbor",
    oauthAuthorizeBtn: "Authorize with",
    oauthConfiguredBadge: "Keys Ready",
    oauthNeedsKeysBadge: "Setup Keys",
    goToSettingsBtn: "Open OAuth Settings",
    addSampleHarborBtn: "Add Sample Harbor (Offline)",
    oauthSuccessToast: "Connected and synced live account:",
    oauthMissingToast: "OAuth Client ID & Secret not configured yet for",
    copyUriBtn: "Copy Redirect URI",
    copiedText: "Copied!",
    setupStepsLabel: "Redirect URI to register:",

    welcomeTagline: "Unify your clouds in one private harbor.",
    welcomeSubtitle: "Track storage quotas across Google Drive, OneDrive, and Dropbox, sort files by stream, and transfer seamlessly from your own machine.",
    vaultSetupTitle: "Set up your local SEA vault",
    vaultUnlockTitle: "Unlock your local vault",
    welcomeBackPrefix: "Welcome back,",
    ownerNameLabel: "Your Name (optional)",
    ownerNamePlaceholder: "e.g. Fajar",
    protectWithPasscode: "Protect SEA with a local passcode",
    passcodeLabel: "Passcode (min 4 characters)",
    passcodePlaceholder: "Enter passcode...",
    enterSeaBtn: "Enter SEA Gateway",
    unlockVaultBtn: "Unlock SEA",
    invalidPasscodeErr: "Incorrect passcode. Please try again.",
    passcodeMinErr: "Passcode must be at least 4 characters.",
    lockVaultBtn: "Lock / Sign Out",
    emptyOceanTitle: "Your ocean is clean — connect your first cloud harbor",
    emptyOceanDesc: "No files or accounts are connected yet. Set up your OAuth keys for Google Drive, OneDrive, or Dropbox to start indexing your real files.",
    emptyOceanDemoHint: "Or want to explore the dashboard first?",
    vaultSecurityTitle: "Local Vault Access Lock",
    vaultSecurityDesc: "Require a local passcode before opening the SEA dashboard.",
    vaultProtectedLabel: "Protected with Passcode",
    vaultOpenLabel: "Direct Access (No Passcode)",
    updatePasscodeBtn: "Set / Update Passcode",
    disablePasscodeBtn: "Disable Passcode",
    vaultUpdatedToast: "Local vault security updated.",
    editAccountLabelTooltip: "Rename account label",
    disconnectAccountTooltip: "Disconnect account",
    disconnectConfirmMsg: "Disconnect this harbor from SEA? (Your cloud files stay safe; only local index & tokens are removed.)",
    confirmDisconnectBtn: "Disconnect",

    uploadFileBtn: "Upload File",
    dropFilesHereTitle: "Drop files to upload",
    dropFilesHereDesc: "Release to upload directly to your cloud storage",
    uploadingFilesBanner: "Uploading files to cloud...",
    chooseUploadTargetTitle: "Select target cloud account for upload",
    uploadSuccessToast: "Uploaded successfully:",
    uploadFailedToast: "Upload failed:",

    downloadBtn: "Download",
    previewImageBtn: "Preview",
    imagePreviewLoading: "Loading image preview...",
    imagePreviewUnavailable: "Preview unavailable for this file.",

    updatesTitle: "App Updates (GitHub Releases)",
    updatesSubtitle: "Check your GitHub repository for newer SEA releases (.dmg / .exe).",
    currentVersionLabel: "Installed Version",
    githubRepoLabel: "GitHub Repository (owner/repo)",
    githubRepoPlaceholder: "e.g. fajarumarsandi/sea",
    saveRepoBtn: "Save Repo",
    checkUpdatesBtn: "Check for Updates",
    checkingUpdates: "Checking...",
    updateAvailableTitle: "New update available:",
    upToDateTitle: "You are on the latest version",
    downloadUpdateBtn: "Download Update",
    repoUnconfiguredMsg: "Enter your GitHub repository (owner/repo) to enable release notifications.",
    updateCheckFailed: "Could not check GitHub releases:",
    updateBadgeText: "Update",

    langTitle: "Language / Bahasa",
    langSubtitle: "Choose interface language. App name SEA and subtitle Cloud Ocean Gateway stay in English.",
    langEnglish: "English",
    langIndonesian: "Bahasa Indonesia",
    oauthWizardTitle: "OAuth Setup Wizard (Encrypted Local Vault)",
    oauthWizardSubtitle: "Enter Client ID & Client Secret per provider here without editing .env files manually. Secrets are encrypted with AES-256-GCM in local SQLite.",
    clientIdLabel: "Client ID",
    clientIdPlaceholder: "Enter Client ID...",
    clientSecretLabel: "Client Secret",
    saveKeyBtn: "Save Key",
    savedKeyToast: "Encrypted credentials saved to local SQLite vault.",
    privacyTitle: "Local Privacy & Token Vault",
    privacyDesc: "All file metadata, connected accounts, and OAuth secrets are stored locally on your machine (data/sea.db) encrypted with AES-256-GCM.",
    desktopTitle: "Ready for .dmg & .exe Packaging",
    desktopDesc: "SEA's local web core is cleanly decoupled so it can be packaged with Electron Builder into macOS (.dmg) and Windows (.exe) installers.",
    redirectUriNotice: "Default local OAuth redirect URI:",
    justNow: "Just now",
  },
  id: {
    previewBadge: "Gateway Lokal",
    navSection: "Navigasi",
    overview: "Ringkasan Ocean",
    allFiles: "Semua File",
    smartStreams: "Kategori Pintar",
    harbors: "Akun Cloud",
    addBtn: "Tambah",
    totalOcean: "Total Ocean",
    usedOf: "terpakai dari",
    settingsNav: "Pengaturan & OAuth Keys",

    catVideo: "Video",
    catVideoDesc: "MP4, MKV, MOV & rekaman",
    catPhoto: "Foto",
    catPhotoDesc: "JPG, PNG, HEIC & desain",
    catDoc: "Dokumen",
    catDocDesc: "PDF, DOCX, XLSX & catatan",
    catApp: "Aplikasi",
    catAppDesc: "DMG, EXE, APK & installer",
    catOther: "Arsip & Lainnya",
    catOtherDesc: "ZIP, RAR, backup & lainnya",

    searchPlaceholder: "Cari file di seluruh Google Drive, OneDrive, Dropbox...",
    syncAll: "Sinkron Semua",
    connectCloud: "Tambah Cloud",
    demoModeBanner: "Database SQLite lokal aktif. Kelola file atau reset data contoh kapan saja.",
    loadDemoBtn: "Isi Data Contoh",
    clearDemoBtn: "Kosongkan Data Contoh",

    unifiedCapacity: "Kapasitas Ocean Gabungan",
    usedFromTotal: "terpakai dari total",
    combinedFreeSpace: "Sisa ruang kosong gabungan:",
    acrossAccounts: "di",
    connectedLabel: "Terhubung",
    cloudHarborsSub: "Akun Cloud",
    indexedLabel: "Terindeks",
    totalFilesSub: "Total File",
    occupancyLabel: "Okupansi",
    healthyStatus: "Sehat",
    warningStatus: "Hampir Penuh",
    categorizeTitle: "Pilah Berdasarkan Kategori",
    categorizeSubtitle: "Klik kategori mana saja untuk melihat seluruh file sejenis dari semua akun sekaligus",
    viewAllFiles: "Lihat Semua File",
    quotaPerAccountTitle: "Kuota Per Akun",
    quotaPerAccountSubtitle: "Pantau pemakaian tiap akun Google Drive, OneDrive, dan Dropbox",
    addAccountBtn: "Tambah Akun",
    activeBadge: "Aktif",
    syncLabel: "Sinkron",
    openBtn: "Buka",
    largestFilesTitle: "File Terbesar Lintas Cloud",
    largestFilesSubtitle: "Cepat pindahkan file besar dari akun yang hampir penuh ke akun yang masih lega",
    moveBtn: "Pindahkan",

    allFilesUnified: "Semua File (Terpadu)",
    itemCount: "item",
    explorerSubtitleCategory: "Tampilan terpadu lintas Google Drive, OneDrive, dan Dropbox",
    explorerSubtitleFolder: "Klik folder untuk membuka, atau centang file untuk pindah/salin lintas akun",
    newFolderBtn: "Folder Baru",
    newFolderPlaceholder: "Nama folder baru...",
    createFolderBtn: "Buat Folder",
    cancelBtn: "Batal",
    sortNewest: "Urutkan: Terbaru",
    sortLargest: "Urutkan: Terbesar",
    sortNameAZ: "Urutkan: Nama A-Z",
    allAccountsChip: "Semua Akun",
    noFilesTitle: "Tidak ada file ditemukan",
    noFilesSubtitle: "Coba ubah filter akun atau kata kunci pencarian di atas.",
    colName: "Nama File / Folder",
    colCloudSource: "Sumber Cloud",
    colSize: "Ukuran",
    colModified: "Diubah",
    colActions: "Aksi",
    folderLabel: "Folder",
    inspectorTitle: "Detail File",
    fieldName: "Nama",
    fieldCloudAccount: "Akun Cloud",
    fieldPath: "Lokasi Path",
    fieldSize: "Ukuran",
    fieldCategory: "Kategori",
    fieldMimeType: "Tipe MIME",
    moveCopyCrossCloud: "Pindah / Salin Lintas Cloud",
    renameBtn: "Ubah Nama",
    deleteBtn: "Hapus",
    itemsSelected: "item dipilih",
    moveCopyToAnotherCloud: "Pindah / Salin ke Cloud Lain",

    transferTitle: "Transfer Lintas Cloud",
    itemsSelectedSize: "item terpilih",
    modeMoveTitle: "Pindahkan (Move)",
    modeMoveDesc: "Salin + verifikasi + hapus asal",
    modeCopyTitle: "Salin (Copy)",
    modeCopyDesc: "Simpan duplikat di tujuan",
    selectTargetAccount: "Pilih Akun Cloud Tujuan",
    remainingLabel: "Sisa",
    targetFolderLabel: "Folder Tujuan",
    startMoveBtn: "Mulai Pindahkan",
    startCopyBtn: "Mulai Salin",
    transferStreamTitle: "Antrean Transfer",
    activeCountLabel: "aktif",
    doneLabel: "Selesai",
    clearCompletedBtn: "Bersihkan",
    destinationLabel: "Tujuan:",

    connectModalTitle: "Hubungkan Akun Cloud Baru",
    connectModalSubtitle: "Tambahkan akun Google Drive, OneDrive, atau Dropbox ke SEA",
    accountLabelInput: "Label Akun",
    accountLabelPlaceholder: "Contoh: GDrive Arsip",
    accountEmailInput: "Email Akun",
    oauthNotePrefix: "Klik Otorisasi di bawah untuk login resmi melalui",
    oauthNoteSuffix: "OAuth 2.0 + PKCE. Token dienkripsi secara lokal di SQLite.",
    addAccountSubmit: "Hubungkan Akun",
    oauthAuthorizeBtn: "Otorisasi dengan",
    oauthConfiguredBadge: "Key Siap",
    oauthNeedsKeysBadge: "Atur Key",
    goToSettingsBtn: "Buka Pengaturan OAuth",
    addSampleHarborBtn: "Tambah Akun Contoh (Offline)",
    oauthSuccessToast: "Berhasil terhubung & tersinkronisasi:",
    oauthMissingToast: "Client ID & Client Secret OAuth belum diatur untuk",
    copyUriBtn: "Salin Redirect URI",
    copiedText: "Tersalin!",
    setupStepsLabel: "Redirect URI yang didaftarkan:",

    welcomeTagline: "Satukan seluruh cloud Anda dalam satu pelabuhan pribadi.",
    welcomeSubtitle: "Pantau kuota Google Drive, OneDrive, dan Dropbox, pilah file otomatis berdasarkan kategori, dan pindahkan file lintas akun langsung dari perangkat Anda.",
    vaultSetupTitle: "Siapkan vault lokal SEA Anda",
    vaultUnlockTitle: "Buka kunci vault lokal Anda",
    welcomeBackPrefix: "Selamat datang kembali,",
    ownerNameLabel: "Nama Anda (opsional)",
    ownerNamePlaceholder: "Contoh: Fajar",
    protectWithPasscode: "Kunci SEA dengan passcode lokal",
    passcodeLabel: "Passcode (minimal 4 karakter)",
    passcodePlaceholder: "Masukkan passcode...",
    enterSeaBtn: "Masuk ke SEA Gateway",
    unlockVaultBtn: "Buka Kunci SEA",
    invalidPasscodeErr: "Passcode salah. Silakan coba lagi.",
    passcodeMinErr: "Passcode minimal 4 karakter.",
    lockVaultBtn: "Kunci / Keluar",
    emptyOceanTitle: "Ocean Anda masih bersih — hubungkan akun cloud pertama",
    emptyOceanDesc: "Belum ada akun atau file yang terhubung. Atur OAuth key Google Drive, OneDrive, atau Dropbox untuk mulai mengelola file asli Anda.",
    emptyOceanDemoHint: "Atau ingin mencoba tampilan dashboard lebih dulu?",
    vaultSecurityTitle: "Kunci Akses Vault Lokal",
    vaultSecurityDesc: "Minta passcode lokal sebelum membuka dashboard SEA.",
    vaultProtectedLabel: "Dilindungi Passcode",
    vaultOpenLabel: "Akses Langsung (Tanpa Passcode)",
    updatePasscodeBtn: "Atur / Ubah Passcode",
    disablePasscodeBtn: "Matikan Passcode",
    vaultUpdatedToast: "Keamanan vault lokal diperbarui.",
    editAccountLabelTooltip: "Ubah nama label akun",
    disconnectAccountTooltip: "Putuskan koneksi akun",
    disconnectConfirmMsg: "Hapus akun ini dari SEA? (File asli di cloud tetap aman, hanya index & token lokal yang dihapus.)",
    confirmDisconnectBtn: "Putuskan",

    uploadFileBtn: "Upload File",
    dropFilesHereTitle: "Lepas file untuk upload",
    dropFilesHereDesc: "File akan langsung di-upload ke akun cloud Anda",
    uploadingFilesBanner: "Sedang meng-upload file ke cloud...",
    chooseUploadTargetTitle: "Pilih akun cloud tujuan upload",
    uploadSuccessToast: "Berhasil di-upload:",
    uploadFailedToast: "Gagal upload:",

    downloadBtn: "Unduh",
    previewImageBtn: "Pratinjau",
    imagePreviewLoading: "Memuat pratinjau gambar...",
    imagePreviewUnavailable: "Pratinjau tidak tersedia untuk file ini.",

    updatesTitle: "Pembaruan Aplikasi (GitHub Releases)",
    updatesSubtitle: "Periksa repositori GitHub untuk versi rilis SEA terbaru (.dmg / .exe).",
    currentVersionLabel: "Versi Terpasang",
    githubRepoLabel: "Repositori GitHub (owner/repo)",
    githubRepoPlaceholder: "Contoh: fajarumarsandi/sea",
    saveRepoBtn: "Simpan Repo",
    checkUpdatesBtn: "Cek Pembaruan",
    checkingUpdates: "Memeriksa...",
    updateAvailableTitle: "Pembaruan baru tersedia:",
    upToDateTitle: "Anda memakai versi terbaru",
    downloadUpdateBtn: "Unduh Pembaruan",
    repoUnconfiguredMsg: "Masukkan nama repo GitHub (owner/repo) untuk mengaktifkan notifikasi update.",
    updateCheckFailed: "Gagal memeriksa rilis GitHub:",
    updateBadgeText: "Update",

    langTitle: "Bahasa / Language",
    langSubtitle: "Pilih bahasa antarmuka. Nama aplikasi SEA dan subjudul Cloud Ocean Gateway tetap berbahasa Inggris.",
    langEnglish: "English",
    langIndonesian: "Bahasa Indonesia",
    oauthWizardTitle: "Wizard Pengaturan OAuth (Vault Lokal Terenkripsi)",
    oauthWizardSubtitle: "Masukkan Client ID & Client Secret tiap provider di sini tanpa edit file .env manual. Rahasia dienkripsi AES-256-GCM di SQLite lokal.",
    clientIdLabel: "Client ID",
    clientIdPlaceholder: "Masukkan Client ID...",
    clientSecretLabel: "Client Secret",
    saveKeyBtn: "Simpan Key",
    savedKeyToast: "Kredensial terenkripsi tersimpan di vault SQLite lokal.",
    privacyTitle: "Privasi & Token Vault Lokal",
    privacyDesc: "Seluruh metadata file, daftar akun, dan kredensial OAuth disimpan lokal di perangkat Anda (data/sea.db) dengan enkripsi AES-256-GCM.",
    desktopTitle: "Siap Dibungkus .dmg & .exe",
    desktopDesc: "Inti web lokal SEA terpisah rapi sehingga siap dikemas dengan Electron Builder menjadi installer macOS (.dmg) dan Windows (.exe).",
    redirectUriNotice: "Redirect URI OAuth lokal bawaan:",
    justNow: "Baru saja",
  },
};
