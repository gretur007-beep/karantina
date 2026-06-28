/**
 * ============================================================
 * KARANTINA BARANG - PWA JavaScript Application
 * Version: 1.0.0
 * ============================================================
 */

// ==================== CONFIGURATION ====================

const CONFIG = {
  // Google Apps Script Web App URL
  // GANTI DENGAN URL DEPLOYMENT KAMU
  GAS_URL: 'https://script.google.com/macros/s/AKfycbyC9pCo9tk11k0ub9cAweCRQDmBZu7PecC5J9yfp5zyhL86sjzlz1FB7X3DJ329S2BJSw/exec',
  
  // App name
  APP_NAME: 'Karantina Barang',
  
  // Storage keys
  STORAGE: {
    USER: 'kb_user',
    THEME: 'kb_theme',
    WA_NUMBER: 'kb_wa_number'
  },
  
  // Status mapping
  STATUS_CLASS: {
    'Pending': 'pending',
    'In Progress': 'in-progress',
    'Approved': 'approved',
    'Rejected': 'rejected'
  },
  
  // Keputusan options
  KEPUTUSAN_LIST: [
    'Diproses Sortir',
    'Dimusnahkan',
    'Ditambahkan',
    'Diproses Ulang (Rework)',
    'Opsi Lainnya'
  ]
};

// ==================== STATE ====================

const state = {
  user: null,           // { email, nama, jabatan }
  isLoggedIn: false,
  currentPage: 'dashboard',
  currentDetail: null,  // Current karantina detail
  products: [],         // Product history for autocomplete
  filter: 'all',
  isLoading: false
};

// ==================== DOM ELEMENTS ====================

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ==================== API HELPER ====================

async function api(action, data = null, method = 'GET') {
  if (state.isLoading) return { success: false, message: 'Sedang memuat...' };
  
  state.isLoading = true;
  
  try {
    let url = CONFIG.GAS_URL + '?action=' + action;
    const options = {
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    
    if (data && method === 'POST') {
      options.body = JSON.stringify(data);
    }
    
    const response = await fetch(url, options);
    const result = await response.json();
    
    if (!result.success && result.message) {
      showToast(result.message, 'error');
    }
    
    return result;
    
  } catch (error) {
    console.error('API Error:', error);
    showToast('Koneksi gagal. Cek URL GAS.', 'error');
    return { success: false, message: error.message };
    
  } finally {
    state.isLoading = false;
  }
}

// ==================== AUTH ====================

function initAuth() {
  // Check stored user
  const storedUser = localStorage.getItem(CONFIG.STORAGE.USER);
  if (storedUser) {
    state.user = JSON.parse(storedUser);
    state.isLoggedIn = true;
    showApp();
    loadDashboard();
  } else {
    showLogin();
  }
  
  // Theme toggle
  initTheme();
}

function showLogin() {
  hideAllPages();
  $('#loginPage').classList.remove('hidden');
  $('#bottomNav').classList.add('hidden');
  $('#fabAdd').classList.add('hidden');
  
  // Google Login simulation (replace with real OAuth)
  $('#btnGoogleLogin').onclick = handleGoogleLogin;
}

function handleGoogleLogin() {
  // NOTE: Ini simulasi login. 
  // Untuk production, gunakan Google OAuth 2.0 via Google Identity Services
  // https://developers.google.com/identity/gsi/web
  
  // Demo: gunakan prompt untuk simulate login
  const email = prompt('Masukkan email Google kamu (demo):');
  if (!email) return;
  
  if (!email.includes('@')) {
    showToast('Email tidak valid', 'error');
    return;
  }
  
  checkAndRegisterUser(email);
}

async function checkAndRegisterUser(email) {
  showLoading(true);
  
  const result = await api('checkUser', null, 'GET');
  
  if (result.success) {
    if (result.data.exists) {
      // User exists
      state.user = {
        email: email,
        nama: result.data.nama,
        jabatan: result.data.jabatan
      };
      localStorage.setItem(CONFIG.STORAGE.USER, JSON.stringify(state.user));
      state.isLoggedIn = true;
      showApp();
      loadDashboard();
    } else {
      // New user - show register
      showRegister(email);
    }
  } else {
    // API error - demo mode
    demoLogin(email);
  }
  
  showLoading(false);
}

function showRegister(email) {
  hideAllPages();
  $('#registerPage').classList.remove('hidden');
  $('#bottomNav').classList.add('hidden');
  $('#fabAdd').classList.add('hidden');
  
  $('#regEmail').value = email;
  
  $('#registerForm').onsubmit = async (e) => {
    e.preventDefault();
    
    const nama = $('#regNama').value.trim();
    const jabatan = $('#regJabatan').value;
    
    if (!nama || !jabatan) {
      showToast('Lengkapi semua field', 'error');
      return;
    }
    
    showLoading(true);
    
    const result = await api('register', {
      email: email,
      nama: nama,
      jabatan: jabatan
    }, 'POST');
    
    showLoading(false);
    
    if (result.success) {
      state.user = { email, nama, jabatan };
      localStorage.setItem(CONFIG.STORAGE.USER, JSON.stringify(state.user));
      state.isLoggedIn = true;
      showApp();
      loadDashboard();
      showToast('Registrasi berhasil!', 'success');
    } else {
      showToast(result.message || 'Registrasi gagal', 'error');
    }
  };
}

// Demo login when API not configured
function demoLogin(email) {
  const demoUser = {
    email: email,
    nama: email.split('@')[0],
    jabatan: 'Admin'
  };
  
  state.user = demoUser;
  localStorage.setItem(CONFIG.STORAGE.USER, JSON.stringify(state.user));
  state.isLoggedIn = true;
  showApp();
  loadDashboard();
  showToast('Demo mode aktif', 'warning');
}

function handleLogout() {
  if (confirm('Yakin ingin keluar?')) {
    localStorage.removeItem(CONFIG.STORAGE.USER);
    state.user = null;
    state.isLoggedIn = false;
    location.reload();
  }
}

// ==================== THEME ====================

function initTheme() {
  const savedTheme = localStorage.getItem(CONFIG.STORAGE.THEME);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = savedTheme || (prefersDark ? 'dark' : 'dark'); // Default dark
  
  setTheme(theme);
  
  $('#btnTheme').onclick = toggleTheme;
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(CONFIG.STORAGE.THEME, theme);
  
  const sunIcon = $('.icon-sun');
  const moonIcon = $('.icon-moon');
  
  if (theme === 'dark') {
    sunIcon.classList.add('hidden');
    moonIcon.classList.remove('hidden');
  } else {
    sunIcon.classList.remove('hidden');
    moonIcon.classList.add('hidden');
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
}

// ==================== NAVIGATION ====================

function showApp() {
  hideAllPages();
  $('#dashboardPage').classList.remove('hidden');
  $('#bottomNav').classList.remove('hidden');
  $('#fabAdd').classList.remove('hidden');
  
  // Show/hide FAB based on role
  const isQC = state.user?.jabatan === 'QC';
  if (isQC) {
    $('#fabAdd').classList.add('hidden');
    $('#navForm').classList.add('hidden');
  }
  
  updateUserInfo();
  initNavigation();
}

function hideAllPages() {
  $$('.page').forEach(p => p.classList.add('hidden'));
}

function initNavigation() {
  // Bottom nav
  $$('.nav-item').forEach(item => {
    item.onclick = () => {
      const page = item.dataset.page;
      navigateTo(page);
    };
  });
  
  // FAB
  $('#fabAdd').onclick = () => navigateTo('form');
  
  // Back button
  $('#btnBack').onclick = () => navigateBack();
  
  // Theme toggle
  $('#btnTheme').onclick = toggleTheme;
  
  // Logout
  $('#btnLogout').onclick = handleLogout;
}

function navigateTo(page) {
  state.currentPage = page;
  
  // Update nav active state
  $$('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });
  
  hideAllPages();
  
  switch (page) {
    case 'dashboard':
      $('#dashboardPage').classList.remove('hidden');
      $('#btnBack').classList.add('hidden');
      $('#pageTitle').textContent = CONFIG.APP_NAME;
      loadDashboard();
      break;
      
    case 'form':
      $('#formPage').classList.remove('hidden');
      $('#btnBack').classList.remove('hidden');
      $('#pageTitle').textContent = 'Laporan Baru';
      initForm();
      break;
      
    case 'detail':
      $('#detailPage').classList.remove('hidden');
      $('#btnBack').classList.remove('hidden');
      break;
      
    case 'settings':
      $('#settingsPage').classList.remove('hidden');
      $('#btnBack').classList.remove('hidden');
      $('#pageTitle').textContent = 'Pengaturan';
      loadSettings();
      break;
  }
}

function navigateBack() {
  if (state.currentPage === 'detail') {
    navigateTo('dashboard');
  } else if (state.currentPage === 'form') {
    navigateTo('dashboard');
  } else if (state.currentPage === 'settings') {
    navigateTo('dashboard');
  }
}

function updateUserInfo() {
  if (!state.user) return;
  
  $('#userName').textContent = state.user.nama;
  $('#userEmail').textContent = state.user.email;
  $('#userRole').textContent = state.user.jabatan;
  $('#userRole').className = 'user-role badge';
  
  // Avatar initial
  const initial = state.user.nama.charAt(0).toUpperCase();
  $('#userAvatar').textContent = initial;
}

// ==================== DASHBOARD ====================

async function loadDashboard() {
  showLoading(true);
  
  // Load summary
  const dashboardResult = await api('getDashboard');
  
  if (dashboardResult.success) {
    const { summary, recent } = dashboardResult.data;
    
    // Update summary counts
    $('#countPending').textContent = summary.pending;
    $('#countInProgress').textContent = summary.inProgress;
    $('#countApproved').textContent = summary.approved;
    $('#countRejected').textContent = summary.rejected;
    
    // Render list
    renderKarantinaList(recent);
  } else {
    // Demo data when API not configured
    renderDemoData();
  }
  
  // Load products for autocomplete
  loadProducts();
  
  // Init filter tabs
  initFilterTabs();
  
  showLoading(false);
}

function renderDemoData() {
  const demoItems = [
    { id: 'KRN-2026-001', namaProduk: 'Produk A', batch: 'BTH-001', status: 'Pending', jumlah: 50, satuan: 'Kg', waktuLapor: new Date().toISOString() },
    { id: 'KRN-2026-002', namaProduk: 'Produk B', batch: 'BTH-002', status: 'Approved', jumlah: 100, satuan: 'Pcs', waktuLapor: new Date(Date.now() - 86400000).toISOString() }
  ];
  
  $('#countPending').textContent = '1';
  $('#countApproved').textContent = '1';
  renderKarantinaList(demoItems);
}

function renderKarantinaList(items) {
  const container = $('#karantinaList');
  const emptyState = $('#emptyState');
  
  if (!items || items.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  // Filter by status
  let filteredItems = items;
  if (state.filter !== 'all') {
    filteredItems = items.filter(item => item.status === state.filter);
  }
  
  container.innerHTML = filteredItems.map(item => `
    <div class="karantina-item" data-id="${item.id}">
      <div class="karantina-header">
        <span class="badge badge-${CONFIG.STATUS_CLASS[item.status] || 'pending'}">${item.status}</span>
        <span class="karantina-id">${item.id}</span>
      </div>
      <div class="karantina-title">${item.namaProduk}</div>
      <div class="karantina-meta">
        <span>${item.jumlah} ${item.satuan}</span>
        <span>Batch: ${item.batch}</span>
      </div>
      <div class="karantina-footer">
        <span class="karantina-pelapor">${formatDate(item.waktuLapor)}</span>
        ${item.leadTime ? `<span class="karantina-lead">Lead: ${item.leadTime}</span>` : ''}
      </div>
    </div>
  `).join('');
  
  // Add click handlers
  $$('.karantina-item').forEach(item => {
    item.onclick = () => openDetail(item.dataset.id);
  });
}

function initFilterTabs() {
  $$('.filter-tab').forEach(tab => {
    tab.onclick = () => {
      $$('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.filter = tab.dataset.filter;
      loadDashboard(); // Reload with filter
    };
  });
  
  // Summary card click to filter
  $$('.summary-card').forEach(card => {
    card.onclick = () => {
      const status = card.dataset.status;
      const statusMap = {
        'pending': 'Pending',
        'inProgress': 'In Progress',
        'approved': 'Approved',
        'rejected': 'Rejected'
      };
      
      $$('.filter-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.filter === statusMap[status]);
      });
      state.filter = statusMap[status];
      loadDashboard();
    };
  });
}

// ==================== FORM ====================

function initForm() {
  const form = $('#karantinaForm');
  
  // Reset form
  form.reset();
  
  // Auto-complete for products
  initAutocomplete();
  
  // Form submission
  form.onsubmit = handleFormSubmit;
  
  // Cancel button
  $('#btnCancelForm').onclick = () => navigateTo('dashboard');
}

function initAutocomplete() {
  const inputs = {
    namaProduk: { list: 'autocompleteProduk', field: 'nama' },
    batch: { list: 'autocompleteBatch', field: 'batch' },
    noMesin: { list: 'autocompleteMesin', field: 'mesin' }
  };
  
  Object.entries(inputs).forEach(([inputId, config]) => {
    const input = $(`#${inputId}`);
    const list = $(`#${config.list}`);
    
    input.oninput = () => {
      const value = input.value.toLowerCase().trim();
      
      if (value.length < 2) {
        list.classList.add('hidden');
        return;
      }
      
      const matches = state.products.filter(p => 
        (p[config.field] || '').toLowerCase().includes(value)
      );
      
      if (matches.length === 0) {
        list.classList.add('hidden');
        return;
      }
      
      list.innerHTML = matches.slice(0, 5).map((p, i) => `
        <div class="autocomplete-item" data-index="${i}">
          ${highlightMatch(p[config.field], value)}
        </div>
      `).join('');
      
      list.classList.remove('hidden');
      
      // Click handler
      $$('.autocomplete-item', list).forEach(item => {
        item.onclick = () => {
          input.value = matches[item.dataset.index][config.field];
          list.classList.add('hidden');
          
          // Auto-fill related fields for product name
          if (inputId === 'namaProduk') {
            const product = matches[item.dataset.index];
            if (product.batch) $('#batch').value = product.batch;
            if (product.mesin) $('#noMesin').value = product.mesin;
            if (product.satuan) $('#satuan').value = product.satuan;
          }
        };
      });
    };
    
    // Hide on blur
    input.onblur = () => {
      setTimeout(() => list.classList.add('hidden'), 200);
    };
  });
}

function highlightMatch(text, query) {
  const regex = new RegExp(`(${query})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

async function loadProducts() {
  const result = await api('getProducts');
  if (result.success) {
    state.products = result.data;
  } else {
    // Demo products
    state.products = [
      { nama: 'Kopi Sachet 50g', batch: 'BTH-KP-001', mesin: 'M-01', satuan: 'Pcs' },
      { nama: 'Teh Celup 25g', batch: 'BTH-TH-001', mesin: 'M-02', satuan: 'Pcs' },
      { nama: 'Susu Bubuk 500g', batch: 'BTH-SS-001', mesin: 'M-03', satuan: 'Kg' }
    ];
  }
}

async function handleFormSubmit(e) {
  e.preventDefault();
  
  const data = {
    email: state.user.email,
    nama_produk: $('#namaProduk').value.trim(),
    tgl_pembuatan: $('#tglPembuatan').value,
    expired: $('#expired').value,
    batch: $('#batch').value.trim(),
    no_mesin: $('#noMesin').value.trim(),
    jumlah: parseInt($('#jumlah').value),
    satuan: $('#satuan').value,
    catatan: $('#catatan').value.trim(),
    is_qc: state.user.jabatan === 'QC',
    qc_nama: state.user.jabatan === 'QC' ? state.user.nama : null
  };
  
  // Validation
  if (!data.nama_produk || !data.tgl_pembuatan || !data.batch || !data.no_mesin || !data.jumlah || !data.satuan) {
    showToast('Lengkapi semua field wajib', 'error');
    return;
  }
  
  // Show loading
  const btn = $('#btnSubmit');
  btn.classList.add('btn-loading');
  btn.disabled = true;
  
  const result = await api('create', data, 'POST');
  
  btn.classList.remove('btn-loading');
  btn.disabled = false;
  
  if (result.success) {
    showToast(result.message || 'Laporan berhasil dibuat', 'success');
    
    if (result.data.auto_approved) {
      // QC auto-approved - show detail
      openDetail(result.data.id);
    } else {
      navigateTo('dashboard');
    }
  } else {
    showToast(result.message || 'Gagal membuat laporan', 'error');
  }
}

// ==================== DETAIL ====================

async function openDetail(id) {
  navigateTo('detail');
  $('#pageTitle').textContent = id;
  
  showLoading(true);
  
  const result = await api('getDetail', null, 'GET');
  
  // Add id to URL for API call (hack for GET with body)
  const detailResult = await fetch(`${CONFIG.GAS_URL}?action=getDetail&id=${id}`)
    .then(r => r.json())
    .catch(() => ({ success: false }));
  
  // Fallback to demo data
  if (!detailResult.success) {
    renderDemoDetail(id);
    showLoading(false);
    return;
  }
  
  if (detailResult.success) {
    state.currentDetail = detailResult.data;
    renderDetail(detailResult.data);
  } else {
    showToast('Data tidak ditemukan', 'error');
    navigateTo('dashboard');
  }
  
  showLoading(false);
}

function renderDemoDetail(id) {
  state.currentDetail = {
    id: id,
    namaProduk: 'Produk Demo',
    batch: 'BTH-001',
    noMesin: 'M-01',
    jumlah: 50,
    satuan: 'Kg',
    status: 'Pending',
    waktuLapor: new Date().toISOString()
  };
  renderDetail(state.currentDetail);
}

function renderDetail(d) {
  // Header
  $('#detailId').textContent = d.id;
  $('#detailStatus').textContent = d.status;
  $('#detailStatus').className = `badge badge-${CONFIG.STATUS_CLASS[d.status] || 'pending'}`;
  $('#detailTime').textContent = formatDateTime(d.waktuLapor);
  
  // Product info
  $('#detailNamaProduk').textContent = d.namaProduk || '-';
  $('#detailBatch').textContent = d.batch || '-';
  $('#detailMesin').textContent = d.noMesin || '-';
  $('#detailJumlah').textContent = `${d.jumlah || 0} ${d.satuan || ''}`;
  $('#detailTglBuat').textContent = formatDate(d.tglPembuatan);
  $('#detailExpired').textContent = formatDate(d.expired);
  
  // Timeline
  $('#timeLapor').textContent = formatDateTime(d.waktuLapor);
  $('#timeReview').textContent = d.waktuReview ? formatDateTime(d.waktuReview) : 'Belum';
  $('#timeSelesai').textContent = d.waktuSelesai ? formatDateTime(d.waktuSelesai) : 'Belum';
  
  // QC Form (only for QC role or if not yet decided)
  const isQC = state.user?.jabatan === 'QC';
  const needsDecision = ['Pending', 'In Progress'].includes(d.status);
  
  if (isQC && needsDecision) {
    $('#qcDecisionCard').classList.remove('hidden');
    initQCForm();
  } else {
    $('#qcDecisionCard').classList.add('hidden');
  }
  
  // Audit hash
  if (d.auditHash) {
    $('#auditCard').classList.remove('hidden');
    $('#auditHash').textContent = d.auditHash;
  } else {
    $('#auditCard').classList.add('hidden');
  }
  
  // WA Share button
  $('#btnShareWA').onclick = () => shareViaWA(d);
}

function initQCForm() {
  $('#qcStatus').value = state.currentDetail.status;
  $('#qcKeputusan').value = '';
  $('#qcCatatan').value = '';
  
  // Show/hide keputusan lain input
  $('#qcKeputusan').onchange = () => {
    const group = $('#keputusanLainGroup');
    group.classList.toggle('hidden', $('#qcKeputusan').value !== 'Opsi Lainnya');
  };
  
  $('#btnUpdateQC').onclick = handleQCUpdate;
}

async function handleQCUpdate() {
  const status = $('#qcStatus').value;
  let keputusan = $('#qcKeputusan').value;
  
  if ($('#qcKeputusan').value === 'Opsi Lainnya') {
    keputusan = $('#qcKeputusanLain').value.trim();
    if (!keputusan) {
      showToast('Ketik keputusan khusus', 'error');
      return;
    }
  }
  
  if (!status) {
    showToast('Pilih status', 'error');
    return;
  }
  
  const btn = $('#btnUpdateQC');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';
  
  const result = await api('updateStatus', {
    id: state.currentDetail.id,
    status: status,
    keputusan: keputusan,
    catatan: $('#qcCatatan').value.trim(),
    qc_nama: state.user.nama
  }, 'POST');
  
  btn.disabled = false;
  btn.textContent = 'Simpan Keputusan';
  
  if (result.success) {
    showToast('Keputusan QC disimpan', 'success');
    openDetail(state.currentDetail.id); // Refresh
  } else {
    showToast(result.message || 'Gagal menyimpan', 'error');
  }
}

async function shareViaWA(d) {
  // Generate WA label text
  const labelText = `PEMBERITAHUAN BARANG KARANTINA

┌─────────────────────────────┐
│       STATUS: HOLD          │
├─────────────────────────────┤
│ PRODUK : ${d.namaProduk || '-'}
│ BATCH  : ${d.batch || '-'}
│ MESIN  : ${d.noMesin || '-'}
│ JUMLAH : ${d.jumlah} ${d.satuan || '-'}
│ TGL    : ${formatDate(d.waktuLapor)}
└─────────────────────────────┘

Link Tindakan/Approval:
${CONFIG.GAS_URL.replace('/exec', '/dev')}`;
  
  const encoded = encodeURIComponent(labelText);
  const waUrl = `https://wa.me/?text=${encoded}`;
  
  window.open(waUrl, '_blank');
}

// ==================== SETTINGS ====================

function loadSettings() {
  updateUserInfo();
  
  // Load saved WA number
  const savedWa = localStorage.getItem(CONFIG.STORAGE.WA_NUMBER);
  if (savedWa) {
    $('#waNumber').value = savedWa;
  }
  
  // Save WA number on change
  $('#waNumber').onchange = () => {
    localStorage.setItem(CONFIG.STORAGE.WA_NUMBER, $('#waNumber').value);
    showToast('Nomor WA disimpan', 'success');
  };
}

// ==================== UTILITIES ====================

function showLoading(show) {
  $('#loadingScreen').classList.toggle('hidden', !show);
}

function showToast(message, type = 'info') {
  const container = $('#toastContainer');
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);
  
  // Auto remove
  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 150);
  }, 3000);
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// ==================== SERVICE WORKER ====================

// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('SW registered'))
      .catch(err => console.log('SW registration failed:', err));
  });
}

// ==================== INIT ====================

document.addEventListener('DOMContentLoaded', initAuth);
