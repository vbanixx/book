<?php
session_start();
$initialUser = $_SESSION['user'] ?? null;
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>EquipTrack — School Equipment Borrowing System</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
  <link rel="stylesheet" href="style.css" />
</head>
<body class="bg-slate-50 text-slate-800 antialiased overflow-x-hidden">

  <!-- Toast Notification Container -->
  <div id="toast-container" class="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"></div>

  <!-- AUTHENTICATION VIEW -->
  <div id="auth-view" class="min-h-screen flex flex-col lg:flex-row bg-slate-100">
    <div class="lg:w-5/12 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
      <div class="absolute -top-24 -left-24 w-72 h-72 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-24 -right-24 w-72 h-72 bg-teal-500/20 rounded-full blur-3xl pointer-events-none"></div>

      <div class="relative z-10">
        <div class="flex items-center gap-3 mb-8">
          <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-teal-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <i class="fa-solid fa-boxes-stacked text-white text-lg"></i>
          </div>
          <div>
            <h1 class="text-xl font-bold tracking-tight leading-tight">EquipTrack</h1>
            <p class="text-xs text-slate-300">Campus Equipment Borrowing System</p>
          </div>
        </div>

        <h2 class="text-3xl lg:text-4xl font-extrabold leading-tight mb-4">
          Smart, Accountable <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">Equipment Lending</span>
        </h2>
        <p class="text-slate-300 text-sm leading-relaxed mb-8">
          Separate portals for <strong>Students</strong> and <strong>Faculty (Admin)</strong>, backed by the <strong>equipment_borrowing</strong> MySQL database with exact return time tracking.
        </p>

        <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 space-y-2 text-xs text-slate-200">
          <div class="font-semibold uppercase tracking-wider text-teal-300 mb-2">
            <i class="fa-solid fa-database mr-1.5"></i> Active Schema
          </div>
          <div><i class="fa-solid fa-table mr-1.5 text-blue-300"></i> <code>users</code> (student, faculty = admin)</div>
          <div><i class="fa-solid fa-table mr-1.5 text-emerald-300"></i> <code>equipment</code> (Good, Fair, Needs Repair, Unavailable)</div>
          <div><i class="fa-solid fa-table mr-1.5 text-amber-300"></i> <code>borrowings</code> (DATETIME due_date + Overdue alerts)</div>
        </div>
      </div>

      <div class="relative z-10 mt-8 pt-6 border-t border-white/10 text-xs text-slate-400">
        <i class="fa-solid fa-shield-halved mr-1"></i> School ID &amp; Email Verified Access
      </div>
    </div>

    <div class="lg:w-7/12 flex items-center justify-center p-6 sm:p-10 lg:p-12">
      <div class="w-full max-w-lg bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-200 p-6 sm:p-8 fade-in">
        <div class="flex bg-slate-100 p-1.5 rounded-2xl mb-6">
          <button id="tab-login" onclick="switchAuthTab('login')" class="flex-1 py-2.5 text-sm font-semibold rounded-xl transition bg-white text-slate-900 shadow-sm cursor-pointer">
            <i class="fa-solid fa-right-to-bracket mr-1.5"></i> Log In
          </button>
          <button id="tab-signup" onclick="switchAuthTab('signup')" class="flex-1 py-2.5 text-sm font-semibold rounded-xl transition text-slate-500 hover:text-slate-800 cursor-pointer">
            <i class="fa-solid fa-user-plus mr-1.5"></i> Sign Up
          </button>
        </div>

        <form id="login-form" onsubmit="handleLogin(event)" class="space-y-4">
          <div class="mb-2">
            <h3 class="text-xl font-bold text-slate-900">Welcome back</h3>
            <p class="text-sm text-slate-500">Sign in using your School ID, Full Name, and Password.</p>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">School ID <span class="text-red-500">*</span></label>
            <div class="relative">
              <i class="fa-solid fa-id-card absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input type="text" id="login-school-id" required placeholder="e.g. 2026-0001 or FAC-001" class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Full Name <span class="text-red-500">*</span></label>
            <div class="relative">
              <i class="fa-solid fa-user absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input type="text" id="login-fullname" required placeholder="e.g. James Obcianal" class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Password <span class="text-red-500">*</span></label>
            <div class="relative">
              <i class="fa-solid fa-lock absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input type="password" id="login-password" required placeholder="Enter your password" class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition" />
            </div>
          </div>
          <button type="submit" class="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-lg shadow-blue-600/25 transition cursor-pointer mt-2">
            Log In to Portal <i class="fa-solid fa-arrow-right ml-1.5"></i>
          </button>
        </form>

        <form id="signup-form" onsubmit="handleSignup(event)" class="space-y-3.5 hidden">
          <div class="mb-2">
            <h3 class="text-xl font-bold text-slate-900">Create Account</h3>
            <p class="text-sm text-slate-500">Register with your School ID, Email, Year, and Course.</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">School ID <span class="text-red-500">*</span></label>
              <input type="text" id="reg-school-id" required placeholder="e.g. 2026-0042" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Role <span class="text-red-500">*</span></label>
              <select id="reg-role" onchange="toggleRegRoleFields()" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                <option value="student">Student</option>
                <option value="faculty">Faculty (Admin)</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Email Address <span class="text-red-500">*</span></label>
            <input type="email" id="reg-email" required placeholder="name@school.edu" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Full Name <span class="text-red-500">*</span></label>
            <input type="text" id="reg-fullname" required placeholder="e.g. James Obcianal" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Year Level <span class="text-red-500">*</span></label>
              <select id="reg-year" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year" selected>3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="N/A (Faculty)">N/A (Faculty)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Course / Dept <span class="text-red-500">*</span></label>
              <input type="text" id="reg-course" required placeholder="e.g. BSIT / BSCS" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Password <span class="text-red-500">*</span></label>
              <input type="password" id="reg-password" required minlength="6" placeholder="Min. 6 characters" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Confirm Password <span class="text-red-500">*</span></label>
              <input type="password" id="reg-confirm-password" required minlength="6" placeholder="Re-enter password" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
          <button type="submit" class="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-lg shadow-teal-600/25 transition cursor-pointer mt-2">
            Create Account <i class="fa-solid fa-check ml-1.5"></i>
          </button>
        </form>
      </div>
    </div>
  </div>

  <!-- MAIN APP SHELL -->
  <div id="app-view" class="hidden min-h-screen flex">
    <div id="sidebar-backdrop" onclick="toggleMobileSidebar(false)" class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 hidden lg:hidden"></div>
    <aside id="sidebar" class="fixed lg:sticky top-0 left-0 z-50 h-screen w-72 transform -translate-x-full lg:translate-x-0 transition-transform duration-200 ease-out flex flex-col shrink-0"></aside>

    <div id="main-wrapper" class="flex-1 flex flex-col min-w-0">
      <header id="topbar" class="sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 border-b">
        <div class="flex items-center gap-3 min-w-0">
          <button onclick="toggleMobileSidebar(true)" class="lg:hidden p-2 rounded-xl border border-slate-300/60 hover:bg-slate-200/50 transition cursor-pointer" aria-label="Open menu">
            <i class="fa-solid fa-bars"></i>
          </button>
          <div class="min-w-0">
            <h2 id="page-title" class="text-lg sm:text-xl font-bold truncate">Dashboard</h2>
            <p id="page-subtitle" class="text-xs opacity-75 truncate">Welcome back</p>
          </div>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <div class="relative">
            <button id="notif-bell-btn" onclick="toggleNotifDropdown()" class="relative p-2.5 rounded-xl border transition cursor-pointer" title="Overdue Notifications">
              <i class="fa-solid fa-bell"></i>
              <span id="notif-bell-badge" class="hidden absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow pulse-dot">0</span>
            </button>
            <div id="notif-dropdown" class="hidden absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
              <div class="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span class="text-sm font-bold text-slate-900"><i class="fa-solid fa-triangle-exclamation text-red-500 mr-1.5"></i> Overdue Alerts</span>
                <button onclick="toggleNotifDropdown()" class="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">Close</button>
              </div>
              <div id="notif-dropdown-list" class="max-h-72 overflow-y-auto divide-y divide-slate-100"></div>
            </div>
          </div>

          <div id="topbar-user-pill" class="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full border">
            <div id="topbar-avatar" class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"></div>
            <div class="text-left leading-tight">
              <div id="topbar-user-name" class="text-xs font-semibold"></div>
              <div id="topbar-user-id" class="text-[10px] opacity-75"></div>
            </div>
          </div>
        </div>
      </header>

      <div id="overdue-banner" class="hidden px-4 sm:px-6 lg:px-8 pt-4"></div>
      <main id="content-area" class="flex-1 p-4 sm:p-6 lg:p-8 fade-in"></main>

      <footer class="px-4 sm:px-6 lg:px-8 py-4 border-t text-xs opacity-70 flex flex-wrap items-center justify-between gap-2">
        <span>&copy; 2026 EquipTrack &bull; MySQL Database: <code>equipment_borrowing</code></span>
      </footer>
    </div>
  </div>

  <!-- Borrow Equipment Modal -->
  <div id="borrow-modal" class="fixed inset-0 z-[70] hidden items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
    <div class="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden fade-in">
      <div class="px-6 py-4 bg-gradient-to-r from-blue-600 to-teal-500 text-white flex items-center justify-between">
        <div>
          <h3 class="font-bold text-lg">Borrow Equipment</h3>
          <p class="text-xs text-blue-100">Schedule your exact return date &amp; time</p>
        </div>
        <button onclick="closeBorrowModal()" class="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <form onsubmit="submitBorrow(event)" class="p-6 space-y-4">
        <input type="hidden" id="borrow-equip-id" />
        <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h4 id="borrow-equip-name" class="font-bold text-slate-900"></h4>
              <p id="borrow-equip-meta" class="text-xs text-slate-500 mt-0.5"></p>
            </div>
            <span id="borrow-equip-status" class="text-xs font-semibold px-2.5 py-1 rounded-full"></span>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Qty <span class="text-red-500">*</span></label>
            <input type="number" id="borrow-qty" min="1" value="1" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Return Date &amp; Time <span class="text-red-500">*</span></label>
            <input type="datetime-local" id="borrow-due-datetime" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
        <p id="borrow-due-preview" class="text-xs font-semibold text-blue-700"></p>
        <div>
          <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Purpose</label>
          <input type="text" id="borrow-purpose" placeholder="e.g. IT301 Capstone Defense" class="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>
        <div class="flex gap-3 pt-1">
          <button type="button" onclick="closeBorrowModal()" class="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 cursor-pointer">Confirm Borrow</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add Equipment Modal -->
  <div id="add-equip-modal" class="fixed inset-0 z-[70] hidden items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
    <div class="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden fade-in">
      <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
        <div>
          <h3 class="font-bold text-lg"><i class="fa-solid fa-plus-circle text-amber-400 mr-2"></i>Add New Equipment</h3>
          <p class="text-xs text-slate-400">Inserts into the <code>equipment</code> table</p>
        </div>
        <button onclick="closeAddEquipModal()" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <form onsubmit="submitAddEquipment(event)" class="p-6 space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Equipment Name <span class="text-red-500">*</span></label>
            <input type="text" id="new-equip-name" required placeholder="e.g. Epson EB-X06 Projector" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Category <span class="text-red-500">*</span></label>
            <select id="new-equip-category" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
              <option value="Projectors & AV">Projectors &amp; AV</option>
              <option value="Laptops & Computing">Laptops &amp; Computing</option>
              <option value="Cameras & Media">Cameras &amp; Media</option>
              <option value="Networking & Lab">Networking &amp; Lab</option>
              <option value="Accessories & Cables">Accessories &amp; Cables</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Quantity <span class="text-red-500">*</span></label>
            <input type="number" id="new-equip-qty" min="1" value="1" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Condition Status <span class="text-red-500">*</span></label>
            <select id="new-equip-status" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Needs Repair">Needs Repair</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Description</label>
            <textarea id="new-equip-desc" rows="2" placeholder="Specs, included cables, or handling notes..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"></textarea>
          </div>
        </div>
        <div class="flex gap-3 pt-2">
          <button type="button" onclick="closeAddEquipModal()" class="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 cursor-pointer">Save Equipment</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Borrower / User Personal Info Modal (Faculty/Admin) -->
  <div id="user-info-modal" class="fixed inset-0 z-[70] hidden items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
    <div class="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden fade-in">
      <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
        <div>
          <h3 class="font-bold text-lg"><i class="fa-solid fa-id-card text-amber-400 mr-2"></i>Personal Info</h3>
          <p class="text-xs text-slate-400">Account &amp; borrowing summary</p>
        </div>
        <button onclick="closeUserInfoModal()" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div id="user-info-body" class="p-6 space-y-3 text-sm text-slate-700"></div>
    </div>
  </div>

  <script>
    window.INITIAL_USER = <?= json_encode($initialUser) ?>;
  </script>
  <script src="app.js"></script>
</body>
</html>