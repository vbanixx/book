const CONDITION_OPTIONS = ['Good', 'Fair', 'Needs Repair', 'Unavailable'];

let state = {
  currentUser: null,
  equipment: [],
  borrows: [],
  users: [],
  activePage: 'dashboard',
  searchQuery: '',
  categoryFilter: 'All',
  bannerDismissed: false
};

function isFacultyRole(role) {
  return role === 'faculty';
}

async function apiCall(action, payload = null) {
  const opts = payload
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
    : { method: 'GET' };
  const res = await fetch(`api.php?action=${encodeURIComponent(action)}`, opts);
  return await res.json();
}

function applyServerState(data) {
  state.currentUser = data.user || null;
  state.equipment = data.equipment || [];
  state.borrows = data.borrows || [];
  state.users = data.users || [];
  renderApp();
}

async function loadServerData() {
  try {
    const data = await apiCall('data');
    if (data.ok && data.user) {
      applyServerState(data);
    } else {
      state.currentUser = null;
      renderApp();
    }
  } catch (err) {
    state.currentUser = null;
    renderApp();
  }
}

/* ----------------- HELPERS ----------------- */
function formatReturnSchedule(dt) {
  if (!dt) return 'N/A';
  const d = new Date(dt.replace(' ', 'T'));
  if (isNaN(d.getTime())) return dt;
  const months = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];
  const month = months[d.getMonth()];
  const day = d.getDate();
  const year = d.getFullYear();
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${month} ${day}, ${year} ${hours}:${mins} ${ampm}`;
}

function getOverdueBorrows() {
  return state.borrows.filter(b => b.status === 'Overdue');
}

function getStatusBadgeClasses(status) {
  switch (status) {
    case 'Good': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Fair': return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Needs Repair': return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Unavailable': return 'bg-rose-100 text-rose-800 border-rose-200';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getCategoryIcon(category = '') {
  if (category.includes('Projector')) return 'fa-video';
  if (category.includes('Laptop')) return 'fa-laptop';
  if (category.includes('Camera')) return 'fa-camera';
  if (category.includes('Network')) return 'fa-network-wired';
  return 'fa-plug';
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const colors = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    warning: 'bg-amber-500 text-slate-900',
    info: 'bg-slate-900 text-white'
  };
  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl text-sm font-medium fade-in ${colors[type] || colors.info}`;
  el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-base shrink-0"></i><span>${message}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 250);
  }, 3400);
}

/* ----------------- AUTH ----------------- */
function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    tabLogin.className = 'flex-1 py-2.5 text-sm font-semibold rounded-xl transition bg-white text-slate-900 shadow-sm cursor-pointer';
    tabSignup.className = 'flex-1 py-2.5 text-sm font-semibold rounded-xl transition text-slate-500 hover:text-slate-800 cursor-pointer';
  } else {
    loginForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    tabSignup.className = 'flex-1 py-2.5 text-sm font-semibold rounded-xl transition bg-white text-slate-900 shadow-sm cursor-pointer';
    tabLogin.className = 'flex-1 py-2.5 text-sm font-semibold rounded-xl transition text-slate-500 hover:text-slate-800 cursor-pointer';
  }
}

function toggleRegRoleFields() {
  const role = document.getElementById('reg-role').value;
  const year = document.getElementById('reg-year');
  const course = document.getElementById('reg-course');
  if (role === 'faculty') {
    year.value = 'N/A (Faculty)';
    course.placeholder = 'e.g. CCS Faculty';
  } else {
    year.value = '3rd Year';
    course.placeholder = 'e.g. BSIT / BSCS';
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const data = await apiCall('login', {
    school_id: document.getElementById('login-school-id').value.trim(),
    full_name: document.getElementById('login-fullname').value.trim(),
    password: document.getElementById('login-password').value
  });
  if (!data.ok) return showToast(data.error || 'Login failed.', 'error');
  state.activePage = 'dashboard';
  state.bannerDismissed = false;
  applyServerState(data);
  showToast(`Welcome back, ${data.user.full_name}!`, 'success');
}

async function handleSignup(e) {
  e.preventDefault();
  const pw = document.getElementById('reg-password').value;
  const cpw = document.getElementById('reg-confirm-password').value;
  if (pw !== cpw) return showToast('Passwords do not match!', 'error');

  const schoolId = document.getElementById('reg-school-id').value.trim();
  const fullName = document.getElementById('reg-fullname').value.trim();

  const data = await apiCall('signup', {
    school_id: schoolId,
    email: document.getElementById('reg-email').value.trim(),
    full_name: fullName,
    year_level: document.getElementById('reg-year').value,
    course: document.getElementById('reg-course').value.trim(),
    role: document.getElementById('reg-role').value,
    password: pw
  });
  if (!data.ok) return showToast(data.error || 'Sign up failed.', 'error');

  e.target.reset();
  switchAuthTab('login');
  document.getElementById('login-school-id').value = schoolId;
  document.getElementById('login-fullname').value = fullName;
  document.getElementById('login-password').value = '';
  document.getElementById('login-password').focus();
  showToast('Account created! Please log in.', 'success');
}

async function logout() {
  await apiCall('logout');
  state.currentUser = null;
  state.equipment = [];
  state.borrows = [];
  state.users = [];
  renderApp();
  showToast('Logged out.', 'info');
}

/* ----------------- SIDEBAR & THEME ----------------- */
function toggleMobileSidebar(open) {
  const sb = document.getElementById('sidebar');
  const bd = document.getElementById('sidebar-backdrop');
  if (open) {
    sb.classList.remove('-translate-x-full');
    bd.classList.remove('hidden');
  } else {
    sb.classList.add('-translate-x-full');
    bd.classList.add('hidden');
  }
}

function navigate(page) {
  state.activePage = page;
  toggleMobileSidebar(false);
  renderApp();
}

function renderSidebar() {
  const sb = document.getElementById('sidebar');
  const isFaculty = isFacultyRole(state.currentUser.role);
  const overdueCount = getOverdueBorrows().length;

  const mainWrapper = document.getElementById('main-wrapper');
  const topbar = document.getElementById('topbar');
  const userPill = document.getElementById('topbar-user-pill');
  const avatar = document.getElementById('topbar-avatar');
  const bellBtn = document.getElementById('notif-bell-btn');

  if (isFaculty) {
    sb.className = 'fixed lg:sticky top-0 left-0 z-50 h-screen w-72 transform -translate-x-full lg:translate-x-0 transition-transform duration-200 ease-out flex flex-col shrink-0 bg-slate-900 text-slate-200 border-r border-slate-800';
    mainWrapper.className = 'flex-1 flex flex-col min-w-0 bg-slate-100 text-slate-900';
    topbar.className = 'sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 text-white';
    userPill.className = 'hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-slate-700 bg-slate-800 text-white';
    avatar.className = 'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-slate-900 bg-amber-400';
    bellBtn.className = 'relative p-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer';
  } else {
    sb.className = 'fixed lg:sticky top-0 left-0 z-50 h-screen w-72 transform -translate-x-full lg:translate-x-0 transition-transform duration-200 ease-out flex flex-col shrink-0 bg-white text-slate-700 border-r border-slate-200 shadow-sm';
    mainWrapper.className = 'flex-1 flex flex-col min-w-0 bg-gradient-to-br from-slate-50 via-blue-50/30 to-teal-50/30 text-slate-800';
    topbar.className = 'sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 backdrop-blur-md text-slate-900';
    userPill.className = 'hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-blue-900';
    avatar.className = 'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white bg-gradient-to-br from-blue-600 to-teal-500';
    bellBtn.className = 'relative p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition cursor-pointer';
  }

  document.getElementById('topbar-avatar').textContent = state.currentUser.full_name.charAt(0).toUpperCase();
  document.getElementById('topbar-user-name').textContent = state.currentUser.full_name;
  document.getElementById('topbar-user-id').textContent = `${state.currentUser.school_id} • ${isFaculty ? 'Faculty Admin' : state.currentUser.year_level}`;

  const badgeHtml = overdueCount > 0
    ? `<span class="ml-auto px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-600 text-white">${overdueCount}</span>`
    : '';

  const navItems = isFaculty
    ? [
        { id: 'dashboard', label: 'Admin Dashboard', icon: 'fa-chart-pie' },
        { id: 'equipment', label: 'Manage Equipment', icon: 'fa-boxes-stacked' },
        { id: 'logs', label: 'Borrowing Logs', icon: 'fa-clipboard-list', badge: badgeHtml },
        { id: 'users', label: 'Users / Borrowers', icon: 'fa-users' },
        { id: 'rules', label: 'Borrowing Rules', icon: 'fa-scale-balanced' }
      ]
    : [
        { id: 'dashboard', label: 'Browse Equipment', icon: 'fa-compass' },
        { id: 'my-borrows', label: 'My Borrowed Items', icon: 'fa-clock-rotate-left', badge: badgeHtml },
        { id: 'rules', label: 'Borrowing Rules', icon: 'fa-scale-balanced' },
        { id: 'profile', label: 'Profile / Account', icon: 'fa-id-badge' }
      ];

  sb.innerHTML = `
    <div class="p-5 flex items-center justify-between border-b ${isFaculty ? 'border-slate-800' : 'border-slate-100'}">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md ${isFaculty ? 'bg-gradient-to-br from-indigo-500 to-amber-500' : 'bg-gradient-to-br from-blue-600 to-teal-500'}">
          <i class="fa-solid ${isFaculty ? 'fa-shield-halved' : 'fa-graduation-cap'}"></i>
        </div>
        <div>
          <div class="font-bold text-sm leading-tight ${isFaculty ? 'text-white' : 'text-slate-900'}">EquipTrack</div>
          <div class="text-[11px] font-medium ${isFaculty ? 'text-amber-400' : 'text-teal-600'}">${isFaculty ? 'Faculty (Admin) Portal' : 'Student Portal'}</div>
        </div>
      </div>
      <button onclick="toggleMobileSidebar(false)" class="lg:hidden p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <nav class="flex-1 p-4 space-y-1.5 overflow-y-auto">
      <div class="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest ${isFaculty ? 'text-slate-500' : 'text-slate-400'}">Navigation</div>
      ${navItems.map(item => {
        const active = state.activePage === item.id;
        const cls = isFaculty
          ? (active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' : 'text-slate-300 hover:bg-slate-800 hover:text-white')
          : (active ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25' : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700');
        return `
          <button onclick="navigate('${item.id}')" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${cls}">
            <i class="fa-solid ${item.icon} w-5 text-center"></i>
            <span>${item.label}</span>
            ${item.badge || ''}
          </button>
        `;
      }).join('')}
      ${isFaculty ? `
        <div class="pt-4">
          <button onclick="openAddEquipModal()" class="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-900 shadow-md transition cursor-pointer">
            <i class="fa-solid fa-plus"></i> Add Equipment
          </button>
        </div>
      ` : ''}
    </nav>
    <div class="p-4 border-t ${isFaculty ? 'border-slate-800' : 'border-slate-100'} space-y-2">
      <div class="px-3 py-2.5 rounded-xl ${isFaculty ? 'bg-slate-800/80' : 'bg-slate-50 border border-slate-200'}">
        <div class="text-xs font-bold truncate ${isFaculty ? 'text-white' : 'text-slate-900'}">${state.currentUser.full_name}</div>
        <div class="text-[11px] truncate ${isFaculty ? 'text-slate-400' : 'text-slate-500'}">${state.currentUser.email}</div>
        <div class="text-[10px] font-semibold mt-0.5 ${isFaculty ? 'text-amber-400' : 'text-blue-600'}">ID: ${state.currentUser.school_id}</div>
      </div>
      <button onclick="logout()" class="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${isFaculty ? 'text-rose-300 hover:bg-rose-500/20' : 'text-rose-600 hover:bg-rose-50'}">
        <i class="fa-solid fa-right-from-bracket"></i> Log Out
      </button>
    </div>
  `;
}

/* ----------------- NOTIFICATIONS ----------------- */
function renderNotifications() {
  const overdue = getOverdueBorrows();
  const badge = document.getElementById('notif-bell-badge');
  const list = document.getElementById('notif-dropdown-list');
  const banner = document.getElementById('overdue-banner');

  if (overdue.length > 0) {
    badge.classList.remove('hidden');
    badge.textContent = overdue.length;
    list.innerHTML = overdue.map(b => `
      <div class="p-3.5 hover:bg-red-50/60 transition">
        <div class="flex items-start justify-between gap-2">
          <div class="text-xs font-bold text-slate-900">${b.equipment_name} (Qty: ${b.quantity})</div>
          <span class="shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700">Overdue</span>
        </div>
        <div class="text-[11px] text-slate-600 mt-1">
          ${isFacultyRole(state.currentUser.role) ? `Borrower: <strong>${b.full_name}</strong> (${b.school_id})<br>` : ''}
          To be returned: <strong class="text-red-600">${formatReturnSchedule(b.due_date)}</strong>
        </div>
      </div>
    `).join('');

    if (!state.bannerDismissed) {
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div class="bg-red-600 text-white rounded-2xl p-4 shadow-lg shadow-red-600/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start sm:items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0"><i class="fa-solid fa-triangle-exclamation text-lg"></i></div>
            <div class="text-sm">
              <div class="font-bold">Overdue Equipment Alert (${overdue.length})</div>
              <div class="text-xs text-red-100">There are ${overdue.length} borrowed item(s) past their scheduled return time.</div>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button onclick="navigate('${isFacultyRole(state.currentUser.role) ? 'logs' : 'my-borrows'}')" class="px-3.5 py-1.5 rounded-xl bg-white text-red-700 text-xs font-bold hover:bg-red-50 transition cursor-pointer">View Details</button>
            <button onclick="state.bannerDismissed = true; renderNotifications();" class="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
          </div>
        </div>
      `;
    } else {
      banner.classList.add('hidden');
    }
  } else {
    badge.classList.add('hidden');
    banner.classList.add('hidden');
    list.innerHTML = `<div class="p-6 text-center text-xs text-slate-500"><i class="fa-solid fa-circle-check text-emerald-500 text-xl mb-2 block"></i>All borrowed equipment is on schedule!</div>`;
  }
}

function toggleNotifDropdown() {
  document.getElementById('notif-dropdown').classList.toggle('hidden');
}

/* ----------------- STUDENT VIEWS ----------------- */
function renderStudentDashboard(container) {
  document.getElementById('page-title').textContent = 'Browse Equipment';
  document.getElementById('page-subtitle').textContent = 'Select available equipment (Good or Fair condition) to borrow';

  const categories = ['All', ...new Set(state.equipment.map(e => e.category))];
  const filtered = state.equipment.filter(e => {
    const matchCat = state.categoryFilter === 'All' || e.category === state.categoryFilter;
    const q = state.searchQuery.toLowerCase();
    const matchSearch = e.equipment_name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || e.category.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const availableCount = state.equipment.filter(e => (e.condition_status === 'Good' || e.condition_status === 'Fair') && e.available_quantity > 0).length;
  const myActiveCount = state.borrows.filter(b => b.status === 'Borrowed' || b.status === 'Overdue').length;

  container.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-4">
        <div class="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-xl"><i class="fa-solid fa-boxes-stacked"></i></div>
        <div><div class="text-xs font-semibold text-slate-500 uppercase">Total Items</div><div class="text-2xl font-extrabold text-slate-900">${state.equipment.length}</div></div>
      </div>
      <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-4">
        <div class="w-12 h-12 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center text-xl"><i class="fa-solid fa-circle-check"></i></div>
        <div><div class="text-xs font-semibold text-slate-500 uppercase">Borrowable Now</div><div class="text-2xl font-extrabold text-slate-900">${availableCount}</div></div>
      </div>
      <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-4">
        <div class="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-xl"><i class="fa-solid fa-hand-holding"></i></div>
        <div><div class="text-xs font-semibold text-slate-500 uppercase">My Active Borrows</div><div class="text-2xl font-extrabold text-slate-900">${myActiveCount}</div></div>
      </div>
    </div>

    <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm mb-6 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
      <div class="relative flex-1 max-w-md">
        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
        <input type="text" value="${state.searchQuery}" oninput="state.searchQuery = this.value; renderContentOnly();" placeholder="Search equipment name or category..." class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div class="flex flex-wrap gap-2">
        ${categories.map(cat => `
          <button onclick="state.categoryFilter = '${cat}'; renderContentOnly();" class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${state.categoryFilter === cat ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">${cat}</button>
        `).join('')}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      ${filtered.map(eq => {
        const canBorrow = (eq.condition_status === 'Good' || eq.condition_status === 'Fair') && eq.available_quantity > 0;
        return `
          <div class="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition p-5 flex flex-col h-full ${!canBorrow ? 'opacity-75' : ''}">
            <div class="flex items-start justify-between gap-3 mb-4">
              <div class="w-12 h-12 rounded-2xl ${canBorrow ? 'bg-gradient-to-br from-blue-500 to-teal-400 text-white' : 'bg-slate-200 text-slate-500'} flex items-center justify-center text-lg shadow-sm">
                <i class="fa-solid ${getCategoryIcon(eq.category)}"></i>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClasses(eq.condition_status)}">${eq.condition_status}</span>
            </div>
            <div class="flex-1">
              <div class="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">${eq.category}</div>
              <h3 class="text-base font-bold text-slate-900 mt-0.5">${eq.equipment_name}</h3>
              <div class="text-xs text-slate-400 font-mono mt-0.5">ID #${eq.equipment_id} &bull; Available: <strong class="text-slate-700">${eq.available_quantity} / ${eq.quantity}</strong></div>
              <p class="text-xs text-slate-600 mt-2.5 leading-relaxed">${eq.description || 'Standard campus equipment.'}</p>
            </div>
            <div class="mt-5 pt-4 border-t border-slate-100">
              <button ${!canBorrow ? 'disabled' : `onclick="openBorrowModal(${eq.equipment_id})"`} class="w-full py-2.5 rounded-xl text-sm font-semibold transition ${canBorrow ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 cursor-pointer' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}">
                ${canBorrow ? '<i class="fa-solid fa-hand-holding mr-1.5"></i> Borrow Equipment' : `<i class="fa-solid fa-ban mr-1.5"></i> ${eq.available_quantity === 0 ? 'Out of Stock' : eq.condition_status}`}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderMyBorrows(container) {
  document.getElementById('page-title').textContent = 'My Borrowed Items';
  document.getElementById('page-subtitle').textContent = 'Track your exact return times and borrowing history';

  container.innerHTML = state.borrows.length === 0
    ? `<div class="bg-white rounded-3xl border border-slate-200 p-12 text-center">
        <i class="fa-solid fa-box-open text-4xl text-slate-300 mb-3"></i>
        <h3 class="font-bold text-slate-800">No borrowed items yet</h3>
        <p class="text-sm text-slate-500 mt-1 mb-4">Browse available equipment to submit your first borrow request.</p>
        <button onclick="navigate('dashboard')" class="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer">Browse Equipment</button>
      </div>`
    : `<div class="space-y-4">
        ${state.borrows.map(b => {
          const overdue = b.status === 'Overdue';
          const returned = b.status === 'Returned';
          return `
            <div class="bg-white rounded-2xl border ${overdue ? 'border-red-300 bg-red-50/30' : 'border-slate-200'} p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h4 class="font-bold text-slate-900">${b.equipment_name}</h4>
                  <span class="text-xs font-mono text-slate-500">Qty: ${b.quantity}</span>
                  ${returned
                    ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">Returned</span>`
                    : overdue
                      ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Overdue</span>`
                      : `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">Borrowed</span>`
                  }
                </div>
                <div class="text-xs text-slate-500">Purpose: <span class="text-slate-700 font-medium">${b.purpose || 'Academic Use'}</span></div>
                <div class="text-sm font-semibold ${overdue ? 'text-red-600' : 'text-slate-800'}">
                  <i class="fa-regular fa-clock mr-1.5"></i>To be returned: ${formatReturnSchedule(b.due_date)}
                </div>
              </div>
              <div class="text-xs text-slate-500 md:text-right shrink-0">
                <div>Borrowed: ${formatReturnSchedule(b.borrow_date)}</div>
                ${returned && b.return_date ? `<div class="text-emerald-700 font-semibold mt-1">Returned: ${formatReturnSchedule(b.return_date)}</div>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>`;
}

function renderProfile(container) {
  document.getElementById('page-title').textContent = 'Profile / Account';
  document.getElementById('page-subtitle').textContent = 'Your registered student credentials';
  const u = state.currentUser;
  container.innerHTML = `
    <div class="max-w-xl bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="h-24 bg-gradient-to-r from-blue-600 to-teal-500"></div>
      <div class="px-6 pb-6 -mt-10">
        <div class="w-20 h-20 rounded-2xl bg-white p-1.5 shadow-lg mb-4">
          <div class="w-full h-full rounded-xl bg-gradient-to-br from-blue-600 to-teal-500 text-white text-2xl font-extrabold flex items-center justify-center">${u.full_name.charAt(0)}</div>
        </div>
        <h3 class="text-xl font-bold text-slate-900">${u.full_name}</h3>
        <p class="text-sm text-blue-600 font-semibold">${u.year_level} &bull; ${u.course}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-sm">
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-[11px] font-bold uppercase text-slate-400">School ID</div>
            <div class="font-bold text-slate-900 mt-0.5">${u.school_id}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-[11px] font-bold uppercase text-slate-400">Email</div>
            <div class="font-bold text-slate-900 mt-0.5 truncate">${u.email}</div>
          </div>
        </div>
        <div class="mt-6 pt-5 border-t border-slate-100">
          <button onclick="logout()" class="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"><i class="fa-solid fa-repeat mr-1.5"></i> Switch Account / Log Out</button>
        </div>
      </div>
    </div>
  `;
}

/* ----------------- FACULTY (ADMIN) VIEWS ----------------- */
function renderFacultyDashboard(container) {
  document.getElementById('page-title').textContent = 'Admin Dashboard';
  document.getElementById('page-subtitle').textContent = 'Executive overview of inventory health & active loans';

  const totalEquip = state.equipment.length;
  const needsAttn = state.equipment.filter(e => e.condition_status === 'Needs Repair' || e.condition_status === 'Unavailable').length;
  const activeBorrows = state.borrows.filter(b => b.status === 'Borrowed').length;
  const overdueCount = state.borrows.filter(b => b.status === 'Overdue').length;

  container.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Total Equipment</span>
          <span class="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center"><i class="fa-solid fa-boxes-stacked"></i></span>
        </div>
        <div class="text-3xl font-extrabold text-slate-900">${totalEquip}</div>
      </div>
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Active Borrows</span>
          <span class="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center"><i class="fa-solid fa-hand-holding"></i></span>
        </div>
        <div class="text-3xl font-extrabold text-slate-900">${activeBorrows}</div>
      </div>
      <div class="bg-white rounded-2xl p-5 border ${overdueCount > 0 ? 'border-red-300' : 'border-slate-200'} shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-bold uppercase tracking-wider ${overdueCount > 0 ? 'text-red-600' : 'text-slate-500'}">Overdue Alerts</span>
          <span class="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center"><i class="fa-solid fa-triangle-exclamation"></i></span>
        </div>
        <div class="text-3xl font-extrabold ${overdueCount > 0 ? 'text-red-600' : 'text-slate-900'}">${overdueCount}</div>
      </div>
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Repair / Unavail.</span>
          <span class="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center"><i class="fa-solid fa-screwdriver-wrench"></i></span>
        </div>
        <div class="text-3xl font-extrabold text-slate-900">${needsAttn}</div>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h3 class="font-bold text-slate-900">Equipment Status Snapshot</h3>
        <button onclick="openAddEquipModal()" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"><i class="fa-solid fa-plus mr-1.5"></i> Add Equipment</button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <th class="py-3 pr-4">ID</th>
              <th class="py-3 pr-4">Equipment Name</th>
              <th class="py-3 pr-4">Available / Total</th>
              <th class="py-3 pr-4">Condition Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.equipment.map(eq => `
              <tr class="hover:bg-slate-50">
                <td class="py-3 pr-4 font-mono text-xs font-semibold text-slate-600">#${eq.equipment_id}</td>
                <td class="py-3 pr-4 font-semibold text-slate-900">${eq.equipment_name}</td>
                <td class="py-3 pr-4 font-semibold">${eq.available_quantity} / ${eq.quantity}</td>
                <td class="py-3 pr-4">
                  <select onchange="updateEquipStatus(${eq.equipment_id}, this.value)" class="px-3 py-1.5 rounded-lg text-xs font-bold border outline-none cursor-pointer ${getStatusBadgeClasses(eq.condition_status)}">
                    ${CONDITION_OPTIONS.map(opt => `<option value="${opt}" ${eq.condition_status === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderManageEquipment(container) {
  document.getElementById('page-title').textContent = 'Manage Equipment';
  document.getElementById('page-subtitle').textContent = 'Add new inventory items and update condition statuses';

  container.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div class="text-sm text-slate-600">Showing <strong>${state.equipment.length}</strong> database assets</div>
      <button onclick="openAddEquipModal()" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-sm font-bold shadow cursor-pointer">
        <i class="fa-solid fa-plus mr-1.5"></i> Add New Equipment
      </button>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead class="bg-slate-900 text-slate-200 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="py-3.5 px-4">ID</th>
              <th class="py-3.5 px-4">Equipment</th>
              <th class="py-3.5 px-4">Category</th>
              <th class="py-3.5 px-4">Avail / Qty</th>
              <th class="py-3.5 px-4">Condition Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.equipment.map(eq => `
              <tr class="hover:bg-slate-50">
                <td class="py-3.5 px-4 font-mono text-xs font-bold text-indigo-700">#${eq.equipment_id}</td>
                <td class="py-3.5 px-4">
                  <div class="font-bold text-slate-900">${eq.equipment_name}</div>
                  <div class="text-xs text-slate-500">${eq.description || ''}</div>
                </td>
                <td class="py-3.5 px-4 text-xs text-slate-600">${eq.category}</td>
                <td class="py-3.5 px-4 font-bold">${eq.available_quantity} / ${eq.quantity}</td>
                <td class="py-3.5 px-4">
                  <select onchange="updateEquipStatus(${eq.equipment_id}, this.value)" class="px-3 py-1.5 rounded-lg text-xs font-bold border outline-none cursor-pointer ${getStatusBadgeClasses(eq.condition_status)}">
                    ${CONDITION_OPTIONS.map(opt => `<option value="${opt}" ${eq.condition_status === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderBorrowingLogs(container) {
  document.getElementById('page-title').textContent = 'Borrowing Requests & Logs';
  document.getElementById('page-subtitle').textContent = 'Monitor active loans, overdue items, and process returns';

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead class="bg-slate-900 text-slate-200 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="py-3.5 px-4">Student</th>
              <th class="py-3.5 px-4">Equipment</th>
              <th class="py-3.5 px-4">Return Schedule</th>
              <th class="py-3.5 px-4">Status</th>
              <th class="py-3.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.borrows.map(b => {
              const overdue = b.status === 'Overdue';
              const returned = b.status === 'Returned';
              return `
                <tr class="${overdue ? 'bg-red-50/60' : 'hover:bg-slate-50'}">
                  <td class="py-3.5 px-4">
                    <div class="font-bold text-slate-900">${b.full_name}</div>
                    <div class="text-xs text-slate-500">ID: ${b.school_id} &bull; ${b.year_level} ${b.course}</div>
                  </td>
                  <td class="py-3.5 px-4">
                    <div class="font-semibold text-slate-900">${b.equipment_name} (Qty: ${b.quantity})</div>
                    <div class="text-xs text-slate-500">${b.purpose || ''}</div>
                  </td>
                  <td class="py-3.5 px-4 text-xs">
                    <div class="font-bold ${overdue ? 'text-red-600' : 'text-slate-800'}">To be returned: ${formatReturnSchedule(b.due_date)}</div>
                    <div class="text-slate-400">Borrowed: ${formatReturnSchedule(b.borrow_date)}</div>
                    ${returned && b.return_date ? `<div class="text-emerald-700 font-semibold">Returned: ${formatReturnSchedule(b.return_date)}</div>` : ''}
                  </td>
                  <td class="py-3.5 px-4">
                    ${returned
                      ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Returned</span>`
                      : overdue
                        ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-red-600 text-white">Overdue</span>`
                        : `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">Borrowed</span>`
                    }
                  </td>
                  <td class="py-3.5 px-4 text-right whitespace-nowrap">
                    <button onclick="openUserInfoModal(${b.user_id})" class="px-2.5 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer mr-1.5">Info</button>
                    ${!returned
                      ? `<button onclick="markReturned(${b.borrowing_id})" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer">Mark Returned</button>`
                      : `<span class="text-xs text-slate-400">Completed</span>`
                    }
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderUsersDirectory(container) {
  document.getElementById('page-title').textContent = 'Users & Borrowers';
  document.getElementById('page-subtitle').textContent = 'Personal info of registered students and faculty accounts';

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead class="bg-slate-900 text-slate-200 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="py-3.5 px-4">School ID</th>
              <th class="py-3.5 px-4">Full Name</th>
              <th class="py-3.5 px-4">Email</th>
              <th class="py-3.5 px-4">Year &amp; Course</th>
              <th class="py-3.5 px-4">Role</th>
              <th class="py-3.5 px-4 text-right">Borrows</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.users.map(u => {
              const count = state.borrows.filter(b => b.user_id === u.user_id).length;
              return `
                <tr class="hover:bg-slate-50 cursor-pointer" onclick="openUserInfoModal(${u.user_id})">
                  <td class="py-3.5 px-4 font-mono text-xs font-bold text-indigo-700">${u.school_id}</td>
                  <td class="py-3.5 px-4 font-bold text-slate-900">${u.full_name}</td>
                  <td class="py-3.5 px-4 text-xs text-slate-600">${u.email}</td>
                  <td class="py-3.5 px-4 text-xs text-slate-600">${u.year_level} &bull; ${u.course}</td>
                  <td class="py-3.5 px-4">
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${u.role === 'faculty' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}">${u.role}</span>
                  </td>
                  <td class="py-3.5 px-4 text-right font-bold text-slate-800">${count}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderRules(container) {
  document.getElementById('page-title').textContent = 'Borrowing Rules & Policies';
  document.getElementById('page-subtitle').textContent = 'Official guidelines for students and faculty borrowers';

  const rules = [
    { icon: 'fa-id-card', title: '1. Valid School ID Required', desc: 'All borrowers must register and log in using their official School ID and school email address.' },
    { icon: 'fa-clock', title: '2. Return On or Before Exact Scheduled Time', desc: 'Equipment must be returned on or before the exact date and time selected during borrowing (e.g., To be returned: Dec. 14, 2026 1:00 PM).' },
    { icon: 'fa-shield-heart', title: '3. Proper Care & Handling', desc: 'Borrowers are fully responsible for the safekeeping and proper use of equipment, including chargers, lenses, bags, and cables.' },
    { icon: 'fa-screwdriver-wrench', title: '4. Report Damage Immediately', desc: 'If an item malfunctions or gets damaged during use, report it immediately to Faculty/Admin so status can be updated to "Needs Repair".' },
    { icon: 'fa-triangle-exclamation', title: '5. Overdue Penalties & Restrictions', desc: 'Overdue items trigger real-time alerts for both student and faculty. Repeated late returns may suspend borrowing privileges.' },
    { icon: 'fa-user-shield', title: '6. Faculty Right to Modify Status', desc: 'Faculty administrators reserve the right to update any equipment status (Good, Fair, Needs Repair, Unavailable) or recall equipment.' }
  ];

  container.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      ${rules.map(r => `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex gap-4">
          <div class="w-11 h-11 rounded-xl ${isFacultyRole(state.currentUser.role) ? 'bg-indigo-100 text-indigo-700' : 'bg-blue-100 text-blue-600'} flex items-center justify-center shrink-0 text-lg">
            <i class="fa-solid ${r.icon}"></i>
          </div>
          <div>
            <h4 class="font-bold text-slate-900 mb-1">${r.title}</h4>
            <p class="text-sm text-slate-600 leading-relaxed">${r.desc}</p>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

/* ----------------- MODALS & MUTATIONS ----------------- */
function openUserInfoModal(userId) {
  const u = state.users.find(item => item.user_id === userId);
  if (!u) return;
  const userBorrows = state.borrows.filter(b => b.user_id === userId);
  const activeCount = userBorrows.filter(b => b.status === 'Borrowed' || b.status === 'Overdue').length;

  document.getElementById('user-info-body').innerHTML = `
    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
      <div><span class="text-xs font-bold uppercase text-slate-400">Full Name:</span> <strong class="text-slate-900">${u.full_name}</strong></div>
      <div><span class="text-xs font-bold uppercase text-slate-400">School ID:</span> <span class="font-mono">${u.school_id}</span></div>
      <div><span class="text-xs font-bold uppercase text-slate-400">Email:</span> ${u.email}</div>
      <div><span class="text-xs font-bold uppercase text-slate-400">Year &amp; Course:</span> ${u.year_level} &bull; ${u.course}</div>
      <div><span class="text-xs font-bold uppercase text-slate-400">Role:</span> <span class="uppercase font-semibold">${u.role}</span></div>
      <div><span class="text-xs font-bold uppercase text-slate-400">Registered:</span> ${formatReturnSchedule(u.created_at)}</div>
    </div>
    <div class="text-xs font-bold uppercase text-slate-500 pt-1">Borrowing History (${activeCount} active / ${userBorrows.length} total)</div>
    <div class="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
      ${userBorrows.length === 0
        ? '<div class="p-3 text-xs text-slate-400 text-center">No borrow records.</div>'
        : userBorrows.map(b => `
            <div class="p-3 text-xs flex items-center justify-between gap-2">
              <div>
                <div class="font-semibold text-slate-900">${b.equipment_name} (Qty: ${b.quantity})</div>
                <div class="text-slate-500">Due: ${formatReturnSchedule(b.due_date)}</div>
              </div>
              <span class="px-2 py-0.5 rounded-full font-bold ${b.status === 'Returned' ? 'bg-emerald-100 text-emerald-700' : b.status === 'Overdue' ? 'bg-red-100 text-red-700' : 'bg-indigo-100 text-indigo-700'}">${b.status}</span>
            </div>
          `).join('')
      }
    </div>
  `;

  const modal = document.getElementById('user-info-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeUserInfoModal() {
  const modal = document.getElementById('user-info-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function openBorrowModal(equipId) {
  const eq = state.equipment.find(e => e.equipment_id === equipId);
  if (!eq) return;
  document.getElementById('borrow-equip-id').value = eq.equipment_id;
  document.getElementById('borrow-equip-name').textContent = eq.equipment_name;
  document.getElementById('borrow-equip-meta').textContent = `${eq.category} • Available: ${eq.available_quantity} / ${eq.quantity}`;
  const statusEl = document.getElementById('borrow-equip-status');
  statusEl.textContent = eq.condition_status;
  statusEl.className = `text-xs font-bold px-2.5 py-1 rounded-full border ${getStatusBadgeClasses(eq.condition_status)}`;

  const qtyInput = document.getElementById('borrow-qty');
  qtyInput.value = 1;
  qtyInput.max = eq.available_quantity;

  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(13, 0, 0, 0);
  const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const input = document.getElementById('borrow-due-datetime');
  input.value = localIso;
  document.getElementById('borrow-due-preview').textContent = `To be returned: ${formatReturnSchedule(d.toISOString())}`;
  input.oninput = () => {
    if (input.value) {
      document.getElementById('borrow-due-preview').textContent = `To be returned: ${formatReturnSchedule(new Date(input.value).toISOString())}`;
    }
  };

  const modal = document.getElementById('borrow-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeBorrowModal() {
  const modal = document.getElementById('borrow-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function submitBorrow(e) {
  e.preventDefault();
  const data = await apiCall('borrow', {
    equipment_id: parseInt(document.getElementById('borrow-equip-id').value, 10),
    quantity: parseInt(document.getElementById('borrow-qty').value, 10) || 1,
    due_date: document.getElementById('borrow-due-datetime').value,
    purpose: document.getElementById('borrow-purpose').value.trim()
  });
  if (!data.ok) return showToast(data.error || 'Borrow failed.', 'error');
  closeBorrowModal();
  applyServerState(data);
  showToast('Equipment borrowed successfully!', 'success');
}

function openAddEquipModal() {
  const modal = document.getElementById('add-equip-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAddEquipModal() {
  const modal = document.getElementById('add-equip-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function submitAddEquipment(e) {
  e.preventDefault();
  const data = await apiCall('add_equipment', {
    equipment_name: document.getElementById('new-equip-name').value.trim(),
    category: document.getElementById('new-equip-category').value,
    quantity: parseInt(document.getElementById('new-equip-qty').value, 10) || 1,
    condition_status: document.getElementById('new-equip-status').value,
    description: document.getElementById('new-equip-desc').value.trim()
  });
  if (!data.ok) return showToast(data.error || 'Failed to add equipment.', 'error');
  closeAddEquipModal();
  e.target.reset();
  applyServerState(data);
  showToast('Equipment added to database!', 'success');
}

async function updateEquipStatus(equipId, newStatus) {
  const data = await apiCall('update_status', { equipment_id: equipId, condition_status: newStatus });
  if (!data.ok) return showToast(data.error || 'Update failed.', 'error');
  applyServerState(data);
  showToast(`Status updated to "${newStatus}".`, 'info');
}

async function markReturned(borrowingId) {
  const data = await apiCall('return_item', { borrowing_id: borrowingId });
  if (!data.ok) return showToast(data.error || 'Return failed.', 'error');
  applyServerState(data);
  showToast('Marked as returned and stock restored.', 'success');
}

/* ----------------- MASTER RENDER ----------------- */
function renderContentOnly() {
  const container = document.getElementById('content-area');
  const isFaculty = isFacultyRole(state.currentUser.role);
  if (state.activePage === 'rules') {
    renderRules(container);
  } else if (isFaculty) {
    if (state.activePage === 'equipment') renderManageEquipment(container);
    else if (state.activePage === 'logs') renderBorrowingLogs(container);
    else if (state.activePage === 'users') renderUsersDirectory(container);
    else renderFacultyDashboard(container);
  } else {
    if (state.activePage === 'my-borrows') renderMyBorrows(container);
    else if (state.activePage === 'profile') renderProfile(container);
    else renderStudentDashboard(container);
  }
}

function renderApp() {
  const authView = document.getElementById('auth-view');
  const appView = document.getElementById('app-view');

  if (!state.currentUser) {
    authView.classList.remove('hidden');
    appView.classList.add('hidden');
    return;
  }

  authView.classList.add('hidden');
  appView.classList.remove('hidden');

  renderSidebar();
  renderNotifications();
  renderContentOnly();
}

document.addEventListener('click', (e) => {
  const btn = document.getElementById('notif-bell-btn');
  const dd = document.getElementById('notif-dropdown');
  if (btn && dd && !btn.contains(e.target) && !dd.contains(e.target)) {
    dd.classList.add('hidden');
  }
});

loadServerData();