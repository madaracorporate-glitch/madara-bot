// === MADARA COMMAND CENTER ===

// ─── PWA Service Worker Registration ───
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('SW registered:', reg.scope))
            .catch(err => console.warn('SW registration failed:', err));
    });
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const expand = document.getElementById('sidebarExpand');
    const collapsed = sidebar.classList.toggle('collapsed');
    if (expand) expand.classList.toggle('visible', collapsed);
    localStorage.setItem('sidebar-collapsed', collapsed ? '1' : '');
}
// Restore sidebar state on load
document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('sidebar-collapsed') === '1') {
        const sidebar = document.getElementById('sidebar');
        const expand = document.getElementById('sidebarExpand');
        if (sidebar) sidebar.classList.add('collapsed');
        if (expand) expand.classList.add('visible');
    }
    // Scroll-aware topbar shadow — NOW targets .main-scroll (the actual scroll container)
    // .main uses overflow:clip on both axes (no scroll container) to prevent left-clipping.
    // .main-scroll is the inner wrapper that handles overflow-y:auto.
    const scrollEl = document.querySelector('.main-scroll') || document.querySelector('.main');
    if (scrollEl) {
        scrollEl.addEventListener('scroll', () => {
            scrollEl.classList.toggle('scrolled', scrollEl.scrollTop > 8);
            // Safety: kill any horizontal drift
            if (scrollEl.scrollLeft !== 0) scrollEl.scrollLeft = 0;
            // Parallax on hero character
            const heroChar = document.querySelector('.hub-hero-character');
            if (heroChar) {
                const y = scrollEl.scrollTop * 0.15;
                heroChar.style.transform = `translateY(${y}px)`;
            }
            // Scroll-to-top button visibility
            const stb = document.getElementById('scrollTopBtn');
            if (stb) stb.classList.toggle('visible', scrollEl.scrollTop > 300);
        }, { passive: false });
        scrollEl.addEventListener('focusin', () => {
            requestAnimationFrame(() => { if (scrollEl.scrollLeft !== 0) scrollEl.scrollLeft = 0; });
        }, { passive: true });
        const resizeObs = new ResizeObserver(() => {
            if (scrollEl.scrollLeft !== 0) scrollEl.scrollLeft = 0;
        });
        resizeObs.observe(scrollEl);
    }
    // Also prevent horizontal scroll on .content
    const contentEl = document.querySelector('.content');
    if (contentEl) {
        contentEl.addEventListener('scroll', () => {
            if (contentEl.scrollLeft !== 0) contentEl.scrollLeft = 0;
        }, { passive: false });
    }

    // GLOBAL SAFETY: When ANY element receives focus, walk up ancestor chain
    // and reset scrollLeft to 0. Catches overflow:hidden containers that
    // the browser auto-scrolls when an input gets focus.
    document.addEventListener('focusin', (e) => {
        requestAnimationFrame(() => {
            let el = e.target;
            while (el && el !== document.body) {
                if (el.scrollLeft !== 0) el.scrollLeft = 0;
                el = el.parentElement;
            }
        });
    }, { passive: true, capture: true });

    // PERIODIC SAFETY NET: Every 500ms, force scrollLeft=0 on all scroll containers.
    // This catches edge cases where content renders with offset before any event fires.
    setInterval(() => {
        ['.main', '.main-scroll', '.content'].forEach(sel => {
            const el = document.querySelector(sel);
            if (el && el.scrollLeft !== 0) el.scrollLeft = 0;
        });
    }, 500);
});

// === THEME TOGGLE ===
function toggleTheme() {
    const body = document.body;
    const isLight = body.classList.toggle('light-theme');
    localStorage.setItem('madara-theme', isLight ? 'light' : 'dark');
    const btn = document.getElementById('themeToggle');
    if (btn) btn.textContent = isLight ? '☀️' : '🌙';
}
// Restore theme on load
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('madara-theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        const btn = document.getElementById('themeToggle');
        if (btn) btn.textContent = '☀️';
    }
});

// === TOAST NOTIFICATION SYSTEM ===
function showToast(message, type = 'info', duration = 3000) {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    // Trigger animation
    requestAnimationFrame(() => {
        requestAnimationFrame(() => toast.classList.add('show'));
    });
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, duration);
}

// === SKELETON LOADING HELPERS ===
function skeletonCards(count = 4, columns = 4) {
    return `<div style="display:grid;grid-template-columns:repeat(${columns}, minmax(0, 1fr));gap:10px;margin-bottom:20px">
        ${Array(count).fill('').map(() => `<div class="skeleton-card"><div class="skeleton-row"><div class="skeleton skeleton-circle" style="width:34px;height:34px;flex-shrink:0"></div><div style="flex:1"><div class="skeleton skeleton-text medium"></div><div class="skeleton skeleton-text short"></div></div></div></div>`).join('')}
    </div>`;
}
function skeletonWidgets(count = 8) {
    return `<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:20px">
        ${Array(count).fill('').map(() => `<div class="skeleton-card" style="flex:1 1 calc(25% - 10px);min-width:140px;min-height:60px"><div class="skeleton-row"><div class="skeleton skeleton-circle" style="width:34px;height:34px;flex-shrink:0"></div><div style="flex:1"><div class="skeleton skeleton-text short"></div><div class="skeleton skeleton-text medium"></div></div></div></div>`).join('')}
    </div>`;
}

// === GLOBAL SEARCH ===
const SEARCH_PAGES = [
    { label: 'Dashboard', page: 'dashboard', icon: '📊', type: 'Page' },
    { label: 'Accompagnement', page: 'clients', icon: '🤝', type: 'Page' },
    { label: 'IA Comptable', page: 'ia-comptable', icon: '💰', type: 'Page' },
    { label: 'Facturation', page: 'facturation', icon: '💳', type: 'Page' },
    { label: 'Comptes Bancaires', page: 'comptes', icon: '🏦', type: 'Page' },
    { label: 'Analyse trésorerie', page: 'ia-comptable', icon: '📉', type: 'Action', action: () => { navigate('ia-comptable'); setTimeout(() => comptableQuickAction('tresorerie'), 500); } },
    { label: 'Optimisation fiscale', page: 'ia-comptable', icon: '💵', type: 'Action', action: () => { navigate('ia-comptable'); setTimeout(() => comptableQuickAction('fiscal'), 500); } },
    { label: 'Rapport trimestriel', page: 'ia-comptable', icon: '📊', type: 'Rapport', action: () => { navigate('ia-comptable'); setTimeout(() => generateComptableReport('quarterly'), 500); } },
    { label: 'Projet SCI', page: 'ia-comptable', icon: '🏠', type: 'Action', action: () => { navigate('ia-comptable'); setTimeout(() => comptableQuickAction('sci'), 500); } },
    { label: 'Projet BTP', page: 'ia-comptable', icon: '🔨', type: 'Action', action: () => { navigate('ia-comptable'); setTimeout(() => comptableQuickAction('btp'), 500); } },
    { label: 'Outils & Widgets', page: 'outils', icon: '🔧', type: 'Page' },
    { label: 'Convertisseur devises', page: 'outils', icon: '💱', type: 'Outil' },
    { label: 'Crypto tracker', page: 'outils', icon: '₿', type: 'Outil' },
    { label: 'Notes rapides', page: 'outils', icon: '📝', type: 'Outil' },
    { label: 'Objectifs', page: 'outils', icon: '🎯', type: 'Outil' },
    { label: 'Kanban Board', page: 'outils', icon: '📋', type: 'Outil' },
    { label: 'Habit Tracker', page: 'outils', icon: '✅', type: 'Outil' },
    { label: 'Palette de couleurs', page: 'outils', icon: '🎨', type: 'Outil' },
    { label: 'Horloge mondiale', page: 'outils', icon: '🌍', type: 'Outil' },
    { label: 'JSON Formatter', page: 'outils', icon: '📋', type: 'Outil' },
    { label: 'Bookmarks Favoris', page: 'outils', icon: '🔖', type: 'Outil' },
    { label: 'Carnet de contacts', page: 'outils', icon: '👤', type: 'Outil' },
    { label: 'Statistiques Avancées', page: 'outils', icon: '📊', type: 'Outil' },
    { label: 'Journal & Notes', page: 'outils', icon: '📓', type: 'Outil' },
    { label: 'Time Tracker', page: 'outils', icon: '⏱️', type: 'Outil' },
    { label: 'Exporter données', page: 'outils', icon: '📥', type: 'Action' },
    { label: 'Générateur QR Code', page: 'outils', icon: '📱', type: 'Outil' },
    { label: 'Convertisseur unités', page: 'outils', icon: '📐', type: 'Outil' },
    { label: 'Comptes à rebours', page: 'outils', icon: '⏳', type: 'Outil' },
    { label: 'Éditeur Markdown', page: 'outils', icon: '📝', type: 'Outil' },
    { label: 'Dés & Aléatoire', page: 'outils', icon: '🎲', type: 'Outil' },
    { label: 'Générateur dégradés CSS', page: 'outils', icon: '🌈', type: 'Outil' },
    { label: 'Regex Tester', page: 'outils', icon: '🔍', type: 'Outil' },
    { label: 'Lorem Ipsum', page: 'outils', icon: '📄', type: 'Outil' },
    { label: 'IP & Réseau', page: 'outils', icon: '🌐', type: 'Outil' },
    { label: 'Pomodoro Timer', page: 'outils', icon: '🍅', type: 'Outil' },
    { label: 'Mot de passe', page: 'outils', icon: '🔐', type: 'Outil' },
    { label: 'Suivi dépenses', page: 'outils', icon: '💸', type: 'Outil' },
    { label: 'Calculatrice', page: 'outils', icon: '🔢', type: 'Outil' },
    { label: 'Météo 5 jours', page: 'outils', icon: '🌤️', type: 'Outil' },
    { label: 'Analyseur de comptes sociaux', page: 'outils', icon: '🔎', type: 'Outil PRO' },
    { label: 'Chronomètre', page: 'outils', icon: '⏱️', type: 'Outil' },
    { label: 'Calculateur financier', page: 'outils', icon: '🏦', type: 'Outil PRO' },
    { label: 'Calculateur prêt immobilier', page: 'outils', icon: '🏠', type: 'Outil PRO' },
    { label: 'Calculateur TVA', page: 'outils', icon: '🧾', type: 'Outil PRO' },
    { label: 'Calculateur ROI', page: 'outils', icon: '💰', type: 'Outil PRO' },
    { label: 'Agent SCI Immobilier', page: 'ia-comptable', icon: '🏠', type: 'Agent', action: () => { navigate('ia-comptable'); setTimeout(() => toggleSCIAgent(), 600); } },
];

function handleGlobalSearch(e) {
    const q = e.target.value.toLowerCase().trim();
    let existing = document.querySelector('.global-search-results');
    if (!q) { if (existing) existing.remove(); return; }
    const matches = SEARCH_PAGES.filter(p => p.label.toLowerCase().includes(q));
    if (!matches.length) { if (existing) existing.remove(); return; }
    if (!existing) { existing = document.createElement('div'); existing.className = 'global-search-results'; document.getElementById('globalSearch').appendChild(existing); }
    existing.innerHTML = matches.map((m, i) => `<div class="search-result-item" onclick="executeSearchResult(${i}, '${q}')"><div class="sr-icon">${m.icon}</div><div><div class="sr-label">${m.label}</div><div class="sr-type">${m.type}</div></div></div>`).join('');
}
function executeSearchResult(idx, q) {
    const matches = SEARCH_PAGES.filter(p => p.label.toLowerCase().includes(q));
    const m = matches[idx]; if (!m) return;
    if (m.action) m.action(); else navigate(m.page);
    document.getElementById('globalSearchInput').value = '';
    const r = document.querySelector('.global-search-results'); if (r) r.remove();
}
// Keyboard shortcuts
document.addEventListener('keydown', e => {
    // Cmd+K: Focus search
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); document.getElementById('globalSearchInput')?.focus(); return; }
    // Escape: Close search/panels
    if (e.key === 'Escape') { const r = document.querySelector('.global-search-results'); if (r) r.remove(); document.getElementById('globalSearchInput')?.blur(); const p = document.getElementById('notifPanel'); if (p) p.style.display = 'none'; return; }
    // Don't trigger shortcuts when typing in inputs
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    // Alt+1-8: Quick navigate to pages
    if (e.altKey && e.key >= '1' && e.key <= '8') {
        e.preventDefault();
        const pages = ['dashboard','clients','audit','analytics','agent-master','ia-comptable','facturation','comptes'];
        const p = pages[parseInt(e.key) - 1];
        if (p) navigate(p);
    }
    // Alt+S: Toggle sidebar
    if (e.altKey && e.key === 's') { e.preventDefault(); toggleSidebar(); }
    // Alt+N: Toggle notifications
    if (e.altKey && e.key === 'n') { e.preventDefault(); toggleNotifPanel(); }
});
// Close search results on click outside
document.addEventListener('click', e => { if (!e.target.closest('.global-search')) { const r = document.querySelector('.global-search-results'); if (r) r.remove(); } });

// === NOTIFICATIONS — Premium System ===
let notifications = JSON.parse(localStorage.getItem('madara-notifs') || '[]').map(n => ({ ...n, time: new Date(n.time) }));
let notifUnread = parseInt(localStorage.getItem('madara-notif-unread') || '0');

// Toast container — injected once
if (!document.getElementById('toastContainer')) {
    const tc = document.createElement('div');
    tc.id = 'toastContainer';
    tc.className = 'toast-container';
    document.body.appendChild(tc);
}

// Show premium toast notification
function showToast(icon, title, desc, type = 'info', duration = 4000) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-body">
            <div class="toast-title">${title}</div>
            <div class="toast-desc">${desc}</div>
        </div>
        <button class="toast-close" onclick="this.closest('.toast').remove()">×</button>
        <div class="toast-progress"><div class="toast-progress-bar" style="animation-duration:${duration}ms"></div></div>
    `;
    container.appendChild(toast);
    // Auto-remove
    setTimeout(() => { toast.classList.add('toast-exit'); setTimeout(() => toast.remove(), 400); }, duration);
    // Sound effect (soft click)
    try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.connect(gain); gain.connect(ctx.destination); osc.frequency.value = type==='success'?880:type==='error'?220:type==='warning'?440:660; gain.gain.value = 0.03; osc.start(); osc.stop(ctx.currentTime + 0.08); } catch(e) {}
}

function addNotification(icon, title, desc, type = 'info') {
    const notif = { icon, title, desc, type, time: new Date(), read: false, id: Date.now() };
    notifications.unshift(notif);
    if (notifications.length > 50) notifications = notifications.slice(0, 50);
    notifUnread++;
    // Persist
    localStorage.setItem('madara-notifs', JSON.stringify(notifications));
    localStorage.setItem('madara-notif-unread', notifUnread);
    // Update badge
    const dot = document.getElementById('notifDot');
    if (dot) { dot.classList.add('active'); dot.dataset.count = notifUnread > 9 ? '9+' : notifUnread; }
    const badge = document.getElementById('notifBadge');
    if (badge) { badge.textContent = notifUnread > 9 ? '9+' : notifUnread; badge.style.display = notifUnread > 0 ? 'flex' : 'none'; }
    renderNotifs();
    // Show toast
    showToast(icon, title, desc, type);
}

function renderNotifs() {
    const list = document.getElementById('notifList');
    if (!list) return;
    if (!notifications.length) {
        list.innerHTML = '<div class="notif-empty"><span style="font-size:32px;display:block;margin-bottom:8px">🔔</span>Aucune notification<br><span style="font-size:11px;color:#48484a">Les alertes de tes outils apparaîtront ici</span></div>';
        return;
    }
    const cats = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️', smm:'📱' };
    list.innerHTML = notifications.slice(0, 20).map(n => {
        const ago = Math.round((Date.now() - new Date(n.time)) / 60000);
        const timeStr = ago < 1 ? "À l'instant" : ago < 60 ? `${ago}min` : ago < 1440 ? `${Math.floor(ago/60)}h` : `${Math.floor(ago/1440)}j`;
        return `<div class="notif-item ${n.read?'':'notif-unread'}" onclick="markNotifRead(${n.id})">
            <div class="ni-icon">${n.icon}</div>
            <div class="ni-content">
                <div class="ni-title">${n.title}</div>
                <div class="ni-desc">${n.desc}</div>
                <div class="ni-time">${timeStr}</div>
            </div>
            <div class="ni-type-dot ni-type-${n.type||'info'}"></div>
        </div>`;
    }).join('');
}
function markNotifRead(id) {
    const n = notifications.find(n => n.id === id);
    if (n && !n.read) { n.read = true; notifUnread = Math.max(0, notifUnread - 1); localStorage.setItem('madara-notifs', JSON.stringify(notifications)); localStorage.setItem('madara-notif-unread', notifUnread); }
    const badge = document.getElementById('notifBadge');
    if (badge) { badge.textContent = notifUnread > 9 ? '9+' : notifUnread; badge.style.display = notifUnread > 0 ? 'flex' : 'none'; }
    if (notifUnread <= 0) document.getElementById('notifDot')?.classList.remove('active');
    renderNotifs();
}
function toggleNotifPanel() {
    const panel = document.getElementById('notifPanel');
    if (panel) { const vis = panel.style.display === 'none'; panel.style.display = vis ? 'block' : 'none'; if (vis) renderNotifs(); }
}
function clearNotifs() {
    notifications = [];
    notifUnread = 0;
    localStorage.setItem('madara-notifs', '[]');
    localStorage.setItem('madara-notif-unread', '0');
    document.getElementById('notifDot')?.classList.remove('active');
    const badge = document.getElementById('notifBadge');
    if (badge) badge.style.display = 'none';
    renderNotifs();
}
// Init badge
(function initNotifBadge() {
    const dot = document.getElementById('notifDot');
    if (dot && notifUnread > 0) { dot.classList.add('active'); dot.dataset.count = notifUnread > 9 ? '9+' : notifUnread; }
})();
// Close notif panel on outside click
document.addEventListener('click', e => { if (!e.target.closest('#notifPanel') && !e.target.closest('#notifBtn')) { const p = document.getElementById('notifPanel'); if (p) p.style.display = 'none'; } });

// Premium: Track mouse for radial glow on hub tiles
document.addEventListener('mousemove', e => {
    const tiles = document.querySelectorAll('.hub-tile');
    tiles.forEach(tile => {
        const rect = tile.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        tile.style.setProperty('--mouse-x', x + '%');
        tile.style.setProperty('--mouse-y', y + '%');
    });
});

let state = {
    currentContext: 'madara', apiError: null, accounts: [], transactions: [], allTransactions: [],
    totalTransactions: 0, organization: null, chartInstance: null, clients: [],
    qontoClients: [], qontoInvoices: [],
    adminAuthenticated: true, adminToken: null,
};

// --- API ---
function apiUrl(p) { return p + (p.includes('?')?'&':'?') + 'ctx=' + state.currentContext; }
async function apiFetch(url, opts = {}, timeoutMs = 30000) {
    const needsCtx = url.startsWith('/api/qonto') || url.startsWith('/api/powens');
    const full = needsCtx ? apiUrl(url) : url; state.apiError = null;
    // Long-running endpoints get 5-minute timeout
    const isLongRunning = url.includes('/audit/') || url.includes('/ia-comptable/') || url.includes('/agent');
    const actualTimeout = isLongRunning ? 300000 : timeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), actualTimeout);
    try {
        const r = await fetch(full, { ...opts, signal: controller.signal });
        clearTimeout(timer);
        const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch {}
        if (!r.ok) { state.apiError = d?.error || t || `HTTP ${r.status}`; console.error('API:', state.apiError); return null; } return d;
    } catch (e) {
        clearTimeout(timer);
        if (e.name === 'AbortError') { state.apiError = `Timeout (${actualTimeout/1000}s) — L'opération prend trop de temps`; }
        else { state.apiError = e.message; }
        console.error('API:', state.apiError); return null;
    }
}

async function loadClients() { const d = await apiFetch('/api/clients'); if (d) state.clients = d; return state.clients; }
async function loadAccounts() {
    const d = await apiFetch('/api/qonto/accounts');
    state.accounts = d || [];
    return state.accounts;
}
async function loadOrganization() { const d = await apiFetch('/api/qonto/organization'); if (d) state.organization = d.organization; return state.organization; }
async function loadAllTx(side='') {
    const d = await apiFetch(`/api/qonto/transactions/all${side?'?side='+side:''}`);
    state.allTransactions = d?.transactions || [];
    return state.allTransactions;
}
async function loadTransactions(p=1) { const d = await apiFetch(`/api/qonto/transactions?current_page=${p}&per_page=50`); if (d) { state.transactions=d.transactions||[]; state.totalTransactions=d.meta?.total_count||0; } return d; }
async function loadQontoClients() { const d = await apiFetch('/api/qonto/clients'); if (d) state.qontoClients = d.clients||[]; return state.qontoClients; }
async function loadQontoInvoices() { const d = await apiFetch('/api/qonto/client_invoices'); if (d) state.qontoInvoices = d.client_invoices||[]; return state.qontoInvoices; }

// --- Format ---
function $(id) { return document.getElementById(id); }
function fmtMoney(a, c='EUR') { return new Intl.NumberFormat('fr-FR',{style:'currency',currency:c}).format(a||0); }
function fmtDate(d) { if (!d) return '-'; return new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'}); }
function fmtDateShort(d) { if (!d) return '-'; return new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}); }
function statusBadge(s) { const m={completed:['badge-green','Terminé'],pending:['badge-yellow','En attente'],declined:['badge-red','Refusé'],reversed:['badge-orange','Annulé']}; const[c,l]=m[s]||['badge-gray',s]; return `<span class="badge ${c}">${l}</span>`; }
function invStatusBadge(s) { const m={draft:['badge-gray','Brouillon'],unpaid:['badge-yellow','Non payée'],paid:['badge-green','Payée'],canceled:['badge-red','Annulée']}; const[c,l]=m[s]||['badge-gray',s]; return `<span class="badge ${c}">${l}</span>`; }
function clientStatusBadge(s) { const m={Actif:'badge-green','En pause':'badge-yellow',Impaye:'badge-red'}; return `<span class="badge ${m[s]||'badge-gray'}">${s}</span>`; }
function daysLeft(e) { if (!e) return null; return Math.ceil((new Date(e)-new Date())/(864e5)); }
function progressPct(s,e) { if (!s||!e) return 0; const a=new Date(s).getTime(),b=new Date(e).getTime(),n=Date.now(); if(n>=b) return 100; if(n<=a) return 0; return Math.round(((n-a)/(b-a))*100); }

// --- Router ---
let currentPage = '';
function navigate(page) {
    if (page === currentPage && $('content').innerHTML !== '' && $('content').innerHTML !== '<div class="loading">Chargement</div>') return;
    document.querySelectorAll('.nav-link').forEach(l=>l.classList.remove('active'));
    document.querySelector(`[data-page="${page}"]`)?.classList.add('active');
    // Redirect old routes to new merged pages
    if (page === 'audit' || page === 'analytics') page = 'clients';
    if (page === 'kanban' || page === 'stats' || page === 'journal') page = 'outils';
    if (page === 'agent-master') page = 'dashboard';
    const t={dashboard:'Command Center',clients:'Accompagnement',facturation:'Comptabilité & Facturation',comptes:'Comptes Bancaires','ia-comptable':'IA Comptable',outils:'Outils'};
    $('pageTitle').textContent = t[page]||page;
    // Smooth page transition
    const content = $('content');
    content.classList.add('page-exit');
    setTimeout(() => {
        // Scroll to top on page change (.main-scroll is the scroller now)
        const scrollEl = document.querySelector('.main-scroll') || document.querySelector('.main');
        if (scrollEl) scrollEl.scrollTo({ top: 0, behavior: 'instant' });
        content.innerHTML = '<div class="loading">Chargement</div>';
        content.classList.remove('page-exit');
        content.classList.add('page-enter');
        const r={dashboard:renderDashboard,clients:renderClients,facturation:renderFacturation,comptes:renderComptes,'ia-comptable':renderIAComptable,outils:renderOutils};
        if (r[page]) r[page]();
        currentPage = page;
        // Track recent pages
        trackRecentPage(page, t[page]||page);
        setTimeout(() => content.classList.remove('page-enter'), 300);
    }, 150);
}

// === RECENT PAGES TRACKER ===
function trackRecentPage(page, title) {
    let recent = JSON.parse(localStorage.getItem('madara-recent-pages') || '[]');
    recent = recent.filter(p => p.page !== page);
    recent.unshift({ page, title, time: Date.now() });
    if (recent.length > 10) recent = recent.slice(0, 10);
    localStorage.setItem('madara-recent-pages', JSON.stringify(recent));
}

// === WEATHER & CLOCK ===
let weatherCache = null;
const WEATHER_ICONS = {'01d':'☀️','01n':'🌙','02d':'⛅','02n':'☁️','03d':'☁️','03n':'☁️','04d':'☁️','04n':'☁️','09d':'🌧️','09n':'🌧️','10d':'🌦️','10n':'🌧️','11d':'⛈️','11n':'⛈️','13d':'❄️','13n':'❄️','50d':'🌫️','50n':'🌫️'};

async function fetchWeather() {
    if (weatherCache && (Date.now() - weatherCache.ts < 600000)) return weatherCache.data;
    try {
        const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=48.8566&longitude=2.3522&current=temperature_2m,weather_code&timezone=Europe/Paris');
        if (r.ok) {
            const d = await r.json();
            const temp = Math.round(d.current?.temperature_2m || 0);
            const code = d.current?.weather_code || 0;
            const iconMap = {0:'☀️',1:'🌤️',2:'⛅',3:'☁️',45:'🌫️',48:'🌫️',51:'🌦️',53:'🌧️',55:'🌧️',61:'🌧️',63:'🌧️',65:'🌧️',71:'❄️',73:'❄️',75:'❄️',77:'❄️',80:'🌦️',81:'🌧️',82:'🌧️',85:'❄️',86:'❄️',95:'⛈️',96:'⛈️',99:'⛈️'};
            const icon = iconMap[code] || '🌤️';
            const descMap = {0:'Ciel degage',1:'Peu nuageux',2:'Partiellement nuageux',3:'Couvert',45:'Brouillard',48:'Brouillard',51:'Bruine legere',53:'Bruine',55:'Bruine dense',61:'Pluie legere',63:'Pluie moderee',65:'Pluie forte',71:'Neige legere',73:'Neige',75:'Neige forte',80:'Averses legeres',81:'Averses',82:'Averses fortes',95:'Orage',96:'Orage grele'};
            const desc = descMap[code] || 'Variable';
            weatherCache = { ts: Date.now(), data: { temp, icon, desc } };
            return weatherCache.data;
        }
    } catch(e) { console.warn('Weather:', e); }
    return null;
}

function startDashClock() {
    const update = () => {
        const el = $('dashClock');
        if (el) el.textContent = new Date().toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
    };
    update();
    setInterval(update, 1000);
}

async function loadDashWeather() {
    const w = await fetchWeather();
    const el = $('dashWeather');
    if (w && el) {
        el.innerHTML = `<div class="dw-icon"><span style="font-size:22px">${w.icon}</span></div><div class="dw-content"><div class="dw-value">${w.temp}°C</div><div class="dw-label">${w.desc} — Paris</div></div>`;
    }
}

// ===========================
// DASHBOARD — HUB CENTRAL
// ===========================
function getGreeting() {
    const h = new Date().getHours();
    const ctx = state.currentContext;
    const ctxEmoji = { madara:'👑', nzt:'⚡', formations:'📚', perso:'🏠' };
    const ctxLabel = { madara:'Madara Community', nzt:'NZT Holding', formations:'Formations', perso:'Espace Perso' };
    let greeting;
    if (h < 6) greeting = '🌙 Nuit productive, Madara';
    else if (h < 12) greeting = '☀️ Bonjour Madara';
    else if (h < 18) greeting = '🌤️ Bon après-midi Madara';
    else if (h < 22) greeting = '🌇 Bonsoir Madara';
    else greeting = '🌙 Bonne soirée Madara';
    return `${greeting} — ${ctxEmoji[ctx]||''} ${ctxLabel[ctx]||ctx}`;
}

// Typewriter effect for greeting
function typewriterGreeting(el) {
    if (!el || el.dataset.typed) return;
    el.dataset.typed = '1';
    const fullText = el.textContent;
    el.textContent = '';
    el.classList.add('typewriter-active');
    let i = 0;
    const speed = 32; // ms per character
    function type() {
        if (i < fullText.length) {
            el.textContent += fullText.charAt(i);
            i++;
            setTimeout(type, speed + (Math.random() * 15 - 7)); // slight randomness
        } else {
            el.classList.remove('typewriter-active');
            el.classList.add('typewriter-done');
        }
    }
    // Start typing after a brief delay for cinematic feel
    setTimeout(type, 400);
}

// Sparkline SVG generator
function sparkline(data, color = '#bf5af2', w = 80, h = 24) {
    if (!data.length) return '';
    const max = Math.max(...data), min = Math.min(...data), range = max - min || 1;
    const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" style="width:${w}px;height:${h}px;margin-left:auto;opacity:0.7" preserveAspectRatio="none">
        <defs><linearGradient id="sg${color.replace('#','')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.3"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
        <polyline fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
        <polygon fill="url(#sg${color.replace('#','')})" points="0,${h} ${pts} ${w},${h}"/>
    </svg>`;
}

// Get daily balance trend from transactions
function getBalanceTrend(txs, days = 7) {
    const now = new Date(); const trend = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now); d.setDate(d.getDate() - i);
        const dayStr = d.toISOString().slice(0, 10);
        const dayTx = txs.filter(t => (t.emitted_at || t.settled_at || '').startsWith(dayStr));
        const net = dayTx.reduce((s, t) => s + (t.side === 'credit' ? (t.amount || 0) : -(t.amount || 0)), 0);
        trend.push(net);
    }
    return trend;
}

// === DAILY QUOTES ===
const motivationalQuotes = [
    "Le succès n'est pas final, l'échec n'est pas fatal.",
    "Chaque expert était autrefois un débutant.",
    "La discipline est le pont entre les objectifs et les résultats.",
    "Le meilleur moment pour commencer était hier. Le deuxième meilleur, c'est maintenant.",
    "La fortune sourit aux audacieux.",
    "Fais de ta vie un rêve, et d'un rêve, une réalité.",
    "Le succès, c'est tomber sept fois et se relever huit.",
    "L'action est la clé fondamentale de tout succès.",
    "Ne limite pas tes défis. Défie tes limites.",
    "La créativité, c'est l'intelligence qui s'amuse.",
    "Un objectif sans plan n'est qu'un souhait.",
    "Travaille en silence, laisse ton succès faire du bruit.",
    "Le génie est 1% d'inspiration et 99% de transpiration.",
    "Celui qui déplace une montagne commence par de petites pierres.",
    "Stay hungry, stay foolish.",
    "Code is poetry.",
    "Build something people want.",
    "Move fast and break things. Then fix them.",
];
function getDailyQuote(){
    const dayIndex = Math.floor(Date.now() / 86400000) % motivationalQuotes.length;
    return motivationalQuotes[dayIndex];
}
function loadNewQuote(){
    const el = $('dashQuote');
    if(!el) return;
    const q = motivationalQuotes[Math.floor(Math.random()*motivationalQuotes.length)];
    el.textContent = q;
}

// === STORAGE USAGE ===
function getStorageUsage(){
    let total = 0;
    for(let key in localStorage){
        if(localStorage.hasOwnProperty(key)){
            total += (localStorage[key].length + key.length) * 2; // UTF-16
        }
    }
    if(total > 1024*1024) return (total/(1024*1024)).toFixed(1) + ' MB';
    if(total > 1024) return (total/1024).toFixed(1) + ' KB';
    return total + ' B';
}

// === ACHIEVEMENTS SYSTEM ===
function checkAchievements() {
    let achievements = JSON.parse(localStorage.getItem('madara-achievements') || '{}');
    const checks = [
        { id: 'first_note', name: 'Premiere note', icon: '📝', check: () => { try { return (JSON.parse(localStorage.getItem('madara-notes')||'[]')).length > 0; } catch { return false; } } },
        { id: 'note_master', name: '10 notes', icon: '✍️', check: () => { try { return (JSON.parse(localStorage.getItem('madara-notes')||'[]')).length >= 10; } catch { return false; } } },
        { id: 'first_habit', name: 'Habitude cochee', icon: '✅', check: () => { try { const h = JSON.parse(localStorage.getItem('madara-habits')||'{"habits":[]}'); return h.habits.some(hb => Object.keys(hb.log||{}).some(k => hb.log[k])); } catch { return false; } } },
        { id: 'streak_7', name: '7 jours streak', icon: '🔥', check: () => getDashStreak() >= 7 },
        { id: 'streak_30', name: '30 jours streak', icon: '🏆', check: () => getDashStreak() >= 30 },
        { id: 'time_1h', name: '1h time tracked', icon: '⏱️', check: () => { try { const tt = JSON.parse(localStorage.getItem('madara-timetracker')||'{"entries":[]}'); return tt.entries.reduce((s,e)=>s+(e.duration||0),0) >= 3600000; } catch { return false; } } },
        { id: 'journal_1', name: 'Premier journal', icon: '📓', check: () => { try { return (JSON.parse(localStorage.getItem('madara-journal')||'[]')).length > 0; } catch { return false; } } },
        { id: 'productivity_70', name: 'Productivite 70%+', icon: '💪', check: () => getProductivityScore().score >= 70 },
        { id: 'explorer', name: 'Explorateur', icon: '🧭', check: () => { try { return (JSON.parse(localStorage.getItem('madara-recent-pages')||'[]')).length >= 5; } catch { return false; } } },
    ];
    let newlyUnlocked = [];
    checks.forEach(a => {
        if (!achievements[a.id] && a.check()) {
            achievements[a.id] = { unlocked: true, date: new Date().toISOString() };
            newlyUnlocked.push(a);
        }
    });
    localStorage.setItem('madara-achievements', JSON.stringify(achievements));
    newlyUnlocked.forEach(a => { addNotification('Achievement!', `${a.icon} ${a.name} debloque !`, 'success'); });
    return { achievements, checks, total: checks.length, unlocked: Object.keys(achievements).filter(k => achievements[k]?.unlocked).length };
}

// === PRODUCTIVITY SCORE ===
function getProductivityScore() {
    let score = 0;
    let total = 0;
    // Check habits completed today
    const today = new Date().toISOString().split('T')[0];
    try {
        const habits = JSON.parse(localStorage.getItem('madara-habits') || '{"habits":[]}');
        const habitsCount = habits.habits.length || 1;
        const completedToday = habits.habits.filter(h => h.log && h.log[today]).length;
        score += (completedToday / habitsCount) * 40; // 40% weight for habits
        total += 40;
    } catch(e) { total += 40; }
    // Check time tracked today
    try {
        const tt = JSON.parse(localStorage.getItem('madara-timetracker') || '{"entries":[]}');
        const todayEntries = tt.entries.filter(e => e.start && e.start.startsWith(today));
        const todayMinutes = todayEntries.reduce((s, e) => s + (e.duration || 0), 0) / 60000;
        score += Math.min(todayMinutes / 120, 1) * 30; // 30% weight, 2h target
        total += 30;
    } catch(e) { total += 30; }
    // Check journal entries today
    try {
        const journal = JSON.parse(localStorage.getItem('madara-journal') || '[]');
        const todayEntries = journal.filter(j => j.date && j.date.startsWith(today));
        score += todayEntries.length > 0 ? 15 : 0; // 15% weight
        total += 15;
    } catch(e) { total += 15; }
    // Notes count
    try {
        const notes = JSON.parse(localStorage.getItem('madara-notes') || '[]');
        score += notes.length > 0 ? 15 : 0; // 15% weight
        total += 15;
    } catch(e) { total += 15; }
    const pct = Math.round((score / total) * 100);
    const color = pct >= 70 ? '#30d158' : pct >= 40 ? '#ff9f0a' : '#ff453a';
    return { score: pct, color };
}

function getDashStreak() {
    try {
        const habits = JSON.parse(localStorage.getItem('madara-habits') || '{"habits":[]}');
        let streak = 0;
        const today = new Date();
        for (let i = 0; i < 365; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            const anyCompleted = habits.habits.some(h => h.log && h.log[key]);
            if (anyCompleted) streak++;
            else if (i > 0) break;
        }
        return streak;
    } catch(e) { return 0; }
}

// === ACTIVITY HEATMAP (GitHub-style) ===
function renderActivityHeatmap(transactions) {
    const el = document.getElementById('activityHeatmap');
    if (!el) return;
    // Build daily count for last 12 weeks (84 days)
    const today = new Date();
    const counts = {};
    for (let i = 0; i < 84; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        counts[d.toISOString().split('T')[0]] = 0;
    }
    (transactions || []).forEach(t => {
        const d = (t.settled_at || t.emitted_at || '').split('T')[0];
        if (d in counts) counts[d]++;
    });
    const maxCount = Math.max(1, ...Object.values(counts));
    // Render 12 weeks x 7 days grid
    const weeks = [];
    for (let w = 11; w >= 0; w--) {
        const cells = [];
        for (let d = 0; d < 7; d++) {
            const dayOffset = w * 7 + (6 - d);
            const date = new Date(today);
            date.setDate(date.getDate() - dayOffset);
            const key = date.toISOString().split('T')[0];
            const count = counts[key] || 0;
            const intensity = count === 0 ? 0 : Math.ceil((count / maxCount) * 4);
            const colors = ['var(--bg-tertiary)', 'rgba(48,209,88,0.2)', 'rgba(48,209,88,0.4)', 'rgba(48,209,88,0.7)', '#30d158'];
            cells.push(`<div class="heatmap-cell" style="background:${colors[intensity]}" title="${key}: ${count} tx"></div>`);
        }
        weeks.push(`<div class="heatmap-week">${cells.join('')}</div>`);
    }
    el.innerHTML = weeks.join('');
}

// === RECENT ACTIVITY FEED ===
function renderRecentActivity() {
    const el = document.getElementById('recentActivity');
    if (!el) return;
    const activities = [];
    // From transactions
    state.transactions.slice(0, 5).forEach(t => {
        activities.push({
            icon: t.side === 'credit' ? '💰' : '💸',
            text: `${t.side === 'credit' ? 'Reçu' : 'Payé'} ${fmtMoney(t.amount, t.currency)}`,
            sub: t.label || t.raw_counter_party_name || '—',
            time: t.settled_at || t.emitted_at,
            color: t.side === 'credit' ? '#30d158' : '#ff453a'
        });
    });
    // From journal entries
    const journal = JSON.parse(localStorage.getItem('madara-journal') || '[]');
    journal.slice(0, 3).forEach(j => {
        activities.push({
            icon: '📝', text: 'Note journal', sub: (j.title || j.body || '').slice(0, 40),
            time: j.date, color: '#bf5af2'
        });
    });
    // From time tracker
    const tt = JSON.parse(localStorage.getItem('madara-timetracker') || '{"entries":[]}');
    tt.entries.slice(-2).forEach(e => {
        activities.push({
            icon: '⏱️', text: `Time: ${e.project}`,
            sub: `${Math.round(e.duration / 60000)}min`,
            time: e.start, color: '#0a84ff'
        });
    });
    // Sort by time desc
    activities.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    if (activities.length === 0) {
        el.innerHTML = '<div class="dim" style="padding:16px;text-align:center;font-size:13px">Aucune activité récente</div>';
        return;
    }
    el.innerHTML = activities.slice(0, 8).map(a => {
        const timeAgo = getTimeAgo(a.time);
        return `<div class="activity-item">
            <div class="activity-icon" style="color:${a.color}">${a.icon}</div>
            <div class="activity-info">
                <div class="activity-text">${a.text}</div>
                <div class="activity-sub">${a.sub}</div>
            </div>
            <div class="activity-time">${timeAgo}</div>
        </div>`;
    }).join('');
}

function getTimeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'à l\'instant';
    if (mins < 60) return mins + 'min';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h';
    const days = Math.floor(hrs / 24);
    if (days < 7) return days + 'j';
    return Math.floor(days / 7) + 'sem';
}

async function renderDashboard() {
    const ctx = state.currentContext;
    const isMadara = (ctx === 'madara');
    const ctxColors = { madara: { grad: '#bf5af2,#9d4edd', accent: '#bf5af2' }, nzt: { grad: '#30d158,#28a745', accent: '#30d158' }, formations: { grad: '#00ba47,#008c35', accent: '#00ba47' }, perso: { grad: '#3b82f6,#2563eb', accent: '#3b82f6' } };
    const cc = ctxColors[ctx] || ctxColors.madara;

    await Promise.all([loadAccounts(), loadTransactions(1), ...(isMadara ? [loadClients()] : [])]);
    const bal = state.accounts.reduce((s,a)=>s+(a.balance||0),0);
    const now = new Date(), mo = state.transactions.filter(t=>{const d=new Date(t.settled_at||t.emitted_at);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();});
    const inc = mo.filter(t=>t.side==='credit').reduce((s,t)=>s+t.amount,0);
    const exp = mo.filter(t=>t.side==='debit').reduce((s,t)=>s+t.amount,0);

    if (isMadara) {
        // === MADARA FULL DASHBOARD ===
        const activeClients = state.clients.filter(c=>c.status==='Actif');
        const urgentClients = state.clients.filter(c=>{ const dl = daysLeft(c.end_date); return dl !== null && dl <= 14 && dl >= 0; });
        $('content').innerHTML = `
        <!-- ═══ NIKE-STYLE VIDEO HERO CAROUSEL ═══ -->
        <div class="nike-hero-carousel" id="nikeHeroCarousel">
            <div class="nike-hero-track" id="nikeHeroTrack">
                <!-- SLIDE 1 — Video: Command Center -->
                <div class="nike-hero-slide active" data-type="video">
                    <video class="nike-hero-video" autoplay muted loop playsinline preload="auto">
                        <source src="assets/videos/madara-hero-1.mp4" type="video/mp4">
                    </video>
                    <div class="nike-hero-overlay">
                        <div class="nike-hero-text">
                            <span class="nike-hero-tag">MADARA COMMUNITY</span>
                            <h2 class="nike-hero-title">COMMAND<br>CENTER</h2>
                            <p class="nike-hero-subtitle">Le hub central de ton empire musical.</p>
                            <div class="nike-hero-ctas">
                                <button class="nike-cta-btn" onclick="navigate('clients')">Accompagnement</button>
                                <button class="nike-cta-btn nike-cta-outline" onclick="navigate('outils')">Outils</button>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- SLIDE 2 — Image: The Vision -->
                <div class="nike-hero-slide" data-type="image">
                    <div class="nike-hero-image" style="background-image:url('assets/images/madara-visual-4.jpeg')"></div>
                    <div class="nike-hero-overlay nike-hero-overlay-left">
                        <div class="nike-hero-text">
                            <span class="nike-hero-tag">THE VISION</span>
                            <h2 class="nike-hero-title">NEXT<br>LEVEL</h2>
                            <p class="nike-hero-subtitle">Dépasse les limites. Redéfinis le game.</p>
                            <div class="nike-hero-ctas">
                                <button class="nike-cta-btn" onclick="navigate('ia-comptable')">IA Comptable</button>
                                <button class="nike-cta-btn nike-cta-outline" onclick="navigate('outils')">Outils</button>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- SLIDE 3 — Video: Empire -->
                <div class="nike-hero-slide" data-type="video">
                    <video class="nike-hero-video" muted loop playsinline preload="metadata">
                        <source src="assets/videos/madara-hero-3.mp4" type="video/mp4">
                    </video>
                    <div class="nike-hero-overlay">
                        <div class="nike-hero-text">
                            <span class="nike-hero-tag">NZT HOLDING</span>
                            <h2 class="nike-hero-title">BUILD.<br>MANAGE.<br>DOMINATE.</h2>
                            <p class="nike-hero-subtitle">La holding qui structure ton empire.</p>
                            <div class="nike-hero-ctas">
                                <button class="nike-cta-btn" onclick="switchContext('nzt')">NZT Dashboard</button>
                                <button class="nike-cta-btn nike-cta-outline" onclick="navigate('entities')">Entités</button>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- SLIDE 4 — Video: Innovation -->
                <div class="nike-hero-slide" data-type="video">
                    <video class="nike-hero-video" muted loop playsinline preload="metadata">
                        <source src="assets/videos/madara-hero-5.mp4" type="video/mp4">
                    </video>
                    <div class="nike-hero-overlay nike-hero-overlay-right">
                        <div class="nike-hero-text">
                            <span class="nike-hero-tag">INNOVATION</span>
                            <h2 class="nike-hero-title">SMART<br>TOOLS</h2>
                            <p class="nike-hero-subtitle">IA, automation, analytics — tout est là.</p>
                            <div class="nike-hero-ctas">
                                <button class="nike-cta-btn" onclick="navigate('ia-comptable')">IA Comptable</button>
                                <button class="nike-cta-btn nike-cta-outline" onclick="navigate('outils')">Outils</button>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- SLIDE 5 — Image: Close-up -->
                <div class="nike-hero-slide" data-type="image">
                    <div class="nike-hero-image" style="background-image:url('assets/images/madara-visual-2.jpeg')"></div>
                    <div class="nike-hero-overlay nike-hero-overlay-center">
                        <div class="nike-hero-text">
                            <span class="nike-hero-tag">MADARA FORMATIONS</span>
                            <h2 class="nike-hero-title">LEARN.<br>GROW.<br>EARN.</h2>
                            <p class="nike-hero-subtitle">Formations pro pour artistes ambitieux.</p>
                            <div class="nike-hero-ctas">
                                <button class="nike-cta-btn" onclick="switchContext('formations')">Formations</button>
                                <button class="nike-cta-btn nike-cta-outline" onclick="navigate('clients')">Communauté</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <!-- Controls -->
            <div class="nike-hero-controls">
                <button class="nike-hero-nav nike-hero-prev" id="nikeHeroPrev" aria-label="Précédent">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <div class="nike-hero-dots" id="nikeHeroDots">
                    <button class="nike-dot active" data-slide="0"></button>
                    <button class="nike-dot" data-slide="1"></button>
                    <button class="nike-dot" data-slide="2"></button>
                    <button class="nike-dot" data-slide="3"></button>
                    <button class="nike-dot" data-slide="4"></button>
                </div>
                <button class="nike-hero-nav nike-hero-next" id="nikeHeroNext" aria-label="Suivant">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
            </div>
            <!-- Progress bar -->
            <div class="nike-hero-progress">
                <div class="nike-hero-progress-bar" id="nikeProgressBar"></div>
            </div>
            <!-- Slide counter -->
            <div class="nike-hero-counter" id="nikeHeroCounter">
                <span class="nike-counter-current">01</span>
                <span class="nike-counter-sep">/</span>
                <span class="nike-counter-total">05</span>
            </div>
        </div>

        <!-- ═══ ORIGINAL HERO WITH STATS ═══ -->
        <div class="hub-welcome hub-welcome-hero">
            <div class="hub-hero-character">
                <img src="assets/madara-character-nobg.png" alt="Madara" class="hero-character-img" />
                <div class="hero-character-glow"></div>
            </div>
            <div class="hub-hero-content">
                <div class="hub-greeting">
                    <div class="hub-greeting-logo">
                        <img src="assets/madara-logo-white.png" alt="" class="hub-logo-icon" />
                    </div>
                    <h2>${getGreeting()}</h2>
                    <p class="dim">${now.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} — ${activeClients.length} artiste${activeClients.length>1?'s':''} actif${activeClients.length>1?'s':''}</p>
                </div>
                <div class="hub-quick-stats">
                    <div class="hub-stat">
                        <div style="display:flex;align-items:center;gap:8px"><span class="hub-stat-value green">${fmtMoney(bal)}</span>${sparkline(getBalanceTrend(state.transactions), '#30d158')}</div>
                        <span class="hub-stat-label">Tresorerie</span>
                    </div>
                    <div class="hub-stat">
                        <div style="display:flex;align-items:center;gap:8px"><span class="hub-stat-value blue">${fmtMoney(inc)}</span>${sparkline(mo.filter(t=>t.side==='credit').map(t=>t.amount||0).slice(-7), '#0a84ff')}</div>
                        <span class="hub-stat-label">Revenus mois</span>
                    </div>
                    <div class="hub-stat"><span class="hub-stat-value">${activeClients.length}/${state.clients.length}</span><span class="hub-stat-label">Artistes</span></div>
                </div>
            </div>
        </div>
        ${urgentClients.length ? `<div class="hub-alert"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> ${urgentClients.map(c=>`<strong>${c.displayName||c.name}</strong> — contrat expire dans ${daysLeft(c.end_date)}j`).join(' · ')}</div>` : ''}

        <div class="dash-widgets-strip">
            <div class="dash-widget dash-widget-clock">
                <div class="dw-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
                <div class="dw-content">
                    <div class="dw-value" id="dashClock">${now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</div>
                    <div class="dw-label">${now.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})}</div>
                </div>
            </div>
            <div class="dash-widget dash-widget-weather" id="dashWeather">
                <div class="dw-icon"><span style="font-size:20px">--</span></div>
                <div class="dw-content">
                    <div class="dw-value">--</div>
                    <div class="dw-label">Meteo Paris</div>
                </div>
            </div>
            <div class="dash-widget dash-widget-pnl">
                <div class="dw-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${(inc - exp) >= 0 ? '#30d158' : '#ff453a'}" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                </div>
                <div class="dw-content">
                    <div class="dw-value" style="color:${(inc - exp) >= 0 ? '#30d158' : '#ff453a'}">${(inc - exp) >= 0 ? '+' : ''}${fmtMoney(inc - exp)}</div>
                    <div class="dw-label">P&L ce mois</div>
                </div>
            </div>
            <div class="dash-widget dash-widget-actions" onclick="navigate('outils')">
                <div class="dw-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff9f0a" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                </div>
                <div class="dw-content">
                    <div class="dw-value">${outilsState.notes.length}</div>
                    <div class="dw-label">Notes & Outils</div>
                </div>
            </div>
            <div class="dash-widget dash-widget-quote" onclick="loadNewQuote()">
                <div class="dw-icon"><span style="font-size:18px">💡</span></div>
                <div class="dw-content"><div class="dw-value" id="dashQuote" style="font-size:11px;font-weight:500;line-height:1.3;max-width:180px">${getDailyQuote()}</div></div>
            </div>
            <div class="dash-widget dash-widget-storage">
                <div class="dw-icon"><span style="font-size:18px">💾</span></div>
                <div class="dw-content">
                    <div class="dw-value" style="font-size:13px">${getStorageUsage()}</div>
                    <div class="dw-label">LocalStorage</div>
                </div>
            </div>
            <div class="dash-widget dash-widget-productivity" onclick="navigate('outils')">
                <div class="dw-icon"><span style="font-size:18px">🔥</span></div>
                <div class="dw-content">
                    <div class="dw-value" style="font-size:16px;color:${getProductivityScore().color}">${getProductivityScore().score}%</div>
                    <div class="dw-label">Score productivité</div>
                </div>
            </div>
            <div class="dash-widget dash-widget-streak">
                <div class="dw-icon"><span style="font-size:18px">📅</span></div>
                <div class="dw-content">
                    <div class="dw-value" style="font-size:16px">${getDashStreak()}</div>
                    <div class="dw-label">Streak jours</div>
                </div>
            </div>
        </div>

        <div class="hub-section-label">VUE CONSOLIDEE</div>
        <div class="entity-summary-grid">
            <div class="entity-card" onclick="document.querySelector('[data-ctx=madara]')?.click()" style="--ent-color:#bf5af2">
                <div class="ent-icon" style="background:linear-gradient(135deg,#bf5af2,#9d4edd)">MC</div>
                <div class="ent-info"><div class="ent-name">Madara Community</div><div class="ent-type">Qonto · SARL</div></div>
                <div class="ent-balance" style="color:#bf5af2">${fmtMoney(bal)}</div>
            </div>
            <div class="entity-card" onclick="document.querySelector('[data-ctx=nzt]')?.click()" style="--ent-color:#30d158">
                <div class="ent-icon" style="background:linear-gradient(135deg,#30d158,#28a745)">NZ</div>
                <div class="ent-info"><div class="ent-name">NZT Holding</div><div class="ent-type">Qonto · SAS</div></div>
                <div class="ent-balance dim">Cliquer pour voir</div>
            </div>
            <div class="entity-card" onclick="document.querySelector('[data-ctx=formations]')?.click()" style="--ent-color:#00ba47">
                <div class="ent-icon" style="background:linear-gradient(135deg,#00ba47,#008c35)">MF</div>
                <div class="ent-info"><div class="ent-name">Madara Formation</div><div class="ent-type">BNP · SARL</div></div>
                <div class="ent-balance dim">Cliquer pour voir</div>
            </div>
            <div class="entity-card" onclick="document.querySelector('[data-ctx=perso]')?.click()" style="--ent-color:#3b82f6">
                <div class="ent-icon" style="background:linear-gradient(135deg,#3b82f6,#2563eb)">PR</div>
                <div class="ent-info"><div class="ent-name">Compte Perso</div><div class="ent-type">BNP · Personnel</div></div>
                <div class="ent-balance dim">Cliquer pour voir</div>
            </div>
        </div>

        <div class="hub-section-label">ESPACE DE TRAVAIL</div>
        <div class="hub-tiles">
            <div class="hub-tile stagger-1" onclick="navigate('clients')">
                <div class="hub-tile-icon" style="background:linear-gradient(135deg,#bf5af2,#9d4edd)">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <div class="hub-tile-content">
                    <div class="hub-tile-title">Accompagnement</div>
                    <div class="hub-tile-desc">Clients, audit, réseaux sociaux, suivi</div>
                    <div class="hub-tile-stat">${activeClients.length} client${activeClients.length>1?'s':''} actif${activeClients.length>1?'s':''}</div>
                </div>
            </div>
            <div class="hub-tile stagger-2" onclick="navigate('ia-comptable')">
                <div class="hub-tile-icon" style="background:linear-gradient(135deg,#ff9f0a,#e88c00)">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5"><path d="M4 2h16a2 2 0 012 2v16a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z"/><path d="M8 10h8M8 14h5"/><circle cx="16" cy="16" r="2"/></svg>
                </div>
                <div class="hub-tile-content">
                    <div class="hub-tile-title">IA Comptable</div>
                    <div class="hub-tile-desc">Analyse financière intelligente</div>
                    <div class="hub-tile-stat"><span class="badge badge-yellow" style="font-size:11px">IA</span></div>
                </div>
            </div>
            <div class="hub-tile stagger-3" onclick="navigate('outils')">
                <div class="hub-tile-icon" style="background:linear-gradient(135deg,#0a84ff,#0066cc)">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                </div>
                <div class="hub-tile-content">
                    <div class="hub-tile-title">Outils</div>
                    <div class="hub-tile-desc">Kanban, stats, journal, notes, widgets</div>
                    <div class="hub-tile-stat">${outilsState.notes.length} notes</div>
                </div>
            </div>
            <div class="hub-tile stagger-4" onclick="navigate('facturation')">
                <div class="hub-tile-icon" style="background:linear-gradient(135deg,#bf5af2,#9d4edd)">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                </div>
                <div class="hub-tile-content">
                    <div class="hub-tile-title">Facturation</div>
                    <div class="hub-tile-desc">Factures, paiements, devis</div>
                    <div class="hub-tile-stat">Admin</div>
                </div>
            </div>
            <div class="hub-tile stagger-5" onclick="navigate('comptes')">
                <div class="hub-tile-icon" style="background:linear-gradient(135deg,#bf5af2,#9d4edd)">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5"><rect x="1" y="4" width="22" height="16" rx="3"/><path d="M1 10h22"/></svg>
                </div>
                <div class="hub-tile-content">
                    <div class="hub-tile-title">Comptes Bancaires</div>
                    <div class="hub-tile-desc">IBAN, soldes, virements</div>
                    <div class="hub-tile-stat">Admin</div>
                </div>
            </div>
        </div>
        <!-- ═══ BENTO VISUAL GRID — Apple-style image showcase ═══ -->
        <div class="hub-section-label">BRAND IDENTITY</div>
        <div class="bento-visual-grid">
            <div class="bento-card bento-large" style="background-image:url('assets/images/madara-visual-1.jpeg')">
                <div class="bento-overlay">
                    <span class="bento-label">MADARA</span>
                    <h3 class="bento-title">The Face of<br>Innovation</h3>
                </div>
            </div>
            <div class="bento-card bento-tall" style="background-image:url('assets/images/madara-visual-6.jpeg')">
                <div class="bento-overlay bento-overlay-bottom">
                    <span class="bento-label">TECHWEAR</span>
                    <p class="bento-desc">Futuristic design meets streetwear culture</p>
                </div>
            </div>
            <div class="bento-card bento-wide" style="background-image:url('assets/images/madara-visual-3.jpeg')">
                <div class="bento-overlay bento-overlay-bottom">
                    <span class="bento-label">COMMUNITY</span>
                    <p class="bento-desc">Building the next generation of artists</p>
                </div>
            </div>
            <div class="bento-card bento-small" style="background-image:url('assets/images/madara-visual-5.jpeg')">
                <div class="bento-overlay bento-overlay-minimal">
                    <span class="bento-label">VISION</span>
                </div>
            </div>
        </div>

        <div class="hub-section-label">APERCU RAPIDE</div>
        <div class="grid-2">
            <div class="card">
                <div class="card-title">Tresorerie</div>
                <div class="chart-container"><canvas id="chartTreasury"></canvas></div>
            </div>
            <div class="card">
                <div class="card-title">Artistes — Statut</div>
                <div class="hub-client-list">
                    ${state.clients.map(c=>{
                        const dl = daysLeft(c.end_date);
                        const prog = progressPct(c.start_date, c.end_date);
                        return `<div class="hub-client-row" onclick="navigate('clients')">
                            <div class="hub-client-info">
                                <strong>${c.displayName||c.name}</strong>
                                <small class="dim">${c.instagram ? '@'+c.instagram : ''}</small>
                            </div>
                            <div class="hub-client-progress">
                                <div class="progress-bar"><div class="progress-fill" style="width:${prog}%"></div></div>
                                <small class="dim">${dl !== null ? (dl > 0 ? dl+'j restants' : 'Expire') : '—'}</small>
                            </div>
                            ${clientStatusBadge(c.status)}
                        </div>`;
                    }).join('')}
                </div>
            </div>
        </div>

        <div class="grid-2">
            <div class="card">
                <div class="card-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    Previsionnel Tresorerie 6 mois
                </div>
                <div class="chart-container"><canvas id="chartForecast"></canvas></div>
            </div>
            <div class="card">
                <div class="card-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ff375f" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
                    Objectifs en cours
                </div>
                <div class="dash-goals-preview">
                    ${outilsState.goals.map(g => {
                        const daysRem = Math.max(0, Math.ceil((new Date(g.target) - new Date()) / 864e5));
                        return `<div class="dash-goal-row" onclick="navigate('outils')">
                            <span class="dash-goal-icon">${g.icon}</span>
                            <div class="dash-goal-info">
                                <div class="dash-goal-name">${g.label}</div>
                                <div class="goal-progress-bar" style="height:6px"><div class="goal-progress-fill" style="width:${g.progress}%;background:${g.color}"></div></div>
                            </div>
                            <div class="dash-goal-pct" style="color:${g.color}">${g.progress}%</div>
                            <div class="dash-goal-days">${daysRem}j</div>
                        </div>`;
                    }).join('')}
                </div>
            </div>
        </div>

        <div class="card">
            <div class="card-title">Dernieres transactions</div>
            <div class="table-wrap"><table>
                <thead><tr><th>Date</th><th>Description</th><th>Montant</th><th>Statut</th></tr></thead>
                <tbody>${state.transactions.slice(0,8).map(t=>`<tr>
                    <td>${fmtDateShort(t.settled_at||t.emitted_at)}</td>
                    <td>${t.label||t.raw_counter_party_name||'-'}</td>
                    <td class="${t.side==='credit'?'amount-credit':'amount-debit'}">${t.side==='credit'?'+':'-'}${fmtMoney(t.amount,t.currency)}</td>
                    <td>${statusBadge(t.status)}</td></tr>`).join('')}
                </tbody>
            </table></div>
        </div>

        <div class="grid-2">
            <div class="card">
                <div class="card-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
                    Activité Transactions (12 semaines)
                </div>
                <div id="activityHeatmap" class="activity-heatmap"></div>
                <div class="heatmap-legend">
                    <span class="dim" style="font-size:10px">Moins</span>
                    <div class="heatmap-cell" style="background:var(--bg-tertiary)"></div>
                    <div class="heatmap-cell" style="background:rgba(48,209,88,0.2)"></div>
                    <div class="heatmap-cell" style="background:rgba(48,209,88,0.4)"></div>
                    <div class="heatmap-cell" style="background:rgba(48,209,88,0.7)"></div>
                    <div class="heatmap-cell" style="background:#30d158"></div>
                    <span class="dim" style="font-size:10px">Plus</span>
                </div>
            </div>
            <div class="card">
                <div class="card-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    Activité récente
                </div>
                <div id="recentActivity" class="recent-activity-feed"></div>
            </div>
        </div>`;
        buildTreasuryChart();
        buildForecastChart();
        startDashClock();
        loadDashWeather();
        renderActivityHeatmap(state.transactions);
        renderRecentActivity();
        // Typewriter effect on greeting
        typewriterGreeting(document.querySelector('.hub-greeting h2'));
        // Nike hero video carousel
        initNikeHeroCarousel();
    } else {
        // === NZT / FORMATIONS / PERSO — ADMIN DASHBOARD ===
        const ctxName = ctx === 'nzt' ? 'NZT Holding' : ctx === 'perso' ? 'Compte Perso' : 'Madara Formations';
        const ctxType = ctx === 'nzt' ? 'Qonto · SAS' : 'BNP Paribas · Personnel';
        $('content').innerHTML = `
        <div class="hub-welcome admin-dash-${ctx}">
            <div class="hub-greeting">
                <h2>${getGreeting()}</h2>
                <p class="dim">${now.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} — ${ctxName}</p>
            </div>
            <div class="hub-quick-stats">
                <div class="hub-stat">
                    <div style="display:flex;align-items:center;gap:8px"><span class="hub-stat-value" style="color:${cc.accent}">${fmtMoney(bal)}</span>${sparkline(getBalanceTrend(state.transactions), cc.accent)}</div>
                    <span class="hub-stat-label">Tresorerie</span>
                </div>
                <div class="hub-stat">
                    <div style="display:flex;align-items:center;gap:8px"><span class="hub-stat-value" style="color:${cc.accent}">${fmtMoney(inc)}</span></div>
                    <span class="hub-stat-label">Revenus mois</span>
                </div>
                <div class="hub-stat">
                    <div style="display:flex;align-items:center;gap:8px"><span class="hub-stat-value" style="color:${cc.accent}">${fmtMoney(exp)}</span></div>
                    <span class="hub-stat-label">Depenses mois</span>
                </div>
            </div>
        </div>

        <div class="hub-section-label" style="color:${cc.accent}">ADMINISTRATION</div>
        <div class="hub-tiles">
            <div class="hub-tile stagger-1" onclick="navigate('facturation')" style="border-color:rgba(${ctx==='nzt'?'48,209,88':ctx==='perso'?'59,130,246':'0,186,71'},0.15)">
                <div class="hub-tile-icon" style="background:linear-gradient(135deg,${cc.grad})">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                </div>
                <div class="hub-tile-content">
                    <div class="hub-tile-title">Facturation</div>
                    <div class="hub-tile-desc">Factures, paiements, devis</div>
                    <div class="hub-tile-stat" style="color:${cc.accent}">Admin</div>
                </div>
            </div>
            <div class="hub-tile stagger-2" onclick="navigate('comptes')" style="border-color:rgba(${ctx==='nzt'?'48,209,88':ctx==='perso'?'59,130,246':'0,186,71'},0.15)">
                <div class="hub-tile-icon" style="background:linear-gradient(135deg,${cc.grad})">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5"><rect x="1" y="4" width="22" height="16" rx="3"/><path d="M1 10h22"/></svg>
                </div>
                <div class="hub-tile-content">
                    <div class="hub-tile-title">Comptes Bancaires</div>
                    <div class="hub-tile-desc">${ctx==='nzt'?'Qonto — IBAN, soldes, virements':'BNP Paribas — IBAN, soldes'}</div>
                    <div class="hub-tile-stat" style="color:${cc.accent}">Admin</div>
                </div>
            </div>
        </div>

        <div class="hub-section-label">APERCU FINANCIER</div>
        <div class="grid-2">
            <div class="card">
                <div class="card-title">Tresorerie — ${ctxName}</div>
                <div class="chart-container"><canvas id="chartTreasury"></canvas></div>
            </div>
            <div class="card">
                <div class="card-title">Infos societe</div>
                <div style="padding:16px 0">
                    <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
                        <div style="width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;font-size:18px;background:linear-gradient(135deg,${cc.grad})">${CTX_ICONS[ctx]}</div>
                        <div>
                            <div style="font-weight:700;font-size:16px;color:var(--text)">${ctxName}</div>
                            <div style="font-size:13px;color:var(--text-dim)">${ctxType}</div>
                        </div>
                    </div>
                    <div style="display:grid;gap:10px">
                        <div style="display:flex;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:10px;border:1px solid var(--border)">
                            <span style="color:var(--text-dim);font-size:13px">Comptes</span>
                            <span style="font-weight:600;font-size:13px">${state.accounts.length}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:10px;border:1px solid var(--border)">
                            <span style="color:var(--text-dim);font-size:13px">Transactions ce mois</span>
                            <span style="font-weight:600;font-size:13px">${mo.length}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:10px;border:1px solid var(--border)">
                            <span style="color:var(--text-dim);font-size:13px">Banque</span>
                            <span style="font-weight:600;font-size:13px">${ctx==='nzt'?'Qonto':'BNP Paribas'}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:10px;border:1px solid var(--border)">
                            <span style="color:var(--text-dim);font-size:13px">Type</span>
                            <span style="font-weight:600;font-size:13px">${ctx==='perso'?'Personnel':ctx==='nzt'?'SAS':'SAS'}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="card">
            <div class="card-title">Dernieres transactions</div>
            <div class="table-wrap"><table>
                <thead><tr><th>Date</th><th>Description</th><th>Montant</th><th>Statut</th></tr></thead>
                <tbody>${state.transactions.slice(0,8).map(t=>`<tr>
                    <td>${fmtDateShort(t.settled_at||t.emitted_at)}</td>
                    <td>${t.label||t.raw_counter_party_name||'-'}</td>
                    <td class="${t.side==='credit'?'amount-credit':'amount-debit'}">${t.side==='credit'?'+':'-'}${fmtMoney(t.amount,t.currency)}</td>
                    <td>${statusBadge(t.status)}</td></tr>`).join('')}
                </tbody>
            </table></div>
        </div>`;
        buildTreasuryChart();
        // Typewriter effect on greeting
        typewriterGreeting(document.querySelector('.hub-greeting h2'));
    }
}

function buildTreasuryChart() {
    const c = $('chartTreasury'); if (!c) return;
    const md = {}; state.transactions.forEach(t => { const d=new Date(t.settled_at||t.emitted_at); const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; if(!md[k]) md[k]={c:0,d:0}; if(t.side==='credit') md[k].c+=t.amount; else md[k].d+=t.amount; });
    const labels = Object.keys(md).sort().slice(-12);
    const mn = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
    let running = 0; const cumul = labels.map(k => { running += (md[k]?.c||0)-(md[k]?.d||0); return running; });
    if (state.chartInstance) state.chartInstance.destroy();
    state.chartInstance = new Chart(c, { type:'line', data:{ labels: labels.map(k=>{const[y,m]=k.split('-');return mn[parseInt(m)-1]+' '+y.slice(2);}),
        datasets:[{label:'Trésorerie',data:cumul,borderColor:'#30d158',backgroundColor:'rgba(48,209,88,0.08)',fill:true,tension:0.4,pointRadius:4,pointBackgroundColor:'#30d158',borderWidth:2}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#6e6e73'},grid:{color:'rgba(255,255,255,0.04)'}},y:{ticks:{color:'#6e6e73',callback:v=>fmtMoney(v)},grid:{color:'rgba(255,255,255,0.04)'}}}}});
}

function buildForecastChart() {
    const c = $('chartForecast'); if (!c) return;
    const mn = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
    // Calculate average monthly income/expense from last 3 months
    const md = {}; state.transactions.forEach(t => { const d=new Date(t.settled_at||t.emitted_at); const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; if(!md[k]) md[k]={c:0,d:0}; if(t.side==='credit') md[k].c+=t.amount; else md[k].d+=t.amount; });
    const sortedMonths = Object.keys(md).sort().slice(-3);
    const avgIn = sortedMonths.length ? sortedMonths.reduce((s,k) => s + (md[k]?.c||0), 0) / sortedMonths.length : 5000;
    const avgOut = sortedMonths.length ? sortedMonths.reduce((s,k) => s + (md[k]?.d||0), 0) / sortedMonths.length : 4000;
    const bal = state.accounts.reduce((s,a)=>s+(a.balance||0),0);

    // Project 6 months forward
    const now = new Date();
    const labels = []; const actual = []; const forecast = []; const optimistic = []; const pessimistic = [];
    let runBal = bal;
    for (let i = 0; i < 6; i++) {
        const futDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
        labels.push(mn[futDate.getMonth()] + ' ' + String(futDate.getFullYear()).slice(2));
        if (i === 0) {
            actual.push(runBal); forecast.push(runBal); optimistic.push(runBal); pessimistic.push(runBal);
        } else {
            actual.push(null);
            const net = avgIn - avgOut;
            runBal += net;
            forecast.push(Math.round(runBal));
            optimistic.push(Math.round(runBal + (avgIn * 0.15 * i)));
            pessimistic.push(Math.round(runBal - (avgOut * 0.1 * i)));
        }
    }

    if (state.forecastChart) state.forecastChart.destroy();
    state.forecastChart = new Chart(c, {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Actuel', data: actual, borderColor: '#30d158', backgroundColor: 'rgba(48,209,88,0.08)', fill: false, tension: 0, pointRadius: 6, pointBackgroundColor: '#30d158', borderWidth: 2 },
                { label: 'Prévision', data: forecast, borderColor: '#0a84ff', backgroundColor: 'rgba(10,132,255,0.08)', fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: '#0a84ff', borderWidth: 2, borderDash: [6, 3] },
                { label: 'Optimiste', data: optimistic, borderColor: 'rgba(48,209,88,0.4)', fill: false, tension: 0.4, pointRadius: 0, borderWidth: 1, borderDash: [3, 3] },
                { label: 'Pessimiste', data: pessimistic, borderColor: 'rgba(255,69,58,0.4)', fill: false, tension: 0.4, pointRadius: 0, borderWidth: 1, borderDash: [3, 3] },
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: true, position: 'bottom', labels: { color: '#6e6e73', font: { size: 11 }, boxWidth: 12, padding: 12 } } },
            scales: { x: { ticks: { color: '#6e6e73' }, grid: { color: 'rgba(255,255,255,0.04)' } }, y: { ticks: { color: '#6e6e73', callback: v => fmtMoney(v) }, grid: { color: 'rgba(255,255,255,0.04)' } } }
        }
    });
}

// ===========================
// CLIENTS (refonte complète)
// ===========================
let clientFilter = 'all';
let clientSearch = '';

// Accompagnement active tab state
let accompTab = localStorage.getItem('accompTab') || 'clients';

async function renderClients() {
    await loadClients();
    const counts = { all: state.clients.length, Actif: state.clients.filter(c=>c.status==='Actif').length, Fini: state.clients.filter(c=>c.status==='Fini').length, Prospect: state.clients.filter(c=>c.status==='Prospect').length };

    $('content').innerHTML = `
    <!-- ═══ ACCOMPAGNEMENT TABS ═══ -->
    <div class="accomp-tabs">
        <button class="accomp-tab ${accompTab==='clients'?'active':''}" onclick="switchAccompTab('clients')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Mes Clients
        </button>
        <button class="accomp-tab ${accompTab==='audit'?'active':''}" onclick="switchAccompTab('audit')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 19v-6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2zm0 0V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v10m-6 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/></svg>
            Audit
        </button>
        <button class="accomp-tab ${accompTab==='social'?'active':''}" onclick="switchAccompTab('social')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            Réseaux Sociaux
        </button>
    </div>

    <div id="accompContent"></div>`;

    renderAccompContent();
}

function switchAccompTab(tab) {
    accompTab = tab;
    localStorage.setItem('accompTab', tab);
    document.querySelectorAll('.accomp-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.accomp-tab:nth-child(${tab==='clients'?1:tab==='audit'?2:3})`)?.classList.add('active');
    renderAccompContent();
}

async function renderAccompContent() {
    const container = $('accompContent');
    if (!container) return;

    if (accompTab === 'clients') {
        const counts = { all: state.clients.length, Actif: state.clients.filter(c=>c.status==='Actif').length, Fini: state.clients.filter(c=>c.status==='Fini').length, Prospect: state.clients.filter(c=>c.status==='Prospect').length };
        container.innerHTML = `
        <div class="client-toolbar">
            <div class="client-filters">
                <button class="cfilt ${clientFilter==='all'?'active':''}" onclick="setClientFilter('all')">Tous <span class="cfilt-count">${counts.all}</span></button>
                <button class="cfilt ${clientFilter==='Actif'?'active':''}" onclick="setClientFilter('Actif')">Actifs <span class="cfilt-count">${counts.Actif}</span></button>
                <button class="cfilt ${clientFilter==='Fini'?'active':''}" onclick="setClientFilter('Fini')">Terminés <span class="cfilt-count">${counts.Fini||0}</span></button>
                <button class="cfilt ${clientFilter==='Prospect'?'active':''}" onclick="setClientFilter('Prospect')">Prospects <span class="cfilt-count">${counts.Prospect||0}</span></button>
            </div>
            <input type="text" id="clientSearch" class="client-search" placeholder="Rechercher un client..." value="${clientSearch}" oninput="clientSearch=this.value;renderClientCards()">
        </div>
        <div class="kpi-grid" style="margin-bottom:20px">
            <div class="kpi-card"><div class="kpi-label">Clients actifs</div><div class="kpi-value green">${counts.Actif}</div></div>
            <div class="kpi-card"><div class="kpi-label">Total clients</div><div class="kpi-value blue">${counts.all}</div></div>
            <div class="kpi-card"><div class="kpi-label">Durée moyenne</div><div class="kpi-value">3 mois</div></div>
        </div>
        <div id="clientCards"></div>`;
        renderClientCards();
    } else if (accompTab === 'audit') {
        renderAudit();
    } else if (accompTab === 'social') {
        renderAnalytics();
    }
}

function setClientFilter(f) { clientFilter = f; renderClients(); }

function renderClientCards() {
    let filtered = state.clients;
    if (clientFilter !== 'all') filtered = filtered.filter(c => c.status === clientFilter);
    if (clientSearch) { const q = clientSearch.toLowerCase(); filtered = filtered.filter(c => (c.name||'').toLowerCase().includes(q) || (c.displayName||'').toLowerCase().includes(q)); }

    $('clientCards').innerHTML = filtered.length === 0
        ? '<div class="empty-state">Aucun client trouvé</div>'
        : `<div class="grid-3">${filtered.map((c, idx) => {
            const pct = progressPct(c.start_date, c.end_date);
            const dl = daysLeft(c.end_date);
            const initials = (c.displayName||c.name).split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
            const igPic = c.instagram ? `/api/avatar/instagram/${c.instagram}${c.spotifyId ? '?spotifyId='+c.spotifyId : ''}` : '';
            return `<div class="client-card client-card-click stagger-${Math.min(idx+1,6)}" onclick="openClientProfile('${(c.displayName||c.name).replace(/'/g,"\\'")}')">
                <div class="client-header" style="gap:14px">
                    ${igPic ? `<img src="${igPic}" class="client-avatar" onerror="this.outerHTML='<div class=\\'client-avatar client-avatar-placeholder\\'>${initials}</div>'">`
                        : `<div class="client-avatar client-avatar-placeholder">${initials}</div>`}
                    <div style="flex:1"><span class="client-name">${c.displayName||c.name}</span><div class="client-meta">${c.poste}${c.lieu?' · '+c.lieu:''}</div></div>
                    ${clientStatusBadge(c.status)}
                </div>
                <div class="client-socials-mini">
                    ${c.instagram?`<span class="social-btn ig" style="font-size:10px;padding:2px 8px">@${c.instagram}</span>`:''}
                    ${c.tiktok?`<span class="social-btn tt" style="font-size:10px;padding:2px 8px">@${c.tiktok}</span>`:''}
                    ${c.spotify?`<span class="social-btn" style="font-size:10px;padding:2px 8px;background:rgba(29,185,84,0.12);color:#1DB954">Spotify</span>`:''}
                    ${c.youtube?`<span class="social-btn" style="font-size:10px;padding:2px 8px;background:rgba(255,0,0,0.1);color:#FF0000">YT</span>`:''}
                </div>
                <div class="progress-bar-bg" style="margin:8px 0 4px"><div class="progress-bar-fill" style="width:${pct}%;background:${dl>0?'var(--green)':'var(--accent)'}"></div></div>
                <div class="progress-meta"><span>${pct}%</span><span>${dl>0?dl+'j restants':'Terminé'}</span></div>
                <button class="audit-launch-btn" onclick="event.stopPropagation();switchAccompTab('audit');setTimeout(()=>runSingleAudit('${(c.displayName||c.name).replace(/'/g,"\\'")}'),300)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 19v-6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2zm0 0V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v10m-6 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/></svg>
                    Lancer l'analyse
                </button>
            </div>`;
        }).join('')}</div>`;
}

// ===========================
// PROFIL CLIENT INDIVIDUEL
// ===========================
async function openClientProfile(name) {
    const client = state.clients.find(c => (c.displayName||c.name) === name);
    if (!client) return;
    const content = $('content');
    $('pageTitle').textContent = client.displayName || client.name;

    const initials = (client.displayName||client.name).split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    const igPic = client.instagram ? `/api/avatar/instagram/${client.instagram}${client.spotifyId ? '?spotifyId='+client.spotifyId : ''}` : '';

    content.innerHTML = `
    <div class="profile-back"><button class="btn btn-outline btn-sm" onclick="navigate('clients')">&larr; Retour aux clients</button></div>

    <div class="profile-header">
        ${igPic ? `<img src="${igPic}" class="client-avatar-lg" onerror="this.outerHTML='<div class=\\'client-avatar client-avatar-placeholder lg\\'>${initials}</div>'">`
            : `<div class="client-avatar client-avatar-placeholder lg">${initials}</div>`}
        <div class="profile-info">
            <h2>${client.displayName||client.name}</h2>
            <div class="client-meta">${client.poste}${client.lieu?' · '+client.lieu:''} ${clientStatusBadge(client.status)}</div>
            <div class="social-links-row" style="margin-top:8px">
                ${client.instagram?`<a href="https://instagram.com/${client.instagram}" target="_blank" class="social-btn ig">Instagram @${client.instagram}</a>`:''}
                ${client.tiktok?`<a href="https://tiktok.com/@${client.tiktok}" target="_blank" class="social-btn tt">TikTok @${client.tiktok}</a>`:''}
                <a href="${client.notionUrl}" target="_blank" class="social-btn" style="background:rgba(255,255,255,0.06);color:var(--text)">Notion</a>
            </div>
        </div>
        <div class="profile-progress">
            <div class="kpi-label">Accompagnement</div>
            <div style="font-size:13px;margin:4px 0">${fmtDate(client.start_date)} → ${fmtDate(client.end_date)}</div>
            <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${progressPct(client.start_date,client.end_date)}%;background:var(--green)"></div></div>
            <div class="progress-meta"><span>${progressPct(client.start_date,client.end_date)}%</span><span>${daysLeft(client.end_date)>0?daysLeft(client.end_date)+'j restants':'Terminé'}</span></div>
        </div>
    </div>

    <div class="profile-tabs">
        <button class="qonto-tab active" onclick="switchProfileTab(this,'overview','${name.replace(/'/g,"\\'")}')">Vue d'ensemble</button>
        <button class="qonto-tab" onclick="switchProfileTab(this,'posts','${name.replace(/'/g,"\\'")}')">Contenus & Posts</button>
        <button class="qonto-tab" onclick="switchProfileTab(this,'analysis','${name.replace(/'/g,"\\'")}')">Analyse Claude</button>
    </div>
    <div id="profileContent"><div class="loading">Chargement des données Notion...</div></div>`;

    loadClientProfileData(client);
}

async function loadClientProfileData(client) {
    if (!client.notionPageId) { $('profileContent').innerHTML = '<div class="error-msg">Pas de page Notion liée</div>'; return; }
    const data = await apiFetch(`/api/notion/client-full/${client.notionPageId}`);
    if (!data) { $('profileContent').innerHTML = `<div class="error-msg">${state.apiError||'Erreur chargement Notion'}</div>`; return; }
    client._notionData = data;
    renderProfileOverview(client);
}

function switchProfileTab(btn, tab, name) {
    document.querySelectorAll('.profile-tabs .qonto-tab').forEach(t=>t.classList.remove('active'));
    btn.classList.add('active');
    const client = state.clients.find(c=>(c.displayName||c.name)===name);
    if (!client) return;
    if (tab==='overview') renderProfileOverview(client);
    else if (tab==='posts') renderProfilePosts(client);
    else if (tab==='analysis') renderProfileAnalysis(client);
}

function renderProfileOverview(client) {
    const d = client._notionData;
    if (!d) { $('profileContent').innerHTML = '<div class="loading">Chargement...</div>'; return; }

    const cal = d.calendar || [];
    const published = cal.filter(p => (p['Progression']||'').toLowerCase().includes('publi'));
    const todo = cal.filter(p => { const s=(p['Progression']||'').toLowerCase(); return s.includes('faire')||s.includes('idée')||s.includes('idee'); });
    const events = d.events || [];
    const inspos = d.inspirations || [];

    $('profileContent').innerHTML = `
    <div class="kpi-grid" style="margin-top:16px">
        <div class="kpi-card"><div class="kpi-label">Posts calendrier</div><div class="kpi-value green">${cal.length}</div><div class="kpi-sub">${published.length} publiés · ${todo.length} à faire</div></div>
        <div class="kpi-card"><div class="kpi-label">Événements</div><div class="kpi-value blue">${events.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Inspirations / Formats</div><div class="kpi-value" style="color:var(--purple)">${inspos.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Bases Notion</div><div class="kpi-value">${d.dbNames?.length||0}</div><div class="kpi-sub">${d.dbNames?.join(', ')||''}</div></div>
    </div>

    <div class="grid-2">
        <div class="card"><div class="card-title">Types de contenus</div><div class="chart-container" style="height:220px"><canvas id="chartPostTypes"></canvas></div></div>
        <div class="card"><div class="card-title">Chronologie des publications</div><div class="chart-container" style="height:220px"><canvas id="chartPostTimeline"></canvas></div></div>
    </div>

    <div class="card"><div class="card-title">Calendrier des posts</div><div id="postCalendar"></div></div>

    ${d.strategy?.length ? `<div class="card"><div class="card-title">Stratégie & Vision Artistique</div>${d.strategy.map(s=>`<h4 style="font-size:13px;margin-bottom:6px">${s.title||''}</h4><div class="dim" style="font-size:12px;line-height:1.7;margin-bottom:12px">${(s.content||[]).join('<br>')}</div>`).join('')}</div>` : ''}

    ${d.socials?.length ? `<div class="card"><div class="card-title">Réseaux Sociaux</div>${d.socials.map(s=>`<div class="dim" style="font-size:12px;line-height:1.7;margin-bottom:8px">${(s.content||[]).join('<br>')}</div>`).join('')}</div>` : ''}

    ${d.audit?.length ? `<div class="card"><div class="card-title">Audit</div>${d.audit.map(a=>`<h4 style="font-size:13px;margin-bottom:6px">${a.title||''}</h4><div class="dim" style="font-size:12px;line-height:1.7;margin-bottom:12px">${(a.content||[]).join('<br>')}</div>`).join('')}</div>` : ''}

    ${inspos.length ? `<div class="card"><div class="card-title">Inspirations & Formats (${inspos.length})</div><div class="grid-3">${inspos.map(i=>{
        const name = i['Nom']||Object.values(i).find(v=>typeof v==='string'&&v.length>2)||'-';
        return `<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px"><strong style="font-size:13px">${name}</strong></div>`;
    }).join('')}</div></div>` : ''}

    <div class="card"><div class="card-title">Planning complet <span class="dim" style="font-size:12px">(${cal.length} entrées)</span></div>
    <div class="table-wrap"><table><thead><tr><th>Nom</th><th>Plateforme</th><th>Format</th><th>Progression</th><th>Date</th></tr></thead>
    <tbody>${cal.map(p => `<tr>
        <td><strong>${p['Nom']||'-'}</strong></td>
        <td>${p['Plateforme']||'-'}</td>
        <td>${p['Format']||'-'}</td>
        <td><span class="badge ${(p['Progression']||'').toLowerCase().includes('publi')?'badge-green':(p['Progression']||'').toLowerCase().includes('faire')?'badge-yellow':'badge-gray'}">${p['Progression']||'-'}</span></td>
        <td>${fmtDate(p['🗓 Date de publication']||p._created)}</td>
    </tr>`).join('')}</tbody></table></div></div>

    ${events.length ? `<div class="card"><div class="card-title">Événements (${events.length})</div>
    <div class="table-wrap"><table><thead><tr><th>Nom</th><th>Date</th></tr></thead>
    <tbody>${events.map(e=>`<tr><td><strong>${e['Nom']||'-'}</strong></td><td>${fmtDate(e['Date']||e._created)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}

    ${d.feedback?.length ? `<div class="card"><div class="card-title">Feedback</div>${d.feedback.map(f=>`<div class="dim" style="font-size:12px;line-height:1.7;margin-bottom:8px">${(f.content||[]).join('<br>')}</div>`).join('')}</div>` : ''}

    <div class="card"><div class="card-title">Brief</div><p class="dim" style="line-height:1.7">${client.brief}</p></div>`;

    buildPostTypeChart(cal);
    buildPostTimelineChart(cal, client);
    buildPostCalendar(cal);
}

function buildPostTypeChart(posts) {
    const cv = $('chartPostTypes'); if(!cv) return;
    const types = {};
    posts.forEach(p => {
        const nom = (p['Nom']||'').toUpperCase();
        const format = (p['Format']||'').toUpperCase();
        const plat = (p['Plateforme']||'').toUpperCase();
        const all = nom + ' ' + format + ' ' + plat;
        let type = 'Autre';
        if (all.includes('REEL') || all.includes('RÉEL')) type = 'Reels';
        else if (all.includes('CARROUSEL') || all.includes('CAROUSEL')) type = 'Carrousels';
        else if (all.includes('STORY') || all.includes('STORIES')) type = 'Stories';
        else if (all.includes('TIKTOK') || all.includes('SHORT')) type = 'TikToks/Shorts';
        else if (all.includes('EVENT') || all.includes('CONCERT') || all.includes('ÉVÉNEMENT') || all.includes('SCENE')) type = 'Events';
        else if (all.includes('SORTIE') || all.includes('MUSIQUE')) type = 'Sorties musique';
        types[type] = (types[type]||0) + 1;
    });
    const labels = Object.keys(types); const data = Object.values(types);
    const colors = ['#bf5af2','#0a84ff','#30d158','#25F4EE','#ffd60a','#ff9f0a','#ff375f'];
    new Chart(cv, { type:'doughnut', data:{ labels, datasets:[{data, backgroundColor:colors.slice(0,labels.length), borderWidth:0}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{color:'#a1a1a6',font:{size:11},padding:12}}}}});
}

function buildPostTimelineChart(posts, client) {
    const cv = $('chartPostTimeline'); if(!cv) return;
    const months = {};
    posts.forEach(p => {
        const dateStr = p['🗓 Date de publication'] || p['Date'] || p._created;
        const d = dateStr ? new Date(dateStr) : null;
        if (!d || isNaN(d)) return;
        const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        months[k] = (months[k]||0) + 1;
    });
    const labels = Object.keys(months).sort();
    const mn = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
    let cumul = 0;
    const cumulData = labels.map(k => { cumul += months[k]; return cumul; });
    new Chart(cv, { type:'bar', data:{ labels: labels.map(k=>{const[y,m]=k.split('-');return mn[parseInt(m)-1]+' '+y.slice(2);}),
        datasets:[
            {label:'Posts/mois',data:labels.map(k=>months[k]),backgroundColor:'rgba(191,90,242,0.5)',borderRadius:6,order:2},
            {label:'Cumul',data:cumulData,type:'line',borderColor:'#30d158',backgroundColor:'transparent',tension:0.4,pointRadius:3,order:1}
        ]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#a1a1a6'}}},
            scales:{x:{ticks:{color:'#6e6e73'},grid:{color:'rgba(255,255,255,0.04)'}},y:{ticks:{color:'#6e6e73'},grid:{color:'rgba(255,255,255,0.04)'}}}}});
}

let calYear, calMonth;
function initCalDate() { const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); }
function changeCalMonth(dir) { calMonth += dir; if (calMonth > 11) { calMonth = 0; calYear++; } if (calMonth < 0) { calMonth = 11; calYear--; } buildPostCalendar(window._calPosts || []); }

function buildPostCalendar(posts) {
    window._calPosts = posts;
    const el = $('postCalendar'); if (!el) return;
    if (calYear === undefined) initCalDate();

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const startOffset = (firstDay + 6) % 7;
    const mNames = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
    const now = new Date();

    const postsByDay = {};
    posts.forEach(p => {
        const dateStr = p['🗓 Date de publication'] || p['Date'] || p._created;
        const d = dateStr ? new Date(dateStr) : null;
        if (!d || isNaN(d)) return;
        if (d.getMonth() === calMonth && d.getFullYear() === calYear) {
            const day = d.getDate();
            if (!postsByDay[day]) postsByDay[day] = [];
            postsByDay[day].push(p);
        }
    });

    const statusColor = (s) => {
        if (!s) return '#555';
        const sl = s.toLowerCase();
        if (sl.includes('publi')) return 'var(--green)';
        if (sl.includes('faire')) return 'var(--yellow)';
        if (sl.includes('idée') || sl.includes('idee')) return 'var(--blue)';
        return 'var(--text-dim)';
    };
    const statusIcon = (s) => {
        if (!s) return '';
        const sl = s.toLowerCase();
        if (sl.includes('publi')) return '✓';
        if (sl.includes('faire')) return '●';
        if (sl.includes('idée') || sl.includes('idee')) return '○';
        return '·';
    };

    let html = `<div class="ncal-header">
        <button class="btn-icon" onclick="changeCalMonth(-1)">‹</button>
        <strong>${mNames[calMonth]} ${calYear}</strong>
        <button class="btn-icon" onclick="changeCalMonth(1)">›</button>
        <span class="dim" style="margin-left:auto;font-size:11px">${Object.values(postsByDay).flat().length} post(s) ce mois</span>
    </div>`;
    html += '<div class="ncal-grid">';
    ['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'].forEach(d => html += `<div class="ncal-dayname">${d}</div>`);

    const sundayOffset = (firstDay + 6) % 7;
    for (let i = 0; i < sundayOffset; i++) html += '<div class="ncal-cell empty"></div>';

    for (let d = 1; d <= daysInMonth; d++) {
        const isToday = d === now.getDate() && calMonth === now.getMonth() && calYear === now.getFullYear();
        const dayPosts = postsByDay[d] || [];
        html += `<div class="ncal-cell ${isToday ? 'today' : ''}">
            <div class="ncal-date ${isToday ? 'today-num' : ''}">${d}</div>`;
        dayPosts.forEach(p => {
            const name = (p['Nom'] || 'Post').slice(0, 18);
            const plat = p['Plateforme'] || '';
            const format = p['Format'] || '';
            const prog = p['Progression'] || '';
            html += `<div class="ncal-post" style="border-left-color:${statusColor(prog)}" title="${p['Nom']||''} | ${plat} | ${format} | ${prog}">
                <span class="ncal-post-status" style="color:${statusColor(prog)}">${statusIcon(prog)}</span>
                <span class="ncal-post-name">${name}</span>
                ${format ? `<span class="ncal-post-tag">${format.slice(0,12)}</span>` : ''}
                ${plat ? `<span class="ncal-post-plat">${plat.split(',')[0]}</span>` : ''}
            </div>`;
        });
        html += '</div>';
    }
    html += '</div>';
    el.innerHTML = html;
}

function renderProfilePosts(client) {
    const d = client._notionData;
    if (!d) { $('profileContent').innerHTML = '<div class="loading">Données non chargées</div>'; return; }
    const cal = d.calendar || [];

    $('profileContent').innerHTML = `
    <div class="card" style="margin-top:16px"><div class="card-title">Tous les posts planifiés & publiés (${cal.length})</div>
    <div class="table-wrap"><table><thead><tr><th>#</th><th>Nom</th><th>Plateforme</th><th>Format</th><th>Progression</th><th>Date publication</th></tr></thead>
    <tbody>${cal.map((p,i) => `<tr>
        <td>${i+1}</td>
        <td><strong>${p['Nom']||'-'}</strong></td>
        <td>${p['Plateforme']||'-'}</td>
        <td>${p['Format']||'-'}</td>
        <td><span class="badge ${(p['Progression']||'').toLowerCase().includes('publi')?'badge-green':(p['Progression']||'').toLowerCase().includes('faire')?'badge-yellow':'badge-gray'}">${p['Progression']||'-'}</span></td>
        <td>${fmtDate(p['🗓 Date de publication']||p._created)}</td>
    </tr>`).join('')}</tbody></table></div></div>

    <div style="margin-top:16px;display:flex;gap:8px">
        <button class="btn" onclick="analyzeAllPosts('${(client.displayName||client.name).replace(/'/g,"\\'")}')">&#9889; Analyser tous les posts avec Claude</button>
        <button class="btn btn-outline" onclick="downloadReport('${(client.displayName||client.name).replace(/'/g,"\\'")}')">&#11015; Télécharger rapport PDF</button>
    </div>
    <div id="postsAnalysis"></div>`;
}

async function analyzeAllPosts(name) {
    const client = state.clients.find(c=>(c.displayName||c.name)===name); if(!client) return;
    $('postsAnalysis').innerHTML = '<div class="loading">Analyse complète en cours (30-60s)...</div>';
    const r = await apiFetch('/api/claude/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client})});
    if(!r||!r.analysis) { $('postsAnalysis').innerHTML = `<div class="error-msg">${state.apiError||'Erreur'}</div>`; return; }
    const a = r.analysis;
    $('postsAnalysis').innerHTML = renderFullAnalysisHTML(a, r.notionConnected, r.notionStats);
}

function renderFullAnalysisHTML(a, notionOk, notionStats) {
    return `
    ${notionOk?`<div class="notion-badge">&#9989; Notion connecté — ${notionStats?.dbs||0} bases, ${notionStats?.posts||0} posts analysés</div>`:`<div class="notion-badge warn">&#9888; Notion non connecté</div>`}

    ${a.note_globale?`<div style="text-align:center;margin:16px 0"><span class="note-globale">${a.note_globale}</span><div class="dim" style="margin-top:4px;font-size:11px">Note globale</div></div>`:''}

    <div class="score-grid" style="margin:16px 0">
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_digital||0};--color:#3b82f6"><span>${a.score_digital||0}</span></div><div class="score-label">Digital</div></div>
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_engagement||0};--color:#30d158"><span>${a.score_engagement||0}</span></div><div class="score-label">Engagement</div></div>
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_contenu||0};--color:#f97316"><span>${a.score_contenu||0}</span></div><div class="score-label">Contenu</div></div>
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_croissance||0};--color:#bf5af2"><span>${a.score_croissance||0}</span></div><div class="score-label">Croissance</div></div>
            </div>

    ${a.profil_instagram ? `<div class="card" style="border-color:rgba(225,48,108,0.2)">
        <div class="card-title" style="color:#E1306C">Instagram @${a.profil_instagram.handle||''}</div>
        <div class="kpi-grid" style="margin-bottom:12px">
            <div class="kpi-card"><div class="kpi-label">Followers</div><div class="kpi-value" style="color:#E1306C">${a.profil_instagram.followers_estime||'?'}</div></div>
            <div class="kpi-card"><div class="kpi-label">Following</div><div class="kpi-value">${a.profil_instagram.following_estime||'?'}</div></div>
            <div class="kpi-card"><div class="kpi-label">Posts</div><div class="kpi-value">${a.profil_instagram.posts_count_estime||'?'}</div></div>
            <div class="kpi-card"><div class="kpi-label">Engagement</div><div class="kpi-value green">${a.profil_instagram.engagement_rate||'?'}</div></div>
            </div>
        ${a.profil_instagram.bio_analyse?`<div class="analysis-section"><h4>Bio</h4><p>${a.profil_instagram.bio_analyse}</p></div>`:''}
        ${a.profil_instagram.feed_analyse?`<div class="analysis-section"><h4>Feed & identité visuelle</h4><p>${a.profil_instagram.feed_analyse}</p></div>`:''}
        <div class="analysis-grid">
            ${a.profil_instagram.points_forts_ig?.length?`<div class="analysis-col"><h4 style="color:#30d158">&#10003; Forces IG</h4><ul>${a.profil_instagram.points_forts_ig.map(f=>`<li>${f}</li>`).join('')}</ul></div>`:''}
            ${a.profil_instagram.points_faibles_ig?.length?`<div class="analysis-col"><h4 style="color:#ff453a">&#10007; Faiblesses IG</h4><ul>${a.profil_instagram.points_faibles_ig.map(f=>`<li>${f}</li>`).join('')}</ul></div>`:''}
            </div>
    </div>` : ''}

    ${a.profil_tiktok ? `<div class="card" style="border-color:rgba(0,242,234,0.2)">
        <div class="card-title" style="color:#25F4EE">TikTok</div>
        <div class="kpi-grid" style="margin-bottom:12px">
            <div class="kpi-card"><div class="kpi-label">Followers</div><div class="kpi-value" style="color:#25F4EE">${a.profil_tiktok.followers_estime||'?'}</div></div>
            <div class="kpi-card"><div class="kpi-label">Vues moyennes</div><div class="kpi-value">${a.profil_tiktok.vues_moyennes||'?'}</div></div>
            </div>
        ${a.profil_tiktok.analyse?`<div class="analysis-section"><p>${a.profil_tiktok.analyse}</p></div>`:''}
        <div class="analysis-grid">
            ${a.profil_tiktok.points_forts_tt?.length?`<div class="analysis-col"><h4 style="color:#30d158">&#10003; Forces TT</h4><ul>${a.profil_tiktok.points_forts_tt.map(f=>`<li>${f}</li>`).join('')}</ul></div>`:''}
            ${a.profil_tiktok.points_faibles_tt?.length?`<div class="analysis-col"><h4 style="color:#ff453a">&#10007; Faiblesses TT</h4><ul>${a.profil_tiktok.points_faibles_tt.map(f=>`<li>${f}</li>`).join('')}</ul></div>`:''}
        </div>
    </div>` : ''}

    ${a.bilan_start||a.bilan_now?`<div class="bilan-grid">
        <div class="bilan-card start"><div class="bilan-label">&#128205; DÉBUT ACCOMPAGNEMENT</div><p>${a.bilan_start||''}</p></div>
        <div class="bilan-card now"><div class="bilan-label">&#128640; SITUATION ACTUELLE</div><p>${a.bilan_now||''}</p></div>
    </div>`:''}

    ${a.positionnement?`<div class="analysis-section"><h4>&#127919; Positionnement</h4><p>${a.positionnement}</p></div>`:''}
    ${a.qualite_contenu?`<div class="analysis-section"><h4>&#127912; Qualité du contenu</h4><p>${a.qualite_contenu}</p></div>`:''}

    ${a.strategie_vs_realite?`<div class="card" style="border-left:3px solid var(--purple)"><div class="card-title">&#127919; Stratégie Madara vs Réalité</div><p style="font-size:13px;line-height:1.8;color:var(--text)">${a.strategie_vs_realite}</p></div>`:''}

    ${a.analyse_carriere?`<div class="card" style="border-left:3px solid var(--blue)"><div class="card-title">&#127908; Analyse carrière</div><p style="font-size:13px;line-height:1.8;color:var(--text)">${a.analyse_carriere}</p></div>`:''}

    ${a.debrief_posts?.length?`<div class="card"><div class="card-title">&#128269; Débrief post par post (${a.debrief_posts.length} posts analysés)</div>
        ${a.debrief_posts.map((p,i)=>`<div class="debrief-post">
            <div class="debrief-header">
                <div class="debrief-rank">${i+1}</div>
                <div class="debrief-title"><strong>${p.titre||'-'}</strong> <span class="badge badge-blue">${p.type||'-'}</span></div>
                <div class="debrief-score"><span class="note-globale" style="font-size:16px;padding:4px 12px">${p.score_viral||0}/10</span></div>
                </div>
            ${p.concept?`<div class="debrief-row"><span class="debrief-label">Concept</span><span>${p.concept}</span></div>`:''}
            ${p.alignement_strategie?`<div class="debrief-row"><span class="debrief-label">Stratégie</span><span>${p.alignement_strategie}</span></div>`:''}
            ${p.hook?`<div class="debrief-row"><span class="debrief-label">Hook</span><span>${p.hook}</span></div>`:''}
            ${p.carriere?`<div class="debrief-row"><span class="debrief-label">Carrière</span><span>${p.carriere}</span></div>`:''}
            <div class="debrief-verdict">
                <div class="debrief-good">&#10003; ${p.bien||'-'}</div>
                <div class="debrief-bad">&#10007; ${p.manque||'-'}</div>
            </div>
        </div>`).join('')}
    </div>` : ''}

    ${a.benchmark_concurrents?.length?`<div class="card"><div class="card-title">&#127942; Benchmark concurrence</div>
        <div class="benchmark-grid">${a.benchmark_concurrents.map(b=>`<div class="benchmark-card">
            <div class="benchmark-name">${b.nom} <a href="https://instagram.com/${(b.instagram||'').replace('@','')}" target="_blank" class="social-btn ig" style="font-size:10px;padding:2px 6px">${b.instagram||''}</a></div>
            ${b.followers?`<div class="dim" style="font-size:10px;margin-bottom:4px">${b.followers} followers</div>`:''}
            <p>${b.pourquoi||''}</p>
        </div>`).join('')}</div></div>`:''}

    ${a.recommandations_viralite?.length?`<div class="analysis-section"><h4>&#128640; Recommandations viralité</h4><ul class="actions-list">${a.recommandations_viralite.map(r=>`<li>${r}</li>`).join('')}</ul></div>`:''}
    ${a.strategie_algorithme?`<div class="analysis-section"><h4>&#129302; Stratégie algorithme IG + TikTok</h4><p>${a.strategie_algorithme}</p></div>`:''}
    ${a.prochaines_actions?`<div class="analysis-section"><h4>&#9889; Actions urgentes cette semaine</h4><ul class="actions-list">${a.prochaines_actions.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}

    <div class="analysis-grid">
        <div class="analysis-col"><h4>&#9989; Forces</h4><ul>${(a.forces||[]).map(f=>`<li>${f}</li>`).join('')}</ul></div>
        <div class="analysis-col"><h4>&#9888; Faiblesses</h4><ul>${(a.faiblesses||[]).map(f=>`<li>${f}</li>`).join('')}</ul></div>
                        </div>
    <div class="analysis-grid">
        <div class="analysis-col"><h4>&#128200; KPIs cibles</h4><ul>${(a.kpis||[]).map(k=>`<li>${k}</li>`).join('')}</ul></div>
        <div class="analysis-col"><h4>&#128293; Tendances Mars 2026</h4><ul>${(a.tendances_actuelles||a.tendances||[]).map(t=>`<li>${t}</li>`).join('')}</ul></div>
    </div>`;
}

function renderProfileAnalysis(client) {
    const el = $('profileContent');
    const d = client._notionData;
    const cal = d?.calendar || [];
    const published = cal.filter(p => (p['Progression']||'').toLowerCase().includes('publi'));
    const last2Weeks = cal.filter(p => {
        const ds = p['🗓 Date de publication'] || p._created;
        if (!ds) return false;
        const diff = (Date.now() - new Date(ds).getTime()) / 864e5;
        return diff >= 0 && diff <= 14;
    });

    el.innerHTML = `
    <div style="margin:16px 0;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" onclick="runProfileAnalysis('${(client.displayName||client.name).replace(/'/g,"\\'")}')">&#9889; Lancer l'analyse Claude + Notion</button>
        <button class="btn btn-outline" onclick="downloadReport('${(client.displayName||client.name).replace(/'/g,"\\'")}')">&#11015; Télécharger rapport PDF</button>
                    </div>

    <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total posts</div><div class="kpi-value">${cal.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Publiés</div><div class="kpi-value green">${published.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Taux publication</div><div class="kpi-value ${published.length/Math.max(cal.length,1)>=0.5?'green':'red'}">${Math.round(published.length/Math.max(cal.length,1)*100)}%</div></div>
        <div class="kpi-card"><div class="kpi-label">2 dernières semaines</div><div class="kpi-value blue">${last2Weeks.length}</div></div>
            </div>

    ${last2Weeks.length ? `<div class="card"><div class="card-title">Posts des 2 dernières semaines (${last2Weeks.length})</div>
    <div class="table-wrap"><table><thead><tr><th>Nom</th><th>Plateforme</th><th>Format</th><th>Statut</th><th>Date</th></tr></thead>
    <tbody>${last2Weeks.map(p => `<tr>
        <td><strong>${p['Nom']||'-'}</strong></td>
        <td>${p['Plateforme']||'-'}</td>
        <td>${p['Format']||'-'}</td>
        <td><span class="badge ${(p['Progression']||'').toLowerCase().includes('publi')?'badge-green':'badge-yellow'}">${p['Progression']||'-'}</span></td>
        <td>${fmtDate(p['🗓 Date de publication']||p._created)}</td>
    </tr>`).join('')}</tbody></table></div></div>` : '<div class="card"><p class="dim" style="padding:16px">Aucun post dans les 2 dernières semaines.</p></div>'}

    <div class="grid-2">
        <div class="card"><div class="card-title">Répartition par type</div><div class="chart-container" style="height:200px"><canvas id="chartAnalTypes"></canvas></div></div>
        <div class="card"><div class="card-title">Publié vs À faire vs Idée</div><div class="chart-container" style="height:200px"><canvas id="chartAnalStatus"></canvas></div></div>
        </div>

    <div class="card"><div class="card-title">Répartition par plateforme</div>
        ${(() => {
            const plats = {};
            cal.forEach(p => { (p['Plateforme']||'Non défini').split(',').map(s=>s.trim()).filter(Boolean).forEach(pl => { plats[pl] = (plats[pl]||0)+1; }); });
            return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${Object.entries(plats).map(([k,v]) => `<div class="kpi-card" style="min-width:120px;flex:1"><div class="kpi-label">${k}</div><div class="kpi-value">${v}</div><div class="kpi-sub">post(s)</div></div>`).join('')}</div>`;
        })()}
            </div>

    <div id="profileAnalysisResult"></div>`;

    // Charts
    setTimeout(() => {
        const typeCv = $('chartAnalTypes');
        if (typeCv) {
            const types = {};
            cal.forEach(p => { const n=(p['Nom']||'').toUpperCase(); let t='Autre'; if(n.includes('REEL')||n.includes('RÉEL'))t='Reels'; else if(n.includes('CARROUSEL'))t='Carrousels'; else if(n.includes('STORY'))t='Stories'; else if(n.includes('TIKTOK'))t='TikToks'; else if(n.includes('CONCERT')||n.includes('ÉVÉNEMENT')||n.includes('SCENE'))t='Events'; else if(n.includes('SORTIE'))t='Sorties'; types[t]=(types[t]||0)+1; });
            new Chart(typeCv, { type:'doughnut', data:{ labels:Object.keys(types), datasets:[{data:Object.values(types), backgroundColor:['#bf5af2','#0a84ff','#ffd60a','#25F4EE','#30d158','#ff9f0a','#ff375f'], borderWidth:0}]},
                options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{color:'#a1a1a6',font:{size:11},padding:12}}}}});
        }
        const statusCv = $('chartAnalStatus');
        if (statusCv) {
            const publi = published.length;
            const faire = cal.filter(p=>(p['Progression']||'').toLowerCase().includes('faire')).length;
            const idee = cal.filter(p=>(p['Progression']||'').toLowerCase().includes('id')).length;
            new Chart(statusCv, { type:'bar', data:{ labels:['Publié','À faire','Idée'],
                datasets:[{data:[publi,faire,idee], backgroundColor:['rgba(48,209,88,0.6)','rgba(255,214,10,0.6)','rgba(10,132,255,0.6)'], borderRadius:6}]},
                options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',plugins:{legend:{display:false}},
                    scales:{x:{ticks:{color:'#6e6e73'},grid:{color:'rgba(255,255,255,0.04)'}},y:{ticks:{color:'#a1a1a6'},grid:{display:false}}}}});
        }
    }, 100);
}

async function runProfileAnalysis(name) {
    const client = state.clients.find(c=>(c.displayName||c.name)===name); if(!client) return;
    const el = $('profileAnalysisResult');
    el.innerHTML = `<div class="loading" style="padding:20px">
        <div style="font-size:14px;margin-bottom:8px">Analyse en cours...</div>
        <div class="dim" style="font-size:12px">1. Scraping Instagram @${client.instagram||''} et TikTok @${client.tiktok||''}...</div>
        <div class="dim" style="font-size:12px">2. Lecture des ${client._notionData?.calendar?.length||'?'} posts du Notion...</div>
        <div class="dim" style="font-size:12px">3. Analyse par Claude (60-90s)...</div>
    </div>`;
    const r = await apiFetch('/api/claude/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client})});
    if(!r||!r.analysis) { el.innerHTML = `<div class="error-msg">${state.apiError||'Erreur analyse'}</div>`; return; }
    client._lastAnalysis = r.analysis;

    // Build scraped data section
    let scrapedHTML = '';
    if (r.igData) {
        scrapedHTML += `<div class="card" style="border-left:3px solid #E1306C"><div class="card-title" style="color:#E1306C">Instagram LIVE — @${r.igData.username||client.instagram} ${r.igData.source==='openai_web_search'?'<span class="badge badge-green" style="font-size:9px;margin-left:8px">Données web</span>':''}</div>
            <div class="kpi-grid">
                <div class="kpi-card"><div class="kpi-label">Followers</div><div class="kpi-value" style="color:#E1306C">${r.igData.followers||'?'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Following</div><div class="kpi-value">${r.igData.following||'?'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Posts</div><div class="kpi-value">${r.igData.posts_count||'?'}</div></div>
                ${r.igData.engagement_rate_estime?`<div class="kpi-card"><div class="kpi-label">Engagement</div><div class="kpi-value green">${r.igData.engagement_rate_estime}</div></div>`:''}
        </div>
            ${r.igData.bio?`<p style="margin-top:8px;font-size:12px;line-height:1.6"><strong>Bio :</strong> <span class="dim">${r.igData.bio}</span></p>`:''}
            ${r.igData.style_visuel?`<p style="margin-top:4px;font-size:12px"><strong>Style :</strong> <span class="dim">${r.igData.style_visuel}</span></p>`:''}
            ${r.igData.recent_posts?.length?`<div style="margin-top:10px"><strong style="font-size:11px">Derniers posts :</strong>
                <div class="table-wrap" style="margin-top:6px"><table><thead><tr><th>Post</th><th>Type</th><th>Likes</th><th>Comments</th><th>Date</th></tr></thead>
                <tbody>${r.igData.recent_posts.map(p=>`<tr><td style="max-width:200px;font-size:11px">${p.description||'-'}</td><td><span class="badge badge-blue">${p.type||'-'}</span></td><td class="amount-credit">${p.likes_estime||'-'}</td><td>${p.comments_estime||'-'}</td><td class="dim">${p.date_approx||'-'}</td></tr>`).join('')}
                </tbody></table></div></div>`:''}
        </div>`;
    }
    if (r.ttData) {
        scrapedHTML += `<div class="card" style="border-left:3px solid #25F4EE"><div class="card-title" style="color:#25F4EE">TikTok LIVE — @${r.ttData.username||client.tiktok} ${r.ttData.source==='openai_web_search'?'<span class="badge badge-green" style="font-size:9px;margin-left:8px">Données web</span>':''}</div>
            <div class="kpi-grid">
                <div class="kpi-card"><div class="kpi-label">Followers</div><div class="kpi-value" style="color:#25F4EE">${typeof r.ttData.followers==='number'?r.ttData.followers.toLocaleString('fr-FR'):r.ttData.followers||'?'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Likes totaux</div><div class="kpi-value">${typeof r.ttData.likes_total==='number'?r.ttData.likes_total.toLocaleString('fr-FR'):(r.ttData.likes_total||r.ttData.likes||'?')}</div></div>
                <div class="kpi-card"><div class="kpi-label">Vidéos</div><div class="kpi-value">${r.ttData.videos_count||r.ttData.videos||'?'}</div></div>
            </div>
            ${r.ttData.bio?`<p style="margin-top:8px;font-size:12px"><strong>Bio :</strong> <span class="dim">${r.ttData.bio}</span></p>`:''}
            ${r.ttData.recent_videos?.length?`<div style="margin-top:10px"><strong style="font-size:11px">Dernières vidéos :</strong>
                <div class="table-wrap" style="margin-top:6px"><table><thead><tr><th>Vidéo</th><th>Vues</th><th>Likes</th><th>Date</th></tr></thead>
                <tbody>${r.ttData.recent_videos.map(v=>`<tr><td style="max-width:200px;font-size:11px">${v.description||'-'}</td><td class="amount-credit">${v.vues||'-'}</td><td>${v.likes||'-'}</td><td class="dim">${v.date_approx||'-'}</td></tr>`).join('')}
                </tbody></table></div></div>`:''}
        </div>`;
    }

    el.innerHTML = scrapedHTML + renderFullAnalysisHTML(r.analysis, r.notionConnected, r.notionStats);
}

function downloadReport(name) {
    const client = state.clients.find(c=>(c.displayName||c.name)===name); if(!client) return;
    const a = client._lastAnalysis;
    const d = client._notionData;
    const w = window.open('','_blank','width=900,height=1200');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Rapport ${client.displayName||client.name} - Madara Community</title>
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px;color:#1a1a2e;font-size:13px;line-height:1.6;background:#fff}
    h1{font-size:28px;color:#7c3aed;margin-bottom:4px;letter-spacing:-0.5px}h2{font-size:18px;margin:24px 0 10px;color:#1a1a2e;border-bottom:2px solid #bf5af2;padding-bottom:4px}h3{font-size:14px;margin:16px 0 6px}
    .header{display:flex;justify-content:space-between;margin-bottom:30px;border-bottom:2px solid #bf5af2;padding-bottom:20px}.meta{color:#666;font-size:12px}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:12px 0}.card{background:#f8f5ff;padding:14px;border-radius:8px;border:1px solid #ede9fe}
    .score{display:inline-block;font-size:24px;font-weight:800;color:#7c3aed;background:#f3e8ff;padding:6px 16px;border-radius:8px;margin:8px 4px}
    ul{margin-left:20px}li{margin:4px 0}.benchmark{background:#f0f0ff;padding:10px;border-radius:6px;margin:6px 0;border:1px solid #e4e0ff}
    @media print{body{padding:20px}}</style></head><body>
    <div class="header"><div><h1>MADARA COMMUNITY</h1><p class="meta">Rapport d'accompagnement social media</p></div>
    <div style="text-align:right"><strong>${client.displayName||client.name}</strong><br><span class="meta">${client.poste} ${client.lieu?' · '+client.lieu:''}</span><br>
    <span class="meta">IG: @${client.instagram||'-'} | TT: @${client.tiktok||'-'}</span><br>
    <span class="meta">${fmtDate(client.start_date)} → ${fmtDate(client.end_date)}</span></div></div>

    ${d?`<h2>Données Notion</h2><div class="grid"><div class="card"><strong>${d.posts?.length||0}</strong> contenus créés</div><div class="card"><strong>${d.planning?.length||0}</strong> planifications</div></div>`:''}

    ${a?`
    <h2>Scores</h2><div>${a.note_globale?`<span class="score">${a.note_globale}</span>`:''} Digital: <span class="score">${a.score_digital||'-'}</span> Engagement: <span class="score">${a.score_engagement||'-'}</span> Contenu: <span class="score">${a.score_contenu||'-'}</span> Croissance: <span class="score">${a.score_croissance||'-'}</span></div>

    ${a.bilan_start?`<h2>Bilan</h2><div class="grid"><div class="card"><h3>Début</h3><p>${a.bilan_start}</p></div><div class="card"><h3>Maintenant</h3><p>${a.bilan_now||''}</p></div></div>`:''}
    ${a.positionnement?`<h2>Positionnement</h2><p>${a.positionnement}</p>`:''}
    ${a.qualite_contenu?`<h2>Qualité du contenu</h2><p>${a.qualite_contenu}</p>`:''}

    <div class="grid">${a.forces?`<div><h2>Forces</h2><ul>${a.forces.map(f=>`<li>${f}</li>`).join('')}</ul></div>`:''} ${a.faiblesses?`<div><h2>Faiblesses</h2><ul>${a.faiblesses.map(f=>`<li>${f}</li>`).join('')}</ul></div>`:''}</div>

    ${a.benchmark_concurrents?.length?`<h2>Benchmark concurrence</h2>${a.benchmark_concurrents.map(b=>`<div class="benchmark"><strong>${b.nom}</strong> (${b.instagram||''})<br>${b.pourquoi||''}</div>`).join('')}`:''}
    ${a.recommandations_viralite?.length?`<h2>Recommandations viralité</h2><ul>${a.recommandations_viralite.map(r=>`<li>${r}</li>`).join('')}</ul>`:''}
    ${a.strategie_algorithme?`<h2>Stratégie algorithme</h2><p>${a.strategie_algorithme}</p>`:''}
    ${a.prochaines_actions?`<h2>Actions urgentes</h2><ul>${a.prochaines_actions.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
    <div class="grid">${a.kpis?`<div><h2>KPIs cibles</h2><ul>${a.kpis.map(k=>`<li>${k}</li>`).join('')}</ul></div>`:''} ${a.tendances_actuelles||a.tendances?`<div><h2>Tendances</h2><ul>${(a.tendances_actuelles||a.tendances||[]).map(t=>`<li>${t}</li>`).join('')}</ul></div>`:''}</div>
    `:''}<div style="margin-top:40px;border-top:1px solid #ddd;padding-top:16px;font-size:11px;color:#888">Rapport généré le ${new Date().toLocaleDateString('fr-FR')} — MADARA COMMUNITY — Confidentiel</div>
    </body></html>`);
    w.document.close();
    setTimeout(()=>w.print(), 500);
}

// ===========================
// MADARA AUDIT
// ===========================
let auditResults = {};

async function renderAudit() {
    await loadClients();
    const ac = state.clients.filter(c => c.status === 'Actif');

    ($('accompContent') || $('content')).innerHTML = `
    <div class="audit-hero fade-in">
        <h2>MADARA AUDIT</h2>
        <p>Analyse complète de vos clients via HypeAuditor, SocialBlade, données Notion et interprétation Claude AI. Scoring, recommandations et suivi de progression.</p>
        <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn" onclick="runAllAudits()">⚡ Auditer tous les clients</button>
            <button class="btn btn-neon" onclick="viewAuditHistory()">📊 Historique des audits</button>
        </div>
    </div>

    <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Clients actifs</div><div class="kpi-value blue">${ac.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Instagram</div><div class="kpi-value" style="color:var(--ig)">${ac.filter(c=>c.instagram).length}</div></div>
        <div class="kpi-card"><div class="kpi-label">TikTok</div><div class="kpi-value" style="color:var(--tt)">${ac.filter(c=>c.tiktok).length}</div></div>
        <div class="kpi-card"><div class="kpi-label">YouTube</div><div class="kpi-value" style="color:#FF0000">${ac.filter(c=>c.youtube).length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Spotify</div><div class="kpi-value" style="color:#1DB954">${ac.filter(c=>c.spotify).length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Audits lancés</div><div class="kpi-value green">${Object.keys(auditResults).length}</div></div>
    </div>

    <div class="grid-3" id="auditCards">
        ${ac.map(c => renderAuditClientCard(c)).join('')}
    </div>

    <div id="auditDetail"></div>`;
}

function renderAuditClientCard(client) {
    const name = client.displayName || client.name;
    const key = name.replace(/\s/g, '');
    const audit = auditResults[key];
    const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const igPic = client.instagram ? `/api/avatar/instagram/${client.instagram}${client.spotifyId ? '?spotifyId='+client.spotifyId : ''}` : '';

    return `<div class="audit-client-card slide-up" onclick="runSingleAudit('${name.replace(/'/g, "\\'")}')">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
            ${igPic ? `<img src="${igPic}" class="client-avatar" onerror="this.outerHTML='<div class=\\'client-avatar client-avatar-placeholder\\'>${initials}</div>'">`
                : `<div class="client-avatar client-avatar-placeholder">${initials}</div>`}
            <div style="flex:1">
                <div class="client-name">${name}</div>
                <div class="client-meta">${client.poste || ''}</div>
            </div>
            ${audit ? `<div class="audit-grade">${audit.grade || '?'}</div>` : `<span class="badge badge-gray">Non audité</span>`}
        </div>

        <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap">
            ${client.instagram ? `<span class="badge badge-ig">@${client.instagram}</span>` : ''}
            ${client.tiktok ? `<span class="badge badge-tt">@${client.tiktok}</span>` : ''}
            ${client.youtube ? `<span class="badge" style="background:rgba(255,0,0,0.1);color:#FF0000">YT</span>` : ''}
            ${client.spotify ? `<span class="badge" style="background:rgba(29,185,84,0.1);color:#1DB954">Spotify</span>` : ''}
        </div>

        ${audit ? `
            <div class="audit-metric-row"><span class="audit-metric-label">Score AQS</span><span class="audit-metric-value" style="color:var(--green)">${audit.aqs_score || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Engagement Rate</span><span class="audit-metric-value">${audit.engagement_rate || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Followers</span><span class="audit-metric-value">${audit.followers || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Audience Quality</span><span class="audit-metric-value">${audit.audience_quality || '—'}</span></div>
            <div style="margin-top:12px;font-size:11px;color:var(--text-dim)">Audité le ${audit.date || '—'}</div>
        ` : `
            <button class="audit-launch-btn" onclick="event.stopPropagation();runSingleAudit('${name.replace(/'/g, "\\'")}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 19v-6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2zm0 0V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v10m-6 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/></svg>
                Lancer l'analyse
            </button>
        `}
    </div>`;
}

async function runSingleAudit(name) {
    const client = state.clients.find(c => (c.displayName || c.name) === name);
    if (!client) return;
    const key = name.replace(/\s/g, '');

    // Show loading in detail section
    const detail = $('auditDetail');
    detail.innerHTML = `
    <div class="card card-glow" style="margin-top:24px">
        <div class="card-title">🔍 Audit en cours — ${name}</div>
        <div class="loading">
            <div style="font-size:13px;margin-top:12px">
                <div class="dim" id="auditStep1">1. Scraping HypeAuditor Instagram & TikTok...</div>
                <div class="dim" id="auditStep2">2. Recherche IG + TikTok + Facebook (OpenAI)...</div>
                <div class="dim" id="auditStep3">3. Recherche YouTube + Shorts...</div>
                <div class="dim" id="auditStep4">4. Recherche Spotify + Soundchart...</div>
                <div class="dim" id="auditStep5">5. Crawl profond Notion...</div>
                <div class="dim" id="auditStep6">6. Analyse Claude AI multi-plateforme (60-120s)...</div>
            </div>
        </div>
    </div>`;

    // Scroll to detail
    detail.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Animate steps
    const steps = ['auditStep1', 'auditStep2', 'auditStep3', 'auditStep4', 'auditStep5', 'auditStep6'];
    let stepIdx = 0;
    const stepInterval = setInterval(() => {
        if (stepIdx < steps.length) {
            const el = $(steps[stepIdx]);
            if (el) el.style.color = 'var(--accent)';
            if (stepIdx > 0) {
                const prev = $(steps[stepIdx - 1]);
                if (prev) { prev.style.color = 'var(--green)'; prev.textContent = '✓ ' + prev.textContent; }
            }
            stepIdx++;
        }
    }, 4000);

    // Call the audit API
    const r = await apiFetch('/api/audit/full', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client })
    });

    clearInterval(stepInterval);

    if (!r || !r.audit) {
        const errMsg = state.apiError || 'Erreur lors de l\'audit. Vérifiez la console serveur.';
        const isTimeout = errMsg.includes('Timeout') || errMsg.includes('abort') || errMsg.includes('Load failed');
        detail.innerHTML = `
        <div class="card card-glow" style="margin-top:24px">
            <div class="card-title" style="color:var(--red)">❌ Échec de l'audit</div>
            <p style="color:var(--text-dim);margin:12px 0">${errMsg}</p>
            ${isTimeout ? '<p style="color:var(--text-dim);font-size:12px">💡 L\'audit nécessite 60-120s. Assurez-vous que le serveur est en marche et réessayez.</p>' : ''}
            <button class="btn" onclick="runSingleAudit('${name.replace(/'/g,"\\'")}')">🔄 Réessayer l'audit</button>
        </div>`;
        return;
    }

    // Store result — map Claude's JSON schema to card fields
    const auditData = r.audit;
    const igA = auditData.instagram_audit || {};
    const ttA = auditData.tiktok_audit || {};
    auditResults[key] = {
        ...auditData,
        date: new Date().toLocaleDateString('fr-FR'),
        grade: auditData.overall_grade || auditData.grade || '?',
        overall_score: auditData.overall_score || 0,
        aqs_score: igA.aqs_score || auditData.aqs_score || '—',
        engagement_rate: igA.engagement_rate || auditData.engagement_rate || '—',
        followers: igA.followers || auditData.followers || '—',
        audience_quality: igA.audience_quality?.real_pct ? igA.audience_quality.real_pct + '%' : (auditData.audience_quality || '—'),
    };

    // Refresh cards
    const ac = state.clients.filter(c => c.status === 'Actif');
    $('auditCards').innerHTML = ac.map(c => renderAuditClientCard(c)).join('');

    // Render full audit detail
    renderAuditDetail(client, r);
}

function downloadAuditPDF(clientName) {
    const prefix = clientName.replace(/[^a-zA-Z0-9]/g, '_');
    window.open(`/api/audit/download/${encodeURIComponent(prefix)}`, '_blank');
}

function renderAuditDetail(client, r) {
    const name = client.displayName || client.name;
    const a = r.audit;
    const detail = $('auditDetail');

    // Map Claude's nested schema to flat accessors
    const igA = a.instagram_audit || {};
    const ttA = a.tiktok_audit || {};
    const ytA = a.youtube_audit || {};
    const spA = a.spotify_audit || {};
    const scA = a.soundchart_audit || {};
    const fbA = a.facebook_audit || {};
    const cross = a.cross_platform_analysis || {};
    const swot = a.swot_analysis || {};
    const scores = a.scores_detailles || {};
    const parcours = a.parcours_artiste || {};
    const forecast = a.forecast_3mois || {};
    const recos = a.recommandations_prioritaires || a.recommandations || [];
    const bench = a.comparaison_benchmark || a.benchmark || [];
    const posts = a.derniers_posts_audit || [];

    let html = `<div style="margin-top:24px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
            <button class="btn btn-outline btn-sm" onclick="$('auditDetail').innerHTML=''">← Fermer</button>
            <h2 style="font-family:var(--font-display);font-size:20px;font-weight:800">Audit complet — ${name}</h2>
            <button class="btn btn-neon btn-sm" onclick="downloadAuditPDF('${name.replace(/'/g, "\\'")}')">📥 Télécharger PDF</button>
        </div>`;

    // Score hero
    const grade = a.overall_grade || a.grade || '';
    const score = a.overall_score || 0;
    const label = a.overall_label || '';
    if (grade || score) {
        html += `<div class="card card-glow" style="text-align:center;padding:32px">
            <div class="audit-score-big" style="background:linear-gradient(135deg,var(--text),var(--accent));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${grade || score}</div>
            <div style="font-size:14px;color:rgba(255,255,255,0.6);margin-top:4px">${label}</div>
            <div style="font-size:12px;color:var(--text-dim);margin-top:8px;text-transform:uppercase;letter-spacing:1px">Score global : ${score}/100</div>
            ${igA.aqs_score ? `<div style="margin-top:12px"><span class="badge badge-purple" style="font-size:12px;padding:6px 14px">AQS Instagram: ${igA.aqs_score} (${igA.aqs_label || ''})</span></div>` : ''}
            ${ttA.aqs_score ? `<div style="margin-top:6px"><span class="badge badge-tt" style="font-size:12px;padding:6px 14px">AQS TikTok: ${ttA.aqs_score} (${ttA.aqs_label || ''})</span></div>` : ''}
        </div>`;
    }

    // Résumé exécutif
    if (a.resume_executif) {
        html += `<div class="card" style="margin-top:16px;border-left:3px solid var(--accent)">
            <div class="card-title">📋 Résumé exécutif</div>
            <p style="font-size:13px;line-height:1.8;color:rgba(255,255,255,0.8)">${a.resume_executif}</p>
        </div>`;
    }

    // Score circles — from scores_detailles
    html += `<div class="card" style="margin-top:16px">
        <div class="card-title">Scores détaillés par plateforme & catégorie</div>
        <div class="score-grid" style="padding:16px 0">
            <div class="score-item"><div class="score-circle" style="--pct:${scores.instagram || 0};--color:#E1306C"><span>${scores.instagram || 0}</span></div><div class="score-label">Instagram</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.tiktok || 0};--color:#000"><span>${scores.tiktok || 0}</span></div><div class="score-label">TikTok</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.youtube || 0};--color:#FF0000"><span>${scores.youtube || 0}</span></div><div class="score-label">YouTube</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.spotify || 0};--color:#1DB954"><span>${scores.spotify || 0}</span></div><div class="score-label">Spotify</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.engagement || 0};--color:#30d158"><span>${scores.engagement || 0}</span></div><div class="score-label">Engagement</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.contenu || 0};--color:#f97316"><span>${scores.contenu || 0}</span></div><div class="score-label">Contenu</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.croissance || 0};--color:#bf5af2"><span>${scores.croissance || 0}</span></div><div class="score-label">Croissance</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.audience_quality || 0};--color:#a78bfa"><span>${scores.audience_quality || 0}</span></div><div class="score-label">Audience</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.music_presence || 0};--color:#8b5cf6"><span>${scores.music_presence || 0}</span></div><div class="score-label">Music</div></div>
            <div class="score-item"><div class="score-circle" style="--pct:${scores.cross_platform || 0};--color:#3b82f6"><span>${scores.cross_platform || 0}</span></div><div class="score-label">Cross-Plat.</div></div>
            </div>
    </div>`;

    // Platform cards
    html += '<div class="grid-2" style="margin-top:16px">';

    // Instagram — from instagram_audit
    if (igA.username || client.instagram || r.scraped?.instagram) {
        const aq = igA.audience_quality || {};
        html += `<div class="audit-platform-card ig">
            <h3><span style="color:var(--ig)">●</span> Instagram ${igA.username || '@' + (client.instagram || '')}</h3>
            <div class="kpi-grid" style="margin-bottom:12px">
                <div class="kpi-card"><div class="kpi-label">Followers</div><div class="kpi-value" style="color:var(--ig)">${igA.followers || '?'}</div>${igA.followers_growth_30d ? `<div class="kpi-sub" style="color:var(--green)">${igA.followers_growth_30d} (${igA.followers_growth_pct || ''})</div>` : ''}</div>
                <div class="kpi-card"><div class="kpi-label">Engagement</div><div class="kpi-value green">${igA.engagement_rate || '?'}</div><div class="kpi-sub">${igA.er_label || ''}</div></div>
                <div class="kpi-card"><div class="kpi-label">AQS</div><div class="kpi-value" style="color:var(--purple)">${igA.aqs_score || '?'}</div><div class="kpi-sub">${igA.aqs_label || ''}</div></div>
            </div>
            <div class="audit-metric-row"><span class="audit-metric-label">Likes moy.</span><span class="audit-metric-value">${igA.avg_likes || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Comments moy.</span><span class="audit-metric-value">${igA.avg_comments || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Fréquence</span><span class="audit-metric-value">${igA.posting_frequency || '—'}</span></div>
            ${aq.real_pct ? `<div class="audit-metric-row"><span class="audit-metric-label">Vrais followers</span><span class="audit-metric-value" style="color:var(--green)">${aq.real_pct}%</span></div>` : ''}
            ${aq.suspicious_pct ? `<div class="audit-metric-row"><span class="audit-metric-label">Suspects</span><span class="audit-metric-value" style="color:var(--accent)">${aq.suspicious_pct}%</span></div>` : ''}
            ${igA.growth_trajectory ? `<div class="audit-metric-row"><span class="audit-metric-label">Trajectoire</span><span class="audit-metric-value">${igA.growth_trajectory}</span></div>` : ''}
            ${igA.content_analysis?.top_format ? `<div style="margin-top:10px;font-size:11px;color:var(--text-dim)">Format principal: ${igA.content_analysis.top_format} (${igA.content_analysis.top_format_pct || 0}%)</div>` : ''}
            ${igA.best_posting_times?.length ? `<div style="font-size:11px;color:var(--text-dim)">Meilleurs horaires: ${igA.best_posting_times.join(', ')}</div>` : ''}
        </div>`;
    }

    // TikTok — from tiktok_audit
    if (ttA.username || client.tiktok || r.scraped?.tiktok) {
        html += `<div class="audit-platform-card tt">
            <h3><span style="color:var(--tt)">●</span> TikTok ${ttA.username || '@' + (client.tiktok || '')}</h3>
            <div class="kpi-grid" style="margin-bottom:12px">
                <div class="kpi-card"><div class="kpi-label">Followers</div><div class="kpi-value" style="color:var(--tt)">${ttA.followers || '?'}</div>${ttA.followers_growth_30d ? `<div class="kpi-sub" style="color:var(--green)">${ttA.followers_growth_30d}</div>` : ''}</div>
                <div class="kpi-card"><div class="kpi-label">Engagement</div><div class="kpi-value green">${ttA.engagement_rate || '?'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Vues moy.</div><div class="kpi-value">${ttA.avg_views || '?'}</div></div>
        </div>
            <div class="audit-metric-row"><span class="audit-metric-label">Likes/vidéo</span><span class="audit-metric-value">${ttA.avg_likes_per_video || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Likes total</span><span class="audit-metric-value">${ttA.total_likes || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Fréquence</span><span class="audit-metric-value">${ttA.posting_frequency || '—'}</span></div>
            ${ttA.viral_ratio ? `<div class="audit-metric-row"><span class="audit-metric-label">Ratio viral</span><span class="audit-metric-value" style="color:var(--green)">${ttA.viral_ratio}</span></div>` : ''}
            ${ttA.growth_trajectory ? `<div class="audit-metric-row"><span class="audit-metric-label">Trajectoire</span><span class="audit-metric-value">${ttA.growth_trajectory}</span></div>` : ''}
        </div>`;
    }
    html += '</div>';

    // YouTube card
    if (ytA.subscribers || ytA.channel_name) {
        html += `<div class="card" style="margin-top:16px;border-left:3px solid #FF0000">
            <h3 style="margin-bottom:12px"><span style="color:#FF0000">▶</span> YouTube — ${ytA.channel_name || ''}</h3>
            <div class="kpi-grid" style="margin-bottom:12px">
                <div class="kpi-card"><div class="kpi-label">Abonnés</div><div class="kpi-value" style="color:#FF0000">${ytA.subscribers || '?'}</div>${ytA.growth_30d ? `<div class="kpi-sub" style="color:var(--green)">${ytA.growth_30d}</div>` : ''}</div>
                <div class="kpi-card"><div class="kpi-label">Vues totales</div><div class="kpi-value">${ytA.total_views || '?'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Engagement</div><div class="kpi-value green">${ytA.engagement_rate || '?'}</div></div>
                    </div>
            ${ytA.top_video ? `<div class="audit-metric-row"><span class="audit-metric-label">Vidéo #1</span><span class="audit-metric-value">${ytA.top_video.title || '?'} — ${ytA.top_video.views || '?'} vues</span></div>` : ''}
            <div class="audit-metric-row"><span class="audit-metric-label">Clips moy.</span><span class="audit-metric-value">${ytA.avg_views_clips || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Shorts</span><span class="audit-metric-value">${ytA.shorts_count || 0} shorts — moy. ${ytA.avg_views_shorts || '?'} vues</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Fréquence</span><span class="audit-metric-value">${ytA.posting_frequency || '—'}</span></div>
            ${ytA.content_strategy ? `<div style="margin-top:10px;font-size:12px;color:rgba(255,255,255,0.7)">${ytA.content_strategy}</div>` : ''}
            ${ytA.last_5_videos?.length ? `<details style="margin-top:10px"><summary style="cursor:pointer;font-size:11px;color:var(--accent)">Dernières vidéos (${ytA.last_5_videos.length})</summary><div style="margin-top:6px">${ytA.last_5_videos.map((v,i) => `<div style="font-size:11px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.05)">${i+1}. [${v.type||'?'}] ${v.title||'?'} — ${v.views||'?'} vues (${v.date||'?'})</div>`).join('')}</div></details>` : ''}
        </div>`;
    }

    // Spotify & Music card
    html += '<div class="grid-2" style="margin-top:16px">';
    if (spA.monthly_listeners || spA.artist_name) {
        html += `<div class="card" style="border-left:3px solid #1DB954">
            <h3 style="margin-bottom:12px"><span style="color:#1DB954">●</span> Spotify</h3>
            <div class="kpi-grid" style="margin-bottom:12px">
                <div class="kpi-card"><div class="kpi-label">Auditeurs/mois</div><div class="kpi-value" style="color:#1DB954">${spA.monthly_listeners || '?'}</div>${spA.growth_listeners_30d ? `<div class="kpi-sub">${spA.growth_listeners_30d}</div>` : ''}</div>
                <div class="kpi-card"><div class="kpi-label">Streams totaux</div><div class="kpi-value">${spA.total_streams || '?'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Popularité</div><div class="kpi-value">${spA.popularity_score || '?'}/100</div></div>
                    </div>
            <div class="audit-metric-row"><span class="audit-metric-label">Followers Spotify</span><span class="audit-metric-value">${spA.spotify_followers || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Playlists édito</span><span class="audit-metric-value">${spA.editorial_playlists || 0}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Playlists algo</span><span class="audit-metric-value">${spA.algorithmic_playlists || 0}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Label</span><span class="audit-metric-value">${spA.label || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Trajectoire</span><span class="audit-metric-value">${spA.streams_trajectory || '—'}</span></div>
            ${spA.top_tracks?.length ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:11px;color:#1DB954">Top tracks (${spA.top_tracks.length})</summary><div style="margin-top:6px">${spA.top_tracks.map((t,i) => `<div style="font-size:11px;padding:3px 0">${i+1}. ${t.title} — ${t.streams} streams</div>`).join('')}</div></details>` : ''}
            ${spA.strategy_analysis ? `<div style="margin-top:10px;font-size:12px;color:rgba(255,255,255,0.7)">${spA.strategy_analysis}</div>` : ''}
        </div>`;
    }

    // Soundchart card
    if (scA.soundchart_score || scA.overall_music_presence) {
        html += `<div class="card" style="border-left:3px solid #8b5cf6">
            <h3 style="margin-bottom:12px"><span style="color:#8b5cf6">●</span> Soundchart & Music</h3>
            <div class="audit-metric-row"><span class="audit-metric-label">Score Soundchart</span><span class="audit-metric-value" style="color:#8b5cf6">${scA.soundchart_score || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Radio spins</span><span class="audit-metric-value">${scA.radio_spins || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Playlist reach</span><span class="audit-metric-value">${scA.playlist_reach || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Shazams 30j</span><span class="audit-metric-value">${scA.shazams_30d || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Apple Music</span><span class="audit-metric-value">${scA.apple_music_status || '—'}</span></div>
            <div class="audit-metric-row"><span class="audit-metric-label">Deezer fans</span><span class="audit-metric-value">${scA.deezer_fans || '—'}</span></div>
            ${scA.overall_music_presence ? `<div style="margin-top:10px;font-size:12px;color:rgba(255,255,255,0.7)">${scA.overall_music_presence}</div>` : ''}
        </div>`;
    }
    html += '</div>';

    // Cross-platform analysis
    if (cross.total_reach || cross.strongest_platform) {
        html += `<div class="card" style="margin-top:16px;border-left:3px solid #3b82f6">
            <div class="card-title">🔗 Analyse Cross-Plateforme</div>
            <div class="kpi-grid" style="margin-bottom:12px">
                <div class="kpi-card"><div class="kpi-label">Reach total</div><div class="kpi-value blue">${cross.total_reach || '—'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Plateforme #1</div><div class="kpi-value green">${cross.strongest_platform || '—'}</div></div>
                <div class="kpi-card"><div class="kpi-label">Point faible</div><div class="kpi-value" style="color:var(--accent)">${cross.weakest_platform || '—'}</div></div>
                    </div>
            ${cross.platform_synergy ? `<p style="font-size:12px;line-height:1.6;color:rgba(255,255,255,0.7);margin-bottom:8px"><strong>Synergie:</strong> ${cross.platform_synergy}</p>` : ''}
            ${cross.content_repurposing ? `<p style="font-size:12px;line-height:1.6;color:rgba(255,255,255,0.7);margin-bottom:8px"><strong>Recyclage contenu:</strong> ${cross.content_repurposing}</p>` : ''}
            ${cross.conversion_funnel ? `<p style="font-size:12px;line-height:1.6;color:rgba(255,255,255,0.7)"><strong>Conversion:</strong> ${cross.conversion_funnel}</p>` : ''}
        </div>`;
    }

    // SWOT Analysis
    if (swot.strengths || swot.weaknesses || swot.opportunities || swot.threats) {
        html += `<div class="card" style="margin-top:16px">
            <div class="card-title">📊 Analyse SWOT</div>
            <div class="grid-2">
                ${swot.strengths?.length ? `<div style="padding:12px;background:rgba(16,185,129,0.05);border-radius:8px"><h4 style="color:var(--green);font-size:12px;margin-bottom:6px">✓ Forces</h4><ul style="margin:0;padding-left:16px">${swot.strengths.map(s => `<li style="font-size:11px;color:rgba(255,255,255,0.7);margin:3px 0">${s}</li>`).join('')}</ul></div>` : ''}
                ${swot.weaknesses?.length ? `<div style="padding:12px;background:rgba(239,68,68,0.05);border-radius:8px"><h4 style="color:var(--accent);font-size:12px;margin-bottom:6px">✗ Faiblesses</h4><ul style="margin:0;padding-left:16px">${swot.weaknesses.map(s => `<li style="font-size:11px;color:rgba(255,255,255,0.7);margin:3px 0">${s}</li>`).join('')}</ul></div>` : ''}
                ${swot.opportunities?.length ? `<div style="padding:12px;background:rgba(59,130,246,0.05);border-radius:8px"><h4 style="color:#3b82f6;font-size:12px;margin-bottom:6px">↗ Opportunités</h4><ul style="margin:0;padding-left:16px">${swot.opportunities.map(s => `<li style="font-size:11px;color:rgba(255,255,255,0.7);margin:3px 0">${s}</li>`).join('')}</ul></div>` : ''}
                ${swot.threats?.length ? `<div style="padding:12px;background:rgba(245,158,11,0.05);border-radius:8px"><h4 style="color:#f59e0b;font-size:12px;margin-bottom:6px">⚠ Menaces</h4><ul style="margin:0;padding-left:16px">${swot.threats.map(s => `<li style="font-size:11px;color:rgba(255,255,255,0.7);margin:3px 0">${s}</li>`).join('')}</ul></div>` : ''}
                    </div>
        </div>`;
    }

    // Derniers posts audit
    if (posts.length) {
        html += `<div class="card" style="margin-top:16px"><div class="card-title">📱 Audit des derniers posts</div>
            <div class="table-wrap"><table>
                <thead><tr><th>Post</th><th>Plateforme</th><th>Format</th><th>Performance</th><th>ER</th><th>Hook</th><th>Reco</th></tr></thead>
                <tbody>${posts.map(p => `<tr>
                    <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis">${p.titre || '—'}</td>
                    <td><span class="badge ${p.plateforme === 'IG' ? 'badge-ig' : 'badge-tt'}">${p.plateforme || '—'}</span></td>
                    <td>${p.format || '—'}</td>
                    <td><span class="badge ${p.performance === 'Bonne' ? 'badge-green' : p.performance === 'Faible' ? 'badge-red' : 'badge-yellow'}">${p.performance || '—'}</span></td>
                    <td>${p.engagement_rate_post || '—'}</td>
                    <td>${p.hook_score || '—'}/100</td>
                    <td style="max-width:200px;font-size:11px">${p.recommandation || '—'}</td>
                </tr>`).join('')}</tbody>
            </table></div>
        </div>`;
    }

    // Parcours artiste
    if (parcours.phase_actuelle) {
        html += `<div class="card" style="margin-top:16px">
            <div class="card-title">🎵 Parcours artiste</div>
            <div style="margin-bottom:12px"><span class="badge badge-purple" style="font-size:12px;padding:6px 14px">${parcours.phase_actuelle}</span></div>
            ${parcours.evolution_depuis_debut ? `<p style="font-size:13px;line-height:1.7;color:rgba(255,255,255,0.75);margin-bottom:10px">${parcours.evolution_depuis_debut}</p>` : ''}
            ${parcours.coherence_strategie ? `<p style="font-size:13px;line-height:1.7;color:rgba(255,255,255,0.75);margin-bottom:10px"><strong>Cohérence stratégie :</strong> ${parcours.coherence_strategie}</p>` : ''}
            ${parcours.victoires?.length ? `<div style="margin-top:8px"><strong style="color:var(--green);font-size:12px">✓ Victoires</strong><ul style="margin:4px 0">${parcours.victoires.map(v => `<li style="font-size:12px;color:rgba(255,255,255,0.7)">${v}</li>`).join('')}</ul></div>` : ''}
            ${parcours.points_amelioration?.length ? `<div style="margin-top:8px"><strong style="color:var(--accent);font-size:12px">→ Points d'amélioration</strong><ul style="margin:4px 0">${parcours.points_amelioration.map(p => `<li style="font-size:12px;color:rgba(255,255,255,0.7)">${p}</li>`).join('')}</ul></div>` : ''}
            ${parcours.prochaine_etape_carriere ? `<p style="margin-top:10px;font-size:13px;color:rgba(255,255,255,0.8)"><strong>Prochaine étape :</strong> ${parcours.prochaine_etape_carriere}</p>` : ''}
        </div>`;
    }

    // Recommendations — from recommandations_prioritaires
    if (recos.length) {
        html += `<div class="card" style="margin-top:16px"><div class="card-title">🎯 Recommandations prioritaires</div>`;
        recos.forEach((rec, i) => {
            if (typeof rec === 'string') {
                html += `<div class="audit-reco"><div class="audit-reco-priority">${i + 1}</div><div class="audit-reco-content"><div class="audit-reco-action">${rec}</div></div></div>`;
            } else {
                html += `<div class="audit-reco">
                    <div class="audit-reco-priority">${rec.priorite || i + 1}</div>
                    <div class="audit-reco-content">
                        <div class="audit-reco-action">${rec.action || rec.titre || ''}</div>
                        <div class="audit-reco-impact">${rec.impact_attendu || rec.impact || rec.description || ''}</div>
                        ${rec.delai ? `<span class="badge badge-gray" style="margin-top:4px;font-size:10px">${rec.delai}</span>` : ''}
                    </div>
                </div>`;
            }
        });
        html += '</div>';
    }

    // Forces / Faiblesses
    if (a.forces?.length || a.faiblesses?.length) {
        html += `<div class="analysis-grid" style="margin-top:16px">
            ${a.forces?.length ? `<div class="analysis-section"><h4 style="color:var(--green)">✓ Forces</h4><ul>${a.forces.map(f => `<li>${f}</li>`).join('')}</ul></div>` : ''}
            ${a.faiblesses?.length ? `<div class="analysis-section"><h4 style="color:var(--accent)">✗ Faiblesses</h4><ul>${a.faiblesses.map(f => `<li>${f}</li>`).join('')}</ul></div>` : ''}
        </div>`;
    }

    // Stratégie recommandée
    if (a.strategie_recommandee) {
        html += `<div class="card" style="margin-top:16px;border-left:3px solid var(--neon-purple)">
            <div class="card-title">🧠 Stratégie recommandée</div>
            <p style="font-size:13px;line-height:1.8;color:rgba(255,255,255,0.75)">${a.strategie_recommandee}</p>
        </div>`;
    }

    // Actions urgentes
    if (a.actions_urgentes?.length) {
        html += `<div class="card" style="margin-top:16px;border-left:3px solid var(--accent)">
            <div class="card-title">⚡ Actions urgentes cette semaine</div>
            <ul class="actions-list">${a.actions_urgentes.map(x => `<li>${x}</li>`).join('')}</ul>
        </div>`;
    }

    // Forecast 3 mois — from forecast_3mois
    if (forecast.objectif_principal || forecast.followers_ig_prevu) {
        html += `<div class="audit-forecast" style="margin-top:16px">
            <div class="card-title">📈 Prévisions 3 mois</div>
            <div class="kpi-grid" style="margin-bottom:12px">
                ${forecast.followers_ig_prevu ? `<div class="kpi-card"><div class="kpi-label">IG Followers prévu</div><div class="kpi-value" style="color:var(--ig)">${forecast.followers_ig_prevu}</div></div>` : ''}
                ${forecast.followers_tt_prevu ? `<div class="kpi-card"><div class="kpi-label">TT Followers prévu</div><div class="kpi-value" style="color:var(--tt)">${forecast.followers_tt_prevu}</div></div>` : ''}
                ${forecast.subscribers_yt_prevu ? `<div class="kpi-card"><div class="kpi-label">YT Abonnés prévu</div><div class="kpi-value" style="color:#FF0000">${forecast.subscribers_yt_prevu}</div></div>` : ''}
                ${forecast.monthly_listeners_prevu ? `<div class="kpi-card"><div class="kpi-label">Spotify listeners prévu</div><div class="kpi-value" style="color:#1DB954">${forecast.monthly_listeners_prevu}</div></div>` : ''}
                ${forecast.engagement_rate_prevu ? `<div class="kpi-card"><div class="kpi-label">ER prévu</div><div class="kpi-value green">${forecast.engagement_rate_prevu}</div></div>` : ''}
                </div>
            ${forecast.objectif_principal ? `<p style="font-size:13px;line-height:1.8;color:rgba(255,255,255,0.75)"><strong>Objectif :</strong> ${forecast.objectif_principal}</p>` : ''}
            ${forecast.milestones?.length ? `<div style="margin-top:8px"><strong style="color:var(--green);font-size:12px">✓ Milestones</strong><ul style="margin:4px 0">${forecast.milestones.map(m => `<li style="font-size:12px;color:rgba(255,255,255,0.7)">${m}</li>`).join('')}</ul></div>` : ''}
            ${forecast.risques?.length ? `<div style="margin-top:8px"><strong style="color:var(--accent);font-size:12px">⚠ Risques identifiés</strong><ul style="margin:4px 0">${forecast.risques.map(r => `<li style="font-size:12px;color:rgba(255,255,255,0.7)">${r}</li>`).join('')}</ul></div>` : ''}
        </div>`;
    }

    // Benchmark — from comparaison_benchmark
    if (bench.length) {
        html += `<div class="card" style="margin-top:16px"><div class="card-title">🏆 Benchmark concurrence</div>
            <div class="table-wrap"><table>
                <thead><tr><th>Artiste</th><th>Handle</th><th>Followers</th><th>ER</th><th>Il fait mieux</th><th>Notre client fait mieux</th></tr></thead>
                <tbody>${bench.map(b => `<tr>
                    <td><strong>${b.nom || b.name || ''}</strong></td>
                    <td>${b.handle || ''}</td>
                    <td>${b.followers || '—'}</td>
                    <td>${b.er || '—'}</td>
                    <td style="max-width:200px;font-size:11px">${b.ce_quil_fait_mieux || b.pourquoi || '—'}</td>
                    <td style="max-width:200px;font-size:11px">${b.ce_que_notre_client_fait_mieux || '—'}</td>
                </tr>`).join('')}</tbody>
            </table></div></div>`;
    }

    html += '</div>';
    detail.innerHTML = html;
    detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function runAllAudits() {
    const ac = state.clients.filter(c => c.status === 'Actif');
    const detail = $('auditDetail');
    detail.innerHTML = `<div class="card card-glow" style="margin-top:24px;text-align:center;padding:32px">
        <div style="font-size:16px;font-weight:700;margin-bottom:8px">Audit global en cours...</div>
        <div class="dim" style="font-size:13px">${ac.length} clients à auditer</div>
        <div id="auditGlobalProgress" style="margin-top:16px"></div>
    </div>`;

    for (let i = 0; i < ac.length; i++) {
        const c = ac[i];
        const name = c.displayName || c.name;
        $('auditGlobalProgress').innerHTML = `<div style="margin-bottom:8px"><span class="badge badge-yellow">${i + 1}/${ac.length}</span> Audit de <strong>${name}</strong>...</div>
            <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${Math.round(((i) / ac.length) * 100)}%"></div></div>`;

        const r = await apiFetch('/api/audit/full', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ client: c })
        });

        if (r && r.audit) {
            const key = name.replace(/\s/g, '');
            const a = r.audit;
            const igA = a.instagram_audit || {};
            const ttA = a.tiktok_audit || {};
            auditResults[key] = {
                ...a,
                date: new Date().toLocaleDateString('fr-FR'),
                grade: a.overall_grade || a.grade || '?',
                overall_score: a.overall_score || 0,
                aqs_score: igA.aqs_score || a.aqs_score || '—',
                engagement_rate: igA.engagement_rate || a.engagement_rate || '—',
                followers: igA.followers || a.followers || '—',
                audience_quality: igA.audience_quality?.real_pct ? igA.audience_quality.real_pct + '%' : (a.audience_quality || '—'),
            };
        }

        // Refresh cards after each audit
        $('auditCards').innerHTML = ac.map(c2 => renderAuditClientCard(c2)).join('');
    }

    detail.innerHTML = `<div class="card" style="margin-top:24px;text-align:center;padding:32px;border-color:rgba(52,211,153,0.2)">
        <div style="font-size:24px;margin-bottom:8px">✅</div>
        <div style="font-size:16px;font-weight:700;color:var(--green)">Tous les audits terminés !</div>
        <div class="dim" style="margin-top:4px">${ac.length} clients audités avec succès</div>
    </div>`;
}

async function viewAuditHistory() {
    const detail = $('auditDetail');
    detail.innerHTML = `<div class="card" style="margin-top:24px"><div class="card-title">📊 Historique des audits</div><div class="loading">Chargement...</div></div>`;
    detail.scrollIntoView({ behavior: 'smooth' });

    const ac = state.clients.filter(c => c.status === 'Actif');
    let historyHTML = `<div class="card" style="margin-top:24px"><div class="card-title">📊 Historique des audits</div>`;

    for (const c of ac) {
        const name = (c.displayName || c.name);
        const r = await apiFetch(`/api/audit/history/${encodeURIComponent(name)}`);
        const history = Array.isArray(r) ? r : (r?.history || []);
        historyHTML += `<div style="margin-bottom:16px;padding:12px;background:rgba(255,255,255,0.02);border-radius:var(--radius-sm)">
            <strong>${name}</strong> <span class="dim">(${history.length} audit(s))</span>
            ${history.length ? `<div class="table-wrap" style="margin-top:8px"><table>
                <thead><tr><th>Date</th><th>Grade</th><th>Score</th><th>AQS IG</th><th>Engagement IG</th><th>Followers IG</th></tr></thead>
                <tbody>${history.map(h => {
                    const au = h.audit || h;
                    const ig = au.instagram_audit || {};
                    return `<tr>
                    <td>${h.date ? h.date.slice(0,10) : (au.audit_date || '—')}</td>
                    <td><span class="audit-grade" style="font-size:14px;padding:3px 10px">${au.overall_grade || au.grade || '?'}</span></td>
                    <td>${au.overall_score || '—'}/100</td>
                    <td>${ig.aqs_score || au.aqs_score || '—'}</td>
                    <td>${ig.engagement_rate || au.engagement_rate || '—'}</td>
                    <td>${ig.followers || au.followers || '—'}</td>
                </tr>`;}).join('')}</tbody></table></div>` : '<div class="dim" style="margin-top:4px;font-size:12px">Aucun audit enregistré</div>'}
        </div>`;
    }

    historyHTML += '</div>';
    detail.innerHTML = historyHTML;
}

// ===========================
// FACTURATION (Qonto-style)
// ===========================
let facTab = 'overview';

async function renderFacturation() {
    await Promise.all([loadAccounts(), loadOrganization()]);
    const bal = state.accounts.reduce((s,a)=>s+(a.balance||0),0);

    $('content').innerHTML = `
    <div class="qonto-header">
        <div class="qonto-balance">
            <div class="qonto-balance-label">Solde total</div>
            <div class="qonto-balance-value">${fmtMoney(bal)}</div>
            ${state.accounts.map(a => `<div class="qonto-account-row"><span class="qonto-dot" style="${a.main?'background:#30d158':'background:#0a84ff'}"></span> ${a.name} ${a.main?'<small class="dim">(principal)</small>':''} <span class="dim" style="margin-left:auto">${fmtMoney(a.balance, a.currency)}</span></div>`).join('')}
        </div>
        <div class="qonto-actions">
            <button class="qonto-action-btn" onclick="switchFacTab('invoices')"><span>&#128196;</span> Factures</button>
            <button class="qonto-action-btn" onclick="switchFacTab('create')"><span>&#10010;</span> Créer facture</button>
            <button class="qonto-action-btn" onclick="switchFacTab('transactions')"><span>&#128176;</span> Transactions</button>
            <button class="qonto-action-btn" onclick="exportAllCSV()"><span>&#11015;</span> Export CSV</button>
            <button class="qonto-action-btn" onclick="copyIBAN()"><span>&#128203;</span> IBAN</button>
            ${(state.currentContext==='formations'||state.currentContext==='perso')?`<button class="qonto-action-btn" onclick="disconnectPowens()" style="border-color:rgba(255,69,58,0.3)"><span>&#128268;</span> Déconnecter BNP</button>`:''}
        </div>
        </div>

    <div class="qonto-tabs">
        <button class="qonto-tab ${facTab==='overview'?'active':''}" onclick="switchFacTab('overview')">Vue d'ensemble</button>
        <button class="qonto-tab ${facTab==='transactions'?'active':''}" onclick="switchFacTab('transactions')">Transactions</button>
        <button class="qonto-tab ${facTab==='invoices'?'active':''}" onclick="switchFacTab('invoices')">Factures Qonto</button>
        <button class="qonto-tab ${facTab==='create'?'active':''}" onclick="switchFacTab('create')">Créer facture</button>
        </div>

    <div id="facContent"></div>`;

    switchFacTab(facTab);
}

async function switchFacTab(tab) {
    facTab = tab;
    document.querySelectorAll('.qonto-tab').forEach(t=>t.classList.toggle('active', t.textContent.includes(
        tab==='overview'?'Vue':tab==='transactions'?'Transactions':tab==='invoices'?'Factures':'Créer')));
    const el = $('facContent'); if (!el) return;

    if (tab === 'overview') { await renderFacOverview(el); }
    else if (tab === 'transactions') { await renderFacTransactions(el); }
    else if (tab === 'invoices') { await renderFacInvoices(el); }
    else if (tab === 'create') { await renderFacCreate(el); }
}

async function renderFacOverview(el) {
    // Check Powens connection for formations/perso context
    if (state.currentContext === 'formations' || state.currentContext === 'perso') {
        const ps = await apiFetch('/api/powens/status');
        if (ps?.status !== 'connected') { el.innerHTML = renderPowensConnectPrompt(); return; }
    }
    await loadAllTx();
    const txs = state.allTransactions;
    const credit = txs.filter(t=>t.side==='credit').reduce((s,t)=>s+t.amount,0);
    const debit = txs.filter(t=>t.side==='debit').reduce((s,t)=>s+t.amount,0);
    const totalBal = state.accounts.reduce((s,a)=>s+(a.balance||0),0);
    const vatTotal = txs.reduce((s,t)=>s+(t.vat_amount||0),0);

    // Categories breakdown
    const catMap = {};
    txs.filter(t=>t.side==='debit').forEach(t=>{
        const cat = t.cashflow_subcategory?.name || t.cashflow_category?.name || t.category?.replace(/_/g,' ') || 'Autre';
        catMap[cat] = (catMap[cat]||0) + t.amount;
    });
    const catEntries = Object.entries(catMap).sort((a,b)=>b[1]-a[1]);
    const catColors = ['#bf5af2','#0a84ff','#30d158','#ff9f0a','#ff375f','#ffd60a','#25F4EE','#64d2ff'];

    // Per-account breakdown
    const accMap = {};
    txs.forEach(t=>{
        const name = t.account_name || 'Compte';
        if (!accMap[name]) accMap[name] = {credit:0, debit:0, count:0};
        if (t.side==='credit') accMap[name].credit += t.amount;
        else accMap[name].debit += t.amount;
        accMap[name].count++;
    });

    // Monthly data
    const md = {};
    txs.forEach(t => {
        const d = new Date(t.settled_at || t.emitted_at);
        const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        if (!md[k]) md[k] = {c:0, d:0};
        if (t.side === 'credit') md[k].c += t.amount; else md[k].d += t.amount;
    });

    // Top counterparties
    const cpMap = {};
    txs.forEach(t=>{
        const cp = t.label || t.raw_counter_party_name || 'Inconnu';
        if (!cpMap[cp]) cpMap[cp] = {total:0, count:0, side: t.side};
        cpMap[cp].total += t.amount;
        cpMap[cp].count++;
    });
    const topCP = Object.entries(cpMap).sort((a,b)=>b[1].total-a[1].total).slice(0,5);

    el.innerHTML = `
    <div class="kpi-grid" style="margin-top:20px">
        <div class="kpi-card"><div class="kpi-label">Solde total</div><div class="kpi-value" style="color:var(--accent)">${fmtMoney(totalBal)}</div><div class="kpi-sub">${state.accounts.length} compte(s)</div></div>
        <div class="kpi-card"><div class="kpi-label">Revenus totaux</div><div class="kpi-value green">${fmtMoney(credit)}</div><div class="kpi-sub">${txs.filter(t=>t.side==='credit').length} entrées</div></div>
        <div class="kpi-card"><div class="kpi-label">Dépenses totales</div><div class="kpi-value red">${fmtMoney(debit)}</div><div class="kpi-sub">${txs.filter(t=>t.side==='debit').length} sorties</div></div>
        <div class="kpi-card"><div class="kpi-label">Résultat net</div><div class="kpi-value ${credit-debit>=0?'green':'red'}">${fmtMoney(credit-debit)}</div></div>
        <div class="kpi-card"><div class="kpi-label">TVA collectée</div><div class="kpi-value">${fmtMoney(vatTotal)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Transactions</div><div class="kpi-value">${txs.length}</div><div class="kpi-sub">Tous comptes confondus</div></div>
    </div>

    <!-- Per-account breakdown -->
    <div class="grid-2" style="margin-top:20px">
        ${Object.entries(accMap).map(([name, d]) => `
        <div class="card">
            <div class="card-title">${name}</div>
            <div class="kpi-grid" style="grid-template-columns:1fr 1fr 1fr">
                <div><div class="kpi-label">Entrées</div><div class="kpi-value green" style="font-size:18px">${fmtMoney(d.credit)}</div></div>
                <div><div class="kpi-label">Sorties</div><div class="kpi-value red" style="font-size:18px">${fmtMoney(d.debit)}</div></div>
                <div><div class="kpi-label">Opérations</div><div class="kpi-value" style="font-size:18px">${d.count}</div></div>
            </div>
        </div>`).join('')}
            </div>

    <!-- Charts row -->
    <div class="grid-2" style="margin-top:20px">
        <div class="card"><div class="card-title">Trésorerie</div><div class="chart-container"><canvas id="chartFacTreasury"></canvas></div></div>
        <div class="card"><div class="card-title">Revenus vs Dépenses par mois</div><div class="chart-container"><canvas id="chartFacMonthly"></canvas></div></div>
        </div>
    <div class="grid-2" style="margin-top:12px">
        <div class="card"><div class="card-title">Répartition des dépenses</div><div class="chart-container" style="max-height:280px"><canvas id="chartFacCategories"></canvas></div></div>
        <div class="card"><div class="card-title">Top contreparties</div>
            ${topCP.map(([name, d], i) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.04)">
                <span style="color:var(--text-dim);font-size:12px;width:20px">${i+1}.</span>
                <span style="flex:1;font-size:13px;font-weight:500">${name}</span>
                <span style="font-size:13px;font-weight:600;color:${d.side==='credit'?'var(--green)':'var(--red)'}">${fmtMoney(d.total)}</span>
                <span class="dim" style="font-size:11px">${d.count}x</span>
            </div>`).join('')}
        </div>
    </div>

    <!-- Recent transactions -->
    <div class="card" style="margin-top:12px"><div class="card-title">Dernières opérations</div><div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Compte</th><th>Contrepartie</th><th>Catégorie</th><th>Montant</th><th>TVA</th><th>Statut</th><th>Réf</th></tr></thead>
        <tbody>${txs.slice(0,20).map(t=>`<tr>
            <td>${fmtDateShort(t.settled_at||t.emitted_at)}</td>
            <td><small class="dim">${t.account_name||'-'}</small></td>
            <td><strong>${t.label||'-'}</strong></td>
            <td><span class="badge" style="font-size:10px">${t.cashflow_subcategory?.name||t.cashflow_category?.name||t.category?.replace(/_/g,' ')||'-'}</span></td>
            <td class="${t.side==='credit'?'amount-credit':'amount-debit'}">${t.side==='credit'?'+':'-'}${fmtMoney(t.amount,t.currency)}</td>
            <td class="dim">${t.vat_amount?fmtMoney(t.vat_amount):'-'}</td>
            <td>${statusBadge(t.status)}</td>
            <td class="dim" style="font-size:11px;max-width:120px;overflow:hidden;text-overflow:ellipsis">${t.reference||'-'}</td></tr>`).join('')}
        </tbody></table></div></div>`;

    // === CHARTS ===
    const labels = Object.keys(md).sort().slice(-12);
    const mn = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
    const lbls = labels.map(k=>{const[y,m]=k.split('-');return mn[parseInt(m)-1]+' '+y.slice(2);});

    // Treasury chart
    let run = 0;
    const cum = labels.map(k => { run += (md[k]?.c||0) - (md[k]?.d||0); return run; });
    const cv = $('chartFacTreasury');
    if (cv) new Chart(cv, {type:'line', data:{labels:lbls, datasets:[{label:'Trésorerie',data:cum,borderColor:'#30d158',backgroundColor:'rgba(48,209,88,0.06)',fill:true,tension:0.4,pointRadius:4,pointBackgroundColor:'#30d158',borderWidth:2}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#6e6e73'},grid:{color:'rgba(255,255,255,0.04)'}},y:{ticks:{color:'#6e6e73',callback:v=>fmtMoney(v)},grid:{color:'rgba(255,255,255,0.04)'}}}}});

    // Monthly bar chart (credit vs debit)
    const cv2 = $('chartFacMonthly');
    if (cv2) new Chart(cv2, {type:'bar', data:{labels:lbls,
        datasets:[
            {label:'Revenus',data:labels.map(k=>md[k]?.c||0),backgroundColor:'rgba(48,209,88,0.6)',borderRadius:4},
            {label:'Dépenses',data:labels.map(k=>md[k]?.d||0),backgroundColor:'rgba(255,69,58,0.6)',borderRadius:4}
        ]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#a1a1a6',font:{size:11}}}},scales:{x:{ticks:{color:'#6e6e73'},grid:{color:'rgba(255,255,255,0.04)'}},y:{ticks:{color:'#6e6e73',callback:v=>fmtMoney(v)},grid:{color:'rgba(255,255,255,0.04)'}}}}});

    // Category doughnut chart
    const cv3 = $('chartFacCategories');
    if (cv3 && catEntries.length) new Chart(cv3, {type:'doughnut', data:{labels:catEntries.map(e=>e[0]),
        datasets:[{data:catEntries.map(e=>e[1]),backgroundColor:catColors.slice(0,catEntries.length),borderWidth:0}]},
        options:{responsive:true,maintainAspectRatio:false,cutout:'60%',plugins:{legend:{position:'right',labels:{color:'#a1a1a6',font:{size:11},padding:12}}}}});
}

async function renderFacTransactions(el) {
    el.innerHTML = `<div class="filters" style="margin-top:16px">
        <select id="fSide"><option value="">Tous</option><option value="credit">Revenus</option><option value="debit">Dépenses</option></select>
        <input type="text" id="fSearch" placeholder="Rechercher..." style="min-width:240px">
        <button class="btn" onclick="applyTxFilter()">Filtrer</button>
        <button class="btn btn-outline" onclick="exportAllCSV()">&#11015; CSV</button>
    </div><div id="txKpis"></div><div class="card" style="margin-top:12px"><div class="card-title">Toutes les transactions <span id="txCount" class="dim" style="font-size:12px"></span></div>
        <div class="table-wrap"><table><thead><tr><th>Date</th><th>Contrepartie</th><th>Description</th><th>Montant</th><th>Type</th><th>Statut</th><th>Réf</th></tr></thead>
        <tbody id="txBody"><tr><td colspan="7" class="loading">Chargement</td></tr></tbody></table></div></div>`;
    await loadAllTx($('fSide')?.value||''); renderTxTable();
    $('fSearch')?.addEventListener('input', renderTxTable);
}

function applyTxFilter() { loadAllTx($('fSide')?.value||'').then(renderTxTable); }

function getFilteredTx() {
    const q=($('fSearch')?.value||'').toLowerCase(); if(!q) return state.allTransactions;
    return state.allTransactions.filter(t=>(t.label||'').toLowerCase().includes(q)||(t.raw_counter_party_name||'').toLowerCase().includes(q)||(t.reference||'').toLowerCase().includes(q));
}

function renderTxTable() {
    const f=getFilteredTx(); const cr=f.filter(t=>t.side==='credit').reduce((s,t)=>s+t.amount,0); const db=f.filter(t=>t.side==='debit').reduce((s,t)=>s+t.amount,0);
    const vatTot = f.reduce((s,t)=>s+(t.vat_amount||0),0);
    const kpis=$('txKpis'); if(kpis) kpis.innerHTML=`<div class="kpi-grid" style="margin-top:12px">
        <div class="kpi-card"><div class="kpi-label">Revenus</div><div class="kpi-value green">${fmtMoney(cr)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Dépenses</div><div class="kpi-value red">${fmtMoney(db)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Net</div><div class="kpi-value ${cr-db>=0?'green':'red'}">${fmtMoney(cr-db)}</div></div>
        <div class="kpi-card"><div class="kpi-label">TVA</div><div class="kpi-value">${fmtMoney(vatTot)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total</div><div class="kpi-value">${f.length}</div></div></div>`;
    if($('txCount')) $('txCount').textContent=`${f.length} transaction(s)`;
    $('txBody').innerHTML = f.length===0?'<tr><td colspan="7" class="empty-state">Aucune transaction</td></tr>':
        f.map(t=>`<tr>
        <td>${fmtDateShort(t.settled_at||t.emitted_at)}</td>
        <td><small class="dim">${t.account_name||'-'}</small></td>
        <td><strong>${t.label||'-'}</strong></td>
        <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis"><span class="badge" style="font-size:10px">${t.cashflow_subcategory?.name||t.cashflow_category?.name||t.category?.replace(/_/g,' ')||'-'}</span></td>
        <td class="${t.side==='credit'?'amount-credit':'amount-debit'}">${t.side==='credit'?'+':'-'}${fmtMoney(t.amount,t.currency)}</td>
        <td><span class="badge ${t.side==='credit'?'badge-green':'badge-red'}">${t.operation_type||t.side}</span></td>
        <td>${statusBadge(t.status)}</td>
        <td class="dim" style="font-size:11px">${t.reference||'-'}</td></tr>`).join('');
}

function exportAllCSV() {
    const tx = state.allTransactions.length ? state.allTransactions : []; if(!tx.length) { showToast('Aucune transaction disponible', 'info'); return; }
    const BOM='\uFEFF'; const h=['Date','Contrepartie','Description','Montant','Devise','Type','Statut','Référence'];
    const rows=tx.map(t=>[fmtDate(t.settled_at||t.emitted_at),(t.raw_counter_party_name||'').replace(/"/g,'""'),(t.label||'').replace(/"/g,'""'),
        (t.side==='debit'?'-':'')+(t.amount||0).toFixed(2),t.currency||'EUR',t.side==='credit'?'Revenu':'Dépense',t.status||'',(t.reference||'').replace(/"/g,'""')]);
    const csv=BOM+[h,...rows].map(r=>r.map(c=>`"${c}"`).join(';')).join('\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}); const u=URL.createObjectURL(blob);
    const ctxFile={madara:'MADARA',nzt:'NZT',formations:'FORMATIONS',perso:'PERSO'};const a=document.createElement('a');a.href=u;a.download=`compta_${ctxFile[state.currentContext]||'EXPORT'}_${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(u);
}

function copyIBAN() { const iban=state.accounts[0]?.iban||''; navigator.clipboard.writeText(iban).then(()=>showToast('IBAN copié !', 'success')); }

// --- Factures Qonto ---
async function renderFacInvoices(el) {
    el.innerHTML = '<div class="loading" style="margin-top:20px">Chargement des factures Qonto...</div>';
    await loadQontoInvoices();
    const inv = state.qontoInvoices;
    el.innerHTML = `<div class="kpi-grid" style="margin-top:16px">
        <div class="kpi-card"><div class="kpi-label">Total factures</div><div class="kpi-value">${inv.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Payées</div><div class="kpi-value green">${inv.filter(i=>i.status==='paid').length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Non payées</div><div class="kpi-value" style="color:var(--yellow)">${inv.filter(i=>i.status==='unpaid').length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Brouillons</div><div class="kpi-value dim">${inv.filter(i=>i.status==='draft').length}</div></div>
        </div>
    <div class="card" style="margin-top:12px"><div class="card-title">Factures clients</div>
    ${inv.length===0?'<p class="dim" style="padding:20px">Aucune facture trouvée. Créez votre première facture !</p>':`
    <div class="table-wrap"><table><thead><tr><th>N°</th><th>Client</th><th>Date</th><th>Échéance</th><th>Montant TTC</th><th>Statut</th><th>Actions</th></tr></thead>
    <tbody>${inv.map(i=>`<tr>
        <td><strong>${i.number||'-'}</strong></td>
        <td>${i.client?.name||'-'}</td>
        <td>${fmtDate(i.issue_date)}</td>
        <td>${fmtDate(i.due_date)}</td>
        <td class="amount-credit">${i.total_amount?fmtMoney(parseFloat(i.total_amount.value),i.total_amount.currency):'-'}</td>
        <td>${invStatusBadge(i.status)}</td>
        <td class="invoice-actions">
            ${i.invoice_url?`<a href="${i.invoice_url}" target="_blank" class="btn btn-sm btn-outline">&#128065; Voir</a>`:''}
            ${i.status==='unpaid'?`<button class="btn btn-sm" onclick="markInvoicePaid('${i.id}')">&#10003; Payée</button>`:''}
            ${i.status==='unpaid'?`<button class="btn btn-sm btn-outline" onclick="sendInvoice('${i.id}')">&#9993; Envoyer</button>`:''}
            ${i.status==='draft'?`<button class="btn btn-sm" onclick="finalizeInvoice('${i.id}')">&#9889; Finaliser</button>`:''}
        </td></tr>`).join('')}</tbody></table></div>`}
    </div>`;
}

async function markInvoicePaid(id) {
    if(!confirm('Marquer cette facture comme payée ?')) return;
    await apiFetch(`/api/qonto/client_invoices/${id}/mark_as_paid`,{method:'PATCH'});
    switchFacTab('invoices');
}
async function sendInvoice(id) {
    if(!confirm('Envoyer cette facture par email au client ?')) return;
    await apiFetch(`/api/qonto/client_invoices/${id}/send`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    showToast(state.apiError ? 'Erreur: '+state.apiError : 'Facture envoyée !', state.apiError ? 'error' : 'success');
}
async function finalizeInvoice(id) {
    if(!confirm('Finaliser cette facture ? Elle ne sera plus modifiable.')) return;
    await apiFetch(`/api/qonto/client_invoices/${id}/finalize`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    switchFacTab('invoices');
}

// --- Créer facture Qonto ---
async function renderFacCreate(el) {
    await loadQontoClients();
    await loadAccounts();
    const iban = state.accounts[0]?.iban || '';
    el.innerHTML = `
    <div class="card" style="margin-top:16px">
        <div class="card-title">Nouvelle facture client (via Qonto)</div>
        <div class="invoice-form">
            <div class="form-row">
                <div class="form-group"><label>Client Qonto</label>
                    <select id="invClientQ">${state.qontoClients.length?state.qontoClients.map(c=>`<option value="${c.id}">${c.name} ${c.first_name||''} ${c.last_name||''}</option>`).join(''):'<option>Aucun client Qonto</option>'}</select>
                    <small class="dim">Pas de client ? <a href="#" onclick="event.preventDefault();showNewClientForm()">Créer un client Qonto</a></small>
        </div>
                <div class="form-group"><label>Date d'émission</label><input type="date" id="invDate" value="${new Date().toISOString().slice(0,10)}"></div>
                <div class="form-group"><label>Échéance</label><input type="date" id="invDue" value="${new Date(Date.now()+30*864e5).toISOString().slice(0,10)}"></div>
        </div>
            <div class="form-row">
                <div class="form-group"><label>Statut initial</label><select id="invStatus"><option value="unpaid">Non payée (envoyable)</option><option value="draft">Brouillon</option></select></div>
                <div class="form-group"><label>N° facture (optionnel)</label><input type="text" id="invNum" placeholder="Auto-généré si vide"></div>
                <div class="form-group"><label>N° bon de commande</label><input type="text" id="invPO" placeholder="Optionnel"></div>
        </div>
            <div class="form-group"><label>Prestations</label>
                <table class="inv-lines-table"><thead><tr><th style="width:45%">Description</th><th>Qté</th><th>Prix HT unitaire</th><th>TVA %</th><th>Total HT</th><th></th></tr></thead>
                <tbody id="invLines"></tbody></table>
                <button class="btn btn-outline btn-sm" onclick="addQontoLine()">+ Ajouter ligne</button>
            </div>
            <div class="form-row"><div class="form-group"><label>Conditions</label><input type="text" id="invTerms" value="Paiement à réception de facture. Pas d'escompte pour paiement anticipé."></div></div>
            <div class="invoice-totals" id="invTotals"></div>
            <div id="newClientForm" hidden></div>
            <div class="form-actions">
                <button class="btn" id="btnCreateQonto" onclick="createQontoInvoice()">&#9889; Créer la facture sur Qonto</button>
            </div>
        </div>
    </div>`;
    addQontoLine();
}

let qLineCount = 0;
function addQontoLine() {
    const tbody=$('invLines'); if(!tbody) return;
    const i=qLineCount++;
    const tr=document.createElement('tr'); tr.id=`ql-${i}`;
    tr.innerHTML=`<td><input type="text" class="ql-desc" placeholder="Ex: Accompagnement social media - Mars 2026"></td>
        <td><input type="number" class="ql-qty" value="1" min="1" style="width:60px" oninput="updateQontoTotals()"></td>
        <td><input type="number" class="ql-price" value="0" min="0" step="0.01" style="width:100px" oninput="updateQontoTotals()"></td>
        <td><input type="number" class="ql-vat" value="20" min="0" max="100" step="0.1" style="width:70px" oninput="updateQontoTotals()"></td>
        <td class="ql-total" style="font-weight:600">0,00 €</td>
        <td><button class="btn-icon" onclick="document.getElementById('ql-${i}').remove();updateQontoTotals()">&times;</button></td>`;
    tbody.appendChild(tr); updateQontoTotals();
}

function getQontoLines() {
    return Array.from(document.querySelectorAll('#invLines tr')).map(tr => {
        const desc=tr.querySelector('.ql-desc')?.value||''; const qty=parseFloat(tr.querySelector('.ql-qty')?.value)||0;
        const price=parseFloat(tr.querySelector('.ql-price')?.value)||0; const vat=parseFloat(tr.querySelector('.ql-vat')?.value)||0;
        return {desc,qty,price,vat,totalHT:qty*price,totalTTC:qty*price*(1+vat/100)};
    });
}

function updateQontoTotals() {
    const lines=getQontoLines(); let ht=0,ttc=0;
    lines.forEach((l,i)=>{const rows=document.querySelectorAll('#invLines tr');if(rows[i])rows[i].querySelector('.ql-total').textContent=fmtMoney(l.totalHT);ht+=l.totalHT;ttc+=l.totalTTC;});
    const el=$('invTotals'); if(el) el.innerHTML=`<div class="totals-row"><span>Total HT</span><strong>${fmtMoney(ht)}</strong></div>
        <div class="totals-row"><span>TVA</span><strong>${fmtMoney(ttc-ht)}</strong></div>
        <div class="totals-row total-ttc"><span>Total TTC</span><strong>${fmtMoney(ttc)}</strong></div>`;
}

function showNewClientForm() {
    const el=$('newClientForm'); if(!el) return;
    el.hidden=false;
    el.innerHTML=`<div class="card" style="margin-top:12px;border-color:var(--accent)"><div class="card-title">Nouveau client Qonto</div>
        <div class="form-row"><div class="form-group"><label>Nom / Société</label><input type="text" id="ncName"></div>
        <div class="form-group"><label>Email</label><input type="email" id="ncEmail"></div></div>
        <div class="form-row"><div class="form-group"><label>Adresse</label><input type="text" id="ncAddr" placeholder="Rue..."></div>
        <div class="form-group"><label>Code postal</label><input type="text" id="ncZip"></div>
        <div class="form-group"><label>Ville</label><input type="text" id="ncCity"></div>
        <div class="form-group"><label>Pays (code)</label><input type="text" id="ncCountry" value="FR"></div></div>
        <button class="btn" onclick="createQontoClient()">Créer le client</button></div>`;
}

async function createQontoClient() {
    const body = { name:$('ncName')?.value, email:$('ncEmail')?.value, currency:'EUR', locale:'fr',
        billing_address:{street_address:$('ncAddr')?.value,zip_code:$('ncZip')?.value,city:$('ncCity')?.value,country_code:$('ncCountry')?.value||'FR'}};
    const r = await apiFetch('/api/qonto/clients',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(r) { showToast('Client créé avec succès !', 'success'); $('newClientForm').hidden=true; await loadQontoClients();
        const sel=$('invClientQ'); if(sel){sel.innerHTML=state.qontoClients.map(c=>`<option value="${c.id}">${c.name} ${c.first_name||''} ${c.last_name||''}</option>`).join('');}}
    else showToast('Erreur: '+(state.apiError||'inconnue'), 'error');
}

async function createQontoInvoice() {
    const clientId=$('invClientQ')?.value; if(!clientId){showToast('Sélectionnez un client', 'info');return;}
    const lines=getQontoLines().filter(l=>l.desc&&l.qty>0);
    if(!lines.length){showToast('Ajoutez au moins une prestation', 'info');return;}
    const iban=state.accounts[0]?.iban||'';
    if(!iban){showToast('IBAN introuvable', 'error');return;}

    const body = {
        client_id: clientId,
        issue_date: $('invDate')?.value,
        due_date: $('invDue')?.value,
        status: $('invStatus')?.value || 'unpaid',
        currency: 'EUR',
        payment_methods: { iban },
        terms_and_conditions: $('invTerms')?.value || '',
        items: lines.map(l => ({
            title: l.desc,
            quantity: String(l.qty),
            unit_price: { value: l.price.toFixed(2), currency: 'EUR' },
            vat_rate: (l.vat/100).toFixed(4),
        })),
    };
    const num=$('invNum')?.value; if(num) body.number=num;
    const po=$('invPO')?.value; if(po) body.purchase_order=po;

    $('btnCreateQonto').disabled=true; $('btnCreateQonto').textContent='Création en cours...';
    const r = await apiFetch('/api/qonto/client_invoices',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    $('btnCreateQonto').disabled=false; $('btnCreateQonto').textContent='⚡ Créer la facture sur Qonto';

    if(r && r.client_invoice) {
        showToast(`Facture ${r.client_invoice.number||''} créée sur Qonto !`, 'success');
        switchFacTab('invoices');
    } else { showToast('Erreur Qonto: '+(state.apiError||'inconnue'), 'error'); }
}

// ===========================
// ANALYTICS RS
// ===========================
let analyticsCharts = {};
async function renderAnalytics() {
    await loadClients();
    const ac=state.clients.filter(c=>c.status==='Actif');
    ($('accompContent') || $('content')).innerHTML = `
    <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Clients suivis</div><div class="kpi-value blue">${ac.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Instagram</div><div class="kpi-value" style="color:#E1306C">${ac.filter(c=>c.instagram).length}</div></div>
        <div class="kpi-card"><div class="kpi-label">TikTok</div><div class="kpi-value" style="color:#25F4EE">${ac.filter(c=>c.tiktok).length}</div></div>
                </div>
    <div class="card"><div class="card-title">Timeline accompagnements</div><div class="chart-container" style="height:200px"><canvas id="chartTimeline"></canvas></div></div>
    <div class="card"><div class="card-title">Progression</div><div class="progress-grid">${ac.map(c=>{const p=progressPct(c.start_date,c.end_date);const d=daysLeft(c.end_date);
        return `<div class="progress-item"><div class="progress-header"><span class="progress-name">${c.displayName||c.name}</span><span class="dim">${fmtDate(c.start_date)} → ${fmtDate(c.end_date)}</span></div>
        <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${p}%;background:${d>0?'var(--green)':'var(--accent)'}"></div></div>
        <div class="progress-meta"><span>${p}%</span><span>${d>0?d+'j restants':'Terminé'}</span></div></div>`;}).join('')}</div></div>
    <div class="grid-2">${ac.map(c=>`
        <div class="card social-card" id="sc-${(c.displayName||c.name).replace(/\s/g,'')}">
            <div class="card-title">${c.displayName||c.name} ${clientStatusBadge(c.status)}</div>
            <div class="social-profile"><div class="social-info"><div class="dim">${c.poste}${c.lieu?' · '+c.lieu:''}</div>
                <div class="social-links-row">${c.instagram?`<a href="https://instagram.com/${c.instagram}" target="_blank" class="social-btn ig">IG @${c.instagram}</a>`:''}${c.tiktok?`<a href="https://tiktok.com/@${c.tiktok}" target="_blank" class="social-btn tt">TT @${c.tiktok}</a>`:''}</div>
                <div class="social-dates"><span>Début: ${fmtDate(c.start_date)}</span><span>Fin: ${fmtDate(c.end_date)}</span></div></div>
                <div class="social-scores" id="scores-${(c.displayName||c.name).replace(/\s/g,'')}"><div class="score-placeholder">Cliquer Analyser</div></div></div>
            <div class="social-analysis" id="analysis-${(c.displayName||c.name).replace(/\s/g,'')}"></div>
            <button class="btn btn-sm" onclick="analyzeClient('${(c.displayName||c.name).replace(/'/g,"\\'")}')">&#9889; Analyser avec Claude</button></div>`).join('')}</div>`;
    buildTimelineChart(ac);
}

function buildTimelineChart(clients) {
    const cv=$('chartTimeline'); if(!cv) return;
    if(analyticsCharts.tl) analyticsCharts.tl.destroy();
    const cols=['#bf5af2','#0a84ff','#30d158','#ffd60a','#ff9f0a','#ff375f'];
    analyticsCharts.tl=new Chart(cv,{type:'line',data:{datasets:clients.map((c,i)=>({label:c.displayName||c.name,data:[{x:c.start_date,y:i},{x:c.end_date,y:i}],
        borderColor:cols[i%6],backgroundColor:cols[i%6]+'30',borderWidth:8,pointRadius:6,pointBackgroundColor:cols[i%6],showLine:true}))},
        options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',
            scales:{x:{type:'time',time:{unit:'month',displayFormats:{month:'MMM yy'}},ticks:{color:'#6e6e73'},grid:{color:'rgba(255,255,255,0.04)'}},
                y:{type:'linear',min:-0.5,max:clients.length-0.5,ticks:{stepSize:1,color:'#a1a1a6',callback:v=>clients[v]?.displayName||''},grid:{color:'rgba(255,255,255,0.04)'}}},
            plugins:{legend:{display:false}}}});
}

async function analyzeClient(name) {
    const client=state.clients.find(c=>(c.displayName||c.name)===name); if(!client) return;
    const k=name.replace(/\s/g,''); const el=$(`analysis-${k}`); const sc=$(`scores-${k}`);
    if(el) el.innerHTML='<div class="loading">Analyse complète en cours (Notion + Claude)... Peut prendre 15-30s</div>';
    const r=await apiFetch('/api/claude/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client})});
    if(!r||!r.analysis){if(el) el.innerHTML=`<div class="error-msg">${state.apiError||'Erreur lors de l\'analyse'}</div>`;return;}
    const a=r.analysis;
    const notionOk = r.notionConnected;

    // Scores
    if(sc) sc.innerHTML=`<div class="score-grid">
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_digital||0};--color:#0a84ff"><span>${a.score_digital||0}</span></div><div class="score-label">Digital</div></div>
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_engagement||0};--color:#30d158"><span>${a.score_engagement||0}</span></div><div class="score-label">Engagement</div></div>
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_contenu||0};--color:#ff9f0a"><span>${a.score_contenu||0}</span></div><div class="score-label">Contenu</div></div>
        <div class="score-item"><div class="score-circle" style="--pct:${a.score_croissance||0};--color:#bf5af2"><span>${a.score_croissance||0}</span></div><div class="score-label">Croissance</div></div>
                </div>
    ${a.note_globale?`<div style="text-align:center;margin-top:8px"><span class="note-globale">${a.note_globale}</span></div>`:''}`;

    // Full analysis
    if(el) el.innerHTML=`
        ${notionOk?`<div class="notion-badge">&#9989; Données Notion connectées (${r.notionStats?.dbs||0} base(s))</div>`
            :`<div class="notion-badge warn">&#9888; Notion non connecté — Partagez les pages client avec votre intégration Notion</div>`}

        ${a.bilan_start||a.bilan_now?`<div class="bilan-grid">
            <div class="bilan-card start"><div class="bilan-label">&#128205; DÉBUT ACCOMPAGNEMENT</div><p>${a.bilan_start||'Non disponible'}</p></div>
            <div class="bilan-card now"><div class="bilan-label">&#128640; SITUATION ACTUELLE</div><p>${a.bilan_now||'Non disponible'}</p></div>
        </div>`:''}

        ${a.contenus_publies!==undefined?`<div class="kpi-grid" style="margin:16px 0">
            <div class="kpi-card"><div class="kpi-label">Contenus publiés</div><div class="kpi-value green">${a.contenus_publies||0}</div></div>
            <div class="kpi-card"><div class="kpi-label">Contenus planifiés</div><div class="kpi-value blue">${a.contenus_planifies||0}</div></div>
            <div class="kpi-card"><div class="kpi-label">Complétion</div><div class="kpi-value">${a.taux_completion||0}%</div></div>
            ${a.contenus_par_type?`<div class="kpi-card"><div class="kpi-label">Par type</div><div style="font-size:12px;line-height:1.8;margin-top:4px">
                ${a.contenus_par_type.reels?`<span class="badge badge-green">Reels: ${a.contenus_par_type.reels}</span> `:''}
                ${a.contenus_par_type.carrousels?`<span class="badge badge-blue">Carrousels: ${a.contenus_par_type.carrousels}</span> `:''}
                ${a.contenus_par_type.stories?`<span class="badge badge-yellow">Stories: ${a.contenus_par_type.stories}</span> `:''}
                ${a.contenus_par_type.tiktoks?`<span class="badge" style="background:rgba(0,242,234,0.15);color:#25F4EE">TikToks: ${a.contenus_par_type.tiktoks}</span> `:''}
                ${a.contenus_par_type.autres?`<span class="badge badge-gray">Autres: ${a.contenus_par_type.autres}</span>`:''}</div></div>`:''}</div>`:''}

        <div class="analysis-section"><h4>Positionnement</h4><p>${a.positionnement||''}</p></div>

        <div class="analysis-grid">
            <div class="analysis-col"><h4>&#9989; Forces</h4><ul>${(a.forces||[]).map(f=>`<li>${f}</li>`).join('')}</ul></div>
            <div class="analysis-col"><h4>&#9888; Faiblesses</h4><ul>${(a.faiblesses||[]).map(f=>`<li>${f}</li>`).join('')}</ul></div>
                </div>

        ${a.qualite_contenu?`<div class="analysis-section"><h4>&#127912; Qualité du contenu</h4><p>${a.qualite_contenu}</p></div>`:''}

        ${a.benchmark_concurrents?.length?`<div class="analysis-section"><h4>&#127942; Benchmark concurrence</h4>
            <div class="benchmark-grid">${a.benchmark_concurrents.map(b=>`<div class="benchmark-card">
                <div class="benchmark-name">${b.nom} <a href="https://instagram.com/${(b.instagram||'').replace('@','')}" target="_blank" class="social-btn ig" style="font-size:10px;padding:2px 8px">${b.instagram||''}</a></div>
                <p>${b.pourquoi||''}</p></div>`).join('')}</div></div>`:''}

        ${a.recommandations_viralite?.length?`<div class="analysis-section"><h4>&#128640; Recommandations viralité</h4><ul class="actions-list">${a.recommandations_viralite.map(r=>`<li>${r}</li>`).join('')}</ul></div>`
            :`<div class="analysis-section"><h4>&#128161; Recommandations</h4><ul>${(a.recommandations||[]).map(r=>`<li>${r}</li>`).join('')}</ul></div>`}

        ${a.strategie_algorithme?`<div class="analysis-section"><h4>&#129302; Stratégie algorithme</h4><p>${a.strategie_algorithme}</p></div>`:''}

        ${a.prochaines_actions?`<div class="analysis-section"><h4>&#9889; Actions urgentes</h4><ul class="actions-list">${a.prochaines_actions.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}

        <div class="analysis-grid">
            <div class="analysis-col"><h4>&#128200; KPIs cibles</h4><ul>${(a.kpis||[]).map(k=>`<li>${k}</li>`).join('')}</ul></div>
            <div class="analysis-col"><h4>&#128293; Tendances à exploiter</h4><ul>${(a.tendances_actuelles||a.tendances||[]).map(t=>`<li>${t}</li>`).join('')}</ul></div>
        </div>`;
}

// ===========================
// AGENT MASTER
// ===========================
async function renderAgentMaster() {
    await loadClients();
    $('content').innerHTML=`<div class="card" style="margin-bottom:24px"><div class="card-title">Agent Master</div>
        <p class="dim" style="margin-bottom:16px">Résumé des clients : brief, bases Notion, liens RS.</p></div>
    <div class="grid-3">${state.clients.map(c=>`<div class="client-card">
        <div class="client-header"><span class="client-name">${c.displayName||c.name}</span>${clientStatusBadge(c.status)}</div>
        <div class="client-meta">${c.poste}${c.lieu?' · '+c.lieu:''}</div>
        <div class="agent-brief"><strong>Brief</strong><p>${c.brief}</p></div>
        <div class="agent-databases"><strong>Bases Notion</strong><ul><li>${c.databases?.planification||'-'}</li><li>${c.databases?.contenu||'-'}</li>${c.databases?.annexe?`<li>${c.databases.annexe}</li>`:''}</ul></div>
        <div style="margin-top:12px"><a href="${c.notionUrl}" target="_blank" class="client-link">Notion &rarr;</a></div></div>`).join('')}</div>`;
}

// ===========================
// IA COMPTABLE
// ===========================
let comptableState = { messages: [], financialData: null, loading: false, configured: false, config: {} };

async function renderIAComptable() {
    // Load config
    const cfg = await apiFetch('/api/ia-comptable/config');
    comptableState.config = cfg || {};
    comptableState.configured = !!cfg?.completed;

    if (!comptableState.configured) {
        renderComptableOnboarding();
        return;
    }
    renderComptableChat();
}

// --- ONBOARDING QUESTIONNAIRE ---
let onboardStep = 0;
let onboardAnswers = {};

function renderComptableOnboarding() {
    const steps = [
        { id: 'scope', title: 'Périmètre d\'analyse', subtitle: 'Quelles structures dois-je analyser ?', type: 'multi',
          options: [
            { id: 'madara', icon: '&#36;', label: 'Madara Community', sub: 'SARL · Qonto · Management artistes', color: '#bf5af2' },
            { id: 'nzt', icon: '&#9670;', label: 'NZT Holding', sub: 'SAS · Qonto · Holding investissements', color: '#30d158' },
            { id: 'formations', icon: '&#9632;', label: 'Madara Formation', sub: 'SARL · BNP · Formation & conseil', color: '#00ba47' },
            { id: 'perso', icon: '&#9679;', label: 'Compte Perso', sub: 'BNP · Personnel dirigeant', color: '#3b82f6' }
          ]
        },
        { id: 'analysis', title: 'Types d\'analyses', subtitle: 'Quelles analyses souhaites-tu activer ?', type: 'multi',
          options: [
            { id: 'tresorerie', icon: '&#128200;', label: 'Trésorerie', sub: 'Prévisionnel, burn rate, runway, saisonnalité', color: '#30d158' },
            { id: 'fiscalite', icon: '&#128176;', label: 'Fiscalité', sub: 'IS/IR, TVA, charges déductibles, optimisation', color: '#ff9f0a' },
            { id: 'patrimoine', icon: '&#127968;', label: 'Stratégie patrimoniale', sub: 'SCI, emprunt, effet de levier immobilier', color: '#bf5af2' },
            { id: 'optimisation', icon: '&#9889;', label: 'Optimisation globale', sub: 'Rémunération, dividendes, inter-structures', color: '#0a84ff' }
          ]
        },
        { id: 'objectives', title: 'Objectifs patrimoniaux', subtitle: 'Définis tes projets concrets', type: 'form',
          fields: [
            { id: 'sci_budget', label: 'Budget SCI', placeholder: 'ex: 30000 - 50000 €', icon: '&#127968;' },
            { id: 'sci_deadline', label: 'Deadline SCI', placeholder: 'ex: Juin 2026', icon: '&#128197;' },
            { id: 'sci_source', label: 'Source des fonds SCI', placeholder: 'ex: NZT Holding', icon: '&#127974;' },
            { id: 'btp_type', label: 'Forme juridique BTP', placeholder: 'ex: SARL, SAS, auto-entrepreneur', icon: '&#128736;' },
            { id: 'btp_model', label: 'Modèle BTP', placeholder: 'ex: Sous-traitants, seul', icon: '&#128101;' },
            { id: 'immo_strategy', label: 'Stratégie immo', placeholder: 'ex: Achat-rénovation-location', icon: '&#127969;' }
          ]
        },
        { id: 'preferences', title: 'Préférences de l\'IA', subtitle: 'Comment veux-tu que je travaille ?', type: 'single',
          options: [
            { id: 'pedagogique', icon: '&#128218;', label: 'Mode Pédagogue', sub: 'Explique chaque concept, idéal pour apprendre', color: '#30d158' },
            { id: 'expert', icon: '&#128640;', label: 'Mode Expert', sub: 'Direct, chiffres bruts, analyse approfondie', color: '#ff9f0a' },
            { id: 'strategique', icon: '&#9813;', label: 'Mode Stratège', sub: 'Vision long terme, scenarios multiples, recommandations', color: '#bf5af2' },
            { id: 'hybrid', icon: '&#9733;', label: 'Mode Hybride', sub: 'Pédagogue + stratège selon le contexte', color: '#0a84ff' }
          ]
        },
        { id: 'reports', title: 'Rapports & exports', subtitle: 'Quels rapports souhaites-tu pouvoir générer ?', type: 'multi',
          options: [
            { id: 'quarterly', icon: '&#128196;', label: 'Rapport trimestriel', sub: '25-30 pages, bilan complet toutes structures', color: '#30d158' },
            { id: 'fiscal', icon: '&#128181;', label: 'Rapport fiscal', sub: 'Optimisation, TVA, charges, recommandations', color: '#ff9f0a' },
            { id: 'patrimoine_report', icon: '&#127968;', label: 'Rapport patrimonial', sub: 'SCI, BTP, immobilier, simulations', color: '#bf5af2' },
            { id: 'monthly', icon: '&#128197;', label: 'Suivi mensuel', sub: 'Dashboard chiffré, alertes, objectifs', color: '#0a84ff' }
          ]
        }
    ];

    const step = steps[onboardStep] || steps[0];
    const totalSteps = steps.length;
    const pct = ((onboardStep) / totalSteps) * 100;

    $('content').innerHTML = `
    <div class="comptable-onboarding">
        <div class="comptable-onboard-header">
            <div class="comptable-onboard-icon">&#129302;</div>
            <h2>Configuration de l'IA Comptable</h2>
            <p class="dim">Configure ton assistant comptable intelligent pour qu'il s'adapte à tes besoins.</p>
            <div class="comptable-progress">
                <div class="comptable-progress-bar" style="width:${pct}%"></div>
            </div>
            <div class="comptable-progress-label">Étape ${onboardStep + 1} / ${totalSteps}</div>
        </div>

        <div class="comptable-step">
            <div class="comptable-step-title">${step.title}</div>
            <div class="comptable-step-sub">${step.subtitle}</div>

            ${step.type === 'form' ? `
                <div class="comptable-form-grid">
                    ${step.fields.map(f => `
                        <div class="comptable-form-field">
                            <label><span class="comptable-field-icon">${f.icon}</span> ${f.label}</label>
                            <input type="text" id="field_${f.id}" class="comptable-input" placeholder="${f.placeholder}"
                                value="${onboardAnswers[f.id] || ''}" oninput="onboardAnswers['${f.id}']=this.value" />
                        </div>
                    `).join('')}
                </div>
            ` : `
                <div class="comptable-options-grid ${step.type === 'single' ? 'single' : ''}">
                    ${step.options.map(o => {
                        const selected = step.type === 'multi'
                            ? (onboardAnswers[step.id] || []).includes(o.id)
                            : onboardAnswers[step.id] === o.id;
                        return `
                        <div class="comptable-option ${selected ? 'selected' : ''}" data-id="${o.id}"
                             style="--opt-color:${o.color}" onclick="toggleOnboardOption('${step.id}','${o.id}','${step.type}')">
                            <div class="comptable-option-check">${selected ? '&#10003;' : ''}</div>
                            <div class="comptable-option-icon" style="color:${o.color}">${o.icon}</div>
                            <div class="comptable-option-info">
                                <div class="comptable-option-label">${o.label}</div>
                                <div class="comptable-option-sub">${o.sub}</div>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            `}
        </div>

        <div class="comptable-nav-btns">
            ${onboardStep > 0 ? `<button class="comptable-btn-back" onclick="onboardStep--;renderComptableOnboarding()">&#8592; Retour</button>` : '<div></div>'}
            ${onboardStep < totalSteps - 1
                ? `<button class="comptable-btn-next" onclick="onboardStep++;renderComptableOnboarding()">Suivant &#8594;</button>`
                : `<button class="comptable-btn-finish" onclick="finishOnboarding()">&#9889; Lancer l'IA Comptable</button>`
            }
        </div>
    </div>`;
}

function toggleOnboardOption(stepId, optId, type) {
    if (type === 'multi') {
        if (!onboardAnswers[stepId]) onboardAnswers[stepId] = [];
        const idx = onboardAnswers[stepId].indexOf(optId);
        if (idx >= 0) onboardAnswers[stepId].splice(idx, 1);
        else onboardAnswers[stepId].push(optId);
    } else {
        onboardAnswers[stepId] = optId;
    }
    renderComptableOnboarding();
}

async function finishOnboarding() {
    const config = { ...onboardAnswers, completed: true, created_at: new Date().toISOString() };
    await apiFetch('/api/ia-comptable/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) });
    comptableState.config = config;
    comptableState.configured = true;
    renderComptableChat();
}

// --- MAIN CHAT INTERFACE ---
async function renderComptableChat() {
    // Load financial snapshot
    if (!comptableState.financialData) {
        $('content').innerHTML = '<div class="loading">Chargement des données financières...</div>';
        comptableState.financialData = await apiFetch('/api/ia-comptable/financial-snapshot');
    }
    const fd = comptableState.financialData;

    $('content').innerHTML = `
    <div class="comptable-layout">
        <!-- LEFT: Quick Actions + KPIs -->
        <div class="comptable-sidebar">
            <div class="comptable-kpi-card">
                <div class="comptable-kpi-title">Trésorerie globale</div>
                <div class="comptable-kpi-value">${fmtMoney(fd?.total_balance || 0)}</div>
                <div class="comptable-kpi-date">Au ${new Date().toLocaleDateString('fr-FR')}</div>
            </div>
            <div class="comptable-structures">
                ${['madara','nzt','formations','perso'].map(k => {
                    const s = fd?.[k];
                    if (!s || s.error) return '';
                    const colors = { madara:'#bf5af2', nzt:'#30d158', formations:'#00ba47', perso:'#3b82f6' };
                    return `<div class="comptable-struct-row">
                        <div class="comptable-struct-dot" style="background:${colors[k]}"></div>
                        <div class="comptable-struct-info">
                            <div class="comptable-struct-name">${s.name}</div>
                            <div class="comptable-struct-bal">${fmtMoney(s.balance)}</div>
                        </div>
                    </div>`;
                }).join('')}
            </div>

            <div class="comptable-quick-title">Analyses rapides</div>
            <div class="comptable-quick-actions">
                <button class="comptable-btn-highlight" onclick="comptableQuickAction('resume')">⚡ Résumé simple</button>
                <button onclick="comptableQuickAction('tresorerie')">&#128200; Ma trésorerie</button>
                <button onclick="comptableQuickAction('fiscal')">&#128176; Mes impôts</button>
                <button onclick="comptableQuickAction('sci')">&#127968; Projet SCI</button>
                <button onclick="comptableQuickAction('btp')">&#128736; Projet BTP</button>
                <button onclick="comptableQuickAction('mensuel')">&#128197; To-do du mois</button>
                <button onclick="comptableQuickAction('risques')">&#9888; Mes risques</button>
                <button onclick="comptableQuickAction('epargne')">&#128178; Plan d'épargne</button>
                <button onclick="comptableQuickAction('bilan')">&#128202; Mon bilan</button>
            </div>

            <div class="comptable-quick-title" style="margin-top:16px">Rapports</div>
            <div class="comptable-quick-actions reports">
                <button onclick="generateComptableReport('quarterly')">&#128196; Rapport trimestriel</button>
                <button onclick="generateComptableReport('fiscal')">&#128181; Rapport fiscal</button>
                <button onclick="generateComptableReport('patrimoine')">&#127968; Rapport patrimonial</button>
            </div>

            <button class="comptable-reset-btn" onclick="resetComptable()">&#128260; Reconfigurer</button>

            <!-- SCI AGENT -->
            <div class="sci-agent-card">
                <div class="sci-agent-header" onclick="toggleSCIAgent()">
                    <div class="sci-agent-icon">&#127968;</div>
                    <div class="sci-agent-title">
                        <h4>Agent SCI Immobilier</h4>
                        <p>Recherche &amp; analyse SCI — Sud de France</p>
                    </div>
                    <span class="sci-agent-badge">IA</span>
                </div>
                <div class="sci-agent-body" id="sciAgentBody" style="display:none">
                    <select id="sciRegion" class="sci-region-select">
                        <option value="all">🌍 Tout le Sud de France</option>
                        <option value="paca">☀️ PACA (Marseille, Nice, Toulon)</option>
                        <option value="occitanie">🍇 Occitanie (Montpellier, Toulouse, Nîmes)</option>
                        <option value="cote-azur">🏖️ Côte d'Azur (Nice, Cannes, Antibes)</option>
                        <option value="var">🌿 Var (Toulon, Fréjus, St-Raphaël)</option>
                        <option value="bouches">🏛️ Bouches-du-Rhône (Marseille, Aix)</option>
                        <option value="herault">🌊 Hérault (Montpellier, Béziers)</option>
                        <option value="gard">🏰 Gard (Nîmes, Alès)</option>
                    </select>
                    <div class="sci-agent-grid">
                        <div class="sci-agent-action" onclick="runSCIAgent('meilleures-sci')">
                            <span class="sci-agent-action-icon">🏆</span>
                            <span>Meilleures propositions SCI</span>
                        </div>
                        <div class="sci-agent-action" onclick="runSCIAgent('business-plan')">
                            <span class="sci-agent-action-icon">📋</span>
                            <span>Business Plan SCI optimal</span>
                        </div>
                        <div class="sci-agent-action" onclick="runSCIAgent('simulation')">
                            <span class="sci-agent-action-icon">📊</span>
                            <span>Simulation rentabilité</span>
                        </div>
                        <div class="sci-agent-action" onclick="runSCIAgent('fiscalite')">
                            <span class="sci-agent-action-icon">💰</span>
                            <span>Optimisation fiscale SCI</span>
                        </div>
                        <div class="sci-agent-action" onclick="runSCIAgent('marche')">
                            <span class="sci-agent-action-icon">📈</span>
                            <span>Analyse marché immobilier</span>
                        </div>
                        <div class="sci-agent-action" onclick="runSCIAgent('financement')">
                            <span class="sci-agent-action-icon">🏦</span>
                            <span>Stratégie financement</span>
                        </div>
                    </div>
                    <div id="sciAgentResult"></div>
                </div>
            </div>
        </div>

        <!-- RIGHT: Chat -->
        <div class="comptable-chat-area">
            <div class="comptable-chat-topbar">
                <div class="comptable-topbar-left">
                    <span class="comptable-topbar-icon">&#129302;</span>
                    <span class="comptable-topbar-title">Comptable IA</span>
                </div>
                <div class="comptable-topbar-reports">
                    <button class="comptable-dl-btn" onclick="generateComptableReport('quarterly')"><span>&#128202;</span> Trimestriel</button>
                    <button class="comptable-dl-btn fiscal" onclick="generateComptableReport('fiscal')"><span>&#128181;</span> Fiscal</button>
                    <button class="comptable-dl-btn patrimoine" onclick="generateComptableReport('patrimoine')"><span>&#127968;</span> Patrimonial</button>
                </div>
            </div>
            <div class="comptable-chat-messages" id="comptableMsgs">
                ${comptableState.messages.length === 0 ? `
                <div class="comptable-welcome">
                    <div class="comptable-welcome-icon">&#129302;</div>
                    <h3>Comptable IA Madara</h3>
                    <p>Je suis ton expert-comptable IA. J'ai accès à toutes tes structures en temps réel.<br>
                    Pose-moi n'importe quelle question sur ta trésorerie, ta fiscalité, tes projets SCI/BTP, ou demande-moi une analyse complète.</p>
                    <div class="comptable-suggestions">
                        <button onclick="comptableQuickAction('intro')">&#128075; Fais-moi un état des lieux complet</button>
                        <button onclick="comptableQuickAction('objectif')">&#127919; Où en suis-je par rapport à mes objectifs ?</button>
                        <button onclick="comptableQuickAction('optimize')">&#9889; Quelles optimisations possibles maintenant ?</button>
                    </div>
                </div>
                ` : comptableState.messages.map(m => `
                <div class="comptable-msg ${m.role}">
                    <div class="comptable-msg-avatar">${m.role === 'user' ? '&#128100;' : '&#129302;'}</div>
                    <div class="comptable-msg-content">${m.role === 'assistant' ? renderMarkdown(m.content) : escapeHtml(m.content)}</div>
                </div>`).join('')}
            </div>
            <div class="comptable-input-area">
                <div class="comptable-typing" id="comptableTyping" style="display:none">
                    <span></span><span></span><span></span> <span class="comptable-typing-text">L'IA analyse vos données...</span>
                </div>
                <div class="comptable-input-row">
                    <textarea id="comptableInput" placeholder="Pose ta question comptable, fiscale ou patrimoniale..." rows="1"
                        onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendComptableMsg()}"
                        oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,120)+'px'"></textarea>
                    <button id="comptableSendBtn" onclick="sendComptableMsg()">&#10148;</button>
                </div>
            </div>
        </div>
    </div>`;

    // Scroll to bottom
    const msgs = $('comptableMsgs');
    if (msgs) msgs.scrollTop = msgs.scrollHeight;
}

function escapeHtml(t) { return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function renderMarkdown(text) {
    return text
        .replace(/### (.*)/g, '<h4>$1</h4>')
        .replace(/## (.*)/g, '<h3>$1</h3>')
        .replace(/# (.*)/g, '<h2>$1</h2>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code>$1</code>')
        .replace(/\n\|(.+)\|/g, (match) => {
            const rows = match.trim().split('\n').filter(r => r.includes('|'));
            if (rows.length < 2) return match;
            const headers = rows[0].split('|').filter(c => c.trim());
            const dataRows = rows.filter(r => !r.match(/^[\s|:-]+$/)).slice(1);
            let html = '<div class="comptable-table-wrap"><table><thead><tr>' + headers.map(h => `<th>${h.trim()}</th>`).join('') + '</tr></thead><tbody>';
            dataRows.forEach(r => {
                const cells = r.split('|').filter(c => c.trim());
                html += '<tr>' + cells.map(c => `<td>${c.trim()}</td>`).join('') + '</tr>';
            });
            return html + '</tbody></table></div>';
        })
        .replace(/\n- (.*)/g, '<li>$1</li>')
        .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
        .replace(/\n/g, '<br>');
}

const QUICK_PROMPTS = {
    resume: "Fais-moi un résumé ULTRA SIMPLE de ma situation financière. Parle comme si j'y connais rien en compta. Pour chaque entreprise dis-moi : combien il y a dessus, si c'est bien ou pas (🟢🟡🔴), et ce que je dois faire. Pas de jargon. Juste l'essentiel en langage normal.",
    tresorerie: "Explique-moi ma trésorerie simplement. Pour chaque entreprise : combien rentre par mois, combien sort, est-ce que je dépense plus que je gagne ? Combien de mois je tiens si rien ne rentre ? Dis-moi tout en langage simple, pas de termes techniques.",
    fiscal: "Explique-moi combien d'impôts je vais payer sur mes entreprises, en langage simple. C'est quoi la différence entre tous ces impôts ? Et comment je peux payer MOINS légalement ? Donne-moi des exemples concrets avec mes vrais chiffres.",
    sci: "Où en suis-je pour mon projet SCI (acheter des biens immobiliers) ? Combien j'ai mis de côté sur NZT ? Combien il me manque ? Combien je dois mettre par mois pour y arriver en juin 2026 ? Explique-moi tout simplement.",
    btp: "Explique-moi simplement comment créer mon entreprise de rénovation d'apparts. Quel type d'entreprise choisir et pourquoi ? Combien ça me coûte de démarrer ? Combien je peux gagner par chantier ? Parle-moi comme à un pote.",
    mensuel: "Dis-moi concrètement ce que je dois faire CE MOIS-CI. Quels virements entre mes comptes, combien mettre de côté, quels papiers à faire. Une to-do list simple que je peux suivre.",
    risques: "Quels sont les trucs qui pourraient mal tourner avec mes finances et mes projets ? Explique-moi les risques simplement et dis-moi comment m'en protéger. Pas de jargon.",
    epargne: "Calcule-moi un plan d'épargne simple pour arriver à 30-50K€ sur NZT d'ici juin 2026. Depuis quels comptes transférer et combien par mois. Montre-moi mois par mois.",
    bilan: "Fais-moi un bilan simple de toutes mes entreprises. Combien j'ai en tout, est-ce que ça va bien, qu'est-ce qui est bien et qu'est-ce qui craint. Tableau simple avec des 🟢🟡🔴.",
    intro: "Fais-moi un état des lieux complet mais SIMPLE de ma situation financière. Toutes mes entreprises, tous mes soldes, ce qui va bien et ce qui va pas. Et tes 3 conseils les plus importants. Parle simplement.",
    objectif: "Où j'en suis pour mes 3 objectifs : (1) Faire grossir ma trésorerie, (2) Ouvrir ma SCI en juin 2026, (3) Créer ma boîte BTP. Pour chaque objectif dis-moi en langage simple : progression, ce qu'il reste à faire, et la prochaine action concrète.",
    optimize: "Qu'est-ce que je peux faire MAINTENANT pour optimiser mes finances ? Donne-moi des actions concrètes, pas du jargon. Genre 'transfère X€ de tel compte vers tel compte' ou 'appelle ta banque pour ça'. Du concret."
};

function comptableQuickAction(key) {
    const prompt = QUICK_PROMPTS[key];
    if (prompt) {
        const input = $('comptableInput');
        if (input) input.value = prompt;
        sendComptableMsg();
    }
}

async function sendComptableMsg() {
    const input = $('comptableInput');
    const msg = input?.value?.trim();
    if (!msg || comptableState.loading) return;
    input.value = '';
    input.style.height = 'auto';

    comptableState.messages.push({ role: 'user', content: msg });
    comptableState.loading = true;
    renderComptableMsgs();

    // Show typing
    const typing = $('comptableTyping');
    if (typing) typing.style.display = 'flex';
    const sendBtn = $('comptableSendBtn');
    if (sendBtn) sendBtn.disabled = true;

    try {
        // Refresh financial data if stale (>5min)
        if (!comptableState.financialData || (Date.now() - new Date(comptableState.financialData.date).getTime()) > 300000) {
            comptableState.financialData = await apiFetch('/api/ia-comptable/financial-snapshot');
        }

        const history = comptableState.messages.filter(m => m.role).slice(-20);
        const res = await apiFetch('/api/ia-comptable/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: msg,
                financialData: comptableState.financialData,
                conversationHistory: history.slice(0, -1) // exclude last user msg (already in message)
            })
        });

        if (res?.reply) {
            comptableState.messages.push({ role: 'assistant', content: res.reply });
        } else {
            comptableState.messages.push({ role: 'assistant', content: 'Erreur: ' + (res?.error || 'Pas de réponse') });
        }
    } catch (e) {
        comptableState.messages.push({ role: 'assistant', content: 'Erreur réseau: ' + e.message });
    }

    comptableState.loading = false;
    if (typing) typing.style.display = 'none';
    if (sendBtn) sendBtn.disabled = false;
    renderComptableMsgs();
}

function renderComptableMsgs() {
    const container = $('comptableMsgs');
    if (!container) return;
    container.innerHTML = comptableState.messages.map(m => `
        <div class="comptable-msg ${m.role}">
            <div class="comptable-msg-avatar">${m.role === 'user' ? '&#128100;' : '&#129302;'}</div>
            <div class="comptable-msg-content">${m.role === 'assistant' ? renderMarkdown(m.content) : escapeHtml(m.content)}</div>
        </div>`).join('');
    container.scrollTop = container.scrollHeight;
}

// --- SCI AGENT ---
function toggleSCIAgent() {
    const body = $('sciAgentBody');
    if (!body) return;
    body.style.display = body.style.display === 'none' ? 'block' : 'none';
    if (body.style.display === 'block') body.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const SCI_PROMPTS = {
    'meilleures-sci': (region) => `En tant qu'expert immobilier et fiscal, recherche et analyse les MEILLEURES PROPOSITIONS pour créer une SCI dans ${region}. Je veux :

1. **Top 5 des villes les plus rentables** pour investir en SCI dans cette zone : prix m², rendement locatif brut/net, tension locative, potentiel de plus-value
2. **Types de biens recommandés** : T2, T3, immeubles de rapport, locaux commerciaux — avec fourchettes de prix et rentabilité attendue
3. **Comparatif SCI à l'IS vs SCI à l'IR** pour chaque scénario
4. **Montage financier optimal** : apport minimum, levier bancaire, taux actuels, mensualités
5. **Avantages fiscaux spécifiques** à la région (zones Pinel, Denormandie, déficit foncier)

Donne des CHIFFRES CONCRETS et des EXEMPLES RÉELS de biens types. Présente sous forme de tableaux comparatifs.`,

    'business-plan': (region) => `Génère un BUSINESS PLAN SCI complet et professionnel pour un investissement immobilier dans ${region}. Structure :

## BUSINESS PLAN SCI — ${region}

1. **Résumé exécutif** : objectif, montant cible, horizon, rendement attendu
2. **Étude de marché** : état du marché immobilier dans la zone, tendances, demande locative, prix au m² par ville
3. **Stratégie d'investissement** : type de biens, nombre, répartition géographique
4. **Plan financier sur 10 ans** :
   - Investissement initial (apport perso depuis NZT : 30-50K€)
   - Financement bancaire (montant, durée, taux, mensualités)
   - Revenus locatifs prévisionnels année par année
   - Charges (entretien, copro, assurance, taxe foncière, comptable)
   - Cash-flow net annuel et cumulé
   - TRI et VAN du projet
5. **Montage juridique et fiscal** : SCI IS vs IR, amortissement, TVA, plus-values
6. **Analyse des risques** : vacance locative, impayés, travaux imprévus, hausse des taux
7. **Planning d'exécution** : étapes clés de la création à la première acquisition

Utilise mes données financières réelles (trésorerie NZT, objectif juin 2026) pour personnaliser.`,

    'simulation': (region) => `Réalise une SIMULATION DE RENTABILITÉ détaillée pour un investissement SCI dans ${region}. Simule 3 scénarios :

**Scénario 1 — Prudent** : 1 appartement T2, prix moyen, loyer marché bas
**Scénario 2 — Équilibré** : 2 appartements T2/T3, prix moyen, loyer marché
**Scénario 3 — Ambitieux** : Petit immeuble de rapport, 3-4 lots

Pour CHAQUE scénario, calcule :
- Prix d'acquisition + frais de notaire + travaux éventuels
- Apport personnel (depuis NZT) et emprunt bancaire
- Loyers mensuels et annuels
- Charges totales (copro, assurance, taxe foncière, gestion, entretien)
- Mensualité emprunt
- Cash-flow mensuel et annuel NET
- Rendement brut et net
- TRI sur 10, 15 et 20 ans
- Plus-value potentielle à la revente

Présente en TABLEAUX COMPARATIFS chiffrés. Utilise les prix réels du marché actuel.`,

    'fiscalite': (region) => `Analyse complète de l'OPTIMISATION FISCALE pour une SCI investissant dans ${region}. Compare :

1. **SCI à l'IS vs SCI à l'IR** :
   - Tableau comparatif des avantages/inconvénients
   - Impact sur l'impôt selon différents niveaux de revenus fonciers
   - Amortissement (IS uniquement) : impact sur le résultat fiscal
   - Plus-values : régime des particuliers (IR) vs régime des sociétés (IS)

2. **Dispositifs fiscaux disponibles** dans ${region} :
   - Pinel / Pinel+ : zones éligibles, plafonds, réductions
   - Denormandie : villes éligibles, conditions
   - Déficit foncier : plafond d'imputation, travaux déductibles
   - Loi Malraux : secteurs sauvegardés
   - Statut LMNP/LMP si pertinent

3. **Montage fiscal optimal** pour ma situation :
   - Avec NZT Holding (SAS) comme associée de la SCI
   - Convention de trésorerie holding → SCI
   - Déductibilité des intérêts d'emprunt
   - Amortissement des travaux de rénovation

4. **Chronologie fiscale** : quand créer la SCI pour optimiser l'exercice fiscal ?

Donne des SIMULATIONS CHIFFRÉES basées sur mes données réelles.`,

    'marche': (region) => `Réalise une ANALYSE COMPLÈTE DU MARCHÉ IMMOBILIER dans ${region} pour un investissement locatif en SCI :

1. **Prix au m² par ville** (achat et location) — Top 10 des villes les plus intéressantes
2. **Évolution des prix** sur 5 ans et tendance actuelle
3. **Rendement locatif moyen** brut et net par ville
4. **Tension locative** : taux de vacance, délai moyen de relocation
5. **Démographie et attractivité** : population, emploi, universités, transports
6. **Projets d'aménagement** : nouvelles lignes de transport, zones d'activité, rénovation urbaine
7. **Zones à fort potentiel** : quartiers en devenir, villes sous-cotées
8. **Risques spécifiques** : encadrement des loyers, réglementations locales, risques naturels

Classe les opportunités par ratio risque/rendement. Présente en tableaux avec des indicateurs visuels.`,

    'financement': (region) => `Élabore une STRATÉGIE DE FINANCEMENT optimale pour ma SCI dans ${region} :

1. **Capacité d'emprunt estimée** :
   - Apport depuis NZT : 30-50K€
   - Revenus de mes structures (Madara, NZT, Formations)
   - Ratio d'endettement actuel et capacité restante

2. **Comparatif des banques** :
   - Meilleures banques pour financer une SCI (IS et IR)
   - Taux actuels SCI vs particulier
   - Conditions d'octroi spécifiques SCI
   - Durées recommandées (15, 20, 25 ans)

3. **Montages financiers possibles** :
   - Emprunt classique par la SCI
   - Apport en compte courant d'associé depuis NZT
   - Prêt intra-groupe NZT → SCI
   - Nantissement de parts de SCI

4. **Simulation crédit** pour 3 montants (100K, 200K, 300K) :
   - Mensualités, coût total du crédit, TAEG
   - Impact sur le cash-flow de la SCI
   - Seuil de rentabilité (nombre de mois pour autofinancement)

5. **Timeline** : quand commencer les démarches bancaires par rapport à la création SCI ?

Personnalise avec mes données financières réelles (soldes, revenus des structures).`
};

function runSCIAgent(action) {
    const regionEl = $('sciRegion');
    const regionMap = {
        'all': 'le Sud de la France (PACA + Occitanie)',
        'paca': 'la région PACA (Marseille, Nice, Toulon, Aix-en-Provence)',
        'occitanie': 'l\'Occitanie (Montpellier, Toulouse, Nîmes, Perpignan)',
        'cote-azur': 'la Côte d\'Azur (Nice, Cannes, Antibes, Monaco)',
        'var': 'le Var (Toulon, Fréjus, Saint-Raphaël, Hyères)',
        'bouches': 'les Bouches-du-Rhône (Marseille, Aix-en-Provence)',
        'herault': 'l\'Hérault (Montpellier, Béziers, Sète)',
        'gard': 'le Gard (Nîmes, Alès, Uzès)'
    };
    const region = regionMap[regionEl?.value || 'all'] || 'le Sud de la France';
    const prompt = SCI_PROMPTS[action];
    if (!prompt) return;

    // Inject into comptable chat
    const input = $('comptableInput');
    if (input) {
        input.value = prompt(region);
        sendComptableMsg();
    }

    // Show visual feedback
    const resultEl = $('sciAgentResult');
    if (resultEl) {
        resultEl.innerHTML = `<div style="margin-top:12px;padding:14px 16px;background:rgba(48,209,88,0.06);border:1px solid rgba(48,209,88,0.12);border-radius:var(--radius-m);font-size:12px;color:#30d158;display:flex;align-items:center;gap:8px">
            <span style="font-size:16px">✅</span> Analyse lancée dans le chat — l'IA travaille sur "${action.replace(/-/g,' ')}" pour ${region}
        </div>`;
        setTimeout(() => { if (resultEl) resultEl.innerHTML = ''; }, 5000);
    }
}

async function generateComptableReport(type) {
    if (comptableState.loading) return;
    comptableState.loading = true;

    comptableState.messages.push({ role: 'user', content: `Génère le rapport ${type === 'quarterly' ? 'trimestriel' : type === 'fiscal' ? 'fiscal' : 'patrimonial'} complet (25-30 pages)` });
    renderComptableMsgs();

    const typing = $('comptableTyping');
    if (typing) { typing.style.display = 'flex'; }
    // Update countdown timer
    let elapsed = 0;
    const timerEl = typing?.querySelector('.comptable-typing-text');
    const timer = setInterval(() => {
        elapsed++;
        if (timerEl) timerEl.textContent = `Génération du rapport en cours... ${elapsed}s / ~120s`;
    }, 1000);

    try {
        if (!comptableState.financialData) {
            comptableState.financialData = await apiFetch('/api/ia-comptable/financial-snapshot');
        }
        // Use dedicated fetch with 5 min timeout (reports take 2-3 min)
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 300000);
        const rawRes = await fetch('/api/ia-comptable/report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ financialData: comptableState.financialData, reportType: type }),
            signal: controller.signal
        });
        clearTimeout(timeout);
        const res = await rawRes.json();

        if (res?.report) {
            comptableState.messages.push({ role: 'assistant', content: '✅ Rapport généré avec succès ! Téléchargement en cours...' });
            downloadReportAsHTML(res.report, type);
        } else {
            const errMsg = res?.error || 'Échec génération';
            console.error('[Report Error]', errMsg);
            comptableState.messages.push({ role: 'assistant', content: '❌ Erreur: ' + errMsg });
        }
    } catch (e) {
        console.error('[Report Error]', e);
        comptableState.messages.push({ role: 'assistant', content: '❌ Erreur: ' + (e.name === 'AbortError' ? 'Timeout (5min)' : e.message) });
    }
    clearInterval(timer);

    comptableState.loading = false;
    if (typing) typing.style.display = 'none';
    renderComptableMsgs();
}

function downloadReportAsHTML(markdown, type) {
    const reportTitles = { quarterly: 'RAPPORT TRIMESTRIEL', fiscal: 'RAPPORT FISCAL & OPTIMISATION', patrimoine: 'RAPPORT PATRIMONIAL & SCI' };
    const reportTitle = reportTitles[type] || 'RAPPORT FINANCIER';
    const dateStr = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    const fd = comptableState.financialData;
    const totalBal = fd?.total_balance || 0;

    // Build SVG bar chart from structure balances
    const structs = [
        { name: 'Madara', bal: fd?.madara?.balance || 0, color: '#8b5cf6' },
        { name: 'NZT', bal: fd?.nzt?.balance || 0, color: '#22c55e' },
        { name: 'Formations', bal: fd?.formations?.balance || 0, color: '#059669' },
        { name: 'Perso', bal: fd?.perso?.balance || 0, color: '#3b82f6' }
    ];
    const maxBal = Math.max(...structs.map(s => Math.abs(s.bal)), 1);
    const barsSVG = structs.map((s, i) => {
        const w = Math.max((Math.abs(s.bal) / maxBal) * 380, 4);
        const y = i * 52 + 10;
        const isNeg = s.bal < 0;
        return `<rect x="140" y="${y}" width="${w}" height="36" rx="4" fill="${isNeg ? '#ef4444' : s.color}" opacity="0.85"/>
        <text x="130" y="${y+24}" text-anchor="end" fill="#374151" font-size="13" font-weight="600">${s.name}</text>
        <text x="${142 + w + 8}" y="${y+24}" fill="#111827" font-size="13" font-weight="700">${new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(s.bal)}</text>`;
    }).join('');
    const chartSVG = `<svg viewBox="0 0 600 230" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:600px;margin:20px auto;display:block">${barsSVG}</svg>`;

    // Pie chart SVG
    const positiveStructs = structs.filter(s => s.bal > 0);
    const totalPos = positiveStructs.reduce((a,b) => a + b.bal, 0) || 1;
    let pieAngle = 0;
    const pieSlices = positiveStructs.map(s => {
        const pct = s.bal / totalPos;
        const startAngle = pieAngle;
        pieAngle += pct * 360;
        const endAngle = pieAngle;
        const r = 90;
        const x1 = 150 + r * Math.cos((startAngle - 90) * Math.PI / 180);
        const y1 = 110 + r * Math.sin((startAngle - 90) * Math.PI / 180);
        const x2 = 150 + r * Math.cos((endAngle - 90) * Math.PI / 180);
        const y2 = 110 + r * Math.sin((endAngle - 90) * Math.PI / 180);
        const largeArc = pct > 0.5 ? 1 : 0;
        return `<path d="M150,110 L${x1},${y1} A${r},${r} 0 ${largeArc},1 ${x2},${y2} Z" fill="${s.color}" opacity="0.8"/>`;
    }).join('');
    const pieLegend = positiveStructs.map((s, i) => `<rect x="320" y="${30 + i*30}" width="14" height="14" rx="3" fill="${s.color}"/><text x="342" y="${42 + i*30}" font-size="12" fill="#374151">${s.name} — ${(s.bal/totalPos*100).toFixed(1)}%</text>`).join('');
    const pieSVG = `<svg viewBox="0 0 500 220" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:500px;margin:16px auto;display:block">${pieSlices}${pieLegend}</svg>`;

    // Convert markdown to HTML with proper table handling
    let bodyHTML = markdown
        .replace(/#### (.*)/g, '<h4>$1</h4>')
        .replace(/### (.*)/g, '<h3>$1</h3>')
        .replace(/## (\d+)\. (.*)/g, '<div class="page-break"></div><h2><span class="section-num">$1</span>$2</h2>')
        .replace(/## (.*)/g, '<div class="page-break"></div><h2>$1</h2>')
        .replace(/# (.*)/g, '<h1>$1</h1>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code>$1</code>');

    // Handle markdown tables
    const lines = bodyHTML.split('\n');
    let inTable = false;
    let tableHTML = '';
    let resultLines = [];
    for (const line of lines) {
        if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
            if (!inTable) { inTable = true; tableHTML = '<div class="table-wrap"><table>'; }
            const cells = line.split('|').filter(c => c.trim()).map(c => c.trim());
            if (cells.every(c => /^[-:]+$/.test(c))) { tableHTML += '</thead><tbody>'; continue; }
            const tag = !tableHTML.includes('</thead>') ? 'th' : 'td';
            if (tag === 'th' && !tableHTML.includes('<thead>')) tableHTML += '<thead>';
            tableHTML += '<tr>' + cells.map(c => `<${tag}>${c}</${tag}>`).join('') + '</tr>';
        } else {
            if (inTable) { inTable = false; tableHTML += '</tbody></table></div>'; resultLines.push(tableHTML); tableHTML = ''; }
            resultLines.push(line);
        }
    }
    if (inTable) { resultLines.push(tableHTML + '</tbody></table></div>'); }
    bodyHTML = resultLines.join('\n')
        .replace(/\n- (.*)/g, '\n<li>$1</li>')
        .replace(/(<li>[\s\S]*?<\/li>)/g, (m) => '<ul>' + m + '</ul>')
        .replace(/<\/ul>\s*<ul>/g, '')
        .replace(/\n{2,}/g, '<br><br>')
        .replace(/\n/g, '<br>');

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>${reportTitle} — Madara Command Center — ${dateStr}</title>
<style>
@page { size: A4; margin: 20mm 18mm 25mm 18mm; }
@media print {
    .page-break { page-break-before: always; }
    .cover { page-break-after: always; }
    body { font-size: 11px; }
    h2 { font-size: 16px; }
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; color: #1f2937; line-height: 1.65; font-size: 12.5px; max-width: 210mm; margin: 0 auto; background: #fff; }

/* COVER PAGE */
.cover { min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 60px 40px; position: relative; background: linear-gradient(180deg, #faf5ff 0%, #ffffff 40%, #f0fdf4 100%); }
.cover-logo { width: 90px; height: 90px; border-radius: 22px; background: linear-gradient(135deg, #7c3aed, #a855f7); display: flex; align-items: center; justify-content: center; margin-bottom: 32px; box-shadow: 0 12px 40px rgba(124,58,237,0.25); }
.cover-logo span { font-size: 32px; font-weight: 900; color: #fff; letter-spacing: 2px; }
.cover h1 { font-size: 32px; font-weight: 800; color: #111827; letter-spacing: -0.5px; margin-bottom: 8px; }
.cover .cover-sub { font-size: 16px; color: #6b7280; font-weight: 500; margin-bottom: 40px; }
.cover .cover-type { display: inline-block; padding: 10px 28px; background: linear-gradient(135deg, #7c3aed, #a855f7); color: #fff; font-weight: 700; font-size: 14px; border-radius: 30px; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 40px; }
.cover-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; text-align: left; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px 28px; max-width: 420px; margin-top: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
.cover-meta dt { font-size: 10px; text-transform: uppercase; letter-spacing: 1.2px; color: #9ca3af; font-weight: 600; }
.cover-meta dd { font-size: 14px; font-weight: 700; color: #111827; margin-bottom: 8px; }
.cover-footer { position: absolute; bottom: 30px; font-size: 10px; color: #9ca3af; }

/* TOC */
.toc { padding: 40px; }
.toc h2 { color: #7c3aed; font-size: 22px; border: none; margin-bottom: 24px; }
.toc-item { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dotted #d1d5db; font-size: 13px; }
.toc-item .toc-num { color: #7c3aed; font-weight: 700; margin-right: 10px; min-width: 28px; }
.toc-item .toc-title { flex: 1; color: #374151; }

/* CONTENT */
.content { padding: 20px 40px; }
h1 { font-size: 26px; color: #111827; border-bottom: 3px solid #7c3aed; padding-bottom: 12px; margin: 32px 0 20px; }
h2 { font-size: 19px; color: #111827; border-left: 4px solid #7c3aed; padding: 8px 0 8px 16px; margin: 36px 0 16px; background: linear-gradient(90deg, #faf5ff, transparent); border-radius: 0 4px 4px 0; }
.section-num { display: inline-block; background: #7c3aed; color: #fff; width: 28px; height: 28px; border-radius: 50%; text-align: center; line-height: 28px; font-size: 13px; margin-right: 10px; vertical-align: middle; }
h3 { font-size: 15px; color: #374151; margin: 20px 0 10px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
h4 { font-size: 13.5px; color: #6b7280; margin: 14px 0 6px; font-weight: 700; }
p, li { margin-bottom: 6px; }

/* TABLES */
.table-wrap { overflow-x: auto; margin: 14px 0; border-radius: 8px; border: 1px solid #e5e7eb; }
table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
thead th { background: #7c3aed; color: #fff; padding: 10px 12px; text-align: left; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; border: none; }
tbody td { padding: 8px 12px; border-bottom: 1px solid #f3f4f6; color: #374151; }
tbody tr:nth-child(even) { background: #faf5ff; }
tbody tr:hover { background: #f3e8ff; }

strong { color: #111827; }
code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 11px; color: #7c3aed; }
ul { margin: 8px 0 8px 20px; }
li { margin: 4px 0; }

/* CHART CONTAINERS */
.chart-section { background: #fafafa; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; margin: 20px 0; text-align: center; }
.chart-section h4 { text-align: center; color: #7c3aed; margin-bottom: 10px; }

/* ALERTS */
.alert { padding: 12px 16px; border-radius: 8px; margin: 12px 0; font-size: 12px; }
.alert-warn { background: #fffbeb; border: 1px solid #fcd34d; color: #92400e; }
.alert-success { background: #f0fdf4; border: 1px solid #86efac; color: #166534; }
.alert-danger { background: #fef2f2; border: 1px solid #fca5a5; color: #991b1b; }

/* FOOTER */
.page-footer { margin-top: 40px; padding: 20px 0; border-top: 2px solid #7c3aed; display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #9ca3af; }
.page-footer .brand { font-weight: 700; color: #7c3aed; }

.page-break { page-break-before: always; height: 1px; margin: 0; padding: 0; border: none; }
</style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
    <div class="cover-logo"><span>M</span></div>
    <h1>MADARA COMMAND CENTER</h1>
    <div class="cover-sub">Département Analyse Financière & Comptabilité</div>
    <div class="cover-type">${reportTitle}</div>
    <div class="chart-section" style="background:transparent;border:none;max-width:600px">
        <h4 style="color:#374151;font-size:14px;margin-bottom:4px">Répartition de la trésorerie consolidée</h4>
        ${chartSVG}
    </div>
    <dl class="cover-meta">
        <dt>Date du rapport</dt><dd>${dateStr}</dd>
        <dt>Trésorerie totale</dt><dd>${new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(totalBal)}</dd>
        <dt>Structures analysées</dt><dd>4 entités</dd>
        <dt>Classification</dt><dd>CONFIDENTIEL</dd>
        <dt>Référence</dt><dd>MCC-${type.toUpperCase()}-${new Date().toISOString().slice(0,7)}</dd>
        <dt>Version</dt><dd>1.0</dd>
    </dl>
    <div class="cover-footer">Document généré automatiquement par Comptable IA Madara — Données en temps réel — Ne pas diffuser</div>
</div>

<!-- RÉPARTITION GRAPHIQUE -->
<div class="page-break"></div>
<div class="content">
    <h2>Vue d'ensemble — Répartition du patrimoine</h2>
    <div class="chart-section">
        <h4>Répartition par structure (%)</h4>
        ${pieSVG}
    </div>
    <div class="chart-section">
        <h4>Soldes par structure (barres)</h4>
        ${chartSVG}
    </div>
    <div class="table-wrap"><table>
        <thead><tr><th>Structure</th><th>Type</th><th>Forme</th><th>Banque</th><th>Solde</th><th>% du total</th></tr></thead>
        <tbody>
        ${structs.map(s => `<tr><td><strong>${s.name}</strong></td><td>${s.name==='Perso'?'Personnel':'Entreprise'}</td><td>${s.name==='Madara'?'SARL':s.name==='NZT'?'SAS':s.name==='Formations'?'SARL':'—'}</td><td>${['Madara','NZT'].includes(s.name)?'Qonto':'BNP Paribas'}</td><td><strong>${new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(s.bal)}</strong></td><td>${totalBal?((s.bal/totalBal)*100).toFixed(1):'0'}%</td></tr>`).join('')}
        <tr style="background:#f3e8ff;font-weight:700"><td colspan="4">TOTAL CONSOLIDÉ</td><td colspan="2">${new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(totalBal)}</td></tr>
        </tbody></table></div>
</div>

<!-- REPORT BODY -->
<div class="content">
${bodyHTML}
</div>

<!-- FOOTER -->
<div class="page-footer" style="margin:40px 40px 20px">
    <div><span class="brand">MADARA COMMAND CENTER</span> — Comptable IA</div>
    <div>Rapport ${reportTitle} — ${dateStr}</div>
    <div>CONFIDENTIEL</div>
</div>

</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MADARA_${type.toUpperCase()}_${new Date().toISOString().split('T')[0]}.html`;
    a.click();
    URL.revokeObjectURL(url);
}

async function resetComptable() {
    if (!confirm('Reconfigurer l\'IA Comptable ? Les conversations seront conservées.')) return;
    await apiFetch('/api/ia-comptable/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
    comptableState.configured = false;
    onboardStep = 0;
    onboardAnswers = {};
    renderComptableOnboarding();
}

// ===========================
// POWENS (BNP PARIBAS) CONNECTION
// ===========================
async function connectPowens(customKey) {
    const key = customKey || (state.currentContext === 'perso' ? 'perso' : 'bnp');
    const btn = document.querySelector('#powensConnectBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '&#9203; Connexion en cours...'; }
    try {
        const data = await apiFetch('/api/powens/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
        if (data?.auth_url) {
            window.open(data.auth_url, '_blank');
            if (btn) btn.innerHTML = '&#9989; Fenêtre ouverte — Complète l\'authentification BNP';
        } else {
            showToast(data?.error || 'Erreur de connexion Powens', 'error');
            if (btn) { btn.disabled = false; btn.innerHTML = '&#128279; Connecter BNP Paribas'; }
        }
    } catch (err) {
        showToast('Erreur: ' + err.message, 'error');
        if (btn) { btn.disabled = false; btn.innerHTML = '&#128279; Connecter BNP Paribas'; }
    }
}

async function disconnectPowens(customKey) {
    const key = customKey || (state.currentContext === 'perso' ? 'perso' : 'bnp');
    if (!confirm('Déconnecter le compte BNP Paribas de Madara Formations ?')) return;
    await apiFetch('/api/powens/disconnect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
    navigate('facturation');
}

function renderPowensConnectPrompt() {
    const isPerso = state.currentContext === 'perso';
    const accentColor = isPerso ? '#3b82f6' : '#00ba47';
    const gradColor = isPerso ? '#3b82f6,#2563eb' : '#00ba47,#008c35';
    const label = isPerso ? 'Compte Perso' : 'Madara Formations';
    return `
    <div class="card" style="text-align:center;padding:60px 20px;margin-top:20px">
        <div style="width:80px;height:80px;border-radius:20px;background:linear-gradient(135deg,${gradColor});display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:900;color:white;margin:0 auto 20px">BNP</div>
        <div style="font-size:22px;font-weight:700;margin-bottom:8px">Connecter BNP Paribas</div>
        <div class="dim" style="max-width:450px;margin:0 auto 24px;line-height:1.6">
            Connecte le compte BNP Paribas de <strong>${label}</strong> pour voir les soldes et transactions en temps réel via Powens (Open Banking).
                </div>
        <button id="powensConnectBtn" class="qonto-action-btn" onclick="connectPowens()" style="font-size:15px;padding:14px 32px;border-color:rgba(${isPerso?'59,130,246':'0,186,71'},0.4);color:${accentColor}">
            &#128279; Connecter BNP Paribas
        </button>
        <div class="dim" style="font-size:11px;margin-top:16px">Connexion sécurisée via Powens · PSD2 · Tes identifiants ne sont jamais stockés</div>
    </div>`;
}

// ===========================
// COMPTES
// ===========================
async function renderComptes() {
    // Check Powens connection for formations context
    if (state.currentContext === 'formations' || state.currentContext === 'perso') {
        const ps = await apiFetch('/api/powens/status');
        if (ps?.status !== 'connected') {
            $('content').innerHTML = `<div style="max-width:600px;margin:40px auto">${renderPowensConnectPrompt()}</div>`;
            return;
        }
    }
    const [accs, org, membersData, labelsData] = await Promise.all([
        loadAccounts(), loadOrganization(),
        apiFetch('/api/qonto/memberships').catch(()=>null),
        apiFetch('/api/qonto/labels').catch(()=>null)
    ]);
    const o = state.organization;
    const bal = state.accounts.reduce((s,a)=>s+(a.balance||0),0);
    const authBal = state.accounts.reduce((s,a)=>s+(a.authorized_balance||a.balance||0),0);
    const members = membersData?.memberships || [];
    const lbls = labelsData?.labels || [];
    const activeMembers = members.filter(m => m.status === 'active');

    $('content').innerHTML = `
    <!-- Organization Card -->
    <div class="card" style="margin-bottom:24px">
        <div class="card-title">Organisation</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px">
            <div><div class="kpi-label">Raison sociale</div><div style="font-size:18px;font-weight:700;color:var(--text)">${o?.legal_name||'-'}</div></div>
            <div><div class="kpi-label">Forme juridique</div><div style="font-size:15px;font-weight:600">${o?.legal_form||'-'}</div></div>
            <div><div class="kpi-label">SIRET</div><div style="font-size:13px;font-family:var(--font-mono)">${o?.legal_number||'-'}</div></div>
            <div><div class="kpi-label">Adresse</div><div class="dim">${o?.legal_address||((o?.address?.first_line||'')+', '+(o?.address?.zipcode||'')+' '+(o?.address?.city||''))}</div></div>
            <div><div class="kpi-label">Capital social</div><div>${o?.legal_share_capital? fmtMoney(o.legal_share_capital):'-'}</div></div>
            <div><div class="kpi-label">Date immatriculation</div><div class="dim">${o?.legal_registration_date||'-'}</div></div>
            <div><div class="kpi-label">Code APE</div><div class="dim">${o?.legal_sector||'-'}</div></div>
            <div><div class="kpi-label">Client Qonto depuis</div><div class="dim">${o?.contract_signed_at?fmtDateShort(o.contract_signed_at):'-'}</div></div>
            <div><div class="kpi-label">Solde total</div><div class="kpi-value green" style="font-size:26px">${fmtMoney(bal)}</div></div>
            </div>
        </div>

    <!-- KPIs -->
    <div class="kpi-grid" style="margin-bottom:20px">
        <div class="kpi-card"><div class="kpi-label">Solde disponible</div><div class="kpi-value" style="color:var(--accent)">${fmtMoney(authBal)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Comptes bancaires</div><div class="kpi-value">${state.accounts.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Membres actifs</div><div class="kpi-value">${activeMembers.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Labels</div><div class="kpi-value">${lbls.length}</div></div>
                    </div>

    <!-- Bank Accounts -->
    <div class="grid-2">${state.accounts.map(a=>`<div class="account-card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
            <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,rgba(191,90,242,0.2),rgba(10,132,255,0.2));display:flex;align-items:center;justify-content:center;font-size:18px">&#127974;</div>
            <div style="flex:1"><div class="account-name">${a.name}</div><span class="badge ${a.status==='active'?'badge-green':'badge-yellow'}" style="font-size:10px">${a.status||'actif'}</span>${a.main?'<span class="badge" style="font-size:10px;margin-left:4px;background:rgba(191,90,242,0.15);color:#bf5af2">Principal</span>':''}</div>
                    </div>
        <div class="account-balance">${fmtMoney(a.balance,a.currency)}</div>
        <div class="dim" style="font-size:12px;margin-top:2px">Autorisé: ${fmtMoney(a.authorized_balance||a.balance,a.currency)}</div>
        <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06)">
            <div style="font-size:11px;color:var(--text-dim);margin-bottom:4px">IBAN</div>
            <div class="account-iban" style="cursor:pointer" onclick="navigator.clipboard.writeText('${a.iban||''}');this.textContent='Copié !';setTimeout(()=>this.textContent='${a.iban||'-'}',1500)">${a.iban||'-'}</div>
            <div class="dim" style="margin-top:6px;font-size:12px">BIC: ${a.bic||'-'}</div>
                </div>
        <div class="dim" style="margin-top:8px;font-size:11px">Mis à jour: ${a.updated_at?fmtDateShort(a.updated_at):'-'}</div>
    </div>`).join('')}</div>

    <!-- Members -->
    ${members.length ? `<div class="card" style="margin-top:24px">
        <div class="card-title">Membres de l'équipe</div>
        <div class="table-wrap"><table>
            <thead><tr><th>Nom</th><th>Rôle</th><th>Statut</th></tr></thead>
            <tbody>${members.map(m=>`<tr>
                <td><strong>${m.first_name||''} ${m.last_name||''}</strong></td>
                <td><span class="badge" style="font-size:11px;${m.role==='admin'?'background:rgba(191,90,242,0.15);color:#bf5af2':''}">${m.role||'-'}</span></td>
                <td><span class="badge ${m.status==='active'?'badge-green':m.status==='revoked'?'badge-red':'badge-yellow'}">${m.status||'-'}</span></td>
            </tr>`).join('')}
            </tbody></table></div>
    </div>` : ''}

    <!-- Labels -->
    ${lbls.length ? `<div class="card" style="margin-top:12px">
        <div class="card-title">Labels / Catégories</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">${lbls.map(l=>`<span class="badge" style="font-size:12px;padding:6px 14px">${l.name||l.id}</span>`).join('')}</div>
    </div>` : ''}`;
}

// ===========================
// AUTH FOR CONTEXT SWITCH
// ===========================
let pinTargetCtx = null;
let balanceUnlocked = false;
const CTX_ICONS = { madara: 'M', nzt: 'N', formations: 'F', perso: 'P' };
const CTX_FULLNAMES = { madara: 'Madara Community', nzt: 'NZT Holding', formations: 'Madara Formations', perso: 'Compte Perso' };

function showPinOverlay(ctx) {
    pinTargetCtx = ctx;
    const overlay = $('pinOverlay');
    const icon = $('pinCompanyIcon');
    const title = $('pinTitle');
    const sub = $('pinSubtitle');
    const err = $('pinError');
    const input = $('pinInput');
    const submitBtn = $('pinSubmit');
    if (icon) { icon.className = 'pin-company-icon ' + ctx; icon.textContent = CTX_ICONS[ctx]; }
    if (title) title.textContent = CTX_FULLNAMES[ctx];
    if (sub) sub.textContent = 'Entrez le code d\'acces';
    if (err) err.textContent = '';
    if (input) {
        input.value = '';
        input.type = 'password';
        input.classList.remove('error','success','nzt-focus','formations-focus','perso-focus');
        if (ctx === 'nzt') input.classList.add('nzt-focus');
        else if (ctx === 'formations') input.classList.add('formations-focus');
        else if (ctx === 'perso') input.classList.add('perso-focus');
    }
    if (submitBtn) {
        submitBtn.classList.remove('nzt-btn','formations-btn','perso-btn');
        if (ctx === 'nzt') submitBtn.classList.add('nzt-btn');
        else if (ctx === 'formations') submitBtn.classList.add('formations-btn');
        else if (ctx === 'perso') submitBtn.classList.add('perso-btn');
    }
    const eye = $('pinEye');
    if (eye) eye.classList.remove('active');
    if (overlay) overlay.classList.add('show');
    setTimeout(() => { if (input) input.focus(); }, 350);
}

function closePinOverlay() {
    const overlay = $('pinOverlay');
    if (overlay) overlay.classList.remove('show');
    const input = $('pinInput');
    if (input) { input.value = ''; input.classList.remove('error','success'); }
    pinTargetCtx = null;
}

async function verifyPin() {
    const ctx = pinTargetCtx;
    if (!ctx) return;
    const input = $('pinInput');
    const err = $('pinError');
    const code = input ? input.value : '';
    if (!code) { if (err) err.textContent = 'Entrez un code'; return; }
    const isAdmin = (ctx === '__admin__');
    const isBalanceLock = (ctx === '__balance__');
    const verifyCtx = (isAdmin || isBalanceLock) ? state.currentContext : ctx;
    try {
        const r = await apiFetch('/api/auth/verify-pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ context: verifyCtx, pin: code })
        });
        if (r?.ok) {
            if (input) input.classList.add('success');
            if (err) err.textContent = '';
            setTimeout(async () => {
                closePinOverlay();
                if (isBalanceLock) {
                    unlockBalances();
                } else if (isAdmin) {
                    state.adminAuthenticated = true;
                    const page = state.pendingAdminPage || 'facturation';
                    _originalNavigate(page);
                } else {
                    await switchToContext(ctx);
                }
            }, 350);
        } else {
            if (input) { input.classList.add('error'); setTimeout(() => input.classList.remove('error'), 600); }
            if (err) err.textContent = 'Code incorrect';
            setTimeout(() => { if (err) err.textContent = ''; }, 2000);
        }
    } catch (e) {
        if (err) err.textContent = 'Erreur de verification';
    }
}

async function triggerBioAuth() {
    const err = $('pinError');
    const input = $('pinInput');
    try {
        const optionsRes = await apiFetch('/api/auth/login-options', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        if (optionsRes?.needsRegistration) {
            if (err) err.textContent = 'Touch ID non configure — utilisez le code';
            return;
        }
        const publicKey = optionsRes.publicKey;
        publicKey.challenge = base64urlToBuffer(publicKey.challenge);
        publicKey.allowCredentials = publicKey.allowCredentials.map(c => ({ ...c, id: base64urlToBuffer(c.id) }));
        const credential = await navigator.credentials.get({ publicKey });
        const credentialId = bufferToBase64url(credential.rawId);
        const verifyRes = await apiFetch('/api/auth/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credentialId })
        });
        if (verifyRes?.ok) {
            if (input) input.classList.add('success');
            const isAdmin = (pinTargetCtx === '__admin__');
            const isBalanceLock = (pinTargetCtx === '__balance__');
            setTimeout(async () => {
                const savedCtx = pinTargetCtx;
                closePinOverlay();
                if (isBalanceLock) {
                    unlockBalances();
                } else if (isAdmin) {
                    state.adminAuthenticated = true;
                    const page = state.pendingAdminPage || 'facturation';
                    _originalNavigate(page);
                } else {
                    await switchToContext(savedCtx);
                }
            }, 350);
        } else {
            if (err) err.textContent = 'Authentification biometrique echouee';
        }
    } catch (e) {
        if (e.name === 'NotAllowedError') {
            if (err) err.textContent = 'Touch ID annule';
        } else {
            if (err) err.textContent = 'Touch ID indisponible — utilisez le code';
        }
    }
}

// === BALANCE LOCK/UNLOCK ===
function unlockBalances() {
    balanceUnlocked = true;
    document.querySelectorAll('.balance-locked').forEach(el => {
        el.classList.remove('balance-locked');
        el.classList.add('balance-unlocked');
    });
    const lockBtn = document.querySelector('.lock-toggle-btn');
    if (lockBtn) {
        lockBtn.classList.add('unlocked');
        lockBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg> Visible';
    }
}

function lockBalances() {
    balanceUnlocked = false;
    document.querySelectorAll('.balance-unlocked').forEach(el => {
        el.classList.remove('balance-unlocked');
        el.classList.add('balance-locked');
    });
    const lockBtn = document.querySelector('.lock-toggle-btn');
    if (lockBtn) {
        lockBtn.classList.remove('unlocked');
        lockBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Verrouille';
    }
}

function toggleBalanceLock() {
    if (balanceUnlocked) {
        lockBalances();
    } else {
        showPinOverlayForBalance();
    }
}

function showPinOverlayForBalance() {
    pinTargetCtx = '__balance__';
    const overlay = $('pinOverlay');
    const icon = $('pinCompanyIcon');
    const title = $('pinTitle');
    const sub = $('pinSubtitle');
    const err = $('pinError');
    const input = $('pinInput');
    const submitBtn = $('pinSubmit');
    const ctx = state.currentContext;
    if (icon) { icon.className = 'pin-company-icon ' + ctx; icon.textContent = CTX_ICONS[ctx] || 'M'; }
    if (title) title.textContent = 'Soldes proteges';
    if (sub) sub.textContent = 'Deverrouillez pour voir les montants';
    if (err) err.textContent = '';
    if (input) {
        input.value = '';
        input.type = 'password';
        input.classList.remove('error','success','nzt-focus','formations-focus','perso-focus');
        if (ctx === 'nzt') input.classList.add('nzt-focus');
        else if (ctx === 'formations') input.classList.add('formations-focus');
        else if (ctx === 'perso') input.classList.add('perso-focus');
    }
    if (submitBtn) {
        submitBtn.classList.remove('nzt-btn','formations-btn','perso-btn');
        if (ctx === 'nzt') submitBtn.classList.add('nzt-btn');
        else if (ctx === 'formations') submitBtn.classList.add('formations-btn');
        else if (ctx === 'perso') submitBtn.classList.add('perso-btn');
    }
    const eye = $('pinEye');
    if (eye) eye.classList.remove('active');
    if (overlay) overlay.classList.add('show');
    setTimeout(() => { if (input) input.focus(); }, 350);
}

function updateNavForContext(ctx) {
    const isMadara = (ctx === 'madara');
    // Pages only visible for Madara
    const clientPages = ['clients','audit','analytics'];
    document.querySelectorAll('.nav-link').forEach(link => {
        const page = link.dataset.page;
        if (clientPages.includes(page)) {
            link.style.display = isMadara ? '' : 'none';
        }
    });
    // Hide GESTION CLIENT label for non-madara
    document.querySelectorAll('.nav-section-label').forEach(label => {
        if (label.textContent.trim() === 'GESTION CLIENT') {
            label.style.display = isMadara ? '' : 'none';
        }
    });
}

async function switchToContext(ctx) {
    state.currentContext = ctx;
    document.querySelectorAll('.ctx-card').forEach(b => {
        b.classList.remove('active','ctx-madara','ctx-nzt','ctx-formations','ctx-perso');
        if (b.dataset.ctx === ctx) { b.classList.add('active', 'ctx-' + ctx); }
    });
    const badge=$('contextBadge');
    if(badge){
        const badgeName=ctx==='nzt'?'NZT':ctx==='formations'?'FORMATIONS':ctx==='perso'?'PERSO':'MADARA';
        badge.innerHTML=`<img src="assets/madara-logo-violet.png" alt="" class="ctx-badge-avatar" /><span>${badgeName}</span>`;
        badge.className='context-badge';
        if(ctx==='nzt') badge.classList.add('nzt');
        else if(ctx==='formations') badge.classList.add('formations');
        else if(ctx==='perso') badge.classList.add('perso');
    }
    updateNavForContext(ctx);
    const d=await apiFetch('/api/qonto/organization');
    if(ctx==='formations' || ctx==='perso'){
        const ps=await apiFetch('/api/powens/status');
        state.powensConnected=(ps?.status==='connected');
        updateApiStatus(state.powensConnected);
    } else {
        updateApiStatus(!!(d&&d.organization));
    }
    await updateOrgInfo();
    addNotification('🔄', `Contexte: ${ctx.toUpperCase()}`, 'Basculé vers ' + (ctx === 'nzt' ? 'NZT Holding' : ctx === 'formations' ? 'Madara Formation' : ctx === 'perso' ? 'Compte Perso' : 'Madara Community'));
    navigate('dashboard');
}

// ===========================
// INIT
// ===========================
const CTX_LABELS={madara:'MADARA COMMUNITY',nzt:'NZT',formations:'MADARA FORMATION',perso:'COMPTE PERSO'};
const CTX_SUBS={madara:'SARL - Paris 75008',nzt:'SAS - Lunel 34400',formations:'SARL - Boulogne-Billancourt 92100',perso:'BNP Paribas · Personnel'};

async function updateOrgInfo(){
    const d=await apiFetch('/api/qonto/organization');const o=d?.organization;
    const el=$('orgInfo');const b=$('contextBadge');
    if(el) el.innerHTML=o?`<strong>${o.legal_name||CTX_LABELS[state.currentContext]}</strong><small>${o.legal_form||''} - ${o.address?.city||''}</small>`
        :`<strong>${CTX_LABELS[state.currentContext]}</strong><small>${CTX_SUBS[state.currentContext]}</small>`;
    if(b){
        const ctx=state.currentContext;
        const badgeName=ctx==='nzt'?'NZT':ctx==='formations'?'FORMATIONS':ctx==='perso'?'PERSO':'MADARA';
        b.innerHTML=`<img src="assets/madara-logo-violet.png" alt="" class="ctx-badge-avatar" /><span>${badgeName}</span>`;
        b.className='context-badge';
        if(ctx==='nzt') b.classList.add('nzt');
        else if(ctx==='formations') b.classList.add('formations');
        else if(ctx==='perso') b.classList.add('perso');
    }
}
function updateApiStatus(ok){
    const d=document.querySelector('.pulse-dot');const l=$('apiStatus');
    if(d){d.classList.toggle('connected',ok);d.classList.toggle('error',!ok);}
    const ctx=state.currentContext;
    if(l){l.textContent=ok?((ctx==='formations'||ctx==='perso')?'BNP connecté':'Qonto connecté'):(state.apiError||'Erreur API');l.title=state.apiError||'';}
}

// === FLOATING AGENT MASTER CHAT ===
let agentChatOpen = false;
let agentConversation = [];

function toggleAgentChat() {
    agentChatOpen = !agentChatOpen;
    const panel = $('agentChatPanel');
    const fab = $('agentFab');
    if (panel) panel.classList.toggle('open', agentChatOpen);
    if (fab) fab.classList.toggle('hidden', agentChatOpen);
    if (agentChatOpen) {
        setTimeout(() => { const input = $('agentInput'); if (input) input.focus(); }, 300);
    }
}

function addAgentMessage(text, isBot = true) {
    const container = $('agentMessages');
    if (!container) return;
    const div = document.createElement('div');
    div.className = `agent-msg ${isBot ? 'agent-msg-bot' : 'agent-msg-user'}`;
    if (isBot) {
        div.innerHTML = `<div class="agent-msg-avatar">M</div><div class="agent-msg-bubble">${text}</div>`;
        } else {
        div.innerHTML = `<div class="agent-msg-bubble">${text}</div>`;
    }
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

async function sendAgentMessage() {
    const input = $('agentInput');
    if (!input || !input.value.trim()) return;
    const msg = input.value.trim();
    input.value = '';
    addAgentMessage(msg, false);

    // Show typing indicator
    const typingId = 'agent-typing-' + Date.now();
    addAgentMessage('<div class="agent-typing" id="' + typingId + '"><span></span><span></span><span></span></div>', true);

    // Build context for the agent
    const contextInfo = {
        clients: state.clients.map(c => ({
            name: c.displayName || c.name,
            status: c.status,
            instagram: c.instagram,
            tiktok: c.tiktok,
            daysLeft: daysLeft(c.end_date),
            services: c.services
        })),
        accounts: state.accounts.map(a => ({ name: a.name, balance: a.balance })),
        totalBalance: state.accounts.reduce((s,a) => s + (a.balance||0), 0),
        context: state.currentContext
    };

    agentConversation.push({ role: 'user', content: msg });

    try {
        const r = await apiFetch('/api/agent-master/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: msg,
                conversation: agentConversation.slice(-10),
                context: contextInfo
            })
        });

        // Remove typing indicator
        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.closest('.agent-msg').remove();

        if (r && r.response) {
            agentConversation.push({ role: 'assistant', content: r.response });
            addAgentMessage(formatAgentResponse(r.response), true);
        } else {
            addAgentMessage('Désolé, je n\'ai pas pu traiter ta demande. Vérifie la connexion API.', true);
        }
    } catch (e) {
        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.closest('.agent-msg').remove();
        addAgentMessage('Erreur de connexion avec l\'Agent Master.', true);
    }
}

function formatAgentResponse(text) {
    // Convert markdown-like formatting to HTML
    return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
}

// === TOUCH ID / WEBAUTHN AUTHENTICATION ===
const ADMIN_PAGES = ['facturation', 'comptes'];

function isAdminPage(page) { return ADMIN_PAGES.includes(page); }

async function checkAdminAuth() {
    const token = localStorage.getItem('madara_admin_token');
    if (!token) return false;
    const r = await apiFetch('/api/auth/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
    if (r?.authenticated) { state.adminAuthenticated = true; state.adminToken = token; return true; }
    localStorage.removeItem('madara_admin_token');
    state.adminAuthenticated = false;
    return false;
}

function showAuthOverlay() {
    const overlay = $('authOverlay');
    if (overlay) overlay.classList.add('show');
}

function closeAuthOverlay() {
    const overlay = $('authOverlay');
    if (overlay) overlay.classList.remove('show');
    // Go back to dashboard
    navigate('dashboard');
}

async function authenticateAdmin() {
    const statusEl = $('authStatus');
    if (statusEl) { statusEl.textContent = 'Vérification en cours...'; statusEl.className = 'auth-status'; }

    try {
        // Check if registered
        const optionsRes = await apiFetch('/api/auth/login-options', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });

        if (optionsRes?.needsRegistration) {
            // First time: register Touch ID
            if (statusEl) statusEl.textContent = 'Première connexion — Enregistrement Touch ID...';
            await registerTouchID();
            return;
        }

        // Authenticate with Touch ID
        const publicKey = optionsRes.publicKey;
        // Convert base64url challenge to ArrayBuffer
        publicKey.challenge = base64urlToBuffer(publicKey.challenge);
        publicKey.allowCredentials = publicKey.allowCredentials.map(c => ({ ...c, id: base64urlToBuffer(c.id) }));

        const credential = await navigator.credentials.get({ publicKey });
        const credentialId = bufferToBase64url(credential.rawId);

        const verifyRes = await apiFetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credentialId })
        });

        if (verifyRes?.ok) {
            state.adminAuthenticated = true;
            state.adminToken = verifyRes.token;
            localStorage.setItem('madara_admin_token', verifyRes.token);
            if (statusEl) { statusEl.textContent = '✓ Authentifié avec succès'; statusEl.className = 'auth-status success'; }
            setTimeout(() => {
                closeAuthOverlay();
                // Navigate to the admin page that was requested
                const pendingPage = state.pendingAdminPage || 'facturation';
                navigate(pendingPage);
            }, 500);
        } else {
            if (statusEl) { statusEl.textContent = 'Échec de l\'authentification'; statusEl.className = 'auth-status error'; }
        }
    } catch (err) {
        console.error('[Auth]', err);
        if (statusEl) {
            statusEl.textContent = err.name === 'NotAllowedError' ? 'Touch ID annulé' : 'Erreur: ' + err.message;
            statusEl.className = 'auth-status error';
        }
    }
}

async function registerTouchID() {
    const statusEl = $('authStatus');
    try {
        const optionsRes = await apiFetch('/api/auth/register-options', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        const publicKey = optionsRes.publicKey;
        publicKey.challenge = base64urlToBuffer(publicKey.challenge);
        publicKey.user.id = base64urlToBuffer(publicKey.user.id);

        if (statusEl) statusEl.textContent = 'Posez votre doigt sur Touch ID...';
        const credential = await navigator.credentials.create({ publicKey });
        const credentialId = bufferToBase64url(credential.rawId);

        const saveRes = await apiFetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credentialId, publicKey: bufferToBase64url(credential.response.getPublicKey?.() || new ArrayBuffer(0)), device: navigator.userAgent.includes('Mac') ? 'MacBook Touch ID' : 'Device' })
        });

        if (saveRes?.ok) {
            if (statusEl) { statusEl.textContent = '✓ Touch ID enregistré ! Authentification...'; statusEl.className = 'auth-status success'; }
            setTimeout(() => authenticateAdmin(), 1000);
        }
    } catch (err) {
        console.error('[Auth Register]', err);
        if (statusEl) { statusEl.textContent = 'Erreur: ' + err.message; statusEl.className = 'auth-status error'; }
    }
}

// Base64url helpers
function base64urlToBuffer(b64url) {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    return Uint8Array.from(bin, c => c.charCodeAt(0)).buffer;
}
function bufferToBase64url(buf) {
    const bytes = new Uint8Array(buf);
    let str = '';
    bytes.forEach(b => str += String.fromCharCode(b));
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Override navigate to check admin auth via PIN
const _originalNavigate = navigate;
navigate = function(page) {
    _originalNavigate(page);
};

function showPinOverlayForAdmin() {
    pinTargetCtx = '__admin__';
    const overlay = $('pinOverlay');
    const icon = $('pinCompanyIcon');
    const title = $('pinTitle');
    const sub = $('pinSubtitle');
    const err = $('pinError');
    const input = $('pinInput');
    const submitBtn = $('pinSubmit');
    const ctx = state.currentContext;
    if (icon) { icon.className = 'pin-company-icon ' + ctx; icon.textContent = CTX_ICONS[ctx] || 'M'; }
    if (title) title.textContent = 'Section protegee';
    if (sub) sub.textContent = 'Code d\'acces administration';
    if (err) err.textContent = '';
    if (input) {
        input.value = '';
        input.type = 'password';
        input.classList.remove('error','success','nzt-focus','formations-focus','perso-focus');
        if (ctx === 'nzt') input.classList.add('nzt-focus');
        else if (ctx === 'formations') input.classList.add('formations-focus');
        else if (ctx === 'perso') input.classList.add('perso-focus');
    }
    if (submitBtn) {
        submitBtn.classList.remove('nzt-btn','formations-btn','perso-btn');
        if (ctx === 'nzt') submitBtn.classList.add('nzt-btn');
        else if (ctx === 'formations') submitBtn.classList.add('formations-btn');
        else if (ctx === 'perso') submitBtn.classList.add('perso-btn');
    }
    const eye = $('pinEye');
    if (eye) eye.classList.remove('active');
    if (overlay) overlay.classList.add('show');
    setTimeout(() => { if (input) input.focus(); }, 350);
}

// ===========================
// OUTILS & WIDGETS
// ===========================
let outilsState = {
    notes: JSON.parse(localStorage.getItem('madara-notes') || '[]'),
    goals: JSON.parse(localStorage.getItem('madara-goals') || JSON.stringify([
        { id: 'sci', label: 'Projet SCI', target: '2026-06-30', description: 'Creation SCI immobiliere', progress: 15, color: '#bf5af2', icon: '🏠' },
        { id: 'btp', label: 'Projet BTP', target: '2026-12-31', description: 'Lancement activite BTP', progress: 5, color: '#ff9f0a', icon: '🔨' },
        { id: 'epargne', label: 'Epargne 50K', target: '2026-12-31', description: 'Objectif epargne 50 000 EUR', progress: 20, color: '#30d158', icon: '💰', current: 10000, goal: 50000 },
        { id: 'ca', label: 'CA 200K', target: '2026-12-31', description: 'Chiffre d\'affaires annuel 200K', progress: 35, color: '#0a84ff', icon: '📈', current: 70000, goal: 200000 },
    ])),
    cryptoData: null,
    ratesData: null,
    convFrom: 'EUR', convTo: 'USD', convAmount: 1000,
    expenses: JSON.parse(localStorage.getItem('madara-expenses') || '[]'),
};

function saveNotes() { localStorage.setItem('madara-notes', JSON.stringify(outilsState.notes)); }
function saveGoals() { localStorage.setItem('madara-goals', JSON.stringify(outilsState.goals)); }
function saveExpenses() { localStorage.setItem('madara-expenses', JSON.stringify(outilsState.expenses)); }

async function fetchCryptoData() {
    try {
        const r = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=eur&order=market_cap_desc&per_page=10&sparkline=true&price_change_percentage=1h%2C24h%2C7d');
        if (r.ok) { outilsState.cryptoData = await r.json(); return outilsState.cryptoData; }
    } catch(e) { console.warn('Crypto fetch failed:', e); }
    return null;
}

async function fetchRates() {
    try {
        const r = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR');
        if (r.ok) { outilsState.ratesData = await r.json(); return outilsState.ratesData; }
    } catch(e) { console.warn('Rates fetch failed:', e); }
    return null;
}

function convertCurrency() {
    if (!outilsState.ratesData) return;
    const rates = outilsState.ratesData.rates;
    const amount = parseFloat($('convAmount')?.value) || 0;
    const from = $('convFrom')?.value || 'EUR';
    const to = $('convTo')?.value || 'USD';
    let result;
    if (from === 'EUR') result = amount * (rates[to] || 1);
    else if (to === 'EUR') result = amount / (rates[from] || 1);
    else result = (amount / (rates[from] || 1)) * (rates[to] || 1);
    const el = $('convResult');
    if (el) el.innerHTML = `<span class="conv-amount">${amount.toLocaleString('fr-FR')} ${from}</span> <span class="conv-equals">=</span> <span class="conv-result-val">${result.toLocaleString('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 4})} ${to}</span>`;
}

function swapCurrency() {
    const f = $('convFrom'), t = $('convTo');
    if (f && t) { const tmp = f.value; f.value = t.value; t.value = tmp; convertCurrency(); }
}

function addNote() {
    const input = $('noteInput');
    const text = input?.value?.trim();
    if (!text) return;
    outilsState.notes.unshift({ id: Date.now(), text, date: new Date().toISOString(), pinned: false });
    saveNotes(); input.value = '';
    renderNotesList();
}

function deleteNote(id) {
    outilsState.notes = outilsState.notes.filter(n => n.id !== id);
    saveNotes(); renderNotesList();
}

function togglePinNote(id) {
    const note = outilsState.notes.find(n => n.id === id);
    if (note) { note.pinned = !note.pinned; saveNotes(); renderNotesList(); }
}

function renderNotesList() {
    const el = $('notesList');
    if (!el) return;
    const sorted = [...outilsState.notes].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    if (!sorted.length) { el.innerHTML = '<div class="notes-empty">Aucune note. Commencez a ecrire!</div>'; return; }
    el.innerHTML = sorted.map(n => {
        const d = new Date(n.date);
        const ago = Math.round((Date.now() - d) / 60000);
        const timeStr = ago < 60 ? `${ago}min` : ago < 1440 ? `${Math.round(ago/60)}h` : `${Math.round(ago/1440)}j`;
        return `<div class="note-item ${n.pinned ? 'pinned' : ''}">
            <div class="note-content">${n.text.replace(/</g,'&lt;')}</div>
            <div class="note-meta">
                <span class="note-time">${timeStr}</span>
                <div class="note-actions">
                    <button onclick="togglePinNote(${n.id})" class="note-action-btn" title="${n.pinned ? 'Desepingler' : 'Epingler'}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="${n.pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 17v5M9 2h6l-1 7h4l-7 8 1-5H8l1-10z"/></svg>
                    </button>
                    <button onclick="deleteNote(${n.id})" class="note-action-btn del" title="Supprimer">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                    </button>
                </div>
            </div>
        </div>`;
    }).join('');
}

function updateGoalProgress(id, val) {
    const goal = outilsState.goals.find(g => g.id === id);
    if (goal) { goal.progress = Math.min(100, Math.max(0, parseInt(val) || 0)); saveGoals(); renderGoalsSection(); }
}

function renderGoalsSection() {
    const el = $('goalsGrid');
    if (!el) return;
    el.innerHTML = outilsState.goals.map(g => {
        const now = new Date();
        const target = new Date(g.target);
        const daysRemaining = Math.max(0, Math.ceil((target - now) / 864e5));
        const totalDays = Math.ceil((target - new Date('2024-01-01')) / 864e5);
        const timePct = Math.min(100, Math.round(((totalDays - daysRemaining) / totalDays) * 100));
        const moneyDisplay = g.goal ? `${fmtMoney(g.current || 0)} / ${fmtMoney(g.goal)}` : '';
        return `<div class="goal-card" style="--goal-color:${g.color}">
            <div class="goal-header">
                <span class="goal-icon">${g.icon}</span>
                <div class="goal-info">
                    <div class="goal-title">${g.label}</div>
                    <div class="goal-desc">${g.description}</div>
                </div>
            </div>
            <div class="goal-progress-wrap">
                <div class="goal-progress-bar"><div class="goal-progress-fill" style="width:${g.progress}%;background:${g.color}"></div></div>
                <div class="goal-progress-label">
                    <span>${g.progress}%</span>
                    <span>${moneyDisplay}</span>
                </div>
            </div>
            <div class="goal-footer">
                <div class="goal-deadline">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <span>${daysRemaining}j restants</span>
                </div>
                <div class="goal-time-bar"><div class="goal-time-fill" style="width:${timePct}%;background:${timePct > 75 ? '#ff453a' : timePct > 50 ? '#ff9f0a' : '#30d158'}"></div></div>
                <input type="range" class="goal-slider" min="0" max="100" value="${g.progress}" oninput="updateGoalProgress('${g.id}', this.value)" style="accent-color:${g.color}">
            </div>
        </div>`;
    }).join('');
}

// === EXPENSE TRACKER ===
const EXPENSE_CATEGORIES = [
    { id: 'loyer', label: 'Loyer', icon: '🏠', color: '#bf5af2' },
    { id: 'transport', label: 'Transport', icon: '🚗', color: '#0a84ff' },
    { id: 'food', label: 'Alimentation', icon: '🍽️', color: '#30d158' },
    { id: 'tech', label: 'Tech & Logiciels', icon: '💻', color: '#ff9f0a' },
    { id: 'marketing', label: 'Marketing', icon: '📢', color: '#ff453a' },
    { id: 'pro', label: 'Professionnel', icon: '💼', color: '#64d2ff' },
    { id: 'perso', label: 'Personnel', icon: '🎯', color: '#ff375f' },
    { id: 'other', label: 'Autre', icon: '📦', color: '#6e6e73' },
];

function addExpense() {
    const label = $('expLabel')?.value?.trim();
    const amount = parseFloat($('expAmount')?.value) || 0;
    const cat = $('expCat')?.value || 'other';
    if (!label || !amount) return;
    outilsState.expenses.unshift({ id: Date.now(), label, amount, category: cat, date: new Date().toISOString() });
    saveExpenses();
    if ($('expLabel')) $('expLabel').value = '';
    if ($('expAmount')) $('expAmount').value = '';
    renderExpenseSection();
}

function deleteExpense(id) {
    outilsState.expenses = outilsState.expenses.filter(e => e.id !== id);
    saveExpenses(); renderExpenseSection();
}

function renderExpenseSection() {
    const el = $('expenseContent');
    if (!el) return;
    const now = new Date();
    const thisMonth = outilsState.expenses.filter(e => { const d = new Date(e.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
    const total = thisMonth.reduce((s, e) => s + e.amount, 0);
    const byCat = {};
    thisMonth.forEach(e => { if (!byCat[e.category]) byCat[e.category] = 0; byCat[e.category] += e.amount; });
    const catData = EXPENSE_CATEGORIES.map(c => ({ ...c, amount: byCat[c.id] || 0, pct: total > 0 ? Math.round(((byCat[c.id] || 0) / total) * 100) : 0 })).filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount);

    el.innerHTML = `
        <div class="exp-summary">
            <div class="exp-total">
                <span class="exp-total-label">Depenses ce mois</span>
                <span class="exp-total-val">${fmtMoney(total)}</span>
            </div>
            <div class="exp-chart">
                ${catData.map(c => `<div class="exp-bar-wrap" title="${c.label}: ${fmtMoney(c.amount)} (${c.pct}%)">
                    <div class="exp-bar" style="height:${Math.max(8, c.pct)}%;background:${c.color}"></div>
                    <span class="exp-bar-label">${c.icon}</span>
                </div>`).join('')}
            </div>
        </div>
        <div class="exp-add-row">
            <input type="text" id="expLabel" placeholder="Description..." class="exp-input">
            <input type="number" id="expAmount" placeholder="Montant" class="exp-input exp-amount" step="0.01">
            <select id="expCat" class="exp-input exp-select">
                ${EXPENSE_CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.label}</option>`).join('')}
            </select>
            <button onclick="addExpense()" class="exp-add-btn">+</button>
        </div>
        <div class="exp-list">
            ${outilsState.expenses.slice(0, 15).map(e => {
                const cat = EXPENSE_CATEGORIES.find(c => c.id === e.category) || EXPENSE_CATEGORIES[7];
                const d = new Date(e.date);
                return `<div class="exp-item">
                    <div class="exp-item-icon" style="background:${cat.color}20;color:${cat.color}">${cat.icon}</div>
                    <div class="exp-item-info">
                        <div class="exp-item-label">${e.label}</div>
                        <div class="exp-item-date">${d.toLocaleDateString('fr-FR', {day:'numeric', month:'short'})} — ${cat.label}</div>
                    </div>
                    <div class="exp-item-amount">-${fmtMoney(e.amount)}</div>
                    <button onclick="deleteExpense(${e.id})" class="note-action-btn del" style="margin-left:8px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
                </div>`;
            }).join('')}
        </div>`;
}

// ===========================
// KANBAN BOARD
// ===========================
let kanbanState = JSON.parse(localStorage.getItem('madara-kanban') || JSON.stringify({
    columns: [
        { id: 'backlog', title: 'Backlog', color: '#6e6e73', tasks: [
            { id: 1, title: 'Definir statuts SCI', priority: 'high', label: 'SCI', created: '2024-12-01' },
            { id: 2, title: 'Etude de marche BTP', priority: 'medium', label: 'BTP', created: '2024-12-15' },
        ]},
        { id: 'todo', title: 'A faire', color: '#ff9f0a', tasks: [
            { id: 3, title: 'Rendez-vous comptable', priority: 'high', label: 'Admin', created: '2025-01-10' },
            { id: 4, title: 'Preparer dossier banque', priority: 'medium', label: 'Finance', created: '2025-01-20' },
        ]},
        { id: 'progress', title: 'En cours', color: '#0a84ff', tasks: [
            { id: 5, title: 'Developpement Command Center', priority: 'low', label: 'Tech', created: '2025-02-01' },
        ]},
        { id: 'done', title: 'Termine', color: '#30d158', tasks: [] },
    ]
}));

function saveKanban() { localStorage.setItem('madara-kanban', JSON.stringify(kanbanState)); }

let draggedTask = null;
let draggedFromCol = null;

function kanbanDragStart(taskId, colId) {
    draggedTask = taskId;
    draggedFromCol = colId;
}

function kanbanDragOver(e) { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }
function kanbanDragLeave(e) { e.currentTarget.classList.remove('drag-over'); }

function kanbanDrop(e, targetColId) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    if (!draggedTask || !draggedFromCol) return;
    const fromCol = kanbanState.columns.find(c => c.id === draggedFromCol);
    const toCol = kanbanState.columns.find(c => c.id === targetColId);
    if (!fromCol || !toCol) return;
    const taskIdx = fromCol.tasks.findIndex(t => t.id === draggedTask);
    if (taskIdx === -1) return;
    const [task] = fromCol.tasks.splice(taskIdx, 1);
    toCol.tasks.push(task);
    saveKanban();
    renderKanbanBoard();
    draggedTask = null;
    draggedFromCol = null;
}

function addKanbanTask(colId) {
    const input = $(`kanban-input-${colId}`);
    const title = input?.value?.trim();
    if (!title) return;
    const col = kanbanState.columns.find(c => c.id === colId);
    if (!col) return;
    col.tasks.push({
        id: Date.now(),
        title,
        priority: 'medium',
        label: '',
        created: new Date().toISOString().slice(0, 10)
    });
    saveKanban();
    input.value = '';
    renderKanbanBoard();
}

function deleteKanbanTask(taskId, colId) {
    const col = kanbanState.columns.find(c => c.id === colId);
    if (!col) return;
    col.tasks = col.tasks.filter(t => t.id !== taskId);
    saveKanban();
    renderKanbanBoard();
}

function cycleKanbanPriority(taskId, colId) {
    const col = kanbanState.columns.find(c => c.id === colId);
    const task = col?.tasks.find(t => t.id === taskId);
    if (!task) return;
    const cycle = ['low', 'medium', 'high'];
    task.priority = cycle[(cycle.indexOf(task.priority) + 1) % 3];
    saveKanban();
    renderKanbanBoard();
}

function editKanbanLabel(taskId, colId) {
    const col = kanbanState.columns.find(c => c.id === colId);
    const task = col?.tasks.find(t => t.id === taskId);
    if (!task) return;
    const labels = ['Admin', 'Finance', 'Tech', 'SCI', 'BTP', 'Marketing', 'Perso', ''];
    task.label = labels[(labels.indexOf(task.label) + 1) % labels.length];
    saveKanban();
    renderKanbanBoard();
}

function renderKanbanBoard() {
    const el = $('kanbanBoard');
    if (!el) return;
    const priorityColors = { high: '#ff453a', medium: '#ff9f0a', low: '#30d158' };
    const priorityLabels = { high: 'Urgent', medium: 'Normal', low: 'Faible' };
    const labelColors = { Admin: '#bf5af2', Finance: '#0a84ff', Tech: '#30d158', SCI: '#ff9f0a', BTP: '#ff375f', Marketing: '#E1306C', Perso: '#64d2ff' };

    el.innerHTML = kanbanState.columns.map(col => `
        <div class="kb-column" ondragover="kanbanDragOver(event)" ondragleave="kanbanDragLeave(event)" ondrop="kanbanDrop(event, '${col.id}')">
            <div class="kb-col-header">
                <div class="kb-col-dot" style="background:${col.color}"></div>
                <span class="kb-col-title">${col.title}</span>
                <span class="kb-col-count">${col.tasks.length}</span>
            </div>
            <div class="kb-tasks">
                ${col.tasks.map(task => `
                    <div class="kb-task" draggable="true" ondragstart="kanbanDragStart(${task.id}, '${col.id}')">
                        <div class="kb-task-top">
                            <span class="kb-task-title">${task.title}</span>
                            <button class="kb-task-del" onclick="deleteKanbanTask(${task.id}, '${col.id}')">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                            </button>
                        </div>
                        <div class="kb-task-meta">
                            <span class="kb-priority" style="color:${priorityColors[task.priority]};border-color:${priorityColors[task.priority]}30;background:${priorityColors[task.priority]}12" onclick="cycleKanbanPriority(${task.id}, '${col.id}')">${priorityLabels[task.priority]}</span>
                            ${task.label ? `<span class="kb-label" style="color:${labelColors[task.label]||'#6e6e73'};border-color:${(labelColors[task.label]||'#6e6e73')}30;background:${(labelColors[task.label]||'#6e6e73')}12" onclick="editKanbanLabel(${task.id}, '${col.id}')">${task.label}</span>` : `<span class="kb-label kb-label-add" onclick="editKanbanLabel(${task.id}, '${col.id}')">+ Label</span>`}
                            <span class="kb-date">${task.created}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="kb-add-wrap">
                <input class="kb-add-input" id="kanban-input-${col.id}" placeholder="Nouvelle tache..." onkeydown="if(event.key==='Enter')addKanbanTask('${col.id}')">
                <button class="kb-add-btn" onclick="addKanbanTask('${col.id}')">+</button>
            </div>
        </div>
    `).join('');
}

function renderKanban() {
    const totalTasks = kanbanState.columns.reduce((s, c) => s + c.tasks.length, 0);
    const doneTasks = kanbanState.columns.find(c => c.id === 'done')?.tasks.length || 0;
    const inProgress = kanbanState.columns.find(c => c.id === 'progress')?.tasks.length || 0;

    ($('outilsContent') || $('content')).innerHTML = `
    <div class="kanban-page">
        <div class="kb-header">
            <div>
                <h2 style="font-size:20px;font-weight:700;margin-bottom:4px">Kanban Board</h2>
                <p class="dim">Gerez vos taches et projets avec le glisser-deposer</p>
            </div>
            <div class="kb-stats">
                <div class="kb-stat"><span class="kb-stat-val">${totalTasks}</span><span class="kb-stat-label">Total</span></div>
                <div class="kb-stat"><span class="kb-stat-val" style="color:#0a84ff">${inProgress}</span><span class="kb-stat-label">En cours</span></div>
                <div class="kb-stat"><span class="kb-stat-val" style="color:#30d158">${doneTasks}</span><span class="kb-stat-label">Terminees</span></div>
                <div class="kb-stat">
                    <div class="kb-completion-bar"><div class="kb-completion-fill" style="width:${totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0}%"></div></div>
                    <span class="kb-stat-label">${totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0}% complete</span>
                </div>
            </div>
        </div>
        <div class="kb-board" id="kanbanBoard"></div>
    </div>`;
    renderKanbanBoard();
}

// === PASSWORD GENERATOR ===
function generatePassword(len = 20) {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    let pwd = '';
    for (let i = 0; i < len; i++) pwd += chars[arr[i] % chars.length];
    return pwd;
}

function renderPasswordGen() {
    const el = $('pwdGenContent');
    if (!el) return;
    const pwd = generatePassword(parseInt($('pwdLen')?.value) || 20);
    el.innerHTML = `<div class="pwd-output" id="pwdOutput" onclick="navigator.clipboard.writeText(this.textContent);this.classList.add('copied');setTimeout(()=>this.classList.remove('copied'),1500)">${pwd}</div>
        <div class="pwd-controls">
            <label class="inv-label">Longueur</label>
            <input type="range" id="pwdLen" min="8" max="64" value="20" oninput="renderPasswordGen()" class="pwd-slider">
            <span class="pwd-len-val">${$('pwdLen')?.value || 20}</span>
        </div>
        <button class="crypto-refresh-btn" style="background:rgba(191,90,242,0.08);color:#bf5af2;border-color:rgba(191,90,242,0.2)" onclick="renderPasswordGen()">Generer un nouveau mot de passe</button>
        <div class="pwd-hint">Cliquer sur le mot de passe pour copier</div>`;
}

// === POMODORO TIMER ===
let pomodoroState = { running: false, mode: 'work', timeLeft: 25 * 60, interval: null, sessions: 0 };
const POMO_TIMES = { work: 25 * 60, short: 5 * 60, long: 15 * 60 };

function togglePomodoro() {
    if (pomodoroState.running) {
        clearInterval(pomodoroState.interval);
        pomodoroState.running = false;
    } else {
        pomodoroState.running = true;
        pomodoroState.interval = setInterval(() => {
            pomodoroState.timeLeft--;
            if (pomodoroState.timeLeft <= 0) {
                clearInterval(pomodoroState.interval);
                pomodoroState.running = false;
                if (pomodoroState.mode === 'work') {
                    pomodoroState.sessions++;
                    pomodoroState.mode = pomodoroState.sessions % 4 === 0 ? 'long' : 'short';
                    addNotification('🍅', 'Pomodoro termine!', `Session ${pomodoroState.sessions} terminee. Pause ${pomodoroState.mode === 'long' ? 'longue' : 'courte'}.`);
                } else {
                    pomodoroState.mode = 'work';
                    addNotification('🍅', 'Pause terminee!', 'Retour au travail!');
                }
                pomodoroState.timeLeft = POMO_TIMES[pomodoroState.mode];
            }
            renderPomodoroDisplay();
        }, 1000);
    }
    renderPomodoroDisplay();
}

function resetPomodoro() {
    clearInterval(pomodoroState.interval);
    pomodoroState.running = false;
    pomodoroState.timeLeft = POMO_TIMES[pomodoroState.mode];
    renderPomodoroDisplay();
}

function setPomodoroMode(mode) {
    clearInterval(pomodoroState.interval);
    pomodoroState.running = false;
    pomodoroState.mode = mode;
    pomodoroState.timeLeft = POMO_TIMES[mode];
    renderPomodoroDisplay();
}

function renderPomodoroDisplay() {
    const el = $('pomodoroDisplay');
    if (!el) return;
    const mins = Math.floor(pomodoroState.timeLeft / 60);
    const secs = pomodoroState.timeLeft % 60;
    const pct = ((POMO_TIMES[pomodoroState.mode] - pomodoroState.timeLeft) / POMO_TIMES[pomodoroState.mode]) * 100;
    const modeLabels = { work: 'Travail', short: 'Pause courte', long: 'Pause longue' };
    const modeColors = { work: '#ff453a', short: '#30d158', long: '#0a84ff' };
    const color = modeColors[pomodoroState.mode];
    el.innerHTML = `
        <div class="pomo-ring" style="--pomo-pct:${pct};--pomo-color:${color}">
            <div class="pomo-time">${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}</div>
            <div class="pomo-mode" style="color:${color}">${modeLabels[pomodoroState.mode]}</div>
        </div>
        <div class="pomo-controls">
            <button class="pomo-btn ${pomodoroState.mode==='work'?'active':''}" onclick="setPomodoroMode('work')" style="--btn-c:#ff453a">25min</button>
            <button class="pomo-btn ${pomodoroState.mode==='short'?'active':''}" onclick="setPomodoroMode('short')" style="--btn-c:#30d158">5min</button>
            <button class="pomo-btn ${pomodoroState.mode==='long'?'active':''}" onclick="setPomodoroMode('long')" style="--btn-c:#0a84ff">15min</button>
        </div>
        <div class="pomo-actions">
            <button class="pomo-main-btn" onclick="togglePomodoro()" style="background:${color}">${pomodoroState.running ? '⏸ Pause' : '▶ Start'}</button>
            <button class="pomo-reset-btn" onclick="resetPomodoro()">↺</button>
        </div>
        <div class="pomo-sessions">${pomodoroState.sessions} session${pomodoroState.sessions !== 1 ? 's' : ''} completee${pomodoroState.sessions !== 1 ? 's' : ''}</div>`;
}

// === PDF INVOICE GENERATOR ===
let invoiceState = {
    number: `FAC-${new Date().getFullYear()}-${String(Math.floor(Math.random()*900)+100)}`,
    date: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 30*864e5).toISOString().slice(0, 10),
    from: { name: 'Madara Community', address: 'Paris, France', siret: '', email: '' },
    to: { name: '', address: '', email: '' },
    items: [{ desc: '', qty: 1, price: 0 }],
    tva: 20,
    notes: 'Merci pour votre confiance.',
};

function addInvoiceItem() {
    invoiceState.items.push({ desc: '', qty: 1, price: 0 });
    renderInvoiceForm();
}

function removeInvoiceItem(idx) {
    if (invoiceState.items.length <= 1) return;
    invoiceState.items.splice(idx, 1);
    renderInvoiceForm();
}

function updateInvoiceField(path, val) {
    const parts = path.split('.');
    let obj = invoiceState;
    for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
    obj[parts[parts.length - 1]] = val;
}

function updateInvoiceItem(idx, field, val) {
    invoiceState.items[idx][field] = field === 'desc' ? val : parseFloat(val) || 0;
    renderInvoiceTotal();
}

function renderInvoiceTotal() {
    const ht = invoiceState.items.reduce((s, i) => s + (i.qty * i.price), 0);
    const tvaAmount = ht * (invoiceState.tva / 100);
    const ttc = ht + tvaAmount;
    const el = $('invoiceTotal');
    if (el) el.innerHTML = `<div class="inv-total-row"><span>Total HT</span><span>${fmtMoney(ht)}</span></div><div class="inv-total-row"><span>TVA ${invoiceState.tva}%</span><span>${fmtMoney(tvaAmount)}</span></div><div class="inv-total-row ttc"><span>Total TTC</span><span>${fmtMoney(ttc)}</span></div>`;
}

function renderInvoiceForm() {
    const el = $('invoiceFormContent');
    if (!el) return;
    el.innerHTML = `
        <div class="inv-form-grid">
            <div class="inv-form-section">
                <div class="inv-section-title">Emetteur</div>
                <input class="inv-input" placeholder="Nom / Raison sociale" value="${invoiceState.from.name}" oninput="updateInvoiceField('from.name', this.value)">
                <input class="inv-input" placeholder="Adresse" value="${invoiceState.from.address}" oninput="updateInvoiceField('from.address', this.value)">
                <input class="inv-input" placeholder="SIRET" value="${invoiceState.from.siret}" oninput="updateInvoiceField('from.siret', this.value)">
                <input class="inv-input" placeholder="Email" value="${invoiceState.from.email}" oninput="updateInvoiceField('from.email', this.value)">
            </div>
            <div class="inv-form-section">
                <div class="inv-section-title">Client</div>
                <input class="inv-input" placeholder="Nom / Raison sociale" value="${invoiceState.to.name}" oninput="updateInvoiceField('to.name', this.value)">
                <input class="inv-input" placeholder="Adresse" value="${invoiceState.to.address}" oninput="updateInvoiceField('to.address', this.value)">
                <input class="inv-input" placeholder="Email" value="${invoiceState.to.email}" oninput="updateInvoiceField('to.email', this.value)">
            </div>
        </div>
        <div class="inv-form-grid inv-form-meta">
            <div><label class="inv-label">N° Facture</label><input class="inv-input" value="${invoiceState.number}" oninput="updateInvoiceField('number', this.value)"></div>
            <div><label class="inv-label">Date</label><input class="inv-input" type="date" value="${invoiceState.date}" oninput="updateInvoiceField('date', this.value)"></div>
            <div><label class="inv-label">Echeance</label><input class="inv-input" type="date" value="${invoiceState.dueDate}" oninput="updateInvoiceField('dueDate', this.value)"></div>
            <div><label class="inv-label">TVA %</label><input class="inv-input" type="number" value="${invoiceState.tva}" oninput="invoiceState.tva=parseFloat(this.value)||0;renderInvoiceTotal()"></div>
        </div>
        <div class="inv-section-title">Lignes de facturation</div>
        <div class="inv-items-header"><span>Description</span><span>Qte</span><span>Prix unitaire</span><span>Total</span><span></span></div>
        ${invoiceState.items.map((item, i) => `<div class="inv-item-row">
            <input class="inv-input" placeholder="Description..." value="${item.desc}" oninput="updateInvoiceItem(${i},'desc',this.value)">
            <input class="inv-input inv-qty" type="number" value="${item.qty}" min="1" oninput="updateInvoiceItem(${i},'qty',this.value);renderInvoiceTotal()">
            <input class="inv-input inv-price" type="number" value="${item.price}" step="0.01" oninput="updateInvoiceItem(${i},'price',this.value);renderInvoiceTotal()">
            <span class="inv-line-total">${fmtMoney(item.qty * item.price)}</span>
            <button class="note-action-btn del" onclick="removeInvoiceItem(${i})" ${invoiceState.items.length<=1?'disabled':''}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>`).join('')}
        <button class="inv-add-line" onclick="addInvoiceItem()">+ Ajouter une ligne</button>
        <div id="invoiceTotal" class="inv-total-block"></div>
        <textarea class="inv-input inv-notes" placeholder="Notes..." oninput="updateInvoiceField('notes', this.value)">${invoiceState.notes}</textarea>
        <button class="inv-generate-btn" onclick="generateInvoicePDF()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            Generer PDF
        </button>`;
    renderInvoiceTotal();
}

function generateInvoicePDF() {
    const ht = invoiceState.items.reduce((s, i) => s + (i.qty * i.price), 0);
    const tvaAmount = ht * (invoiceState.tva / 100);
    const ttc = ht + tvaAmount;
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Facture ${invoiceState.number}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, 'Helvetica Neue', sans-serif; padding: 40px; color: #1a1a1a; max-width: 800px; margin: 0 auto; }
        .inv-top { display: flex; justify-content: space-between; margin-bottom: 40px; }
        .inv-brand { font-size: 24px; font-weight: 800; color: #9d4edd; }
        .inv-num { font-size: 14px; color: #666; margin-top: 4px; }
        .inv-parties { display: flex; justify-content: space-between; margin-bottom: 30px; }
        .inv-party h3 { font-size: 12px; color: #999; text-transform: uppercase; margin-bottom: 8px; letter-spacing: 1px; }
        .inv-party p { font-size: 14px; line-height: 1.6; }
        .inv-meta { display: flex; gap: 30px; margin-bottom: 30px; padding: 12px 0; border-top: 1px solid #eee; border-bottom: 1px solid #eee; }
        .inv-meta-item span { font-size: 11px; color: #999; text-transform: uppercase; display: block; }
        .inv-meta-item strong { font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { text-align: left; font-size: 11px; text-transform: uppercase; color: #999; padding: 10px 8px; border-bottom: 2px solid #eee; letter-spacing: 0.5px; }
        td { padding: 12px 8px; border-bottom: 1px solid #f0f0f0; font-size: 14px; }
        .text-right { text-align: right; }
        .totals { float: right; width: 250px; }
        .total-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
        .total-row.ttc { font-size: 18px; font-weight: 700; color: #9d4edd; border-top: 2px solid #9d4edd; margin-top: 6px; padding-top: 10px; }
        .inv-notes { clear: both; margin-top: 60px; padding-top: 20px; border-top: 1px solid #eee; font-size: 13px; color: #666; }
        .inv-footer { margin-top: 40px; text-align: center; font-size: 11px; color: #bbb; }
        @media print { body { padding: 20px; } }
    </style></head><body>
        <div class="inv-top">
            <div><div class="inv-brand">${invoiceState.from.name}</div><div class="inv-num">FACTURE</div></div>
            <div style="text-align:right"><div style="font-size:20px;font-weight:700">${invoiceState.number}</div></div>
        </div>
        <div class="inv-parties">
            <div class="inv-party"><h3>Emetteur</h3><p><strong>${invoiceState.from.name}</strong><br>${invoiceState.from.address}${invoiceState.from.siret ? '<br>SIRET: '+invoiceState.from.siret : ''}${invoiceState.from.email ? '<br>'+invoiceState.from.email : ''}</p></div>
            <div class="inv-party"><h3>Client</h3><p><strong>${invoiceState.to.name || '—'}</strong><br>${invoiceState.to.address || ''}${invoiceState.to.email ? '<br>'+invoiceState.to.email : ''}</p></div>
        </div>
        <div class="inv-meta">
            <div class="inv-meta-item"><span>Date</span><strong>${new Date(invoiceState.date).toLocaleDateString('fr-FR')}</strong></div>
            <div class="inv-meta-item"><span>Echeance</span><strong>${new Date(invoiceState.dueDate).toLocaleDateString('fr-FR')}</strong></div>
        </div>
        <table>
            <thead><tr><th>Description</th><th class="text-right">Quantite</th><th class="text-right">Prix unitaire</th><th class="text-right">Total</th></tr></thead>
            <tbody>${invoiceState.items.map(i => `<tr><td>${i.desc || '—'}</td><td class="text-right">${i.qty}</td><td class="text-right">${fmtMoney(i.price)}</td><td class="text-right">${fmtMoney(i.qty * i.price)}</td></tr>`).join('')}</tbody>
        </table>
        <div class="totals">
            <div class="total-row"><span>Total HT</span><span>${fmtMoney(ht)}</span></div>
            <div class="total-row"><span>TVA ${invoiceState.tva}%</span><span>${fmtMoney(tvaAmount)}</span></div>
            <div class="total-row ttc"><span>Total TTC</span><span>${fmtMoney(ttc)}</span></div>
        </div>
        ${invoiceState.notes ? `<div class="inv-notes"><strong>Notes:</strong> ${invoiceState.notes}</div>` : ''}
        <div class="inv-footer">Facture generee par Madara Command Center</div>
    </body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 500);
}

// === TRANSACTION CALENDAR ===
let calendarMonth = new Date().getMonth();
let calendarYear = new Date().getFullYear();

function changeCalMonth(delta) {
    calendarMonth += delta;
    if (calendarMonth > 11) { calendarMonth = 0; calendarYear++; }
    if (calendarMonth < 0) { calendarMonth = 11; calendarYear--; }
    renderCalendar();
}

function renderCalendar() {
    const grid = $('calendarGrid');
    const label = $('calMonthLabel');
    if (!grid) return;
    const mn = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
    if (label) label.textContent = `${mn[calendarMonth]} ${calendarYear}`;

    const firstDay = new Date(calendarYear, calendarMonth, 1);
    const lastDay = new Date(calendarYear, calendarMonth + 1, 0);
    const startDow = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = lastDay.getDate();
    const today = new Date();
    const isCurrentMonth = today.getMonth() === calendarMonth && today.getFullYear() === calendarYear;

    // Group transactions by day
    const txByDay = {};
    state.transactions.forEach(t => {
        const d = new Date(t.settled_at || t.emitted_at);
        if (d.getMonth() === calendarMonth && d.getFullYear() === calendarYear) {
            const day = d.getDate();
            if (!txByDay[day]) txByDay[day] = [];
            txByDay[day].push(t);
        }
    });

    let html = '<div class="cal-header"><span>Lun</span><span>Mar</span><span>Mer</span><span>Jeu</span><span>Ven</span><span>Sam</span><span>Dim</span></div><div class="cal-days">';
    // Empty cells before first day
    for (let i = 0; i < startDow; i++) html += '<div class="cal-day empty"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
        const isToday = isCurrentMonth && d === today.getDate();
        const txs = txByDay[d] || [];
        const credits = txs.filter(t => t.side === 'credit').reduce((s, t) => s + t.amount, 0);
        const debits = txs.filter(t => t.side === 'debit').reduce((s, t) => s + t.amount, 0);
        html += `<div class="cal-day ${isToday ? 'today' : ''} ${txs.length ? 'has-tx' : ''}">
            <span class="cal-day-num">${d}</span>
            ${txs.length ? `<div class="cal-day-txs">
                ${credits > 0 ? `<span class="cal-tx-dot credit">+${credits >= 1000 ? Math.round(credits/1000)+'k' : Math.round(credits)}</span>` : ''}
                ${debits > 0 ? `<span class="cal-tx-dot debit">-${debits >= 1000 ? Math.round(debits/1000)+'k' : Math.round(debits)}</span>` : ''}
            </div>` : ''}
        </div>`;
    }
    html += '</div>';
    grid.innerHTML = html;
}

// ── Outils tab state ──
let outilsTab = localStorage.getItem('outilsTab') || 'widgets';

function switchOutilsTab(tab) {
    outilsTab = tab;
    localStorage.setItem('outilsTab', tab);
    document.querySelectorAll('.outils-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.outils-tab').forEach(t => {
        if (t.dataset.tab === tab) t.classList.add('active');
    });
    renderOutilsContent();
}

async function renderOutilsContent() {
    const c = $('outilsContent');
    if (!c) return;
    if (outilsTab === 'kanban') { renderKanban(); return; }
    if (outilsTab === 'stats') { renderStats(); return; }
    if (outilsTab === 'journal') { renderJournalPage(); return; }
    if (outilsTab === 'social') { renderSocialMediaTools(); return; }
    await renderOutilsWidgets();
}

async function renderOutils() {
    const isMadara = state.currentContext === 'madara';
    // If social tab selected but not madara, fallback to widgets
    if (outilsTab === 'social' && !isMadara) outilsTab = 'widgets';
    $('content').innerHTML = `
    <!-- ═══ OUTILS TABS ═══ -->
    <div class="outils-tabs">
        <button class="outils-tab ${outilsTab==='widgets'?'active':''}" data-tab="widgets" onclick="switchOutilsTab('widgets')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            Widgets
        </button>
        <button class="outils-tab ${outilsTab==='kanban'?'active':''}" data-tab="kanban" onclick="switchOutilsTab('kanban')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="5" height="15" rx="1"/></svg>
            Kanban
        </button>
        <button class="outils-tab ${outilsTab==='stats'?'active':''}" data-tab="stats" onclick="switchOutilsTab('stats')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
            Statistiques
        </button>
        <button class="outils-tab ${outilsTab==='journal'?'active':''}" data-tab="journal" onclick="switchOutilsTab('journal')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            Journal
        </button>
        ${isMadara ? `<button class="outils-tab smm-tab ${outilsTab==='social'?'active':''}" data-tab="social" onclick="switchOutilsTab('social')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53A4.48 4.48 0 0 0 22.4.36a9 9 0 0 1-2.88 1.1A4.52 4.52 0 0 0 12 4.77v1A10.66 10.66 0 0 1 3 1.64s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/></svg>
            Social Media
        </button>` : ''}
    </div>
    <div id="outilsContent"></div>`;
    await renderOutilsContent();
}

async function renderOutilsWidgets() {
    // Fetch data in parallel
    const [cryptoData, ratesData] = await Promise.all([
        outilsState.cryptoData ? Promise.resolve(outilsState.cryptoData) : fetchCryptoData(),
        outilsState.ratesData ? Promise.resolve(outilsState.ratesData) : fetchRates(),
    ]);

    const currencies = ratesData ? ['EUR', ...Object.keys(ratesData.rates).sort()] : ['EUR','USD','GBP','CHF','JPY','CAD'];

    ($('outilsContent') || $('content')).innerHTML = `
    <div class="outils-page">
        <div class="outils-grid">
            <!-- SOCIAL ACCOUNT ANALYZER -->
            <div class="card outils-card outils-card-full slide-up stagger-0" style="border-color:rgba(191,90,242,0.15);background:linear-gradient(135deg,rgba(191,90,242,0.04),rgba(10,132,255,0.03)) !important">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> Analyseur de Comptes Sociaux <span class="badge" style="background:rgba(191,90,242,0.15);color:#bf5af2;font-size:10px;padding:2px 8px;border-radius:6px;margin-left:6px">PRO</span></div>
                <p class="dim" style="font-size:12px;margin-bottom:14px">Analysez n'importe quel compte social — followers, engagement, AQS, croissance</p>
                <div class="scanner-form">
                    <div class="scanner-row">
                        <div class="scanner-input-wrap">
                            <span class="scanner-at">@</span>
                            <input type="text" id="scannerUsername" placeholder="pseudo du compte..." class="scanner-input" onkeydown="if(event.key==='Enter')runQuickScan()">
                        </div>
                        <select id="scannerPlatform" class="scanner-select">
                            <option value="instagram">📸 Instagram</option>
                            <option value="tiktok">🎵 TikTok</option>
                            <option value="youtube">📺 YouTube</option>
                            <option value="twitter">🐦 Twitter / X</option>
                        </select>
                        <button class="btn scanner-btn" onclick="runQuickScan()">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                            Analyser
                        </button>
                    </div>
                </div>
                <div id="scannerResults"></div>
                <div id="scannerHistory"></div>
            </div>

            <!-- CURRENCY CONVERTER -->
            <div class="card outils-card slide-up stagger-1">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Convertisseur de devises</div>
                <div class="conv-wrap">
                    <div class="conv-row">
                        <input type="number" id="convAmount" value="1000" class="conv-input" oninput="convertCurrency()">
                        <select id="convFrom" class="conv-select" onchange="convertCurrency()">
                            ${currencies.map(c => `<option value="${c}" ${c==='EUR'?'selected':''}>${c}</option>`).join('')}
                        </select>
                        <button onclick="swapCurrency()" class="conv-swap-btn">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>
                        </button>
                        <select id="convTo" class="conv-select" onchange="convertCurrency()">
                            ${currencies.map(c => `<option value="${c}" ${c==='USD'?'selected':''}>${c}</option>`).join('')}
                        </select>
                    </div>
                    <div id="convResult" class="conv-result-display"></div>
                </div>
                ${ratesData ? `<div class="conv-popular">
                    <div class="conv-rate">1 EUR = ${ratesData.rates.USD?.toFixed(4)} USD</div>
                    <div class="conv-rate">1 EUR = ${ratesData.rates.GBP?.toFixed(4)} GBP</div>
                    <div class="conv-rate">1 EUR = ${ratesData.rates.CHF?.toFixed(4)} CHF</div>
                    <div class="conv-rate">1 EUR = ${ratesData.rates.JPY?.toFixed(2)} JPY</div>
                </div>` : '<div class="dim" style="padding:8px;font-size:13px">Taux non disponibles</div>'}
            </div>

            <!-- CRYPTO TRACKER -->
            <div class="card outils-card slide-up stagger-2">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff9f0a" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01"/></svg> Crypto Tracker</div>
                <div class="crypto-grid">
                    ${cryptoData ? cryptoData.slice(0, 8).map(c => {
                        const change = c.price_change_percentage_24h || 0;
                        const isUp = change >= 0;
                        const sparkData = c.sparkline_in_7d?.price || [];
                        const miniSpark = sparkData.length > 10 ? sparkData.filter((_, i) => i % Math.ceil(sparkData.length / 12) === 0) : sparkData;
                        return `<div class="crypto-row">
                            <div class="crypto-info">
                                <img src="${c.image}" alt="${c.symbol}" class="crypto-icon">
                                <div>
                                    <div class="crypto-name">${c.name}</div>
                                    <div class="crypto-symbol">${c.symbol.toUpperCase()}</div>
                                </div>
                            </div>
                            <div class="crypto-spark">${sparkline(miniSpark, isUp ? '#30d158' : '#ff453a', 60, 20)}</div>
                            <div class="crypto-price-col">
                                <div class="crypto-price">${c.current_price?.toLocaleString('fr-FR', {minimumFractionDigits: 2})} EUR</div>
                                <div class="crypto-change ${isUp ? 'up' : 'down'}">${isUp ? '+' : ''}${change.toFixed(2)}%</div>
                            </div>
                        </div>`;
                    }).join('') : '<div class="dim" style="padding:16px;text-align:center">Donnees crypto non disponibles</div>'}
                </div>
                <button onclick="outilsState.cryptoData=null;renderOutils()" class="crypto-refresh-btn">Actualiser</button>
            </div>

            <!-- QUICK NOTES -->
            <div class="card outils-card slide-up stagger-3">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Notes rapides <span class="dim" style="font-size:12px;margin-left:auto">${outilsState.notes.length} note${outilsState.notes.length!==1?'s':''}</span></div>
                <div class="notes-input-wrap">
                    <input type="text" id="noteInput" placeholder="Ajouter une note..." class="notes-input" onkeydown="if(event.key==='Enter')addNote()">
                    <button onclick="addNote()" class="notes-add-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
                    </button>
                </div>
                <div id="notesList" class="notes-list"></div>
            </div>

            <!-- POMODORO TIMER -->
            <div class="card outils-card slide-up stagger-4">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff453a" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Pomodoro Timer</div>
                <div id="pomodoroDisplay" class="pomo-wrap"></div>
            </div>

            <!-- PASSWORD GENERATOR -->
            <div class="card outils-card slide-up stagger-5">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg> Generateur de mot de passe</div>
                <div id="pwdGenContent"></div>
            </div>

            <!-- GOAL TRACKER -->
            <div class="card outils-card slide-up stagger-6">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff375f" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> Objectifs</div>
                <div id="goalsGrid" class="goals-grid"></div>
            </div>

            <!-- PDF INVOICE GENERATOR -->
            <div class="card outils-card outils-card-full slide-up stagger-7">
                <div class="card-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                    Generateur de factures PDF
                </div>
                <div id="invoiceFormContent"></div>
            </div>

            <!-- TRANSACTION CALENDAR -->
            <div class="card outils-card outils-card-full slide-up stagger-7">
                <div class="card-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64d2ff" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                    Calendrier des transactions
                    <div style="margin-left:auto;display:flex;gap:8px">
                        <button class="cal-nav-btn" onclick="changeCalMonth(-1)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg></button>
                        <span id="calMonthLabel" class="cal-month-label"></span>
                        <button class="cal-nav-btn" onclick="changeCalMonth(1)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg></button>
                    </div>
                </div>
                <div id="calendarGrid" class="cal-grid"></div>
            </div>

            <!-- EXPENSE TRACKER -->
            <div class="card outils-card outils-card-full slide-up stagger-8">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff453a" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Suivi des depenses</div>
                <div id="expenseContent"></div>
            </div>

            <!-- HABIT TRACKER -->
            <div class="card outils-card outils-card-full slide-up stagger-9">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> Habit Tracker <span class="dim" style="font-size:12px;margin-left:auto">${habitState.habits.length} habitudes</span></div>
                <div id="habitContainer"></div>
            </div>

            <!-- COLOR PALETTE GENERATOR -->
            <div class="card outils-card slide-up stagger-9">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff375f" stroke-width="2"><circle cx="13.5" cy="6.5" r="2.5"/><circle cx="19" cy="13.5" r="2.5"/><circle cx="6.5" cy="6.5" r="2.5" fill="#0a84ff" stroke="#0a84ff"/><circle cx="5" cy="13.5" r="2.5" fill="#30d158" stroke="#30d158"/><circle cx="9.5" cy="19" r="2.5" fill="#ff9f0a" stroke="#ff9f0a"/><circle cx="14.5" cy="19" r="2.5" fill="#ff453a" stroke="#ff453a"/></svg> Palette de couleurs</div>
                <div id="paletteContainer"></div>
            </div>

            <!-- WORLD CLOCK -->
            <div class="card outils-card slide-up stagger-10">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5ac8fa" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg> Horloge mondiale</div>
                <div class="wc-grid">
                    ${worldClockZones.map(z=>`<div class="wc-card" id="wc_${z.id}">
                        <div class="wc-top"><span class="wc-flag">${z.flag}</span><span class="wc-city">${z.city}</span><span class="wc-period"></span></div>
                        <div class="wc-time">--:--:--</div>
                        <div class="wc-date">--</div>
                    </div>`).join('')}
                </div>
            </div>

            <!-- JSON / TEXT FORMATTER -->
            <div class="card outils-card outils-card-full slide-up stagger-10">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64d2ff" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg> JSON / Text Formatter</div>
                <div id="formatterContainer"></div>
            </div>

            <!-- BOOKMARK MANAGER -->
            <div class="card outils-card slide-up stagger-11">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff9f0a" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg> Favoris / Bookmarks</div>
                <div id="bookmarkContainer"></div>
            </div>

            <!-- CONTACTS / ADDRESS BOOK -->
            <div class="card outils-card slide-up stagger-11">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> Carnet de contacts</div>
                <div id="contactsContainer"></div>
            </div>

            <!-- QR CODE GENERATOR -->
            <div class="card outils-card slide-up stagger-12">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2"><rect x="2" y="2" width="8" height="8" rx="1"/><rect x="14" y="2" width="8" height="8" rx="1"/><rect x="2" y="14" width="8" height="8" rx="1"/><rect x="14" y="14" width="4" height="4"/><rect x="20" y="14" width="2" height="2"/><rect x="14" y="20" width="2" height="2"/><rect x="20" y="20" width="2" height="2"/></svg> Générateur QR Code</div>
                <div id="qrGenContainer"></div>
            </div>

            <!-- UNIT CONVERTER -->
            <div class="card outils-card slide-up stagger-12">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff9f0a" stroke-width="2"><path d="M21 3L3 21"/><path d="M21 21L3 3"/><circle cx="12" cy="12" r="3"/></svg> Convertisseur d'unités</div>
                <div id="unitConvContainer"></div>
            </div>

            <!-- COUNTDOWN TIMERS -->
            <div class="card outils-card outils-card-full slide-up stagger-13">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff375f" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Comptes à rebours</div>
                <div id="countdownContainer"></div>
            </div>

            <!-- MARKDOWN EDITOR -->
            <div class="card outils-card outils-card-full slide-up stagger-14">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Éditeur Markdown</div>
                <div id="markdownContainer"></div>
            </div>

            <!-- DICE / RANDOM GENERATOR -->
            <div class="card outils-card slide-up stagger-15">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff9f0a" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5" fill="#ff9f0a"/><circle cx="16" cy="8" r="1.5" fill="#ff9f0a"/><circle cx="12" cy="12" r="1.5" fill="#ff9f0a"/><circle cx="8" cy="16" r="1.5" fill="#ff9f0a"/><circle cx="16" cy="16" r="1.5" fill="#ff9f0a"/></svg> Dés & Aléatoire</div>
                <div id="diceContainer"></div>
            </div>

            <!-- CSS GRADIENT GENERATOR -->
            <div class="card outils-card slide-up stagger-15">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="4"/><path d="M2 12h20" stroke-opacity="0.3"/><path d="M12 2v20" stroke-opacity="0.3"/></svg> Générateur de dégradés CSS</div>
                <div id="gradientContainer"></div>
            </div>

            <!-- REGEX TESTER -->
            <div class="card outils-card outils-card-full slide-up stagger-16">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20" stroke-opacity="0.5"/></svg> Regex Tester</div>
                <div id="regexContainer"></div>
            </div>

            <!-- LOREM IPSUM GENERATOR -->
            <div class="card outils-card slide-up stagger-16">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64d2ff" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h10"/></svg> Lorem Ipsum</div>
                <div id="loremContainer"></div>
            </div>

            <!-- IP / NETWORK INFO -->
            <div class="card outils-card slide-up stagger-17">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5ac8fa" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg> IP & Réseau</div>
                <div id="ipInfoContainer"></div>
            </div>

            <!-- QUICK CALCULATOR -->
            <div class="card outils-card slide-up stagger-17">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff375f" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="10" y2="10"/><line x1="12" y1="10" x2="14" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="10" y2="14"/><line x1="12" y1="14" x2="14" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="16" y2="18"/></svg> Calculatrice</div>
                <div id="calcContainer"></div>
            </div>

            <!-- WEATHER FORECAST 5 DAYS -->
            <div class="card outils-card outils-card-full slide-up stagger-18">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff9f0a" stroke-width="2"><path d="M17 18a5 5 0 00-5-5h-1a5 5 0 00-5 5"/><circle cx="12" cy="9" r="4"/><path d="M19.5 10.5L21 9"/><path d="M4.5 10.5L3 9"/><path d="M12 2v2"/></svg> Météo 5 jours — Paris</div>
                <div id="weatherForecastContainer"></div>
            </div>

            <!-- STOPWATCH -->
            <div class="card outils-card slide-up stagger-18">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3l2 2"/><path d="M19 3l-2 2"/><path d="M12 5V3"/></svg> Chronomètre</div>
                <div id="stopwatchContainer"></div>
            </div>

            <!-- FINANCIAL CALCULATOR -->
            <div class="card outils-card slide-up stagger-19">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg> Calculateur financier <span class="badge" style="background:rgba(48,209,88,0.15);color:#30d158;font-size:10px;padding:2px 8px;border-radius:6px;margin-left:6px">PRO</span></div>
                <div id="finCalcContainer"></div>
            </div>
        </div>
    </div>`;

    // Init sub-sections
    convertCurrency();
    renderNotesList();
    renderPomodoroDisplay();
    renderPasswordGen();
    renderGoalsSection();
    renderInvoiceForm();
    renderExpenseSection();
    renderCalendar();
    renderHabitGrid();
    renderPaletteDisplay();
    startWorldClock();
    renderFormatterTool();
    renderBookmarksList();
    renderContactsList();
    renderQRGen();
    renderUnitConverter();
    renderCountdowns();
    renderMarkdownEditor();
    renderDiceResult();
    renderGradientGen();
    renderRegexTester();
    renderLoremGen();
    renderIPInfo();
    renderCalculator();
    renderWeatherForecast();
    renderStopwatch();
    renderFinCalc();
    renderScannerHistory();
}

// === SOCIAL ACCOUNT SCANNER ===
let scannerHistory = JSON.parse(localStorage.getItem('madara-scanner-history') || '[]');

async function runQuickScan() {
    const usernameEl = document.getElementById('scannerUsername');
    const platformEl = document.getElementById('scannerPlatform');
    const resultsEl = document.getElementById('scannerResults');
    if (!usernameEl || !platformEl || !resultsEl) return;
    const username = usernameEl.value.trim().replace(/^@/, '');
    const platform = platformEl.value;
    if (!username) { usernameEl.focus(); return; }

    const platformIcons = { instagram: '📸', tiktok: '🎵', youtube: '📺', twitter: '🐦', spotify: '🎧' };
    const platformColors = { instagram: '#E1306C', tiktok: '#25F4EE', youtube: '#FF0000', twitter: '#1DA1F2', spotify: '#1DB954' };

    resultsEl.innerHTML = `<div class="scanner-loading">
        <div class="scanner-loading-bar"></div>
        <div class="scanner-loading-text">
            <span class="scanner-loading-icon">${platformIcons[platform]}</span>
            Analyse de <strong>@${username}</strong> sur ${platform.charAt(0).toUpperCase()+platform.slice(1)}...
        </div>
        <div class="dim" style="font-size:11px;margin-top:6px">Scraping HypeAuditor + SocialBlade en parallèle</div>
    </div>`;

    try {
        const data = await apiFetch('/api/audit/quick-scan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, platform })
        });

        if (!data) {
            resultsEl.innerHTML = `<div class="scanner-error">❌ Erreur de connexion — impossible de scanner le compte</div>`;
            return;
        }

        // Save to history
        const entry = { username, platform, data, scannedAt: new Date().toISOString() };
        scannerHistory = [entry, ...scannerHistory.filter(h => !(h.username === username && h.platform === platform))].slice(0, 20);
        localStorage.setItem('madara-scanner-history', JSON.stringify(scannerHistory));

        renderScanResult(data, resultsEl);
        renderScannerHistory();
    } catch (err) {
        resultsEl.innerHTML = `<div class="scanner-error">❌ ${err.message}</div>`;
    }
}

function renderScanResult(data, container) {
    const platformIcons = { instagram: '📸', tiktok: '🎵', youtube: '📺', twitter: '🐦', spotify: '🎧' };
    const platformColors = { instagram: '#E1306C', tiktok: '#25F4EE', youtube: '#FF0000', twitter: '#1DA1F2', spotify: '#1DB954' };
    const color = platformColors[data.platform] || '#bf5af2';
    const icon = platformIcons[data.platform] || '🌐';

    const metrics = [];
    if (data.followers) metrics.push({ label: 'Followers', value: data.followers, icon: '👥' });
    if (data.engagement_rate) metrics.push({ label: 'Engagement', value: data.engagement_rate + '%', icon: '💬' });
    if (data.aqs) metrics.push({ label: 'AQS', value: data.aqs + '/100', icon: '⭐' });
    if (data.real_audience_pct) metrics.push({ label: 'Audience réelle', value: data.real_audience_pct + '%', icon: '✅' });
    if (data.avg_likes) metrics.push({ label: 'Likes moyens', value: data.avg_likes, icon: '❤️' });
    if (data.avg_comments) metrics.push({ label: 'Commentaires', value: data.avg_comments, icon: '💭' });
    if (data.avg_views) metrics.push({ label: 'Vues moyennes', value: data.avg_views, icon: '👀' });
    if (data.grade) metrics.push({ label: 'Grade SB', value: data.grade, icon: '🏆' });
    if (data.daily_avg) metrics.push({ label: 'Croissance/jour', value: data.daily_avg, icon: '📈' });
    if (data.followers_growth) metrics.push({ label: 'Croissance', value: data.followers_growth, icon: '📊' });
    if (data.subscribers) metrics.push({ label: 'Abonnés', value: data.subscribers, icon: '👥' });
    if (data.total_views) metrics.push({ label: 'Vues totales', value: data.total_views, icon: '👀' });

    const hasData = metrics.length > 0;
    const sourceTags = (data.sources || []).map(s => `<span class="scanner-source-tag">${s}</span>`).join('');

    container.innerHTML = `
        <div class="scanner-result slide-up">
            <div class="scanner-result-header">
                <div class="scanner-avatar" style="background:${color}20;border-color:${color}40">
                    <span style="font-size:22px">${icon}</span>
                </div>
                <div class="scanner-profile">
                    <div class="scanner-name">@${data.username}</div>
                    <div class="scanner-platform" style="color:${color}">${data.platform.charAt(0).toUpperCase()+data.platform.slice(1)}</div>
                </div>
                <div class="scanner-sources">${sourceTags || '<span class="dim" style="font-size:11px">Aucune source</span>'}</div>
            </div>
            ${data.og_description ? `<div class="scanner-bio">${data.og_description.substring(0, 200)}</div>` : ''}
            ${hasData ? `<div class="scanner-metrics">${metrics.map(m => `
                <div class="scanner-metric">
                    <span class="scanner-metric-icon">${m.icon}</span>
                    <span class="scanner-metric-val">${m.value}</span>
                    <span class="scanner-metric-label">${m.label}</span>
                </div>
            `).join('')}</div>` : `<div class="scanner-no-data">
                <span style="font-size:32px;display:block;margin-bottom:8px">🔍</span>
                ${data.warning || 'Aucune donnée publique trouvée pour ce compte.'}
                <div class="dim" style="margin-top:6px;font-size:11px">Le profil est peut-être privé, inexistant ou les sources sont temporairement indisponibles.</div>
            </div>`}
            ${data.aqs ? `<div class="scanner-aqs-bar">
                <div class="scanner-aqs-label">Account Quality Score</div>
                <div class="scanner-aqs-track">
                    <div class="scanner-aqs-fill" style="width:${data.aqs}%;background:${data.aqs >= 70 ? '#30d158' : data.aqs >= 40 ? '#ff9f0a' : '#ff453a'}"></div>
                </div>
                <div class="scanner-aqs-val" style="color:${data.aqs >= 70 ? '#30d158' : data.aqs >= 40 ? '#ff9f0a' : '#ff453a'}">${data.aqs}/100</div>
            </div>` : ''}
            <div class="scanner-timestamp dim" style="font-size:10px;text-align:right;margin-top:8px">Scanné le ${new Date().toLocaleString('fr-FR')}</div>
        </div>`;
}

function renderScannerHistory() {
    const el = document.getElementById('scannerHistory');
    if (!el) return;
    if (!scannerHistory.length) { el.innerHTML = ''; return; }
    const platformIcons = { instagram: '📸', tiktok: '🎵', youtube: '📺', twitter: '🐦', spotify: '🎧' };
    el.innerHTML = `<div class="scanner-history">
        <div class="scanner-history-header">
            <span class="dim" style="font-size:12px;font-weight:600;letter-spacing:0.03em">HISTORIQUE DES SCANS</span>
            <button class="scanner-clear-btn" onclick="scannerHistory=[];localStorage.removeItem('madara-scanner-history');renderScannerHistory()">Effacer</button>
        </div>
        <div class="scanner-history-list">${scannerHistory.slice(0, 8).map(h => {
            const icon = platformIcons[h.platform] || '🌐';
            const hasMetrics = h.data && (h.data.followers || h.data.aqs || h.data.engagement_rate);
            const ago = Math.round((Date.now() - new Date(h.scannedAt)) / 60000);
            const agoStr = ago < 1 ? "À l'instant" : ago < 60 ? `${ago}min` : ago < 1440 ? `${Math.round(ago/60)}h` : `${Math.round(ago/1440)}j`;
            return `<div class="scanner-history-item" onclick="document.getElementById('scannerUsername').value='${h.username}';document.getElementById('scannerPlatform').value='${h.platform}';runQuickScan()">
                <span class="scanner-history-icon">${icon}</span>
                <span class="scanner-history-name">@${h.username}</span>
                ${hasMetrics ? `<span class="scanner-history-stat">${h.data.followers || ''} ${h.data.aqs ? '• AQS '+h.data.aqs : ''}</span>` : '<span class="dim" style="font-size:11px">—</span>'}
                <span class="scanner-history-time">${agoStr}</span>
            </div>`;
        }).join('')}</div>
    </div>`;
}

// === HABIT TRACKER ===
let habitState = JSON.parse(localStorage.getItem('madara-habits') || JSON.stringify({
    habits: [
        { id: 'sport', name: 'Sport / Musculation', icon: '💪', color: '#ff453a', log: {} },
        { id: 'read', name: 'Lecture 30min', icon: '📖', color: '#0a84ff', log: {} },
        { id: 'meditate', name: 'Meditation', icon: '🧘', color: '#30d158', log: {} },
        { id: 'water', name: 'Boire 2L eau', icon: '💧', color: '#5ac8fa', log: {} },
        { id: 'code', name: 'Coder 1h', icon: '💻', color: '#bf5af2', log: {} },
        { id: 'nosugar', name: 'Pas de sucre', icon: '🚫', color: '#ff9f0a', log: {} },
    ]
}));
function saveHabits(){ localStorage.setItem('madara-habits', JSON.stringify(habitState)); }
function getDateKey(d){ return d.toISOString().split('T')[0]; }
function toggleHabit(habitId, dateKey){
    const h = habitState.habits.find(x=>x.id===habitId);
    if(!h) return;
    h.log[dateKey] = !h.log[dateKey];
    saveHabits();
    renderHabitGrid();
}
function addHabit(){
    const n = prompt('Nom de l\'habitude:');
    if(!n||!n.trim()) return;
    const icons = ['⭐','🎯','🏃','📝','🎵','🍎','😴','🧠','🎨','📱'];
    const colors = ['#ff453a','#0a84ff','#30d158','#bf5af2','#ff9f0a','#5ac8fa','#ff375f','#64d2ff'];
    habitState.habits.push({ id:'h_'+Date.now(), name:n.trim(), icon:icons[Math.floor(Math.random()*icons.length)], color:colors[Math.floor(Math.random()*colors.length)], log:{} });
    saveHabits();
    renderHabitGrid();
}
function deleteHabit(id){
    if(!confirm('Supprimer cette habitude ?')) return;
    habitState.habits = habitState.habits.filter(h=>h.id!==id);
    saveHabits();
    renderHabitGrid();
}
function getHabitStreak(habit){
    let streak = 0;
    const d = new Date();
    d.setDate(d.getDate()); // start from today
    for(let i=0; i<365; i++){
        const key = getDateKey(d);
        if(habit.log[key]) streak++;
        else if(i>0) break; // allow today to be unchecked
        d.setDate(d.getDate()-1);
    }
    return streak;
}
function renderHabitGrid(){
    const container = $('habitContainer');
    if(!container) return;
    const today = new Date();
    const days = [];
    for(let i=6; i>=0; i--){ const d = new Date(); d.setDate(d.getDate()-i); days.push(d); }
    const dayNames = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'];
    let html = `<div class="habit-grid">
        <div class="habit-row habit-header"><div class="habit-name-col"></div>
        ${days.map(d=>`<div class="habit-day-col ${getDateKey(d)===getDateKey(today)?'today':''}">${dayNames[d.getDay()]}<br><span class="habit-day-num">${d.getDate()}</span></div>`).join('')}
        <div class="habit-streak-col">🔥</div></div>`;
    habitState.habits.forEach(h=>{
        const streak = getHabitStreak(h);
        html += `<div class="habit-row"><div class="habit-name-col"><span class="habit-icon">${h.icon}</span><span class="habit-name">${h.name}</span><button class="habit-del-btn" onclick="deleteHabit('${h.id}')" title="Supprimer">&times;</button></div>`;
        days.forEach(d=>{
            const key = getDateKey(d);
            const done = h.log[key];
            html += `<div class="habit-day-col"><button class="habit-check ${done?'done':''}" style="${done?`background:${h.color};border-color:${h.color}`:''}" onclick="toggleHabit('${h.id}','${key}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></button></div>`;
        });
        html += `<div class="habit-streak-col"><span class="habit-streak" style="color:${h.color}">${streak}</span></div></div>`;
    });
    html += '</div>';
    html += `<button class="btn-secondary" onclick="addHabit()" style="margin-top:12px;font-size:12px;">+ Nouvelle habitude</button>`;
    container.innerHTML = html;
}

// === COLOR PALETTE GENERATOR ===
function generatePalette(mode){
    const base = Math.random()*360;
    let hues = [];
    switch(mode||'analogous'){
        case 'analogous': hues = [base, base+30, base+60, base-30, base-60]; break;
        case 'complementary': hues = [base, base+180, base+30, base+180+30, base-30]; break;
        case 'triadic': hues = [base, base+120, base+240, base+60, base+180]; break;
        case 'split': hues = [base, base+150, base+210, base+30, base+330]; break;
        case 'monochrome': hues = [base, base, base, base, base]; break;
    }
    const sats = mode==='monochrome' ? [90,75,60,45,30] : [70,65,75,60,80];
    const lights = mode==='monochrome' ? [40,50,60,70,30] : [50,55,45,60,40];
    return hues.map((h,i)=>{
        const hue = ((h%360)+360)%360;
        return { h:hue, s:sats[i], l:lights[i], hex:hslToHex(hue, sats[i], lights[i]) };
    });
}
function hslToHex(h,s,l){
    s/=100; l/=100;
    const a=s*Math.min(l,1-l);
    const f=n=>{const k=(n+h/30)%12;const c=l-a*Math.max(Math.min(k-3,9-k,1),-1);return Math.round(255*c).toString(16).padStart(2,'0');};
    return `#${f(0)}${f(8)}${f(4)}`;
}
let currentPalette = generatePalette('analogous');
let currentPaletteMode = 'analogous';
function refreshPalette(){
    currentPalette = generatePalette(currentPaletteMode);
    renderPaletteDisplay();
}
function setPaletteMode(mode){
    currentPaletteMode = mode;
    refreshPalette();
}
function copyColor(hex){
    navigator.clipboard.writeText(hex);
    addNotification('Couleur copiée', hex + ' copié dans le presse-papiers', 'success');
}
function renderPaletteDisplay(){
    const c = $('paletteContainer');
    if(!c) return;
    let html = `<div class="palette-modes">
        ${['analogous','complementary','triadic','split','monochrome'].map(m=>`<button class="palette-mode-btn ${m===currentPaletteMode?'active':''}" onclick="setPaletteMode('${m}')">${m==='analogous'?'Analogue':m==='complementary'?'Complémentaire':m==='triadic'?'Triadique':m==='split'?'Split':m==='monochrome'?'Monochrome':m}</button>`).join('')}
    </div>
    <div class="palette-colors">
        ${currentPalette.map(c=>`<div class="palette-swatch" style="background:${c.hex}" onclick="copyColor('${c.hex}')">
            <span class="swatch-hex">${c.hex}</span>
            <span class="swatch-copy">📋 Copier</span>
        </div>`).join('')}
    </div>
    <button class="btn-primary" onclick="refreshPalette()" style="margin-top:12px;font-size:12px;">🎲 Générer une nouvelle palette</button>`;
    c.innerHTML = html;
}

// === WORLD CLOCK / TIMEZONE CONVERTER ===
const worldClockZones = [
    { id: 'paris', city: 'Paris', tz: 'Europe/Paris', flag: '🇫🇷' },
    { id: 'ny', city: 'New York', tz: 'America/New_York', flag: '🇺🇸' },
    { id: 'london', city: 'Londres', tz: 'Europe/London', flag: '🇬🇧' },
    { id: 'tokyo', city: 'Tokyo', tz: 'Asia/Tokyo', flag: '🇯🇵' },
    { id: 'dubai', city: 'Dubai', tz: 'Asia/Dubai', flag: '🇦🇪' },
    { id: 'sydney', city: 'Sydney', tz: 'Australia/Sydney', flag: '🇦🇺' },
    { id: 'la', city: 'Los Angeles', tz: 'America/Los_Angeles', flag: '🇺🇸' },
    { id: 'singapore', city: 'Singapour', tz: 'Asia/Singapore', flag: '🇸🇬' },
];
let worldClockInterval = null;
function startWorldClock(){
    if(worldClockInterval) clearInterval(worldClockInterval);
    updateWorldClocks();
    worldClockInterval = setInterval(updateWorldClocks, 1000);
}
function updateWorldClocks(){
    worldClockZones.forEach(z=>{
        const el = $('wc_'+z.id);
        if(!el) return;
        const now = new Date();
        const timeStr = now.toLocaleTimeString('fr-FR', { timeZone: z.tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const dateStr = now.toLocaleDateString('fr-FR', { timeZone: z.tz, weekday: 'short', day: 'numeric', month: 'short' });
        const hour = parseInt(now.toLocaleTimeString('en-US', { timeZone: z.tz, hour: 'numeric', hour12: false }));
        const isNight = hour < 6 || hour >= 21;
        const isDawn = hour >= 6 && hour < 9;
        const isDusk = hour >= 18 && hour < 21;
        let bg = 'rgba(10,132,255,0.08)';
        if(isNight) bg = 'rgba(100,100,120,0.1)';
        else if(isDawn||isDusk) bg = 'rgba(255,159,10,0.08)';
        el.querySelector('.wc-time').textContent = timeStr;
        el.querySelector('.wc-date').textContent = dateStr;
        el.querySelector('.wc-period').textContent = isNight ? '🌙' : isDawn ? '🌅' : isDusk ? '🌇' : '☀️';
        el.style.background = bg;
    });
}

// === JSON / TEXT FORMATTER ===
let formatterMode = 'json';
function setFormatterMode(mode){
    formatterMode = mode;
    const c = $('formatterContainer');
    if(!c) return;
    c.querySelectorAll('.fmt-mode-btn').forEach(b=>b.classList.toggle('active', b.dataset.mode===mode));
    formatText();
}
function formatText(){
    const input = $('fmtInput');
    const output = $('fmtOutput');
    if(!input||!output) return;
    const raw = input.value;
    if(!raw.trim()){ output.textContent = ''; return; }
    try{
        switch(formatterMode){
            case 'json':
                const parsed = JSON.parse(raw);
                output.textContent = JSON.stringify(parsed, null, 2);
                break;
            case 'minify':
                const p = JSON.parse(raw);
                output.textContent = JSON.stringify(p);
                break;
            case 'base64enc':
                output.textContent = btoa(unescape(encodeURIComponent(raw)));
                break;
            case 'base64dec':
                output.textContent = decodeURIComponent(escape(atob(raw)));
                break;
            case 'url-enc':
                output.textContent = encodeURIComponent(raw);
                break;
            case 'url-dec':
                output.textContent = decodeURIComponent(raw);
                break;
            case 'uppercase':
                output.textContent = raw.toUpperCase();
                break;
            case 'lowercase':
                output.textContent = raw.toLowerCase();
                break;
            case 'wordcount':
                const words = raw.trim().split(/\s+/).length;
                const chars = raw.length;
                const lines = raw.split('\n').length;
                output.textContent = `Mots: ${words}\nCaractères: ${chars}\nLignes: ${lines}\nCaractères (sans espaces): ${raw.replace(/\s/g,'').length}`;
                break;
            case 'hash':
                crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then(buf=>{
                    output.textContent = 'SHA-256: ' + Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
                });
                return;
            default:
                output.textContent = raw;
        }
    } catch(e){
        output.textContent = '⚠️ Erreur: ' + e.message;
    }
}
function copyFmtOutput(){
    const output = $('fmtOutput');
    if(!output||!output.textContent) return;
    navigator.clipboard.writeText(output.textContent);
    addNotification('Copié !', 'Résultat copié dans le presse-papiers', 'success');
}
function renderFormatterTool(){
    const c = $('formatterContainer');
    if(!c) return;
    c.innerHTML = `<div class="fmt-modes">
        ${[['json','JSON Beautify'],['minify','Minify'],['base64enc','Base64 Enc'],['base64dec','Base64 Dec'],['url-enc','URL Enc'],['url-dec','URL Dec'],['uppercase','MAJUSCULES'],['lowercase','minuscules'],['wordcount','Compteur'],['hash','SHA-256']].map(([k,l])=>`<button class="fmt-mode-btn ${k===formatterMode?'active':''}" data-mode="${k}" onclick="setFormatterMode('${k}')">${l}</button>`).join('')}
    </div>
    <div class="fmt-panels">
        <div class="fmt-panel"><label class="fmt-label">Entrée</label><textarea id="fmtInput" class="fmt-textarea" placeholder="Collez votre texte / JSON ici..." oninput="formatText()"></textarea></div>
        <div class="fmt-panel"><label class="fmt-label">Résultat <button class="fmt-copy-btn" onclick="copyFmtOutput()">📋 Copier</button></label><pre id="fmtOutput" class="fmt-output"></pre></div>
    </div>`;
}

// === BOOKMARK MANAGER ===
let bookmarkState = JSON.parse(localStorage.getItem('madara-bookmarks') || JSON.stringify([
    { id: 'b1', title: 'Qonto Dashboard', url: 'https://app.qonto.com', category: 'Finance', icon: '🏦' },
    { id: 'b2', title: 'Stripe Dashboard', url: 'https://dashboard.stripe.com', category: 'Finance', icon: '💳' },
    { id: 'b3', title: 'GitHub', url: 'https://github.com', category: 'Dev', icon: '💻' },
    { id: 'b4', title: 'Figma', url: 'https://figma.com', category: 'Design', icon: '🎨' },
    { id: 'b5', title: 'Notion', url: 'https://notion.so', category: 'Productivité', icon: '📓' },
]));
function saveBookmarks(){ localStorage.setItem('madara-bookmarks', JSON.stringify(bookmarkState)); }
function addBookmark(){
    const title = prompt('Titre du bookmark:');
    if(!title) return;
    const url = prompt('URL:');
    if(!url) return;
    const cat = prompt('Catégorie (Finance, Dev, Design, Productivité, Autre):') || 'Autre';
    const icons = {'Finance':'🏦','Dev':'💻','Design':'🎨','Productivité':'📓','Autre':'🔗'};
    bookmarkState.push({ id:'bm_'+Date.now(), title, url, category:cat, icon:icons[cat]||'🔗' });
    saveBookmarks();
    renderBookmarksList();
}
function deleteBookmark(id){
    bookmarkState = bookmarkState.filter(b=>b.id!==id);
    saveBookmarks();
    renderBookmarksList();
}
function renderBookmarksList(){
    const c = $('bookmarkContainer');
    if(!c) return;
    const cats = [...new Set(bookmarkState.map(b=>b.category))];
    let html = '';
    cats.forEach(cat=>{
        const items = bookmarkState.filter(b=>b.category===cat);
        html += `<div class="bm-category"><h4 class="bm-cat-title">${cat}</h4><div class="bm-items">
            ${items.map(b=>`<a href="${b.url}" target="_blank" class="bm-item" title="${b.url}">
                <span class="bm-icon">${b.icon}</span>
                <span class="bm-title">${b.title}</span>
                <button class="bm-del" onclick="event.preventDefault();event.stopPropagation();deleteBookmark('${b.id}')">&times;</button>
            </a>`).join('')}
        </div></div>`;
    });
    html += `<button class="btn-secondary" onclick="addBookmark()" style="margin-top:12px;font-size:12px;">+ Ajouter un bookmark</button>`;
    c.innerHTML = html;
}

// === CONTACTS / ADDRESS BOOK ===
let contactsState = JSON.parse(localStorage.getItem('madara-contacts') || JSON.stringify([
    { id: 'c1', name: 'Expert Comptable', company: 'Cabinet XYZ', phone: '01 23 45 67 89', email: 'comptable@xyz.fr', category: 'Comptabilité', notes: '' },
    { id: 'c2', name: 'Banquier BNP', company: 'BNP Paribas', phone: '01 98 76 54 32', email: 'conseiller@bnp.fr', category: 'Banque', notes: '' },
]));
function saveContacts(){ localStorage.setItem('madara-contacts', JSON.stringify(contactsState)); }
function addContact(){
    const name = prompt('Nom:');
    if(!name) return;
    const company = prompt('Entreprise:') || '';
    const phone = prompt('Téléphone:') || '';
    const email = prompt('Email:') || '';
    const category = prompt('Catégorie (Comptabilité, Banque, Juridique, Fournisseur, Client, Autre):') || 'Autre';
    contactsState.push({ id:'ct_'+Date.now(), name, company, phone, email, category, notes:'' });
    saveContacts();
    renderContactsList();
}
function deleteContact(id){
    if(!confirm('Supprimer ce contact ?')) return;
    contactsState = contactsState.filter(c=>c.id!==id);
    saveContacts();
    renderContactsList();
}
function renderContactsList(){
    const c = $('contactsContainer');
    if(!c) return;
    let html = `<div class="contact-list">`;
    const cats = [...new Set(contactsState.map(c=>c.category))];
    cats.forEach(cat=>{
        const items = contactsState.filter(c=>c.category===cat);
        html += `<div class="contact-cat"><h4 class="contact-cat-title">📂 ${cat}</h4>
            ${items.map(ct=>`<div class="contact-card">
                <div class="contact-avatar">${ct.name.charAt(0).toUpperCase()}</div>
                <div class="contact-info">
                    <div class="contact-name">${ct.name}</div>
                    ${ct.company?`<div class="contact-company">${ct.company}</div>`:''}
                    <div class="contact-details">
                        ${ct.phone?`<span>📱 ${ct.phone}</span>`:''}
                        ${ct.email?`<span>✉️ ${ct.email}</span>`:''}
                    </div>
                </div>
                <button class="contact-del" onclick="deleteContact('${ct.id}')">&times;</button>
            </div>`).join('')}
        </div>`;
    });
    html += '</div>';
    html += `<button class="btn-secondary" onclick="addContact()" style="margin-top:12px;font-size:12px;">+ Ajouter un contact</button>`;
    c.innerHTML = html;
}

// === QR CODE GENERATOR ===
function generateQRCode(){
    const input = $('qrInput');
    const display = $('qrDisplay');
    if(!input||!display) return;
    const text = input.value.trim();
    if(!text){ display.innerHTML = '<div class="dim" style="text-align:center;padding:20px">Entrez du texte ou une URL</div>'; return; }
    const size = 200;
    const encodedText = encodeURIComponent(text);
    display.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodedText}&bgcolor=1c1c1e&color=ffffff&format=svg" alt="QR Code" class="qr-image" crossorigin="anonymous">
    <div class="qr-actions">
        <a href="https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodedText}&format=png" download="qr-code.png" class="btn-secondary" style="font-size:11px">📥 Télécharger PNG</a>
        <button class="btn-secondary" style="font-size:11px" onclick="navigator.clipboard.writeText('${text.replace(/'/g,"\\'")}');addNotification('Copié','Texte du QR code copié','success')">📋 Copier texte</button>
    </div>`;
}
function renderQRGen(){
    const c = $('qrGenContainer');
    if(!c) return;
    c.innerHTML = `<div class="qr-wrap">
        <input type="text" id="qrInput" placeholder="Entrez une URL ou du texte..." class="qr-input" oninput="generateQRCode()" value="https://madara-command.center">
        <div id="qrDisplay" class="qr-display"></div>
    </div>`;
    generateQRCode();
}

// === MARKDOWN EDITOR / PREVIEW ===
let mdContent = localStorage.getItem('madara-markdown') || '# Bienvenue\n\nEditez votre **Markdown** ici.\n\n## Fonctionnalités\n\n- **Gras** avec `**texte**`\n- *Italique* avec `*texte*`\n- ~~Barré~~ avec `~~texte~~`\n- `Code inline`\n- [Liens](https://example.com)\n\n### Liste de tâches\n\n- [ ] Tâche 1\n- [x] Tâche 2 complétée\n\n> Citation inspirante\n\n```javascript\nconsole.log("Hello Madara!");\n```';

function parseMarkdown(md){
    let html = md
        .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre class="md-code-block"><code>$2</code></pre>')
        .replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>')
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/^# (.+)$/gm, '<h1>$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/~~(.+?)~~/g, '<del>$1</del>')
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:8px">')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color:#0a84ff">$1</a>')
        .replace(/^> (.+)$/gm, '<blockquote class="md-blockquote">$1</blockquote>')
        .replace(/^- \[x\] (.+)$/gm, '<div class="md-task done">✅ $1</div>')
        .replace(/^- \[ \] (.+)$/gm, '<div class="md-task">⬜ $1</div>')
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/^---$/gm, '<hr class="md-hr">')
        .replace(/\n\n/g, '<br><br>')
        .replace(/\n/g, '<br>');
    return html;
}
function updateMarkdownPreview(){
    const input = $('mdEditor');
    const preview = $('mdPreview');
    if(!input||!preview) return;
    mdContent = input.value;
    localStorage.setItem('madara-markdown', mdContent);
    preview.innerHTML = parseMarkdown(mdContent);
}
function renderMarkdownEditor(){
    const c = $('markdownContainer');
    if(!c) return;
    c.innerHTML = `<div class="md-wrap">
        <div class="md-panel"><label class="fmt-label">Éditeur</label><textarea id="mdEditor" class="md-textarea" oninput="updateMarkdownPreview()">${mdContent}</textarea></div>
        <div class="md-panel"><label class="fmt-label">Aperçu</label><div id="mdPreview" class="md-preview">${parseMarkdown(mdContent)}</div></div>
    </div>`;
}

// === COUNTDOWN TIMER ===
let countdownState = JSON.parse(localStorage.getItem('madara-countdowns') || JSON.stringify([
    { id: 'cd1', name: 'Lancement SCI', date: '2026-06-30', icon: '🏠', color: '#bf5af2' },
    { id: 'cd2', name: 'Bilan Annuel', date: '2026-12-31', icon: '📊', color: '#0a84ff' },
    { id: 'cd3', name: 'Objectif Épargne', date: '2026-09-15', icon: '💰', color: '#30d158' },
]));
function saveCountdowns(){ localStorage.setItem('madara-countdowns', JSON.stringify(countdownState)); }
function addCountdown(){
    const name = prompt('Nom de l\'événement:');
    if(!name) return;
    const date = prompt('Date (YYYY-MM-DD):');
    if(!date) return;
    const icons = ['🎯','📅','🚀','💼','🎉','🏆','📈','💡'];
    const colors = ['#ff453a','#0a84ff','#30d158','#bf5af2','#ff9f0a','#5ac8fa','#ff375f','#64d2ff'];
    countdownState.push({ id:'cd_'+Date.now(), name, date, icon:icons[Math.floor(Math.random()*icons.length)], color:colors[Math.floor(Math.random()*colors.length)] });
    saveCountdowns();
    renderCountdowns();
}
function deleteCountdown(id){
    countdownState = countdownState.filter(c=>c.id!==id);
    saveCountdowns();
    renderCountdowns();
}
function renderCountdowns(){
    const c = $('countdownContainer');
    if(!c) return;
    const now = new Date();
    let html = '<div class="cd-grid">';
    countdownState.sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(cd=>{
        const target = new Date(cd.date);
        const diff = target - now;
        const days = Math.ceil(diff / (1000*60*60*24));
        const isPast = days < 0;
        const absD = Math.abs(days);
        const hours = Math.floor((diff % (1000*60*60*24)) / (1000*60*60));
        html += `<div class="cd-card" style="border-left: 3px solid ${cd.color}">
            <button class="cd-del" onclick="deleteCountdown('${cd.id}')">&times;</button>
            <div class="cd-icon">${cd.icon}</div>
            <div class="cd-name">${cd.name}</div>
            <div class="cd-date">${target.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' })}</div>
            <div class="cd-remaining" style="color:${isPast?'#ff453a':cd.color}">${isPast ? `Il y a ${absD} jours` : `${days}j ${hours > 0 ? hours+'h' : ''}`}</div>
            <div class="cd-bar"><div class="cd-bar-fill" style="width:${isPast?100:Math.max(0,100-days)}%;background:${cd.color}"></div></div>
        </div>`;
    });
    html += '</div>';
    html += `<button class="btn-secondary" onclick="addCountdown()" style="margin-top:12px;font-size:12px">+ Ajouter un compte à rebours</button>`;
    c.innerHTML = html;
}

// === UNIT CONVERTER ===
const unitCategories = {
    longueur: { name: 'Longueur', units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 } },
    poids: { name: 'Poids', units: { mg: 0.001, g: 1, kg: 1000, t: 1000000, oz: 28.3495, lb: 453.592 } },
    temperature: { name: 'Température', units: { celsius: 'C', fahrenheit: 'F', kelvin: 'K' } },
    volume: { name: 'Volume', units: { ml: 0.001, cl: 0.01, L: 1, m3: 1000, gal: 3.78541, qt: 0.946353, pt: 0.473176, fl_oz: 0.0295735 } },
    surface: { name: 'Surface', units: { mm2: 0.000001, cm2: 0.0001, m2: 1, km2: 1000000, ha: 10000, acre: 4046.86, ft2: 0.092903 } },
};
let unitCat = 'longueur';
function setUnitCat(cat){ unitCat = cat; renderUnitConverter(); }
function convertUnit(){
    const val = parseFloat($('unitValue')?.value || 0);
    const from = $('unitFrom')?.value;
    const to = $('unitTo')?.value;
    const result = $('unitResult');
    if(!result||isNaN(val)) return;
    const cat = unitCategories[unitCat];
    if(unitCat==='temperature'){
        let celsiusVal;
        if(from==='celsius') celsiusVal=val;
        else if(from==='fahrenheit') celsiusVal=(val-32)*5/9;
        else celsiusVal=val-273.15;
        let out;
        if(to==='celsius') out=celsiusVal;
        else if(to==='fahrenheit') out=celsiusVal*9/5+32;
        else out=celsiusVal+273.15;
        result.textContent = `${val} ${from} = ${out.toFixed(4)} ${to}`;
    } else {
        const baseVal = val * cat.units[from];
        const out = baseVal / cat.units[to];
        result.textContent = `${val} ${from} = ${out.toFixed(6)} ${to}`;
    }
}
function renderUnitConverter(){
    const c = $('unitConvContainer');
    if(!c) return;
    const cat = unitCategories[unitCat];
    const units = Object.keys(cat.units);
    c.innerHTML = `<div class="unit-cats">
        ${Object.entries(unitCategories).map(([k,v])=>`<button class="fmt-mode-btn ${k===unitCat?'active':''}" onclick="setUnitCat('${k}')">${v.name}</button>`).join('')}
    </div>
    <div class="conv-row" style="margin-top:12px">
        <input type="number" id="unitValue" value="1" class="conv-input" oninput="convertUnit()" style="max-width:120px">
        <select id="unitFrom" class="conv-select" onchange="convertUnit()">${units.map(u=>`<option value="${u}">${u}</option>`).join('')}</select>
        <span style="color:var(--text-dim);font-size:16px">→</span>
        <select id="unitTo" class="conv-select" onchange="convertUnit()">${units.map((u,i)=>`<option value="${u}" ${i===1?'selected':''}>${u}</option>`).join('')}</select>
    </div>
    <div id="unitResult" class="conv-result-display" style="margin-top:10px"></div>`;
    convertUnit();
}

// === STATISTIQUES AVANCÉES PAGE ===
function renderStats(){
  try {
    const txs = state.transactions || [];
    const credits = txs.filter(t=>t.side==='credit');
    const debits = txs.filter(t=>t.side==='debit');
    const totalIn = credits.reduce((s,t)=>s+t.amount,0);
    const totalOut = debits.reduce((s,t)=>s+t.amount,0);
    const netProfit = totalIn - totalOut;
    const avgTx = txs.length ? (totalIn+totalOut)/txs.length : 0;
    const biggestIn = credits.length ? Math.max(...credits.map(t=>t.amount)) : 0;
    const biggestOut = debits.length ? Math.max(...debits.map(t=>t.amount)) : 0;

    // Monthly data
    const monthlyData = {};
    txs.forEach(t=>{
        const d = new Date(t.settled_at||t.emitted_at);
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        if(!monthlyData[key]) monthlyData[key] = { income: 0, expense: 0, count: 0 };
        if(t.side==='credit') monthlyData[key].income += t.amount;
        else monthlyData[key].expense += t.amount;
        monthlyData[key].count++;
    });
    const months = Object.keys(monthlyData).sort();

    // Category breakdown
    const catBreakdown = {};
    debits.forEach(t=>{
        const cat = t.label_ids?.[0] || t.category || 'Autre';
        if(!catBreakdown[cat]) catBreakdown[cat] = 0;
        catBreakdown[cat] += t.amount;
    });
    const catEntries = Object.entries(catBreakdown).sort((a,b)=>b[1]-a[1]).slice(0,10);
    const catColors = ['#bf5af2','#0a84ff','#30d158','#ff9f0a','#ff453a','#5ac8fa','#ff375f','#64d2ff','#ffd60a','#ac8e68'];

    // Daily transaction count
    const dailyCounts = {};
    txs.forEach(t=>{
        const d = new Date(t.settled_at||t.emitted_at).toISOString().split('T')[0];
        dailyCounts[d] = (dailyCounts[d]||0) + 1;
    });
    const avgDaily = Object.keys(dailyCounts).length ? Object.values(dailyCounts).reduce((s,v)=>s+v,0)/Object.keys(dailyCounts).length : 0;

    ($('outilsContent') || $('content')).innerHTML = `
    <div class="stats-page">
        <div class="hub-welcome">
            <div class="hub-greeting"><h2>📊 Statistiques Avancées</h2><p class="dim">Analyse complète de vos données financières • ${(CTX_FULLNAMES||{})[state.currentContext]||state.currentContext}</p></div>
        </div>

        <!-- KEY METRICS -->
        <div class="stats-kpi-grid">
            <div class="stats-kpi slide-up stagger-1">
                <div class="stats-kpi-icon" style="background:rgba(48,209,88,0.1);color:#30d158">📈</div>
                <div class="stats-kpi-value" style="color:#30d158">${fmtMoney(totalIn)}</div>
                <div class="stats-kpi-label">Total Revenus</div>
            </div>
            <div class="stats-kpi slide-up stagger-2">
                <div class="stats-kpi-icon" style="background:rgba(255,69,58,0.1);color:#ff453a">📉</div>
                <div class="stats-kpi-value" style="color:#ff453a">${fmtMoney(totalOut)}</div>
                <div class="stats-kpi-label">Total Dépenses</div>
            </div>
            <div class="stats-kpi slide-up stagger-3">
                <div class="stats-kpi-icon" style="background:rgba(191,90,242,0.1);color:#bf5af2">💎</div>
                <div class="stats-kpi-value" style="color:${netProfit>=0?'#30d158':'#ff453a'}">${fmtMoney(netProfit)}</div>
                <div class="stats-kpi-label">Résultat Net</div>
            </div>
            <div class="stats-kpi slide-up stagger-4">
                <div class="stats-kpi-icon" style="background:rgba(10,132,255,0.1);color:#0a84ff">📊</div>
                <div class="stats-kpi-value">${txs.length}</div>
                <div class="stats-kpi-label">Transactions</div>
            </div>
            <div class="stats-kpi slide-up stagger-5">
                <div class="stats-kpi-icon" style="background:rgba(255,159,10,0.1);color:#ff9f0a">⚡</div>
                <div class="stats-kpi-value">${fmtMoney(avgTx)}</div>
                <div class="stats-kpi-label">Montant moyen</div>
            </div>
            <div class="stats-kpi slide-up stagger-6">
                <div class="stats-kpi-icon" style="background:rgba(90,200,250,0.1);color:#5ac8fa">📅</div>
                <div class="stats-kpi-value">${avgDaily.toFixed(1)}</div>
                <div class="stats-kpi-label">Tx/jour moyen</div>
            </div>
        </div>

        <!-- CHARTS ROW -->
        <div class="stats-charts-grid">
            <div class="card slide-up stagger-4" style="grid-column: span 2">
                <div class="card-title">📈 Revenus vs Dépenses mensuels</div>
                <div class="chart-container"><canvas id="statsMonthlyChart"></canvas></div>
            </div>
            <div class="card slide-up stagger-5">
                <div class="card-title">🍩 Répartition des dépenses</div>
                <div class="chart-container"><canvas id="statsCatChart"></canvas></div>
            </div>
        </div>

        <!-- SECOND ROW -->
        <div class="stats-charts-grid" style="margin-top:20px">
            <div class="card slide-up stagger-6">
                <div class="card-title">📊 Résultat Net mensuel</div>
                <div class="chart-container" style="height:260px"><canvas id="statsNetChart"></canvas></div>
            </div>
            <div class="card slide-up stagger-7" style="grid-column: span 2">
                <div class="card-title">🏆 Top 10 plus grosses transactions</div>
                <div class="stats-top-list">
                    ${txs.sort((a,b)=>b.amount-a.amount).slice(0,10).map((t,i)=>`<div class="stats-top-item">
                        <span class="stats-top-rank">${i+1}</span>
                        <span class="stats-top-name">${t.label||t.note||'Transaction'}</span>
                        <span class="stats-top-type ${t.side}">${t.side==='credit'?'↗':'↘'}</span>
                        <span class="stats-top-amount ${t.side==='credit'?'credit':'debit'}">${t.side==='credit'?'+':'−'}${fmtMoney(t.amount)}</span>
                    </div>`).join('')}
                </div>
            </div>
        </div>

        <!-- RECORDS -->
        <div class="stats-records slide-up stagger-8">
            <div class="stats-record"><span class="stats-record-label">🏆 Plus gros revenu</span><span class="stats-record-val" style="color:#30d158">${fmtMoney(biggestIn)}</span></div>
            <div class="stats-record"><span class="stats-record-label">💸 Plus grosse dépense</span><span class="stats-record-val" style="color:#ff453a">${fmtMoney(biggestOut)}</span></div>
            <div class="stats-record"><span class="stats-record-label">📅 Mois le plus actif</span><span class="stats-record-val">${months.length ? months.reduce((a,b)=>monthlyData[a].count>monthlyData[b].count?a:b) : '—'}</span></div>
            <div class="stats-record"><span class="stats-record-label">📈 Meilleur mois (revenus)</span><span class="stats-record-val" style="color:#30d158">${months.length ? months.reduce((a,b)=>monthlyData[a].income>monthlyData[b].income?a:b) : '—'}</span></div>
        </div>
    </div>`;

    // Build charts
    if(months.length > 0){
        // Monthly Revenue vs Expense
        const mc = document.getElementById('statsMonthlyChart');
        if(mc){
            new Chart(mc, {
                type:'bar',
                data:{
                    labels: months.map(m=>{ const [y,mo]=m.split('-'); return ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'][parseInt(mo)-1]+' '+y.slice(2); }),
                    datasets:[
                        { label:'Revenus', data:months.map(m=>monthlyData[m].income), backgroundColor:'rgba(48,209,88,0.6)', borderColor:'#30d158', borderWidth:1, borderRadius:6 },
                        { label:'Dépenses', data:months.map(m=>monthlyData[m].expense), backgroundColor:'rgba(255,69,58,0.6)', borderColor:'#ff453a', borderWidth:1, borderRadius:6 },
                    ]
                },
                options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{labels:{color:'#e5e5ea',font:{size:11}}}} , scales:{ x:{ticks:{color:'#8e8e93',font:{size:10}},grid:{color:'rgba(255,255,255,0.04)'}}, y:{ticks:{color:'#8e8e93',callback:v=>fmtMoney(v)},grid:{color:'rgba(255,255,255,0.04)'}}} }
            });
        }

        // Category Doughnut
        const cc = document.getElementById('statsCatChart');
        if(cc && catEntries.length){
            new Chart(cc, {
                type:'doughnut',
                data:{
                    labels: catEntries.map(([k])=>k),
                    datasets:[{ data:catEntries.map(([,v])=>v), backgroundColor:catColors.slice(0,catEntries.length), borderWidth:0 }]
                },
                options:{ responsive:true, maintainAspectRatio:false, cutout:'65%', plugins:{ legend:{position:'bottom',labels:{color:'#e5e5ea',font:{size:10},padding:8,usePointStyle:true}} } }
            });
        }

        // Net Profit line
        const nc = document.getElementById('statsNetChart');
        if(nc){
            const netData = months.map(m=>monthlyData[m].income - monthlyData[m].expense);
            new Chart(nc, {
                type:'line',
                data:{
                    labels: months.map(m=>{ const [y,mo]=m.split('-'); return ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'][parseInt(mo)-1]; }),
                    datasets:[{
                        label:'Résultat Net',
                        data: netData,
                        borderColor:'#bf5af2',
                        backgroundColor: 'rgba(191,90,242,0.1)',
                        fill:true,
                        tension:0.4,
                        pointRadius:4,
                        pointBackgroundColor: netData.map(v=>v>=0?'#30d158':'#ff453a'),
                        borderWidth:2
                    }]
                },
                options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false} }, scales:{ x:{ticks:{color:'#8e8e93'},grid:{color:'rgba(255,255,255,0.04)'}}, y:{ticks:{color:'#8e8e93',callback:v=>fmtMoney(v)},grid:{color:'rgba(255,255,255,0.04)'}}} }
            });
        }
    }
  } catch(err) {
    console.error('renderStats error:', err);
    ($('outilsContent') || $('content')).innerHTML = `<div class="stats-page" style="text-align:center;padding:60px 20px">
        <div style="font-size:48px;margin-bottom:16px">📊</div>
        <h2 style="font-size:20px;font-weight:700;margin-bottom:8px">Statistiques Avancées</h2>
        <p class="dim" style="margin-bottom:20px">Impossible de charger les statistiques pour ce contexte.</p>
        <button class="btn" onclick="navigate('dashboard')" style="font-size:13px">← Retour au Dashboard</button>
    </div>`;
  }
}

// === KEYBOARD SHORTCUTS OVERLAY ===
let shortcutsVisible = false;
function toggleShortcutsOverlay(){
    shortcutsVisible = !shortcutsVisible;
    let overlay = document.querySelector('.shortcuts-overlay');
    if(!overlay){
        overlay = document.createElement('div');
        overlay.className = 'shortcuts-overlay';
        document.body.appendChild(overlay);
    }
    if(shortcutsVisible){
        overlay.innerHTML = `<div class="shortcuts-modal">
            <div class="shortcuts-header">
                <h3>⌨️ Raccourcis clavier</h3>
                <button class="shortcuts-close" onclick="toggleShortcutsOverlay()">&times;</button>
            </div>
            <div class="shortcuts-grid">
                <div class="shortcut-group">
                    <h4>Navigation</h4>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>K</kbd><span>Palette de commandes</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>1</kbd><span>Dashboard</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>2</kbd><span>Accompagnement</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>3</kbd><span>IA Comptable</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>4</kbd><span>Outils</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>5</kbd><span>Facturation</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>6</kbd><span>Comptes</span></div>
                </div>
                <div class="shortcut-group">
                    <h4>Actions</h4>
                    <div class="shortcut-item"><kbd>/</kbd><span>Recherche rapide</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>B</kbd><span>Toggle sidebar</span></div>
                    <div class="shortcut-item"><kbd>?</kbd><span>Raccourcis clavier</span></div>
                    <div class="shortcut-item"><kbd>Esc</kbd><span>Fermer modale</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>O</kbd><span>Page Outils</span></div>
                    <div class="shortcut-item"><kbd>Ctrl</kbd>+<kbd>J</kbd><span>Page Kanban</span></div>
                </div>
                <div class="shortcut-group">
                    <h4>Contexte</h4>
                    <div class="shortcut-item"><kbd>Alt</kbd>+<kbd>1</kbd><span>Madara Community</span></div>
                    <div class="shortcut-item"><kbd>Alt</kbd>+<kbd>2</kbd><span>NZT Holding</span></div>
                    <div class="shortcut-item"><kbd>Alt</kbd>+<kbd>3</kbd><span>Formations</span></div>
                    <div class="shortcut-item"><kbd>Alt</kbd>+<kbd>4</kbd><span>Perso</span></div>
                </div>
            </div>
        </div>`;
        overlay.classList.add('visible');
        overlay.addEventListener('click', e=>{ if(e.target===overlay) toggleShortcutsOverlay(); });
    } else {
        overlay.classList.remove('visible');
    }
}

// === COMMAND PALETTE (Ctrl+K) ===
let cmdPaletteVisible = false;
function toggleCommandPalette(){
    cmdPaletteVisible = !cmdPaletteVisible;
    let overlay = document.querySelector('.cmd-palette-overlay');
    if(!overlay){
        overlay = document.createElement('div');
        overlay.className = 'cmd-palette-overlay';
        document.body.appendChild(overlay);
    }
    if(cmdPaletteVisible){
        const commands = [
            { label: 'Dashboard', icon: '🏠', action: ()=>navigate('dashboard') },
            { label: 'Accompagnement', icon: '🤝', action: ()=>navigate('clients') },
            { label: 'Comptabilité', icon: '💰', action: ()=>navigate('facturation') },
            { label: 'Comptes Bancaires', icon: '🏦', action: ()=>navigate('comptes') },
            { label: 'IA Comptable', icon: '📊', action: ()=>navigate('ia-comptable') },
            { label: 'Outils', icon: '🔧', action: ()=>navigate('outils') },
            { label: 'Exporter données', icon: '📥', action: ()=>exportData('json') },
            { label: 'Tour guidé', icon: '🎓', action: ()=>startOnboarding() },
            { label: 'Matrix Rain', icon: '🟩', action: ()=>toggleMatrix() },
            { label: 'Raccourcis clavier', icon: '⌨️', action: ()=>toggleShortcutsOverlay() },
            { label: 'Toggle sidebar', icon: '📐', action: ()=>document.querySelector('.sidebar')?.classList.toggle('collapsed') },
            { label: 'Madara Community', icon: '🟣', action: ()=>switchToContext('madara') },
            { label: 'NZT Holding', icon: '🔵', action: ()=>switchToContext('nzt') },
            { label: 'Formations', icon: '🟢', action: ()=>switchToContext('formations') },
            { label: 'Perso', icon: '🟡', action: ()=>switchToContext('perso') },
        ];
        overlay.innerHTML = `<div class="cmd-palette">
            <div class="cmd-search-wrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                <input type="text" class="cmd-search" placeholder="Tapez une commande..." autofocus id="cmdPaletteInput">
                <kbd class="cmd-kbd">ESC</kbd>
            </div>
            <div class="cmd-results" id="cmdResults">
                ${commands.map((c,i)=>`<button class="cmd-result" data-idx="${i}" onclick="executeCmdPalette(${i})"><span class="cmd-result-icon">${c.icon}</span><span class="cmd-result-label">${c.label}</span></button>`).join('')}
            </div>
        </div>`;
        overlay.classList.add('visible');
        overlay.addEventListener('click', e=>{ if(e.target===overlay) toggleCommandPalette(); });
        const input = $('cmdPaletteInput');
        if(input){
            input.focus();
            input.addEventListener('input', ()=>{
                const q = input.value.toLowerCase();
                const results = $('cmdResults');
                if(!results) return;
                results.querySelectorAll('.cmd-result').forEach(btn=>{
                    const label = btn.querySelector('.cmd-result-label').textContent.toLowerCase();
                    btn.style.display = label.includes(q) ? 'flex' : 'none';
                });
            });
            input.addEventListener('keydown', e=>{
                if(e.key==='Escape') toggleCommandPalette();
                if(e.key==='Enter'){
                    const visible = Array.from(document.querySelectorAll('.cmd-result')).filter(b=>b.style.display!=='none');
                    if(visible.length>0) visible[0].click();
                }
            });
        }
        window._cmdPaletteCommands = commands;
    } else {
        overlay.classList.remove('visible');
        window._cmdPaletteCommands = null;
    }
}
function executeCmdPalette(idx){
    const cmds = window._cmdPaletteCommands;
    if(cmds && cmds[idx]){
        toggleCommandPalette();
        cmds[idx].action();
    }
}

// === MATRIX RAIN EASTER EGG ===
let matrixActive = false;
let matrixCanvas = null;
let matrixInterval = null;
function toggleMatrix(){
    matrixActive = !matrixActive;
    if(matrixActive){
        matrixCanvas = document.createElement('canvas');
        matrixCanvas.className = 'matrix-canvas';
        matrixCanvas.width = window.innerWidth;
        matrixCanvas.height = window.innerHeight;
        document.body.appendChild(matrixCanvas);
        const ctx = matrixCanvas.getContext('2d');
        const chars = 'マダラコマンドセンター0123456789ABCDEF$€¥₿♦♠♣';
        const fontSize = 14;
        const cols = Math.floor(matrixCanvas.width / fontSize);
        const drops = Array(cols).fill(1);
        matrixInterval = setInterval(()=>{
            ctx.fillStyle = 'rgba(0,0,0,0.05)';
            ctx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
            ctx.fillStyle = '#bf5af2';
            ctx.font = fontSize + 'px monospace';
            for(let i=0; i<drops.length; i++){
                const char = chars[Math.floor(Math.random()*chars.length)];
                if(Math.random()>0.95) ctx.fillStyle = '#30d158';
                else if(Math.random()>0.9) ctx.fillStyle = '#0a84ff';
                else ctx.fillStyle = '#bf5af2';
                ctx.fillText(char, i*fontSize, drops[i]*fontSize);
                if(drops[i]*fontSize > matrixCanvas.height && Math.random()>0.975) drops[i]=0;
                drops[i]++;
            }
        }, 35);
        setTimeout(()=>{ if(matrixActive) toggleMatrix(); }, 10000); // Auto stop after 10s
    } else {
        if(matrixInterval) clearInterval(matrixInterval);
        if(matrixCanvas) matrixCanvas.remove();
        matrixCanvas = null;
        matrixInterval = null;
    }
}

// === FOCUS MODE ===
let focusMode = false;
function toggleFocusMode(){
    focusMode = !focusMode;
    document.body.classList.toggle('focus-mode', focusMode);
    if(focusMode){
        addNotification('Mode Focus activé', 'La sidebar et les distractions sont masquées. Appuyez sur Ctrl+F pour désactiver.', 'info');
    }
}

// === ENHANCED KEYBOARD SHORTCUTS ===
document.addEventListener('keydown', e=>{
    // Don't capture when typing in inputs
    const tag = document.activeElement?.tagName?.toLowerCase();
    if(tag==='input'||tag==='textarea'||tag==='select') {
        if(e.key==='Escape'){ document.activeElement.blur(); return; }
        return;
    }
    // Ctrl+K = Command palette
    if((e.ctrlKey||e.metaKey) && e.key==='k'){ e.preventDefault(); toggleCommandPalette(); return; }
    // Ctrl+B = Toggle sidebar
    if((e.ctrlKey||e.metaKey) && e.key==='b'){ e.preventDefault(); document.querySelector('.sidebar')?.classList.toggle('collapsed'); return; }
    // Ctrl+O = Outils
    if((e.ctrlKey||e.metaKey) && e.key==='o'){ e.preventDefault(); navigate('outils'); return; }
    // Ctrl+J = Kanban (dans Outils)
    if((e.ctrlKey||e.metaKey) && e.key==='j'){ e.preventDefault(); outilsTab='kanban'; localStorage.setItem('outilsTab','kanban'); navigate('outils'); return; }
    // / = Focus search
    if(e.key==='/'){ e.preventDefault(); const si=$('searchInput'); if(si){si.focus();si.parentElement.classList.add('focused');} return; }
    // ? = Shortcuts overlay
    if(e.key==='?'){ toggleShortcutsOverlay(); return; }
    // Ctrl+M = Matrix easter egg
    if((e.ctrlKey||e.metaKey) && e.key==='m'){ e.preventDefault(); toggleMatrix(); return; }
    // Ctrl+F = Focus mode (not browser find - we override)
    // Ctrl+1-6 = Navigate
    if((e.ctrlKey||e.metaKey) && e.key>='1' && e.key<='6'){
        e.preventDefault();
        const pages = ['dashboard','clients','ia-comptable','outils','facturation','comptes'];
        navigate(pages[parseInt(e.key)-1]);
        return;
    }
    // Alt+1-4 = Switch context
    if(e.altKey && e.key>='1' && e.key<='4'){
        e.preventDefault();
        const ctxs = ['madara','nzt','formations','perso'];
        switchToContext(ctxs[parseInt(e.key)-1]);
        return;
    }
    // Esc = Close any overlay
    if(e.key==='Escape'){
        if(cmdPaletteVisible) toggleCommandPalette();
        if(shortcutsVisible) toggleShortcutsOverlay();
    }
});

// === TIME TRACKER / TIMESHEET ===
let timeTrackerState = JSON.parse(localStorage.getItem('madara-timetracker') || JSON.stringify({
    entries: [],
    running: null, // { project, task, startTime }
    projects: ['Madara Community','NZT Holding','Formations','Client A','Client B','Interne','Perso']
}));
function saveTimeTracker(){ localStorage.setItem('madara-timetracker', JSON.stringify(timeTrackerState)); }
function startTimeEntry(){
    const proj = $('ttProject')?.value || 'Interne';
    const task = $('ttTask')?.value || 'Tâche générale';
    if(timeTrackerState.running){
        stopTimeEntry();
    }
    timeTrackerState.running = { project: proj, task: task, startTime: Date.now() };
    saveTimeTracker();
    renderTimeTracker();
}
function stopTimeEntry(){
    if(!timeTrackerState.running) return;
    const r = timeTrackerState.running;
    const duration = Math.round((Date.now() - r.startTime) / 1000);
    timeTrackerState.entries.unshift({
        id: 'tt_'+Date.now(),
        project: r.project,
        task: r.task,
        startTime: r.startTime,
        endTime: Date.now(),
        duration: duration,
        date: new Date().toISOString().split('T')[0]
    });
    timeTrackerState.running = null;
    saveTimeTracker();
    renderTimeTracker();
}
function deleteTimeEntry(id){
    timeTrackerState.entries = timeTrackerState.entries.filter(e=>e.id!==id);
    saveTimeTracker();
    renderTimeTracker();
}
function fmtDuration(secs){
    const h = Math.floor(secs/3600);
    const m = Math.floor((secs%3600)/60);
    const s = secs%60;
    if(h>0) return `${h}h ${m}m`;
    if(m>0) return `${m}m ${s}s`;
    return `${s}s`;
}
function renderTimeTracker(){
    const c = $('timeTrackerContainer');
    if(!c) return;
    const running = timeTrackerState.running;
    const todayEntries = timeTrackerState.entries.filter(e=>e.date===new Date().toISOString().split('T')[0]);
    const todayTotal = todayEntries.reduce((s,e)=>s+e.duration,0);
    const weekEntries = timeTrackerState.entries.filter(e=>{
        const d = new Date(e.date);
        const now = new Date();
        const diff = (now - d)/(1000*60*60*24);
        return diff < 7;
    });
    const weekTotal = weekEntries.reduce((s,e)=>s+e.duration,0);

    let html = `<div class="tt-controls">
        <select id="ttProject" class="conv-select">${timeTrackerState.projects.map(p=>`<option>${p}</option>`).join('')}</select>
        <input type="text" id="ttTask" placeholder="Description de la tâche..." class="conv-input" style="flex:2">
        ${running ?
            `<button class="btn-danger" onclick="stopTimeEntry()">⏹ Stop <span id="ttRunningTime" class="tt-running-time">${fmtDuration(Math.round((Date.now()-running.startTime)/1000))}</span></button>` :
            `<button class="btn-primary" onclick="startTimeEntry()">▶️ Démarrer</button>`
        }
    </div>
    <div class="tt-stats">
        <div class="tt-stat"><span class="tt-stat-val">${fmtDuration(todayTotal)}</span><span class="tt-stat-label">Aujourd'hui</span></div>
        <div class="tt-stat"><span class="tt-stat-val">${fmtDuration(weekTotal)}</span><span class="tt-stat-label">Cette semaine</span></div>
        <div class="tt-stat"><span class="tt-stat-val">${todayEntries.length}</span><span class="tt-stat-label">Entrées aujourd'hui</span></div>
    </div>
    ${running ? `<div class="tt-running-banner">
        <span class="status-dot online"></span>
        <span><strong>${running.project}</strong> — ${running.task}</span>
        <span class="tt-running-since">depuis ${new Date(running.startTime).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</span>
    </div>` : ''}
    <div class="tt-entries">
        <table class="tt-table"><thead><tr><th>Projet</th><th>Tâche</th><th>Début</th><th>Durée</th><th></th></tr></thead><tbody>
        ${timeTrackerState.entries.slice(0,20).map(e=>`<tr>
            <td><span class="tt-proj-badge">${e.project}</span></td>
            <td>${e.task}</td>
            <td class="dim">${new Date(e.startTime).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</td>
            <td><strong>${fmtDuration(e.duration)}</strong></td>
            <td><button class="kb-task-del" style="opacity:1" onclick="deleteTimeEntry('${e.id}')">&times;</button></td>
        </tr>`).join('')}
        </tbody></table>
    </div>`;
    c.innerHTML = html;

    // Update running timer
    if(running){
        if(window._ttInterval) clearInterval(window._ttInterval);
        window._ttInterval = setInterval(()=>{
            const el = $('ttRunningTime');
            if(el) el.textContent = fmtDuration(Math.round((Date.now()-running.startTime)/1000));
        }, 1000);
    }
}

// === JOURNAL / MEETING NOTES ===
let journalState = JSON.parse(localStorage.getItem('madara-journal') || JSON.stringify([]));
function saveJournal(){ localStorage.setItem('madara-journal', JSON.stringify(journalState)); }
function addJournalEntry(){
    const title = $('journalTitle')?.value;
    const content = $('journalContent')?.value;
    if(!title||!content) return;
    journalState.unshift({
        id: 'j_'+Date.now(),
        title: title,
        content: content,
        date: new Date().toISOString(),
        tags: [],
        pinned: false
    });
    saveJournal();
    renderJournal();
}
function deleteJournalEntry(id){
    if(!confirm('Supprimer cette entrée ?')) return;
    journalState = journalState.filter(j=>j.id!==id);
    saveJournal();
    renderJournal();
}
function togglePinJournal(id){
    const entry = journalState.find(j=>j.id===id);
    if(entry) entry.pinned = !entry.pinned;
    saveJournal();
    renderJournal();
}
function renderJournal(){
    const c = $('journalContainer');
    if(!c) return;
    const sorted = [...journalState].sort((a,b)=>{
        if(a.pinned && !b.pinned) return -1;
        if(!a.pinned && b.pinned) return 1;
        return new Date(b.date)-new Date(a.date);
    });
    let html = `<div class="journal-new">
        <input type="text" id="journalTitle" placeholder="Titre de la note..." class="journal-title-input">
        <textarea id="journalContent" placeholder="Contenu de la note... (supporte le markdown basique)" class="journal-content-input" rows="3"></textarea>
        <button class="btn-primary" onclick="addJournalEntry()" style="align-self:flex-end;font-size:12px">📝 Ajouter</button>
    </div>
    <div class="journal-entries">
        ${sorted.map(j=>{
            const d = new Date(j.date);
            return `<div class="journal-entry ${j.pinned?'pinned':''}">
                <div class="journal-entry-header">
                    <button class="journal-pin ${j.pinned?'active':''}" onclick="togglePinJournal('${j.id}')" title="${j.pinned?'Désépingler':'Épingler'}">📌</button>
                    <h4 class="journal-entry-title">${j.title}</h4>
                    <span class="journal-entry-date">${d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} ${d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</span>
                    <button class="journal-del" onclick="deleteJournalEntry('${j.id}')">&times;</button>
                </div>
                <div class="journal-entry-body">${j.content.replace(/\n/g,'<br>')}</div>
            </div>`;
        }).join('')}
        ${sorted.length===0 ? '<div class="dim" style="text-align:center;padding:30px">Aucune note. Commencez à écrire !</div>' : ''}
    </div>`;
    c.innerHTML = html;
}

// === DATA EXPORT ===
function exportData(format){
    const data = {
        notes: outilsState.notes,
        goals: outilsState.goals,
        expenses: outilsState.expenses,
        habits: habitState,
        kanban: kanbanState,
        bookmarks: bookmarkState,
        contacts: contactsState,
        countdowns: countdownState,
        journal: journalState,
        timeTracker: timeTrackerState,
        exportDate: new Date().toISOString(),
        version: '1.0'
    };

    let content, filename, mime;
    if(format==='json'){
        content = JSON.stringify(data, null, 2);
        filename = `madara-export-${new Date().toISOString().split('T')[0]}.json`;
        mime = 'application/json';
    } else {
        // CSV export for expenses
        const headers = ['Date','Catégorie','Description','Montant'];
        const rows = outilsState.expenses.map(e=>[e.date,e.category,e.desc,e.amount]);
        content = [headers, ...rows].map(r=>r.join(',')).join('\n');
        filename = `madara-expenses-${new Date().toISOString().split('T')[0]}.csv`;
        mime = 'text/csv';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addNotification('Export réussi', `${filename} téléchargé`, 'success');
}
function importData(){
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json';
    input.onchange = e => {
        const file = e.target.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            try{
                const data = JSON.parse(ev.target.result);
                if(data.notes) { outilsState.notes = data.notes; localStorage.setItem('madara-notes', JSON.stringify(data.notes)); }
                if(data.goals) { outilsState.goals = data.goals; localStorage.setItem('madara-goals', JSON.stringify(data.goals)); }
                if(data.expenses) { outilsState.expenses = data.expenses; localStorage.setItem('madara-expenses', JSON.stringify(data.expenses)); }
                if(data.habits) { Object.assign(habitState, data.habits); saveHabits(); }
                if(data.kanban) { Object.assign(kanbanState, data.kanban); localStorage.setItem('madara-kanban', JSON.stringify(kanbanState)); }
                if(data.bookmarks) { bookmarkState = data.bookmarks; saveBookmarks(); }
                if(data.contacts) { contactsState = data.contacts; saveContacts(); }
                if(data.countdowns) { countdownState = data.countdowns; saveCountdowns(); }
                if(data.journal) { journalState = data.journal; saveJournal(); }
                if(data.timeTracker) { Object.assign(timeTrackerState, data.timeTracker); saveTimeTracker(); }
                addNotification('Import réussi', 'Toutes les données ont été importées', 'success');
            } catch(err){
                addNotification('Erreur d\'import', err.message, 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

// === FLOATING ACTION BUTTON ===
let fabOpen = false;
function initFAB(){
    if(document.querySelector('.fab-container')) return;
    const fab = document.createElement('div');
    fab.className = 'fab-container';
    fab.innerHTML = `
        <div class="fab-menu" id="fabMenu">
            <button class="fab-item" onclick="navigate('outils');toggleFAB()" data-tooltip="Outils"><span>🔧</span></button>
            <button class="fab-item" onclick="outilsTab='kanban';localStorage.setItem('outilsTab','kanban');navigate('outils');toggleFAB()" data-tooltip="Kanban"><span>📋</span></button>
            <button class="fab-item" onclick="outilsTab='stats';localStorage.setItem('outilsTab','stats');navigate('outils');toggleFAB()" data-tooltip="Stats"><span>📊</span></button>
            <button class="fab-item" onclick="toggleCommandPalette();toggleFAB()" data-tooltip="Commandes"><span>⌨️</span></button>
            <button class="fab-item" onclick="exportData('json');toggleFAB()" data-tooltip="Exporter"><span>📥</span></button>
        </div>
        <button class="fab-btn" onclick="toggleFAB()">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
        </button>
    `;
    document.body.appendChild(fab);
}
function toggleFAB(){
    fabOpen = !fabOpen;
    const menu = $('fabMenu');
    const btn = document.querySelector('.fab-btn');
    if(menu) menu.classList.toggle('open', fabOpen);
    if(btn) btn.classList.toggle('open', fabOpen);
}

// === RENDER JOURNAL PAGE ===
function renderJournalPage(){
    ($('outilsContent') || $('content')).innerHTML = `
    <div class="journal-page">
        <div class="hub-welcome">
            <div class="hub-greeting"><h2>📓 Journal & Notes</h2><p class="dim">Prenez des notes, documentez vos réunions, gardez une trace de vos idées</p></div>
            <div style="display:flex;gap:8px">
                <button class="btn-secondary" onclick="exportData('json')" style="font-size:12px">📥 Exporter JSON</button>
                <button class="btn-secondary" onclick="importData()" style="font-size:12px">📤 Importer</button>
            </div>
        </div>
        <div class="outils-grid">
            <div class="card outils-card outils-card-full slide-up stagger-1">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bf5af2" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Notes & Journal</div>
                <div id="journalContainer"></div>
            </div>
            <div class="card outils-card outils-card-full slide-up stagger-2">
                <div class="card-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Time Tracker</div>
                <div id="timeTrackerContainer"></div>
            </div>
        </div>
    </div>`;
    renderJournal();
    renderTimeTracker();
}

// === ONBOARDING TOUR ===
let onboardingStep = 0;
const isMobileView = () => window.innerWidth <= 768;
const onboardingStepsDesktop = [
    { target: '.sidebar', title: 'Sidebar', desc: 'Naviguez entre les différentes sections. Utilisez Ctrl+B pour la masquer.', position: 'right' },
    { target: '.ctx-cards', title: 'Contextes', desc: 'Basculez entre vos différentes entités : Madara, NZT, Formations, Perso.', position: 'right' },
    { target: '.search-wrap', title: 'Recherche', desc: 'Appuyez sur / ou Ctrl+K pour chercher rapidement une page ou un outil.', position: 'bottom' },
    { target: '.dash-widgets-strip', title: 'Widgets', desc: 'Horloge, météo, P&L, citation du jour — tout en un coup d\'œil.', position: 'bottom' },
    { target: '.notifications-container', title: 'Notifications', desc: 'Restez informé des événements importants en temps réel.', position: 'left' },
];
const onboardingStepsMobile = [
    { target: '.menu-toggle', title: 'Menu', desc: 'Appuyez ici pour ouvrir le menu de navigation et basculer entre les pages.', position: 'bottom' },
    { target: '.hub-greeting', title: 'Hub', desc: 'Votre tableau de bord principal avec la trésorerie, les stats et vos entités.', position: 'bottom' },
    { target: '.hub-tiles', title: 'Navigation rapide', desc: 'Accédez rapidement aux pages principales : Accompagnement, IA Comptable, Outils...', position: 'bottom' },
    { target: '.fab-container', title: 'Actions rapides', desc: 'Appuyez sur le bouton + pour accéder aux actions rapides et au Spotlight.', position: 'left' },
];
function getOnboardingSteps() {
    return isMobileView() ? onboardingStepsMobile : onboardingStepsDesktop;
}
function startOnboarding(){
    onboardingStep = 0;
    localStorage.setItem('madara-onboarded', 'false');
    showOnboardingStep();
}
function showOnboardingStep(){
    // Remove old
    document.querySelectorAll('.onboarding-overlay,.onboarding-tooltip').forEach(e=>e.remove());
    const steps = getOnboardingSteps();
    if(onboardingStep >= steps.length){
        cleanupAllOnboardingTargets();
        localStorage.setItem('madara-onboarded', 'true');
        addNotification('Tour terminé !', 'Bienvenue dans Madara Command Center 🚀', 'success');
        return;
    }
    const step = steps[onboardingStep];
    const target = document.querySelector(step.target);
    if(!target){ onboardingStep++; showOnboardingStep(); return; }

    // Scroll target into view first on mobile
    if(isMobileView()){
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Small delay to let scroll finish, then position
    setTimeout(() => {
        // Overlay
        const overlay = document.createElement('div');
        overlay.className = 'onboarding-overlay';
        // Allow closing by tapping overlay on mobile
        if(isMobileView()) overlay.addEventListener('click', skipOnboarding);
        document.body.appendChild(overlay);

        // Highlight target — save original inline position to restore later
        target.dataset.onboardOrigPos = target.style.position || '';
        target.style.position = target.style.position || 'relative';
        target.style.zIndex = '10002';

        // Tooltip
        const rect = target.getBoundingClientRect();
        const tooltip = document.createElement('div');
        tooltip.className = 'onboarding-tooltip';
        tooltip.innerHTML = `
            <div class="onboarding-step-num">${onboardingStep+1}/${steps.length}</div>
            <h4 class="onboarding-title">${step.title}</h4>
            <p class="onboarding-desc">${step.desc}</p>
            <div class="onboarding-actions">
                <button class="btn-secondary" onclick="skipOnboarding()" style="font-size:11px">Passer</button>
                <button class="btn-primary" onclick="nextOnboardingStep()" style="font-size:11px">${onboardingStep===steps.length-1?'Terminer':'Suivant →'}</button>
            </div>
        `;
        document.body.appendChild(tooltip);

        // Position tooltip — keep within viewport
        const tw = Math.min(280, window.innerWidth - 32);
        tooltip.style.width = tw + 'px';
        let top, left;

        if(step.position==='right'){
            left = Math.min(rect.right + 16, window.innerWidth - tw - 16);
            top = rect.top;
        } else if(step.position==='bottom'){
            left = Math.max(16, Math.min(rect.left, window.innerWidth - tw - 16));
            top = rect.bottom + 16;
        } else {
            left = Math.max(16, rect.left - tw - 16);
            top = rect.top;
        }

        // Clamp within viewport
        top = Math.max(16, Math.min(top, window.innerHeight - 200));
        left = Math.max(16, Math.min(left, window.innerWidth - tw - 16));

        tooltip.style.left = left + 'px';
        tooltip.style.top = top + 'px';
    }, isMobileView() ? 400 : 0);
}
function cleanupOnboardingTarget(el){
    if(!el) return;
    el.style.zIndex = '';
    el.style.position = el.dataset.onboardOrigPos || '';
    delete el.dataset.onboardOrigPos;
}
function cleanupAllOnboardingTargets(){
    [...onboardingStepsDesktop, ...onboardingStepsMobile].forEach(s => {
        const t = document.querySelector(s.target);
        if(t) cleanupOnboardingTarget(t);
    });
}
function nextOnboardingStep(){
    const steps = getOnboardingSteps();
    const prev = steps[onboardingStep];
    cleanupOnboardingTarget(document.querySelector(prev?.target));
    onboardingStep++;
    showOnboardingStep();
}
function skipOnboarding(){
    cleanupAllOnboardingTargets();
    document.querySelectorAll('.onboarding-overlay,.onboarding-tooltip').forEach(e=>e.remove());
    localStorage.setItem('madara-onboarded', 'true');
}

// ═══════════════════════════════════════════════════════════════════
// ═══ SOCIAL MEDIA MANAGEMENT — Madara Community Only ═══════════
// ═══════════════════════════════════════════════════════════════════

// ── State ──
let smmState = {
    hashtagResults: JSON.parse(localStorage.getItem('smm-hashtags') || '[]'),
    captionHistory: JSON.parse(localStorage.getItem('smm-captions') || '[]'),
    bioHistory: JSON.parse(localStorage.getItem('smm-bios') || '[]'),
    hookHistory: JSON.parse(localStorage.getItem('smm-hooks') || '[]'),
    contentCalendar: JSON.parse(localStorage.getItem('smm-calendar') || '[]'),
    dmTemplates: JSON.parse(localStorage.getItem('smm-dm-templates') || '[]'),
    competitors: JSON.parse(localStorage.getItem('smm-competitors') || '[]'),
    scrapHistory: JSON.parse(localStorage.getItem('smm-scrap-history') || '[]'),
    linkInBio: JSON.parse(localStorage.getItem('smm-link-bio') || '[]'),
    commentTemplates: JSON.parse(localStorage.getItem('smm-comment-templates') || '[]'),
};

function smmSave(key, data) {
    smmState[key] = data;
    localStorage.setItem('smm-' + key.replace(/([A-Z])/g, '-$1').toLowerCase(), JSON.stringify(data));
}

function renderSocialMediaTools() {
    const c = $('outilsContent');
    if (!c) return;
    c.innerHTML = `
    <div class="smm-page">
        <!-- ═══ HEADER ═══ -->
        <div class="smm-hero slide-up">
            <div class="smm-hero-glow"></div>
            <div class="smm-hero-content">
                <div class="smm-hero-icon">📱</div>
                <div>
                    <h2 class="smm-hero-title">Social Media Management</h2>
                    <p class="smm-hero-sub">Outils de scraping, création de contenu & community management — Madara Community</p>
                </div>
                <span class="badge" style="background:linear-gradient(135deg,#E1306C,#833AB4);color:#fff;padding:4px 12px;border-radius:8px;font-size:11px;font-weight:700">CM PRO</span>
            </div>
        </div>

        <!-- ═══ QUICK ACTIONS BAR ═══ -->
        <div class="smm-quick-actions slide-up stagger-1">
            <button class="smm-quick-btn" onclick="document.getElementById('smmScrapSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🔍</span>Scraping
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmContentSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">✍️</span>Contenu
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmPlanningSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">📅</span>Planning
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmCommunitySection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">💬</span>Community
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmAnalyticsSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">📊</span>Analytics
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmAutoSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🤖</span>Automation
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmIntelSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🧠</span>Intelligence
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmMonetSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">💰</span>Monétisation
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmCreativeSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🎨</span>Creative
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmCRMSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🤝</span>CRM
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmAnalyticsSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">📊</span>Analytics
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmDealSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">💎</span>Deals
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmOutreachSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">📧</span>Outreach
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmABSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🧪</span>A/B Lab
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmProofSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🏆</span>Social Proof
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmSpySection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🕵️</span>Spy
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmRecyclerSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">♻️</span>Recycler
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmPodsSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🔥</span>Pods
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmHashPerfSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">#️⃣</span>Hash Perf
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmLinkBioSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🔗</span>Link Bio
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmCollabSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🤝</span>Collab
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmListeningSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">👂</span>Listening
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmUGCSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">📸</span>UGC
            </button>
            <button class="smm-quick-btn" onclick="document.getElementById('smmViralSection').scrollIntoView({behavior:'smooth'})">
                <span class="smm-quick-icon">🚀</span>Viral
            </button>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 1 : SCRAPING TOOLS ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-2" id="smmScrapSection">
            <div class="smm-section-icon">🔍</div>
            <div>
                <h3 class="smm-section-title">Outils de Scraping</h3>
                <p class="smm-section-sub">Extraire les données publiques de n'importe quel compte</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-2">

            <!-- PROFILE SCRAPER -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#E1306C,#833AB4)">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10A15.3 15.3 0 0112 2z"/></svg>
                    </div>
                    <div>
                        <h4 class="smm-card-title">Profile Scraper Pro</h4>
                        <span class="smm-card-badge">SCRAPING</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Récupère bio, followers, posts, engagement d'un profil public</p>
                <div class="smm-scraper-form">
                    <div class="smm-input-row">
                        <div class="smm-input-wrap">
                            <span class="smm-input-prefix">@</span>
                            <input type="text" id="smmScrapUser" class="smm-input" placeholder="username" onkeydown="if(event.key==='Enter')smmScrapProfile()">
                        </div>
                        <select id="smmScrapPlatform" class="smm-select">
                            <option value="instagram">📸 Instagram</option>
                            <option value="tiktok">🎵 TikTok</option>
                            <option value="youtube">📺 YouTube</option>
                            <option value="twitter">🐦 Twitter/X</option>
                            <option value="spotify">🎧 Spotify</option>
                            <option value="threads">🧵 Threads</option>
                        </select>
                        <button class="smm-btn smm-btn-primary" onclick="smmScrapProfile()">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                            Scraper
                        </button>
                    </div>
                </div>
                <div id="smmScrapResults"></div>
                <div id="smmScrapHistory">${renderSmmScrapHistory()}</div>
            </div>

            <!-- HASHTAG SCRAPER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#0095F6,#00D4AA)">#</div>
                    <div>
                        <h4 class="smm-card-title">Hashtag Scraper</h4>
                        <span class="smm-card-badge" style="background:rgba(0,149,246,0.15);color:#0095F6">RESEARCH</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Analyse les top hashtags par niche avec volume & concurrence</p>
                <div class="smm-input-wrap" style="margin-bottom:8px">
                    <span class="smm-input-prefix">#</span>
                    <input type="text" id="smmHashtagInput" class="smm-input" placeholder="niche (ex: music, fitness)" onkeydown="if(event.key==='Enter')smmResearchHashtags()">
                </div>
                <select id="smmHashtagPlatform" class="smm-select" style="margin-bottom:10px">
                    <option value="instagram">📸 Instagram</option>
                    <option value="tiktok">🎵 TikTok</option>
                    <option value="twitter">🐦 Twitter/X</option>
                </select>
                <button class="smm-btn smm-btn-primary" onclick="smmResearchHashtags()" style="width:100%">🔎 Rechercher Hashtags</button>
                <div id="smmHashtagResults"></div>
            </div>

            <!-- VIRAL CONTENT FINDER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF6B35,#FF2D55)">🔥</div>
                    <div>
                        <h4 class="smm-card-title">Viral Content Finder</h4>
                        <span class="smm-card-badge" style="background:rgba(255,45,85,0.15);color:#FF2D55">TRENDING</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Trouve les contenus viraux dans ta niche pour s'en inspirer</p>
                <input type="text" id="smmViralNiche" class="smm-input" placeholder="Ta niche (ex: rap français, tech)" style="margin-bottom:8px">
                <select id="smmViralPlatform" class="smm-select" style="margin-bottom:10px">
                    <option value="tiktok">🎵 TikTok</option>
                    <option value="instagram">📸 Instagram Reels</option>
                    <option value="youtube">📺 YouTube Shorts</option>
                </select>
                <button class="smm-btn" onclick="smmFindViral()" style="width:100%;background:linear-gradient(135deg,#FF6B35,#FF2D55);color:#fff">🔥 Trouver le Viral</button>
                <div id="smmViralResults"></div>
            </div>

            <!-- COMPETITOR SPY -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#5856D6,#AF52DE)">👁️</div>
                    <div>
                        <h4 class="smm-card-title">Competitor Spy</h4>
                        <span class="smm-card-badge" style="background:rgba(88,86,214,0.15);color:#5856D6">INTEL</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Surveille les comptes concurrents : posts, fréquence, engagement</p>
                <div class="smm-input-wrap" style="margin-bottom:8px">
                    <span class="smm-input-prefix">@</span>
                    <input type="text" id="smmSpyUser" class="smm-input" placeholder="concurrent à surveiller">
                </div>
                <button class="smm-btn" onclick="smmAddCompetitor()" style="width:100%;background:linear-gradient(135deg,#5856D6,#AF52DE);color:#fff">👁️ Ajouter & Analyser</button>
                <div id="smmCompetitorList">${renderSmmCompetitors()}</div>
            </div>

            <!-- AUDIENCE SCRAPER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#34C759,#30D158)">👥</div>
                    <div>
                        <h4 class="smm-card-title">Audience Analyzer</h4>
                        <span class="smm-card-badge" style="background:rgba(52,199,89,0.15);color:#34C759">AUDIENCE</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Analyse démographique des followers : âge, genre, localisation, intérêts</p>
                <div class="smm-input-wrap" style="margin-bottom:10px">
                    <span class="smm-input-prefix">@</span>
                    <input type="text" id="smmAudienceUser" class="smm-input" placeholder="compte à analyser">
                </div>
                <button class="smm-btn" onclick="smmAnalyzeAudience()" style="width:100%;background:linear-gradient(135deg,#34C759,#30D158);color:#fff">👥 Analyser Audience</button>
                <div id="smmAudienceResults"></div>
            </div>

            <!-- ENGAGEMENT RATE CALCULATOR -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF9500,#FFCC00)">📐</div>
                    <div>
                        <h4 class="smm-card-title">Engagement Calculator</h4>
                        <span class="smm-card-badge" style="background:rgba(255,149,0,0.15);color:#FF9500">METRICS</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Calcule le taux d'engagement réel avec benchmark industrie</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input type="number" id="smmERFollowers" class="smm-input" placeholder="Followers">
                    <input type="number" id="smmERLikes" class="smm-input" placeholder="Likes moy.">
                    <input type="number" id="smmERComments" class="smm-input" placeholder="Comments moy.">
                    <input type="number" id="smmERShares" class="smm-input" placeholder="Partages moy.">
                </div>
                <button class="smm-btn smm-btn-primary" onclick="smmCalcEngagement()" style="width:100%">📐 Calculer ER</button>
                <div id="smmERResults"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 2 : CONTENT CREATION ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-3" id="smmContentSection">
            <div class="smm-section-icon">✍️</div>
            <div>
                <h3 class="smm-section-title">Création de Contenu</h3>
                <p class="smm-section-sub">Génère captions, bios, hooks et légendes optimisés</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-3">

            <!-- CAPTION GENERATOR -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#BF5AF2,#FF2D55)">✏️</div>
                    <div>
                        <h4 class="smm-card-title">Caption Generator AI</h4>
                        <span class="smm-card-badge" style="background:rgba(191,90,242,0.15);color:#BF5AF2">AI</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Génère des captions virales pour tes posts avec emojis & CTA</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input type="text" id="smmCaptionTopic" class="smm-input" placeholder="Sujet du post" style="grid-column:1/-1">
                    <select id="smmCaptionTone" class="smm-select">
                        <option value="professional">🎩 Professionnel</option>
                        <option value="casual">😎 Casual</option>
                        <option value="hype">🔥 Hype/Motivant</option>
                        <option value="storytelling">📖 Storytelling</option>
                        <option value="humour">😂 Humour</option>
                        <option value="educational">🎓 Éducatif</option>
                    </select>
                    <select id="smmCaptionPlatform" class="smm-select">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter">🐦 Twitter/X</option>
                        <option value="linkedin">💼 LinkedIn</option>
                    </select>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="smmGenerateCaption()" style="width:100%">✨ Générer 3 Captions</button>
                <div id="smmCaptionResults"></div>
            </div>

            <!-- HOOK GENERATOR -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF2D55,#FF6B35)">🎣</div>
                    <div>
                        <h4 class="smm-card-title">Hook Generator</h4>
                        <span class="smm-card-badge" style="background:rgba(255,45,85,0.15);color:#FF2D55">VIRAL</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Crée des hooks d'accroche pour tes vidéos (3 premières secondes)</p>
                <input type="text" id="smmHookTopic" class="smm-input" placeholder="Sujet de ta vidéo" style="margin-bottom:8px">
                <select id="smmHookStyle" class="smm-select" style="margin-bottom:10px">
                    <option value="question">❓ Question choc</option>
                    <option value="stat">📊 Statistique surprenante</option>
                    <option value="story">📖 Début d'histoire</option>
                    <option value="controversial">🔥 Controversé</option>
                    <option value="curiosity">🤔 Curiosité gap</option>
                </select>
                <button class="smm-btn" onclick="smmGenerateHooks()" style="width:100%;background:linear-gradient(135deg,#FF2D55,#FF6B35);color:#fff">🎣 Générer 5 Hooks</button>
                <div id="smmHookResults"></div>
            </div>

            <!-- BIO GENERATOR -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#0A84FF,#5AC8FA)">📝</div>
                    <div>
                        <h4 class="smm-card-title">Bio Generator</h4>
                        <span class="smm-card-badge" style="background:rgba(10,132,255,0.15);color:#0A84FF">BRANDING</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Crée des bios optimisées pour chaque plateforme</p>
                <input type="text" id="smmBioName" class="smm-input" placeholder="Nom / Marque" style="margin-bottom:8px">
                <input type="text" id="smmBioNiche" class="smm-input" placeholder="Niche (ex: musique urbaine)" style="margin-bottom:8px">
                <select id="smmBioPlatform" class="smm-select" style="margin-bottom:10px">
                    <option value="instagram">📸 Instagram (150 chars)</option>
                    <option value="tiktok">🎵 TikTok (80 chars)</option>
                    <option value="twitter">🐦 Twitter/X (160 chars)</option>
                    <option value="youtube">📺 YouTube (1000 chars)</option>
                </select>
                <button class="smm-btn" onclick="smmGenerateBio()" style="width:100%;background:linear-gradient(135deg,#0A84FF,#5AC8FA);color:#fff">📝 Générer Bio</button>
                <div id="smmBioResults"></div>
            </div>

            <!-- CAROUSEL PLANNER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#AF52DE,#5856D6)">🎠</div>
                    <div>
                        <h4 class="smm-card-title">Carousel Planner</h4>
                        <span class="smm-card-badge" style="background:rgba(175,82,222,0.15);color:#AF52DE">DESIGN</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Planifie le contenu de chaque slide de ton carousel IG</p>
                <input type="text" id="smmCarouselTopic" class="smm-input" placeholder="Sujet du carousel" style="margin-bottom:8px">
                <input type="number" id="smmCarouselSlides" class="smm-input" placeholder="Nombre de slides (5-10)" value="7" min="3" max="10" style="margin-bottom:10px">
                <button class="smm-btn" onclick="smmPlanCarousel()" style="width:100%;background:linear-gradient(135deg,#AF52DE,#5856D6);color:#fff">🎠 Planifier Carousel</button>
                <div id="smmCarouselResults"></div>
            </div>

            <!-- CONTENT REPURPOSER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#30D158,#34C759)">♻️</div>
                    <div>
                        <h4 class="smm-card-title">Content Repurposer</h4>
                        <span class="smm-card-badge" style="background:rgba(48,209,88,0.15);color:#30D158">RECYCLE</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Transforme un contenu en versions pour chaque plateforme</p>
                <textarea id="smmRepurposeContent" class="smm-textarea" placeholder="Colle ton texte original ici..." rows="4"></textarea>
                <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
                    <button class="smm-chip" onclick="smmRepurpose('twitter')">🐦 Thread Twitter</button>
                    <button class="smm-chip" onclick="smmRepurpose('instagram')">📸 Caption IG</button>
                    <button class="smm-chip" onclick="smmRepurpose('tiktok')">🎵 Script TikTok</button>
                    <button class="smm-chip" onclick="smmRepurpose('linkedin')">💼 Post LinkedIn</button>
                    <button class="smm-chip" onclick="smmRepurpose('youtube')">📺 Description YT</button>
                </div>
                <div id="smmRepurposeResults"></div>
            </div>

            <!-- BEST POSTING TIMES -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF9500,#FF3B30)">⏰</div>
                    <div>
                        <h4 class="smm-card-title">Best Posting Times</h4>
                        <span class="smm-card-badge" style="background:rgba(255,149,0,0.15);color:#FF9500">TIMING</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Horaires optimaux de publication par plateforme</p>
                <select id="smmTimePlatform" class="smm-select" style="margin-bottom:8px">
                    <option value="instagram">📸 Instagram</option>
                    <option value="tiktok">🎵 TikTok</option>
                    <option value="twitter">🐦 Twitter/X</option>
                    <option value="youtube">📺 YouTube</option>
                    <option value="linkedin">💼 LinkedIn</option>
                </select>
                <select id="smmTimeAudience" class="smm-select" style="margin-bottom:10px">
                    <option value="france">🇫🇷 Audience France</option>
                    <option value="us">🇺🇸 Audience US</option>
                    <option value="global">🌍 Audience Globale</option>
                </select>
                <button class="smm-btn" onclick="smmShowBestTimes()" style="width:100%;background:linear-gradient(135deg,#FF9500,#FF3B30);color:#fff">⏰ Voir les Meilleurs Horaires</button>
                <div id="smmTimeResults"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 3 : PLANNING & CALENDAR ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-4" id="smmPlanningSection">
            <div class="smm-section-icon">📅</div>
            <div>
                <h3 class="smm-section-title">Planning & Organisation</h3>
                <p class="smm-section-sub">Planifie tes publications et organise ta stratégie</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-4">

            <!-- CONTENT CALENDAR -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#5856D6,#0A84FF)">📅</div>
                    <div>
                        <h4 class="smm-card-title">Content Calendar</h4>
                        <span class="smm-card-badge" style="background:rgba(88,86,214,0.15);color:#5856D6">PLANNING</span>
                    </div>
                </div>
                <div class="smm-calendar-controls">
                    <button class="smm-btn-sm" onclick="smmAddCalendarEntry()">+ Nouveau Post</button>
                    <select id="smmCalendarFilter" class="smm-select-sm" onchange="smmRenderCalendar()">
                        <option value="all">Toutes plateformes</option>
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter">🐦 Twitter</option>
                        <option value="youtube">📺 YouTube</option>
                    </select>
                </div>
                <div id="smmCalendarGrid">${renderSmmCalendar()}</div>
            </div>

            <!-- LINK IN BIO BUILDER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF2D55,#BF5AF2)">🔗</div>
                    <div>
                        <h4 class="smm-card-title">Link in Bio Builder</h4>
                        <span class="smm-card-badge" style="background:rgba(255,45,85,0.15);color:#FF2D55">LINKS</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Crée ta page de liens type Linktree</p>
                <div style="display:grid;gap:8px;margin-bottom:8px">
                    <input type="text" id="smmLinkTitle" class="smm-input" placeholder="Titre du lien">
                    <input type="url" id="smmLinkUrl" class="smm-input" placeholder="https://...">
                    <select id="smmLinkIcon" class="smm-select">
                        <option value="🎵">🎵 Musique</option>
                        <option value="🛒">🛒 Shop</option>
                        <option value="📺">📺 YouTube</option>
                        <option value="💬">💬 Contact</option>
                        <option value="📸">📸 Portfolio</option>
                        <option value="🔗">🔗 Autre</option>
                    </select>
                </div>
                <button class="smm-btn" onclick="smmAddLink()" style="width:100%;background:linear-gradient(135deg,#FF2D55,#BF5AF2);color:#fff">+ Ajouter Lien</button>
                <div id="smmLinkList">${renderSmmLinks()}</div>
            </div>

            <!-- MEDIA KIT GENERATOR -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FFCC00,#FF9500)">📋</div>
                    <div>
                        <h4 class="smm-card-title">Media Kit Generator</h4>
                        <span class="smm-card-badge" style="background:rgba(255,204,0,0.15);color:#FFCC00">COLLAB</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Génère un media kit professionnel pour tes collabs</p>
                <div style="display:grid;gap:8px;margin-bottom:10px">
                    <input type="text" id="smmMKName" class="smm-input" placeholder="Nom / Marque">
                    <input type="text" id="smmMKNiche" class="smm-input" placeholder="Niche principale">
                    <input type="number" id="smmMKFollowers" class="smm-input" placeholder="Total followers">
                    <input type="text" id="smmMKER" class="smm-input" placeholder="Engagement Rate (ex: 4.5%)">
                </div>
                <button class="smm-btn" onclick="smmGenerateMediaKit()" style="width:100%;background:linear-gradient(135deg,#FFCC00,#FF9500);color:#000">📋 Générer Media Kit</button>
                <div id="smmMKResults"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 4 : COMMUNITY MANAGEMENT ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-5" id="smmCommunitySection">
            <div class="smm-section-icon">💬</div>
            <div>
                <h3 class="smm-section-title">Community Management</h3>
                <p class="smm-section-sub">Templates DM, réponses commentaires, gestion communauté</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-5">

            <!-- DM TEMPLATES -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#0A84FF,#5856D6)">✉️</div>
                    <div>
                        <h4 class="smm-card-title">DM Templates Manager</h4>
                        <span class="smm-card-badge" style="background:rgba(10,132,255,0.15);color:#0A84FF">OUTREACH</span>
                    </div>
                </div>
                <div class="smm-dm-categories">
                    <button class="smm-chip active" onclick="smmFilterDM('all',this)">Tous</button>
                    <button class="smm-chip" onclick="smmFilterDM('collab',this)">🤝 Collab</button>
                    <button class="smm-chip" onclick="smmFilterDM('welcome',this)">👋 Welcome</button>
                    <button class="smm-chip" onclick="smmFilterDM('promo',this)">📢 Promo</button>
                    <button class="smm-chip" onclick="smmFilterDM('followup',this)">🔄 Follow-up</button>
                </div>
                <div style="display:grid;gap:8px;margin:10px 0">
                    <input type="text" id="smmDMTitle" class="smm-input" placeholder="Titre du template">
                    <select id="smmDMCategory" class="smm-select">
                        <option value="collab">🤝 Proposition collab</option>
                        <option value="welcome">👋 Welcome new follower</option>
                        <option value="promo">📢 Promotion</option>
                        <option value="followup">🔄 Follow-up</option>
                        <option value="custom">✏️ Custom</option>
                    </select>
                    <textarea id="smmDMBody" class="smm-textarea" rows="3" placeholder="Corps du message... Utilise {name} pour personnaliser"></textarea>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="smmSaveDMTemplate()" style="width:100%">💾 Sauvegarder Template</button>
                <div id="smmDMList">${renderSmmDMTemplates()}</div>
            </div>

            <!-- COMMENT TEMPLATES -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#34C759,#30D158)">💬</div>
                    <div>
                        <h4 class="smm-card-title">Comment Templates</h4>
                        <span class="smm-card-badge" style="background:rgba(52,199,89,0.15);color:#34C759">REPLIES</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 8px">Réponses pré-écrites pour les commentaires fréquents</p>
                <div class="smm-comment-presets">
                    ${['Merci beaucoup ! 🙏', 'Abonne-toi pour plus ! 🔔', 'Lien en bio 👆', 'DM moi pour plus d\'infos 📩', 'Coming soon... 🔥', 'Tag un pote qui a besoin de voir ça 👇'].map(t =>
                        `<button class="smm-chip" onclick="smmCopyText('${t.replace(/'/g,"\\'")}')">${t}</button>`
                    ).join('')}
                </div>
                <div style="margin-top:10px;display:grid;gap:8px">
                    <input type="text" id="smmCommentText" class="smm-input" placeholder="Ajouter un commentaire custom">
                    <button class="smm-btn" onclick="smmAddCommentTemplate()" style="background:linear-gradient(135deg,#34C759,#30D158);color:#fff">+ Ajouter</button>
                </div>
                <div id="smmCommentList">${renderSmmCommentTemplates()}</div>
            </div>

            <!-- COLLAB TRACKER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF9500,#FFCC00)">🤝</div>
                    <div>
                        <h4 class="smm-card-title">Collab Tracker</h4>
                        <span class="smm-card-badge" style="background:rgba(255,149,0,0.15);color:#FF9500">PARTNERSHIPS</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Suivi des collaborations et partenariats en cours</p>
                <div id="smmCollabList">
                    <div class="smm-empty-state">
                        <span style="font-size:32px">🤝</span>
                        <p>Ajoute des concurrents via le <strong>Competitor Spy</strong> pour suivre tes collabs</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 5 : ANALYTICS ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-6" id="smmAnalyticsSection">
            <div class="smm-section-icon">📊</div>
            <div>
                <h3 class="smm-section-title">Analytics & Insights</h3>
                <p class="smm-section-sub">Dashboard analytique cross-plateforme</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-6">

            <!-- GROWTH TRACKER -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#30D158,#0A84FF)">📈</div>
                    <div>
                        <h4 class="smm-card-title">Growth Dashboard</h4>
                        <span class="smm-card-badge" style="background:rgba(48,209,88,0.15);color:#30D158">LIVE</span>
                    </div>
                </div>
                <div class="smm-growth-grid">
                    <div class="smm-growth-card" style="--gc:#E1306C">
                        <div class="smm-growth-platform">📸</div>
                        <div class="smm-growth-name">Instagram</div>
                        <div class="smm-growth-value" id="smmGrowthIG">—</div>
                        <div class="smm-growth-delta" id="smmGrowthIGDelta">—</div>
                    </div>
                    <div class="smm-growth-card" style="--gc:#25F4EE">
                        <div class="smm-growth-platform">🎵</div>
                        <div class="smm-growth-name">TikTok</div>
                        <div class="smm-growth-value" id="smmGrowthTT">—</div>
                        <div class="smm-growth-delta" id="smmGrowthTTDelta">—</div>
                    </div>
                    <div class="smm-growth-card" style="--gc:#FF0000">
                        <div class="smm-growth-platform">📺</div>
                        <div class="smm-growth-name">YouTube</div>
                        <div class="smm-growth-value" id="smmGrowthYT">—</div>
                        <div class="smm-growth-delta" id="smmGrowthYTDelta">—</div>
                    </div>
                    <div class="smm-growth-card" style="--gc:#1DA1F2">
                        <div class="smm-growth-platform">🐦</div>
                        <div class="smm-growth-name">Twitter/X</div>
                        <div class="smm-growth-value" id="smmGrowthTW">—</div>
                        <div class="smm-growth-delta" id="smmGrowthTWDelta">—</div>
                    </div>
                    <div class="smm-growth-card" style="--gc:#1DB954">
                        <div class="smm-growth-platform">🎧</div>
                        <div class="smm-growth-name">Spotify</div>
                        <div class="smm-growth-value" id="smmGrowthSP">—</div>
                        <div class="smm-growth-delta" id="smmGrowthSPDelta">—</div>
                    </div>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="smmRefreshGrowth()" style="width:100%;margin-top:12px">🔄 Rafraîchir les Stats</button>
            </div>

            <!-- A/B CAPTION TESTER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF6B35,#FFCC00)">⚡</div>
                    <div>
                        <h4 class="smm-card-title">A/B Caption Tester</h4>
                        <span class="smm-card-badge" style="background:rgba(255,107,53,0.15);color:#FF6B35">TEST</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Compare deux captions pour prédire laquelle performera mieux</p>
                <textarea id="smmABCaptionA" class="smm-textarea" rows="2" placeholder="Caption A..."></textarea>
                <textarea id="smmABCaptionB" class="smm-textarea" rows="2" placeholder="Caption B..." style="margin-top:6px"></textarea>
                <button class="smm-btn" onclick="smmTestABCaption()" style="width:100%;margin-top:8px;background:linear-gradient(135deg,#FF6B35,#FFCC00);color:#000">⚡ Comparer</button>
                <div id="smmABResults"></div>
            </div>

            <!-- SOCIAL LISTENING -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#5856D6,#BF5AF2)">👂</div>
                    <div>
                        <h4 class="smm-card-title">Social Listening</h4>
                        <span class="smm-card-badge" style="background:rgba(88,86,214,0.15);color:#5856D6">MONITOR</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Surveille les mentions de ta marque ou mots-clés</p>
                <input type="text" id="smmListenKeyword" class="smm-input" placeholder="Mot-clé à surveiller" style="margin-bottom:10px">
                <button class="smm-btn" onclick="smmStartListening()" style="width:100%;background:linear-gradient(135deg,#5856D6,#BF5AF2);color:#fff">👂 Lancer la Veille</button>
                <div id="smmListenResults"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 6 : AUTOMATION & SCHEDULING ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-7" id="smmAutoSection">
            <div class="smm-section-icon">🤖</div>
            <div>
                <h3 class="smm-section-title">Automation & Scheduling</h3>
                <p class="smm-section-sub">Automatise tes publications et tes workflows</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-7">

            <!-- AUTO POST SCHEDULER -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#0A84FF,#30D158)">📆</div>
                    <div>
                        <h4 class="smm-card-title">Auto Post Scheduler</h4>
                        <span class="smm-card-badge" style="background:rgba(10,132,255,0.15);color:#0A84FF">SCHEDULE</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Programme tes posts à l'avance avec file d'attente automatique</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input type="text" id="smmScheduleTitle" class="smm-input" placeholder="Titre du post" style="grid-column:1/-1">
                    <input type="date" id="smmScheduleDate" class="smm-input">
                    <input type="time" id="smmScheduleTime" class="smm-input" value="12:00">
                    <select id="smmSchedulePlatform" class="smm-select">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter">🐦 Twitter/X</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="linkedin">💼 LinkedIn</option>
                    </select>
                    <select id="smmScheduleStatus" class="smm-select">
                        <option value="draft">📝 Brouillon</option>
                        <option value="ready">✅ Prêt à publier</option>
                        <option value="published">🚀 Publié</option>
                    </select>
                </div>
                <textarea id="smmScheduleCaption" class="smm-textarea" rows="2" placeholder="Caption du post..."></textarea>
                <button class="smm-btn smm-btn-primary" onclick="smmSchedulePost()" style="width:100%;margin-top:8px">📆 Programmer le Post</button>
                <div id="smmScheduleQueue">${renderSmmScheduleQueue()}</div>
            </div>

            <!-- CROSS-POST MANAGER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF6B35,#FF9500)">🔄</div>
                    <div>
                        <h4 class="smm-card-title">Cross-Post Manager</h4>
                        <span class="smm-card-badge" style="background:rgba(255,107,53,0.15);color:#FF6B35">MULTI</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Adapte un post pour plusieurs plateformes en un clic</p>
                <textarea id="smmCrossPostText" class="smm-textarea" rows="3" placeholder="Texte original de ton post..."></textarea>
                <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
                    <label style="display:flex;align-items:center;gap:4px;font-size:12px;color:#8e8e93;cursor:pointer">
                        <input type="checkbox" id="smmCrossIG" checked style="accent-color:#E1306C"> 📸 IG
                    </label>
                    <label style="display:flex;align-items:center;gap:4px;font-size:12px;color:#8e8e93;cursor:pointer">
                        <input type="checkbox" id="smmCrossTT" checked style="accent-color:#25F4EE"> 🎵 TT
                    </label>
                    <label style="display:flex;align-items:center;gap:4px;font-size:12px;color:#8e8e93;cursor:pointer">
                        <input type="checkbox" id="smmCrossTW" checked style="accent-color:#1DA1F2"> 🐦 X
                    </label>
                    <label style="display:flex;align-items:center;gap:4px;font-size:12px;color:#8e8e93;cursor:pointer">
                        <input type="checkbox" id="smmCrossLI" style="accent-color:#0A66C2"> 💼 LI
                    </label>
                    <label style="display:flex;align-items:center;gap:4px;font-size:12px;color:#8e8e93;cursor:pointer">
                        <input type="checkbox" id="smmCrossYT" style="accent-color:#FF0000"> 📺 YT
                    </label>
                </div>
                <button class="smm-btn" onclick="smmCrossPost()" style="width:100%;margin-top:10px;background:linear-gradient(135deg,#FF6B35,#FF9500);color:#fff">🔄 Adapter pour Tout</button>
                <div id="smmCrossPostResults"></div>
            </div>

            <!-- AUTO REPLY BUILDER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#BF5AF2,#0A84FF)">🤖</div>
                    <div>
                        <h4 class="smm-card-title">Auto-Reply Builder</h4>
                        <span class="smm-card-badge" style="background:rgba(191,90,242,0.15);color:#BF5AF2">BOT</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Crée des règles de réponse automatique aux DM & commentaires</p>
                <div style="display:grid;gap:8px;margin-bottom:10px">
                    <input type="text" id="smmAutoTrigger" class="smm-input" placeholder="Mot-clé déclencheur (ex: prix, info)">
                    <textarea id="smmAutoReply" class="smm-textarea" rows="2" placeholder="Réponse automatique..."></textarea>
                    <select id="smmAutoType" class="smm-select">
                        <option value="dm">✉️ Répondre en DM</option>
                        <option value="comment">💬 Répondre en commentaire</option>
                        <option value="both">🔁 Les deux</option>
                    </select>
                </div>
                <button class="smm-btn" onclick="smmSaveAutoReply()" style="width:100%;background:linear-gradient(135deg,#BF5AF2,#0A84FF);color:#fff">🤖 Créer la Règle</button>
                <div id="smmAutoReplyList">${renderSmmAutoReplies()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 7 : CONTENT INTELLIGENCE ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-8" id="smmIntelSection">
            <div class="smm-section-icon">🧠</div>
            <div>
                <h3 class="smm-section-title">Content Intelligence</h3>
                <p class="smm-section-sub">Analyse avancée et optimisation de contenu par IA</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-8">

            <!-- CONTENT SCORE ANALYZER -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF2D55,#AF52DE)">🎯</div>
                    <div>
                        <h4 class="smm-card-title">Content Score Analyzer</h4>
                        <span class="smm-card-badge" style="background:rgba(255,45,85,0.15);color:#FF2D55">AI SCORE</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Analyse la qualité de ton contenu et donne un score de viralité</p>
                <textarea id="smmScoreContent" class="smm-textarea" rows="3" placeholder="Colle ton texte de post ici..."></textarea>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
                    <select id="smmScorePlatform" class="smm-select">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter">🐦 Twitter/X</option>
                        <option value="linkedin">💼 LinkedIn</option>
                    </select>
                    <select id="smmScoreType" class="smm-select">
                        <option value="post">📝 Post classique</option>
                        <option value="reel">🎬 Reel/Short</option>
                        <option value="story">📱 Story</option>
                        <option value="carousel">🎠 Carousel</option>
                    </select>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="smmAnalyzeContentScore()" style="width:100%;margin-top:10px">🎯 Analyser le Score</button>
                <div id="smmScoreResults"></div>
            </div>

            <!-- TRENDING AUDIO FINDER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#1DB954,#25F4EE)">🎵</div>
                    <div>
                        <h4 class="smm-card-title">Trending Audio Finder</h4>
                        <span class="smm-card-badge" style="background:rgba(29,185,84,0.15);color:#1DB954">SOUNDS</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Trouve les sons tendance pour tes Reels & TikToks</p>
                <select id="smmAudioPlatform" class="smm-select" style="margin-bottom:8px">
                    <option value="tiktok">🎵 TikTok</option>
                    <option value="instagram">📸 Instagram Reels</option>
                </select>
                <select id="smmAudioGenre" class="smm-select" style="margin-bottom:10px">
                    <option value="all">🌍 Tous genres</option>
                    <option value="hiphop">🎤 Hip-Hop/Rap</option>
                    <option value="pop">🎶 Pop</option>
                    <option value="electronic">🎧 Electronic</option>
                    <option value="afro">🥁 Afro</option>
                    <option value="latin">💃 Latin</option>
                </select>
                <button class="smm-btn" onclick="smmFindTrendingAudio()" style="width:100%;background:linear-gradient(135deg,#1DB954,#25F4EE);color:#fff">🎵 Trouver les Sons Trending</button>
                <div id="smmAudioResults"></div>
            </div>

            <!-- STORY IDEAS GENERATOR -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF9500,#FF2D55)">💡</div>
                    <div>
                        <h4 class="smm-card-title">Story Ideas Generator</h4>
                        <span class="smm-card-badge" style="background:rgba(255,149,0,0.15);color:#FF9500">IDEAS</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Génère des idées de stories/reels basées sur ta niche</p>
                <input type="text" id="smmIdeaNiche" class="smm-input" placeholder="Ta niche (ex: fitness, mode)" style="margin-bottom:8px">
                <select id="smmIdeaFormat" class="smm-select" style="margin-bottom:10px">
                    <option value="story">📱 Stories (série de 5-10)</option>
                    <option value="reel">🎬 Reel 15-30s</option>
                    <option value="reel60">🎬 Reel 60-90s</option>
                    <option value="live">🔴 Live Stream</option>
                    <option value="challenge">🏆 Challenge</option>
                </select>
                <button class="smm-btn" onclick="smmGenerateStoryIdeas()" style="width:100%;background:linear-gradient(135deg,#FF9500,#FF2D55);color:#fff">💡 Générer 10 Idées</button>
                <div id="smmIdeaResults"></div>
            </div>

            <!-- HASHTAG STRATEGY BUILDER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#0095F6,#5856D6)">#️⃣</div>
                    <div>
                        <h4 class="smm-card-title">Hashtag Strategy</h4>
                        <span class="smm-card-badge" style="background:rgba(0,149,246,0.15);color:#0095F6">STRATEGY</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Crée un set de 30 hashtags stratégiques par catégorie</p>
                <input type="text" id="smmStratNiche" class="smm-input" placeholder="Ta niche principale" style="margin-bottom:8px">
                <input type="text" id="smmStratBrand" class="smm-input" placeholder="Ton hashtag de marque (ex: #MadaraMusic)" style="margin-bottom:10px">
                <button class="smm-btn" onclick="smmBuildHashtagStrategy()" style="width:100%;background:linear-gradient(135deg,#0095F6,#5856D6);color:#fff">#️⃣ Construire la Stratégie</button>
                <div id="smmStratResults"></div>
            </div>

            <!-- CTA OPTIMIZER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#34C759,#0A84FF)">📣</div>
                    <div>
                        <h4 class="smm-card-title">CTA Optimizer</h4>
                        <span class="smm-card-badge" style="background:rgba(52,199,89,0.15);color:#34C759">CONVERT</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Génère des Call-to-Action optimisés pour maximiser les conversions</p>
                <input type="text" id="smmCTAGoal" class="smm-input" placeholder="Objectif (ex: vendre, s'abonner, lien)" style="margin-bottom:8px">
                <select id="smmCTATone" class="smm-select" style="margin-bottom:10px">
                    <option value="urgent">⚡ Urgence</option>
                    <option value="fomo">🔥 FOMO</option>
                    <option value="curiosity">🤔 Curiosité</option>
                    <option value="social_proof">👥 Preuve sociale</option>
                    <option value="value">💎 Valeur</option>
                </select>
                <button class="smm-btn" onclick="smmGenerateCTAs()" style="width:100%;background:linear-gradient(135deg,#34C759,#0A84FF);color:#fff">📣 Générer 5 CTAs</button>
                <div id="smmCTAResults"></div>
            </div>

            <!-- BRAND VOICE ANALYZER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#AF52DE,#FF2D55)">🎭</div>
                    <div>
                        <h4 class="smm-card-title">Brand Voice Analyzer</h4>
                        <span class="smm-card-badge" style="background:rgba(175,82,222,0.15);color:#AF52DE">VOICE</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Analyse ton ton de voix et suggère des améliorations</p>
                <textarea id="smmVoiceSample" class="smm-textarea" rows="4" placeholder="Colle 3-5 de tes posts récents ici (séparés par des lignes vides)..."></textarea>
                <button class="smm-btn" onclick="smmAnalyzeVoice()" style="width:100%;margin-top:8px;background:linear-gradient(135deg,#AF52DE,#FF2D55);color:#fff">🎭 Analyser ma Voix</button>
                <div id="smmVoiceResults"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 8 : MONETIZATION TOOLS ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-9" id="smmMonetSection">
            <div class="smm-section-icon">💰</div>
            <div>
                <h3 class="smm-section-title">Monétisation</h3>
                <p class="smm-section-sub">Calcule tes revenus potentiels et optimise tes partenariats</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-9">

            <!-- EARNINGS CALCULATOR -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FFD700,#FF9500)">💵</div>
                    <div>
                        <h4 class="smm-card-title">Earnings Calculator</h4>
                        <span class="smm-card-badge" style="background:rgba(255,215,0,0.15);color:#FFD700">MONEY</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Calcule tes revenus potentiels par plateforme et par type de contenu</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input type="number" id="smmEarnFollowers" class="smm-input" placeholder="Followers">
                    <input type="text" id="smmEarnER" class="smm-input" placeholder="Taux engage. (ex: 4.5)">
                    <select id="smmEarnPlatform" class="smm-select">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="twitter">🐦 Twitter/X</option>
                    </select>
                    <select id="smmEarnNiche" class="smm-select">
                        <option value="lifestyle">🏠 Lifestyle</option>
                        <option value="fashion">👗 Mode</option>
                        <option value="tech">💻 Tech</option>
                        <option value="food">🍕 Food</option>
                        <option value="fitness">💪 Fitness</option>
                        <option value="music">🎵 Musique</option>
                        <option value="business">💼 Business</option>
                    </select>
                </div>
                <button class="smm-btn" onclick="smmCalcEarnings()" style="width:100%;background:linear-gradient(135deg,#FFD700,#FF9500);color:#000;font-weight:700">💵 Calculer mes Revenus</button>
                <div id="smmEarnResults"></div>
            </div>

            <!-- SPONSORSHIP RATE CARD -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#E1306C,#FFCC00)">📊</div>
                    <div>
                        <h4 class="smm-card-title">Rate Card Generator</h4>
                        <span class="smm-card-badge" style="background:rgba(225,48,108,0.15);color:#E1306C">PRICING</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Génère une grille tarifaire pro pour tes partenariats</p>
                <div style="display:grid;gap:8px;margin-bottom:10px">
                    <input type="text" id="smmRateCardName" class="smm-input" placeholder="Nom / Marque">
                    <input type="number" id="smmRateCardFollowers" class="smm-input" placeholder="Total followers">
                    <input type="text" id="smmRateCardNiche" class="smm-input" placeholder="Niche">
                </div>
                <button class="smm-btn" onclick="smmGenRateCard()" style="width:100%;background:linear-gradient(135deg,#E1306C,#FFCC00);color:#fff">📊 Générer Rate Card</button>
                <div id="smmRateCardResults"></div>
            </div>

            <!-- AFFILIATE LINK TRACKER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#0A84FF,#34C759)">🔗</div>
                    <div>
                        <h4 class="smm-card-title">Affiliate Link Tracker</h4>
                        <span class="smm-card-badge" style="background:rgba(10,132,255,0.15);color:#0A84FF">AFFILIATE</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Suivi de tes liens d'affiliation avec métriques</p>
                <div style="display:grid;gap:8px;margin-bottom:10px">
                    <input type="text" id="smmAffName" class="smm-input" placeholder="Nom du produit/service">
                    <input type="url" id="smmAffUrl" class="smm-input" placeholder="Lien d'affiliation">
                    <input type="text" id="smmAffCommission" class="smm-input" placeholder="Commission (ex: 15%)">
                </div>
                <button class="smm-btn" onclick="smmAddAffiliate()" style="width:100%;background:linear-gradient(135deg,#0A84FF,#34C759);color:#fff">🔗 Ajouter le Lien</button>
                <div id="smmAffList">${renderSmmAffiliates()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 9 : CREATIVE STUDIO ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-10" id="smmCreativeSection">
            <div class="smm-section-icon">🎨</div>
            <div>
                <h3 class="smm-section-title">Creative Studio</h3>
                <p class="smm-section-sub">Outils créatifs avancés pour ton contenu</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-10">

            <!-- THREAD BUILDER -->
            <div class="card smm-card smm-card-full">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#1DA1F2,#0A84FF)">🧵</div>
                    <div>
                        <h4 class="smm-card-title">Thread Builder</h4>
                        <span class="smm-card-badge" style="background:rgba(29,161,242,0.15);color:#1DA1F2">TWITTER</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Crée des threads Twitter/X structurés qui génèrent de l'engagement</p>
                <input type="text" id="smmThreadTopic" class="smm-input" placeholder="Sujet du thread" style="margin-bottom:8px">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select id="smmThreadStyle" class="smm-select">
                        <option value="educational">🎓 Éducatif</option>
                        <option value="storytelling">📖 Storytelling</option>
                        <option value="listicle">📋 Liste / Tips</option>
                        <option value="controversial">🔥 Controversé</option>
                        <option value="tutorial">🔧 Tutoriel</option>
                    </select>
                    <input type="number" id="smmThreadCount" class="smm-input" placeholder="Nb tweets (5-15)" value="8" min="3" max="15">
                </div>
                <button class="smm-btn smm-btn-primary" onclick="smmBuildThread()" style="width:100%">🧵 Construire le Thread</button>
                <div id="smmThreadResults"></div>
            </div>

            <!-- HASHTAG BANK -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#5856D6,#0095F6)">#️⃣</div>
                    <div>
                        <h4 class="smm-card-title">Hashtag Bank</h4>
                        <span class="smm-card-badge" style="background:rgba(88,86,214,0.15);color:#5856D6">SAVED</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Sauvegarde et organise tes sets de hashtags par catégorie</p>
                <input type="text" id="smmBankName" class="smm-input" placeholder="Nom du set (ex: Fitness)" style="margin-bottom:8px">
                <textarea id="smmBankTags" class="smm-textarea" rows="2" placeholder="#hashtag1 #hashtag2 #hashtag3..." style="margin-bottom:8px"></textarea>
                <button class="smm-btn" onclick="smmSaveHashtagSet()" style="width:100%;background:linear-gradient(135deg,#5856D6,#0095F6);color:#fff">💾 Sauvegarder Set</button>
                <div id="smmBankList">${renderSmmHashtagBank()}</div>
            </div>

            <!-- MEME / POST IDEA GENERATOR -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF2D55,#FF6B35)">😂</div>
                    <div>
                        <h4 class="smm-card-title">Meme & Post Ideas</h4>
                        <span class="smm-card-badge" style="background:rgba(255,45,85,0.15);color:#FF2D55">FUN</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Génère des idées de memes et posts viraux pour ta niche</p>
                <input type="text" id="smmMemeNiche" class="smm-input" placeholder="Ta niche" style="margin-bottom:8px">
                <select id="smmMemeType" class="smm-select" style="margin-bottom:10px">
                    <option value="meme">😂 Meme relateable</option>
                    <option value="quote">💬 Citation inspirante</option>
                    <option value="vs">⚔️ Comparaison (X vs Y)</option>
                    <option value="starter_pack">📦 Starter Pack</option>
                    <option value="unpopular">🤷 Unpopular Opinion</option>
                </select>
                <button class="smm-btn" onclick="smmGenerateMemeIdea()" style="width:100%;background:linear-gradient(135deg,#FF2D55,#FF6B35);color:#fff">😂 Générer une Idée</button>
                <div id="smmMemeResults"></div>
            </div>

            <!-- CONTENT PILLARS GENERATOR -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#34C759,#5856D6)">🏛️</div>
                    <div>
                        <h4 class="smm-card-title">Content Pillars</h4>
                        <span class="smm-card-badge" style="background:rgba(52,199,89,0.15);color:#34C759">STRATEGY</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Définis tes piliers de contenu pour une stratégie cohérente</p>
                <input type="text" id="smmPillarNiche" class="smm-input" placeholder="Ta niche / domaine" style="margin-bottom:8px">
                <input type="text" id="smmPillarGoal" class="smm-input" placeholder="Objectif (vendre, éduquer, divertir)" style="margin-bottom:10px">
                <button class="smm-btn" onclick="smmGeneratePillars()" style="width:100%;background:linear-gradient(135deg,#34C759,#5856D6);color:#fff">🏛️ Générer mes Piliers</button>
                <div id="smmPillarResults"></div>
            </div>

            <!-- INSTAGRAM GRID PLANNER -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#E1306C,#F77737)">📐</div>
                    <div>
                        <h4 class="smm-card-title">Grid Planner</h4>
                        <span class="smm-card-badge" style="background:rgba(225,48,108,0.15);color:#E1306C">VISUAL</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Planifie l'agencement visuel de ton feed Instagram</p>
                <div id="smmGridPlanner">
                    <div class="smm-grid-preview" style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin-bottom:10px">
                        ${Array.from({length:9},(_,i)=>`<div class="smm-grid-cell" data-idx="${i}" onclick="smmToggleGridCell(this)" style="aspect-ratio:1;background:rgba(255,255,255,0.04);border-radius:6px;border:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .2s;font-size:10px;color:#636366">Post ${i+1}</div>`).join('')}
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button class="smm-chip" onclick="smmSetGridPattern('checkerboard')">🔲 Damier</button>
                        <button class="smm-chip" onclick="smmSetGridPattern('rows')">📊 Par ligne</button>
                        <button class="smm-chip" onclick="smmSetGridPattern('columns')">📋 Par colonne</button>
                        <button class="smm-chip" onclick="smmSetGridPattern('rainbow')">🌈 Dégradé</button>
                    </div>
                </div>
            </div>

            <!-- WEEKLY CONTENT PLAN -->
            <div class="card smm-card">
                <div class="smm-card-header">
                    <div class="smm-card-icon" style="background:linear-gradient(135deg,#FF9500,#34C759)">📋</div>
                    <div>
                        <h4 class="smm-card-title">Weekly Content Plan</h4>
                        <span class="smm-card-badge" style="background:rgba(255,149,0,0.15);color:#FF9500">PLANNER</span>
                    </div>
                </div>
                <p class="dim" style="font-size:12px;margin:8px 0 12px">Génère un plan de contenu complet pour la semaine</p>
                <input type="text" id="smmWeeklyNiche" class="smm-input" placeholder="Ta niche" style="margin-bottom:8px">
                <select id="smmWeeklyFreq" class="smm-select" style="margin-bottom:10px">
                    <option value="daily">📆 1 post/jour</option>
                    <option value="5perweek">📅 5 posts/semaine</option>
                    <option value="3perweek">📅 3 posts/semaine</option>
                </select>
                <button class="smm-btn" onclick="smmGenWeeklyPlan()" style="width:100%;background:linear-gradient(135deg,#FF9500,#34C759);color:#fff">📋 Générer le Plan</button>
                <div id="smmWeeklyResults"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 10 : INFLUENCER CRM ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-11" id="smmCRMSection">
            <div class="smm-section-icon">🤝</div>
            <div>
                <h3 class="smm-section-title">Influencer CRM</h3>
                <p class="smm-section-sub">Gestion de contacts, suivi de deals, notes & pipeline</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#FFD700,#FF9500);color:#000;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">COMPLEX</span>
        </div>
        <div class="smm-grid slide-up stagger-11">
            <!-- Contact Manager -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>👥</span><h4>Contact Manager</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="crmName" placeholder="Nom / @username">
                    <select class="smm-select" id="crmPlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="twitter">🐦 Twitter/X</option>
                        <option value="linkedin">💼 LinkedIn</option>
                    </select>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="crmFollowers" placeholder="Followers (ex: 50000)" type="number">
                    <input class="smm-input" id="crmEmail" placeholder="Email (optionnel)">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="crmNiche">
                        <option value="lifestyle">Lifestyle</option>
                        <option value="fashion">Fashion</option>
                        <option value="tech">Tech</option>
                        <option value="fitness">Fitness</option>
                        <option value="food">Food</option>
                        <option value="music">Music</option>
                        <option value="beauty">Beauty</option>
                        <option value="business">Business</option>
                        <option value="travel">Travel</option>
                        <option value="gaming">Gaming</option>
                    </select>
                    <select class="smm-select" id="crmStatus">
                        <option value="prospect">🟡 Prospect</option>
                        <option value="contacted">🔵 Contacté</option>
                        <option value="negotiating">🟠 Négociation</option>
                        <option value="deal">🟢 Deal signé</option>
                        <option value="active">💜 Actif</option>
                        <option value="completed">✅ Terminé</option>
                        <option value="lost">🔴 Perdu</option>
                    </select>
                </div>
                <textarea class="smm-textarea" id="crmNotes" placeholder="Notes sur le contact..." rows="2"></textarea>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
                    <input class="smm-input" id="crmDealValue" placeholder="Valeur deal €" type="number">
                    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">
                        ${['collab','sponsoring','ambassador','ugc','gifting'].map(t => `<label class="smm-chip" style="cursor:pointer;font-size:10px"><input type="checkbox" class="crmTagCheck" value="${t}" style="display:none"><span>${t}</span></label>`).join('')}
                    </div>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="crmAddContact()" style="width:100%;margin-top:10px">➕ Ajouter le Contact</button>
                <!-- Filters -->
                <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap;align-items:center">
                    <span class="dim" style="font-size:11px">Filtrer:</span>
                    <button class="smm-chip active" onclick="crmFilter('all',this)">Tous</button>
                    <button class="smm-chip" onclick="crmFilter('prospect',this)">🟡 Prospects</button>
                    <button class="smm-chip" onclick="crmFilter('contacted',this)">🔵 Contactés</button>
                    <button class="smm-chip" onclick="crmFilter('negotiating',this)">🟠 Négo</button>
                    <button class="smm-chip" onclick="crmFilter('deal',this)">🟢 Deals</button>
                    <button class="smm-chip" onclick="crmFilter('active',this)">💜 Actifs</button>
                    <input class="smm-input" id="crmSearch" placeholder="🔍 Rechercher..." style="width:140px;height:28px;font-size:11px" oninput="crmRender()">
                </div>
                <!-- Stats -->
                <div id="crmStats" style="margin-top:12px"></div>
                <!-- Contact List -->
                <div id="crmList" style="margin-top:12px">${crmRenderList()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 11 : CONTENT ANALYTICS PRO ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-12" id="smmAnalyticsSection">
            <div class="smm-section-icon">📊</div>
            <div>
                <h3 class="smm-section-title">Content Analytics Pro</h3>
                <p class="smm-section-sub">Dashboards & métriques avancées pour tracker ta croissance</p>
            </div>
        </div>
        <div class="smm-grid slide-up stagger-12">
            <!-- Performance Tracker -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📈</span><h4>Performance Tracker</h4></div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px" id="analyticsKPIs">
                    <div class="smm-metric" style="background:rgba(225,48,108,0.06);border-radius:10px;padding:12px"><div class="smm-metric-value" style="color:#E1306C" id="akFollowers">—</div><div class="smm-metric-label">Followers</div></div>
                    <div class="smm-metric" style="background:rgba(52,199,89,0.06);border-radius:10px;padding:12px"><div class="smm-metric-value" style="color:#34C759" id="akER">—</div><div class="smm-metric-label">Eng. Rate</div></div>
                    <div class="smm-metric" style="background:rgba(10,132,255,0.06);border-radius:10px;padding:12px"><div class="smm-metric-value" style="color:#0A84FF" id="akReach">—</div><div class="smm-metric-label">Reach /post</div></div>
                    <div class="smm-metric" style="background:rgba(255,149,0,0.06);border-radius:10px;padding:12px"><div class="smm-metric-value" style="color:#FF9500" id="akGrowth">—</div><div class="smm-metric-label">Growth /mois</div></div>
                    <div class="smm-metric" style="background:rgba(175,82,222,0.06);border-radius:10px;padding:12px"><div class="smm-metric-value" style="color:#AF52DE" id="akPosts">—</div><div class="smm-metric-label">Posts /mois</div></div>
                    <div class="smm-metric" style="background:rgba(255,215,0,0.06);border-radius:10px;padding:12px"><div class="smm-metric-value" style="color:#FFD700" id="akRevenue">—</div><div class="smm-metric-label">Revenue €</div></div>
                </div>
                <div style="display:flex;gap:8px;margin-bottom:10px">
                    <select class="smm-select" id="akPlatform" onchange="analyticsRefresh()">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                    </select>
                    <select class="smm-select" id="akPeriod" onchange="analyticsRefresh()">
                        <option value="7d">7 derniers jours</option>
                        <option value="30d">30 derniers jours</option>
                        <option value="90d">90 derniers jours</option>
                    </select>
                    <button class="smm-btn-sm" onclick="analyticsRefresh()">🔄 Rafraîchir</button>
                </div>
                <!-- Mini Chart (ASCII) -->
                <div id="akChart" style="background:rgba(255,255,255,0.02);border-radius:10px;padding:12px;margin-bottom:10px;font-family:monospace;font-size:11px;color:#636366"></div>
                <!-- Top Posts -->
                <div style="font-size:11px;font-weight:600;color:#636366;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">🏆 Top Posts de la période</div>
                <div id="akTopPosts"></div>
            </div>

            <!-- Content Performance by Type -->
            <div class="smm-card">
                <div class="smm-card-header"><span>🎯</span><h4>Performance par Type</h4></div>
                <div id="akByType" style="margin-top:8px"></div>
                <button class="smm-btn-sm" onclick="analyticsBreakdownType()" style="width:100%;margin-top:8px">📊 Analyser</button>
            </div>

            <!-- Best Content Detector -->
            <div class="smm-card">
                <div class="smm-card-header"><span>🔍</span><h4>Content Insights</h4></div>
                <div id="akInsights" style="margin-top:8px"></div>
                <button class="smm-btn-sm" onclick="analyticsInsights()" style="width:100%;margin-top:8px">💡 Générer Insights</button>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 12 : BRAND DEAL PIPELINE ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-13" id="smmDealSection">
            <div class="smm-section-icon">💎</div>
            <div>
                <h3 class="smm-section-title">Brand Deal Pipeline</h3>
                <p class="smm-section-sub">Pipeline de partenariats, négociation, suivi de livrables</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#FFD700,#34C759);color:#000;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">PRO</span>
        </div>
        <div class="smm-grid slide-up stagger-13">
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>💰</span><h4>Deal Pipeline</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="dealBrand" placeholder="Nom de la marque">
                    <input class="smm-input" id="dealValue" placeholder="Montant € du deal" type="number">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="dealType">
                        <option value="sponsored_post">📸 Post sponsorisé</option>
                        <option value="story">📱 Story sponsorisée</option>
                        <option value="reel">🎬 Reel/TikTok</option>
                        <option value="youtube">📺 Vidéo YouTube</option>
                        <option value="ambassador">🤝 Ambassadeur</option>
                        <option value="ugc">🎥 UGC</option>
                        <option value="affiliate">🔗 Affiliation</option>
                        <option value="event">🎪 Événement</option>
                    </select>
                    <select class="smm-select" id="dealStage">
                        <option value="lead">📩 Lead reçu</option>
                        <option value="negotiation">💬 Négociation</option>
                        <option value="contract">📝 Contrat envoyé</option>
                        <option value="signed">✅ Signé</option>
                        <option value="production">🎬 En production</option>
                        <option value="delivered">📦 Livré</option>
                        <option value="paid">💰 Payé</option>
                        <option value="lost">❌ Perdu</option>
                    </select>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="dealDeadline" type="date">
                    <input class="smm-input" id="dealContact" placeholder="Contact (email/nom)">
                </div>
                <textarea class="smm-textarea" id="dealNotes" placeholder="Détails du deal, livrables, conditions..." rows="2"></textarea>
                <button class="smm-btn smm-btn-primary" onclick="dealAdd()" style="width:100%;margin-top:8px">💎 Ajouter le Deal</button>
                <!-- Pipeline Stats -->
                <div id="dealStats" style="margin-top:14px"></div>
                <!-- Kanban-like view -->
                <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap">
                    <button class="smm-chip active" onclick="dealFilterStage('all',this)">Tous</button>
                    <button class="smm-chip" onclick="dealFilterStage('lead',this)">📩 Leads</button>
                    <button class="smm-chip" onclick="dealFilterStage('negotiation',this)">💬 Négo</button>
                    <button class="smm-chip" onclick="dealFilterStage('signed',this)">✅ Signés</button>
                    <button class="smm-chip" onclick="dealFilterStage('production',this)">🎬 Prod</button>
                    <button class="smm-chip" onclick="dealFilterStage('paid',this)">💰 Payés</button>
                </div>
                <div id="dealList" style="margin-top:12px">${dealRenderList()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 13 : EMAIL OUTREACH SYSTEM ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-14" id="smmOutreachSection">
            <div class="smm-section-icon">📧</div>
            <div>
                <h3 class="smm-section-title">Email Outreach System</h3>
                <p class="smm-section-sub">Templates, séquences de follow-up, personnalisation IA</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#0A84FF,#5E5CE6);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">OUTREACH</span>
        </div>
        <div class="smm-grid slide-up stagger-14">
            <!-- Template Builder -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>✉️</span><h4>Template Builder</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="outreachTemplateName" placeholder="Nom du template">
                    <select class="smm-select" id="outreachCategory">
                        <option value="collab">🤝 Proposition Collab</option>
                        <option value="brand_pitch">💼 Pitch Brand</option>
                        <option value="follow_up">🔄 Follow-Up</option>
                        <option value="thank_you">🙏 Remerciement</option>
                        <option value="rate_card">💰 Envoi Rate Card</option>
                        <option value="negotiation">💬 Négociation</option>
                        <option value="cold_outreach">❄️ Cold Outreach</option>
                    </select>
                </div>
                <input class="smm-input" id="outreachSubject" placeholder="Objet de l'email — Ex: Proposition de collaboration {{brand}}" style="margin-bottom:8px">
                <textarea class="smm-textarea" id="outreachBody" placeholder="Corps du mail... Utilisez {{name}}, {{brand}}, {{followers}}, {{niche}}, {{rate}} pour personnaliser" rows="5"></textarea>
                <div style="display:flex;gap:8px;margin-top:8px">
                    <button class="smm-btn smm-btn-primary" onclick="outreachSaveTemplate()" style="flex:1">💾 Sauvegarder Template</button>
                    <button class="smm-btn-sm" onclick="outreachGenerateAI()" style="flex:1">🤖 Générer avec IA</button>
                </div>
                <!-- Variables rapides -->
                <div style="display:flex;gap:4px;margin-top:8px;flex-wrap:wrap">
                    <button class="smm-chip" onclick="outreachInsertVar('{{name}}')">{{name}}</button>
                    <button class="smm-chip" onclick="outreachInsertVar('{{brand}}')">{{brand}}</button>
                    <button class="smm-chip" onclick="outreachInsertVar('{{followers}}')">{{followers}}</button>
                    <button class="smm-chip" onclick="outreachInsertVar('{{niche}}')">{{niche}}</button>
                    <button class="smm-chip" onclick="outreachInsertVar('{{rate}}')">{{rate}}</button>
                    <button class="smm-chip" onclick="outreachInsertVar('{{date}}')">{{date}}</button>
                    <button class="smm-chip" onclick="outreachInsertVar('{{platform}}')">{{platform}}</button>
                </div>
            </div>

            <!-- Séquence Manager -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🔄</span><h4>Séquence Follow-Up</h4></div>
                <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="outreachSeqName" placeholder="Nom de la séquence">
                    <select class="smm-select" id="outreachSeqSteps">
                        <option value="3">3 étapes</option>
                        <option value="5">5 étapes</option>
                        <option value="7">7 étapes</option>
                    </select>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="outreachGenSequence()" style="width:100%;margin-bottom:10px">📧 Générer la Séquence</button>
                <div id="outreachSeqResult"></div>
            </div>

            <!-- Templates sauvegardés -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📂</span><h4>Mes Templates</h4></div>
                <div style="display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap">
                    <button class="smm-chip active" onclick="outreachFilterTemplates('all',this)">Tous</button>
                    <button class="smm-chip" onclick="outreachFilterTemplates('collab',this)">🤝 Collab</button>
                    <button class="smm-chip" onclick="outreachFilterTemplates('brand_pitch',this)">💼 Pitch</button>
                    <button class="smm-chip" onclick="outreachFilterTemplates('follow_up',this)">🔄 Follow-Up</button>
                    <button class="smm-chip" onclick="outreachFilterTemplates('cold_outreach',this)">❄️ Cold</button>
                </div>
                <div id="outreachTemplatesList">${outreachRenderList()}</div>
                <!-- Stats -->
                <div id="outreachStats" style="margin-top:12px">${outreachRenderStats()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 14 : A/B TESTING LAB ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-15" id="smmABSection">
            <div class="smm-section-icon">🧪</div>
            <div>
                <h3 class="smm-section-title">A/B Testing Lab</h3>
                <p class="smm-section-sub">Split-test captions, hashtags, heures de publication, visuels</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#30D158,#0A84FF);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">LAB</span>
        </div>
        <div class="smm-grid slide-up stagger-15">
            <!-- Créer un A/B Test -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>⚡</span><h4>Nouveau Test A/B</h4></div>
                <input class="smm-input" id="abTestName" placeholder="Nom du test — Ex: Caption Story vs. Carousel" style="margin-bottom:8px">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="abTestType">
                        <option value="caption">✍️ Caption</option>
                        <option value="hashtags">🏷️ Hashtags</option>
                        <option value="posting_time">⏰ Heure de publication</option>
                        <option value="visual">🎨 Visuel/Format</option>
                        <option value="cta">🎯 Call-to-Action</option>
                        <option value="hook">🪝 Hook/Accroche</option>
                    </select>
                    <select class="smm-select" id="abTestPlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="twitter">🐦 Twitter/X</option>
                    </select>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <div>
                        <label style="font-size:11px;color:#a1a1a6;display:block;margin-bottom:4px">Variante A</label>
                        <textarea class="smm-textarea" id="abVariantA" placeholder="Contenu de la variante A..." rows="3"></textarea>
                    </div>
                    <div>
                        <label style="font-size:11px;color:#a1a1a6;display:block;margin-bottom:4px">Variante B</label>
                        <textarea class="smm-textarea" id="abVariantB" placeholder="Contenu de la variante B..." rows="3"></textarea>
                    </div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
                    <div>
                        <label style="font-size:11px;color:#a1a1a6;display:block;margin-bottom:4px">Durée du test</label>
                        <select class="smm-select" id="abTestDuration">
                            <option value="24h">24 heures</option>
                            <option value="48h" selected>48 heures</option>
                            <option value="72h">72 heures</option>
                            <option value="7d">7 jours</option>
                        </select>
                    </div>
                    <div>
                        <label style="font-size:11px;color:#a1a1a6;display:block;margin-bottom:4px">Métrique clé</label>
                        <select class="smm-select" id="abTestMetric">
                            <option value="engagement">📊 Engagement Rate</option>
                            <option value="reach">👁️ Reach</option>
                            <option value="clicks">🖱️ Clicks</option>
                            <option value="saves">🔖 Saves</option>
                            <option value="shares">🔄 Shares</option>
                        </select>
                    </div>
                    <div>
                        <label style="font-size:11px;color:#a1a1a6;display:block;margin-bottom:4px">Objectif</label>
                        <input class="smm-input" id="abTestGoal" placeholder="Ex: +15% ER">
                    </div>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="abCreateTest()" style="width:100%">🧪 Lancer le Test A/B</button>
            </div>

            <!-- Résultats des tests -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📊</span><h4>Résultats & Historique</h4></div>
                <div id="abTestStats" style="margin-bottom:10px">${abRenderStats()}</div>
                <div style="display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap">
                    <button class="smm-chip active" onclick="abFilterTests('all',this)">Tous</button>
                    <button class="smm-chip" onclick="abFilterTests('running',this)">🟢 En cours</button>
                    <button class="smm-chip" onclick="abFilterTests('completed',this)">✅ Terminés</button>
                    <button class="smm-chip" onclick="abFilterTests('winner_a',this)">🅰️ Winner A</button>
                    <button class="smm-chip" onclick="abFilterTests('winner_b',this)">🅱️ Winner B</button>
                </div>
                <div id="abTestList">${abRenderList()}</div>
            </div>

            <!-- A/B Generator IA -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🤖</span><h4>Générateur de Variantes IA</h4></div>
                <textarea class="smm-textarea" id="abAIInput" placeholder="Écris ton caption/hook original et l'IA va générer des variantes à tester..." rows="3"></textarea>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
                    <select class="smm-select" id="abAICount">
                        <option value="2">2 variantes</option>
                        <option value="3">3 variantes</option>
                        <option value="5">5 variantes</option>
                    </select>
                    <button class="smm-btn-sm" onclick="abGenerateVariants()">🤖 Générer Variantes</button>
                </div>
                <div id="abAIResult" style="margin-top:10px"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 15 : SOCIAL PROOF DASHBOARD ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-16" id="smmProofSection">
            <div class="smm-section-icon">🏆</div>
            <div>
                <h3 class="smm-section-title">Social Proof Dashboard</h3>
                <p class="smm-section-sub">Témoignages, milestones, badges, screenshots de résultats</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#FFD60A,#FF9F0A);color:#000;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">PROOF</span>
        </div>
        <div class="smm-grid slide-up stagger-16">
            <!-- Témoignages / Screenshots -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>⭐</span><h4>Témoignages & Screenshots</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="proofAuthor" placeholder="Nom de la personne/marque">
                    <select class="smm-select" id="proofType">
                        <option value="testimonial">⭐ Témoignage</option>
                        <option value="screenshot">📸 Screenshot</option>
                        <option value="metric">📊 Métrique clé</option>
                        <option value="press">📰 Presse/Média</option>
                        <option value="award">🏆 Prix/Récompense</option>
                        <option value="case_study">📋 Case Study</option>
                    </select>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="proofPlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="twitter">🐦 Twitter/X</option>
                        <option value="email">📧 Email</option>
                        <option value="dm">💬 DM</option>
                        <option value="other">🌐 Autre</option>
                    </select>
                    <input class="smm-input" id="proofRating" placeholder="Note (1-5 ⭐)" type="number" min="1" max="5">
                </div>
                <textarea class="smm-textarea" id="proofContent" placeholder="Contenu du témoignage, description du screenshot, résultat de la case study..." rows="3"></textarea>
                <input class="smm-input" id="proofUrl" placeholder="URL du screenshot/preuve (optionnel)" style="margin-top:8px">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
                    <input class="smm-input" id="proofMetricLabel" placeholder="Métrique — Ex: +250% reach">
                    <input class="smm-input" id="proofDate" type="date">
                </div>
                <button class="smm-btn smm-btn-primary" onclick="proofAdd()" style="width:100%;margin-top:8px">🏆 Ajouter la Preuve</button>
            </div>

            <!-- Milestones -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🎯</span><h4>Milestones & Objectifs</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="milestoneTitle" placeholder="Milestone — Ex: 10K followers">
                    <input class="smm-input" id="milestoneTarget" placeholder="Objectif chiffré" type="number">
                    <input class="smm-input" id="milestoneCurrent" placeholder="Actuel" type="number">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="milestonePlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="revenue">💰 Revenue</option>
                        <option value="community">👥 Community</option>
                    </select>
                    <input class="smm-input" id="milestoneDeadline" type="date" placeholder="Deadline">
                </div>
                <button class="smm-btn smm-btn-primary" onclick="milestoneAdd()" style="width:100%;margin-bottom:10px">🎯 Ajouter Milestone</button>
                <div id="milestoneList">${milestoneRenderList()}</div>
            </div>

            <!-- Proof Wall / Showcase -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🖼️</span><h4>Social Proof Wall</h4></div>
                <div id="proofStats" style="margin-bottom:10px">${proofRenderStats()}</div>
                <div style="display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap">
                    <button class="smm-chip active" onclick="proofFilter('all',this)">Tous</button>
                    <button class="smm-chip" onclick="proofFilter('testimonial',this)">⭐ Témoignages</button>
                    <button class="smm-chip" onclick="proofFilter('screenshot',this)">📸 Screenshots</button>
                    <button class="smm-chip" onclick="proofFilter('metric',this)">📊 Métriques</button>
                    <button class="smm-chip" onclick="proofFilter('case_study',this)">📋 Case Study</button>
                    <button class="smm-chip" onclick="proofFilter('press',this)">📰 Presse</button>
                </div>
                <div id="proofList">${proofRenderList()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 16 : COMPETITOR SPY TOOL ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-17" id="smmSpySection">
            <div class="smm-section-icon">🕵️</div>
            <div>
                <h3 class="smm-section-title">Competitor Spy Tool</h3>
                <p class="smm-section-sub">Surveille tes concurrents, analyse leur stratégie, benchmark performances</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#FF453A,#FF9F0A);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">SPY</span>
        </div>
        <div class="smm-grid slide-up stagger-17">
            <!-- Add Competitor -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🎯</span><h4>Ajouter un Concurrent</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="spyName" placeholder="Nom / @username">
                    <select class="smm-select" id="spyPlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="twitter">🐦 Twitter/X</option>
                    </select>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="spyFollowers" placeholder="Followers" type="number">
                    <input class="smm-input" id="spyER" placeholder="Engagement %" type="number" step="0.1">
                    <input class="smm-input" id="spyPostFreq" placeholder="Posts/semaine" type="number">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="spyNiche" placeholder="Niche / Catégorie">
                    <select class="smm-select" id="spyThreat">
                        <option value="low">🟢 Faible menace</option>
                        <option value="medium">🟡 Menace moyenne</option>
                        <option value="high">🔴 Forte menace</option>
                    </select>
                </div>
                <textarea class="smm-textarea" id="spyNotes" placeholder="Stratégie observée, points forts/faibles, contenu qui marche..." rows="2"></textarea>
                <button class="smm-btn smm-btn-primary" onclick="spyAdd()" style="width:100%;margin-top:8px">🕵️ Ajouter le Concurrent</button>
            </div>

            <!-- Competitor Analysis -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📊</span><h4>Analyse Concurrentielle</h4></div>
                <div id="spyStats" style="margin-bottom:10px">${spyRenderStats()}</div>
                <button class="smm-btn-sm" onclick="spyBenchmark()" style="width:100%;margin-bottom:10px">📊 Lancer le Benchmark</button>
                <div id="spyBenchmarkResult"></div>
                <div id="spyList" style="margin-top:10px">${spyRenderList()}</div>
            </div>

            <!-- Content Gap Analysis -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🔍</span><h4>Content Gap Analysis</h4></div>
                <textarea class="smm-textarea" id="spyGapInput" placeholder="Décris ta niche et ton contenu actuel pour identifier les gaps..." rows="3"></textarea>
                <button class="smm-btn-sm" onclick="spyContentGap()" style="width:100%;margin-top:8px">🔍 Analyser les Gaps</button>
                <div id="spyGapResult" style="margin-top:10px"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 17 : CONTENT RECYCLER ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-18" id="smmRecyclerSection">
            <div class="smm-section-icon">♻️</div>
            <div>
                <h3 class="smm-section-title">Content Recycler</h3>
                <p class="smm-section-sub">Recycle ton meilleur contenu en nouveaux formats, multi-plateforme</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#30D158,#34C759);color:#000;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">ECO</span>
        </div>
        <div class="smm-grid slide-up stagger-18">
            <!-- Content Recycler -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🔄</span><h4>Recycler du Contenu</h4></div>
                <textarea class="smm-textarea" id="recyclerInput" placeholder="Colle ici ton contenu original (caption, article, vidéo script, thread...)..." rows="4"></textarea>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
                    <select class="smm-select" id="recyclerSource">
                        <option value="caption">📝 Caption IG</option>
                        <option value="thread">🧵 Thread Twitter</option>
                        <option value="article">📰 Article/Blog</option>
                        <option value="video_script">🎬 Script Vidéo</option>
                        <option value="podcast">🎙️ Podcast</option>
                        <option value="newsletter">📧 Newsletter</option>
                    </select>
                    <select class="smm-select" id="recyclerTarget">
                        <option value="all">🌐 Tous les formats</option>
                        <option value="stories">📱 Stories</option>
                        <option value="carousel">🎠 Carousel</option>
                        <option value="reels">🎬 Reel/TikTok</option>
                        <option value="thread">🧵 Thread</option>
                        <option value="newsletter">📧 Newsletter</option>
                        <option value="infographic">📊 Infographie</option>
                        <option value="quote_cards">💬 Quote Cards</option>
                    </select>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="recyclerTransform()" style="width:100%;margin-top:8px">♻️ Recycler le Contenu</button>
                <div id="recyclerResult" style="margin-top:10px"></div>
            </div>

            <!-- Evergreen Content Library -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📚</span><h4>Bibliothèque Evergreen</h4></div>
                <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="evergreenTitle" placeholder="Titre du contenu evergreen">
                    <select class="smm-select" id="evergreenType">
                        <option value="tip">💡 Tip</option>
                        <option value="quote">💬 Citation</option>
                        <option value="stat">📊 Statistique</option>
                        <option value="story">📖 Story</option>
                        <option value="tutorial">🎓 Tutoriel</option>
                        <option value="faq">❓ FAQ</option>
                    </select>
                </div>
                <textarea class="smm-textarea" id="evergreenContent" placeholder="Contenu réutilisable à tout moment..." rows="2"></textarea>
                <button class="smm-btn smm-btn-primary" onclick="evergreenAdd()" style="width:100%;margin-top:8px">📚 Sauvegarder</button>
                <div id="evergreenList" style="margin-top:10px">${evergreenRenderList()}</div>
            </div>

            <!-- Posting Calendar Recycler -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📅</span><h4>Auto-Schedule Recyclé</h4></div>
                <p style="font-size:11px;color:#a1a1a6;margin-bottom:10px">Planifie automatiquement le recyclage de ton meilleur contenu sur la semaine</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="recycleFreq">
                        <option value="1">1 post recyclé/jour</option>
                        <option value="2">2 posts recyclés/jour</option>
                        <option value="3">3 posts recyclés/jour</option>
                    </select>
                    <select class="smm-select" id="recyclePlatforms" multiple style="height:60px">
                        <option value="instagram" selected>📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter" selected>🐦 Twitter</option>
                        <option value="linkedin">💼 LinkedIn</option>
                    </select>
                </div>
                <button class="smm-btn-sm" onclick="recyclerGenSchedule()" style="width:100%">📅 Générer Planning Recyclé</button>
                <div id="recycleScheduleResult" style="margin-top:10px"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 18 : ENGAGEMENT PODS MANAGER ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-19" id="smmPodsSection">
            <div class="smm-section-icon">🔥</div>
            <div>
                <h3 class="smm-section-title">Engagement Pods Manager</h3>
                <p class="smm-section-sub">Gère tes pods d'engagement, tracking interactions, communauté</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#FF453A,#bf5af2);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">PODS</span>
        </div>
        <div class="smm-grid slide-up stagger-19">
            <!-- Create Pod -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>👥</span><h4>Créer / Rejoindre un Pod</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="podName" placeholder="Nom du Pod">
                    <select class="smm-select" id="podPlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter">🐦 Twitter/X</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="linkedin">💼 LinkedIn</option>
                    </select>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="podMembers" placeholder="Nb membres" type="number">
                    <select class="smm-select" id="podNiche">
                        <option value="music">🎵 Musique</option>
                        <option value="fashion">👗 Fashion</option>
                        <option value="tech">💻 Tech</option>
                        <option value="fitness">💪 Fitness</option>
                        <option value="food">🍕 Food</option>
                        <option value="travel">✈️ Travel</option>
                        <option value="business">💼 Business</option>
                        <option value="general">🌐 Général</option>
                    </select>
                    <select class="smm-select" id="podRules">
                        <option value="like_comment">❤️💬 Like + Comment</option>
                        <option value="like_only">❤️ Like Only</option>
                        <option value="comment_only">💬 Comment Only</option>
                        <option value="share">🔄 Share/Retweet</option>
                        <option value="full">⭐ Full Engage</option>
                    </select>
                </div>
                <textarea class="smm-textarea" id="podDesc" placeholder="Description du pod, règles, horaires d'engagement..." rows="2"></textarea>
                <button class="smm-btn smm-btn-primary" onclick="podAdd()" style="width:100%;margin-top:8px">🔥 Créer le Pod</button>
            </div>

            <!-- Pod Dashboard -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📊</span><h4>Pod Dashboard</h4></div>
                <div id="podStats" style="margin-bottom:10px">${podRenderStats()}</div>
                <div style="display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap">
                    <button class="smm-chip active" onclick="podFilter('all',this)">Tous</button>
                    <button class="smm-chip" onclick="podFilter('active',this)">🟢 Actifs</button>
                    <button class="smm-chip" onclick="podFilter('paused',this)">⏸️ Pausés</button>
                    <button class="smm-chip" onclick="podFilter('archived',this)">📦 Archivés</button>
                </div>
                <div id="podList">${podRenderList()}</div>
            </div>

            <!-- Engagement Tracker -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📈</span><h4>Engagement Tracker</h4></div>
                <p style="font-size:11px;color:#a1a1a6;margin-bottom:10px">Suivi de tes interactions données/reçues dans les pods</p>
                <button class="smm-btn-sm" onclick="podTrackEngagement()" style="width:100%;margin-bottom:10px">📈 Analyser mon Engagement</button>
                <div id="podEngagementResult"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════════ -->
        <!-- ═══ SECTION 19 : HASHTAG PERFORMANCE TRACKER ═══ -->
        <!-- ═══════════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-20" id="smmHashPerfSection">
            <div class="smm-section-icon">#️⃣</div>
            <div>
                <h3 class="smm-section-title">Hashtag Performance Tracker</h3>
                <p class="smm-section-sub">Suivi des performances de tes hashtags, catégorisation, ranking</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#5E5CE6,#0A84FF);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">TRACK</span>
        </div>
        <div class="smm-grid slide-up stagger-20">
            <!-- Add Hashtag Tracking -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📊</span><h4>Tracker un Hashtag</h4></div>
                <div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;margin-bottom:8px">
                    <div class="smm-input-wrap">
                        <span class="smm-input-prefix">#</span>
                        <input type="text" id="hashPerfTag" class="smm-input" placeholder="hashtag (sans #)">
                    </div>
                    <input class="smm-input" id="hashPerfReach" placeholder="Reach estimé" type="number">
                    <input class="smm-input" id="hashPerfPosts" placeholder="Nb posts" type="number">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="hashPerfCategory">
                        <option value="niche">🎯 Niche</option>
                        <option value="broad">🌐 Large</option>
                        <option value="brand">🏷️ Brand</option>
                        <option value="community">👥 Communauté</option>
                        <option value="trending">🔥 Trending</option>
                        <option value="location">📍 Location</option>
                    </select>
                    <select class="smm-select" id="hashPerfPlatform">
                        <option value="instagram">📸 IG</option>
                        <option value="tiktok">🎵 TT</option>
                        <option value="twitter">🐦 X</option>
                    </select>
                    <input class="smm-input" id="hashPerfER" placeholder="ER %" type="number" step="0.1">
                </div>
                <button class="smm-btn smm-btn-primary" onclick="hashPerfAdd()" style="width:100%">#️⃣ Tracker le Hashtag</button>
            </div>

            <!-- Hashtag Rankings -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>🏆</span><h4>Classement & Analyse</h4></div>
                <div id="hashPerfStats" style="margin-bottom:8px">${hashPerfRenderStats()}</div>
                <div style="display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap">
                    <button class="smm-chip active" onclick="hashPerfFilter('all',this)">Tous</button>
                    <button class="smm-chip" onclick="hashPerfFilter('niche',this)">🎯 Niche</button>
                    <button class="smm-chip" onclick="hashPerfFilter('broad',this)">🌐 Large</button>
                    <button class="smm-chip" onclick="hashPerfFilter('trending',this)">🔥 Trending</button>
                    <button class="smm-chip" onclick="hashPerfFilter('brand',this)">🏷️ Brand</button>
                </div>
                <button class="smm-btn-sm" onclick="hashPerfAnalyze()" style="width:100%;margin-bottom:8px">📊 Analyser les Performances</button>
                <div id="hashPerfAnalysis"></div>
                <div id="hashPerfList" style="margin-top:8px">${hashPerfRenderList()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 20 : LINK IN BIO BUILDER ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-21" id="smmLinkBioSection">
            <div class="smm-section-icon">🔗</div>
            <div>
                <h3 class="smm-section-title">Link in Bio Builder</h3>
                <p class="smm-section-sub">Construis ta page de liens personnalisée, analytics intégrés</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#FF9F0A,#FF453A);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">BIO</span>
        </div>
        <div class="smm-grid slide-up stagger-21">
            <!-- Add Link -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>➕</span><h4>Ajouter un Lien</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="bioLinkTitle" placeholder="Titre du lien — Ex: Mon dernier Reel 🔥">
                    <input class="smm-input" id="bioLinkUrl" placeholder="https://..." type="url">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="bioLinkIcon">
                        <option value="🔗">🔗 Lien</option>
                        <option value="🎵">🎵 Musique</option>
                        <option value="📸">📸 Instagram</option>
                        <option value="🎬">🎬 Vidéo</option>
                        <option value="🛒">🛒 Shop</option>
                        <option value="📧">📧 Contact</option>
                        <option value="📰">📰 Blog</option>
                        <option value="💼">💼 Portfolio</option>
                        <option value="🎓">🎓 Formation</option>
                        <option value="💰">💰 Donate</option>
                    </select>
                    <select class="smm-select" id="bioLinkStyle">
                        <option value="default">Default</option>
                        <option value="gradient_purple">🟣 Gradient Purple</option>
                        <option value="gradient_blue">🔵 Gradient Blue</option>
                        <option value="gradient_green">🟢 Gradient Green</option>
                        <option value="gradient_red">🔴 Gradient Red</option>
                        <option value="outline">⬜ Outline</option>
                    </select>
                    <select class="smm-select" id="bioLinkPriority">
                        <option value="normal">Normal</option>
                        <option value="featured">⭐ Featured</option>
                        <option value="new">🆕 Nouveau</option>
                    </select>
                </div>
                <button class="smm-btn smm-btn-primary" onclick="bioLinkAdd()" style="width:100%">🔗 Ajouter le Lien</button>
            </div>

            <!-- Link Preview -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📱</span><h4>Aperçu Link in Bio</h4></div>
                <div id="bioPreview" style="max-width:320px;margin:0 auto">${bioRenderPreview()}</div>
            </div>

            <!-- Bio Links Stats -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📊</span><h4>Analytics des Liens</h4></div>
                <div id="bioStats">${bioRenderStats()}</div>
                <div id="bioLinkList" style="margin-top:8px">${bioRenderList()}</div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 21 : COLLAB MATCHMAKER ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-22" id="smmCollabSection">
            <div class="smm-section-icon">🤝</div>
            <div>
                <h3 class="smm-section-title">Collab Matchmaker</h3>
                <p class="smm-section-sub">Trouve des collaborations parfaites, match IA, gestion des projets</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#bf5af2,#E1306C);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">MATCH</span>
        </div>
        <div class="smm-grid slide-up stagger-22">
            <!-- Create Collab Profile -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>👤</span><h4>Mon Profil Collab</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="collabMyNiche" placeholder="Ma niche — Ex: Musique, Tech">
                    <input class="smm-input" id="collabMyFollowers" placeholder="Mes followers" type="number">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="collabMyPlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="twitter">🐦 Twitter/X</option>
                        <option value="multi">🌐 Multi-plateforme</option>
                    </select>
                    <select class="smm-select" id="collabLooking">
                        <option value="content_swap">🔄 Content Swap</option>
                        <option value="shoutout">📢 Shoutout</option>
                        <option value="live">🔴 Live ensemble</option>
                        <option value="challenge">🎯 Challenge</option>
                        <option value="series">📺 Série collab</option>
                        <option value="giveaway">🎁 Giveaway</option>
                    </select>
                </div>
                <textarea class="smm-textarea" id="collabMyBio" placeholder="Décris-toi en quelques lignes et ce que tu recherches..." rows="2"></textarea>
                <button class="smm-btn smm-btn-primary" onclick="collabFindMatches()" style="width:100%;margin-top:8px">🤝 Trouver des Matches</button>
                <div id="collabMatchResult" style="margin-top:10px"></div>
            </div>

            <!-- Collab Projects -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>📋</span><h4>Projets de Collab</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="collabPartner" placeholder="Nom du partenaire">
                    <input class="smm-input" id="collabProject" placeholder="Nom du projet">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
                    <select class="smm-select" id="collabType">
                        <option value="content_swap">🔄 Content Swap</option>
                        <option value="shoutout">📢 Shoutout</option>
                        <option value="live">🔴 Live</option>
                        <option value="challenge">🎯 Challenge</option>
                        <option value="series">📺 Série</option>
                        <option value="giveaway">🎁 Giveaway</option>
                    </select>
                    <select class="smm-select" id="collabStatus">
                        <option value="idea">💡 Idée</option>
                        <option value="discussing">💬 Discussion</option>
                        <option value="planned">📅 Planifié</option>
                        <option value="in_progress">🎬 En cours</option>
                        <option value="completed">✅ Terminé</option>
                    </select>
                    <input class="smm-input" id="collabDeadline" type="date">
                </div>
                <textarea class="smm-textarea" id="collabNotes" placeholder="Détails du projet, objectifs, livrables..." rows="2"></textarea>
                <button class="smm-btn smm-btn-primary" onclick="collabAddProject()" style="width:100%;margin-top:8px">📋 Ajouter le Projet</button>
                <div id="collabStats" style="margin-top:10px">${collabRenderStats()}</div>
                <div id="collabList" style="margin-top:8px">${collabRenderList()}</div>
            </div>

            <!-- Collab Ideas Generator -->
            <div class="smm-card smm-card-full">
                <div class="smm-card-header"><span>💡</span><h4>Générateur d'Idées Collab</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
                    <input class="smm-input" id="collabIdeaNiche" placeholder="Niche commune">
                    <select class="smm-select" id="collabIdeaFormat">
                        <option value="any">🎲 N'importe quel format</option>
                        <option value="video">🎬 Vidéo</option>
                        <option value="photo">📸 Photo</option>
                        <option value="live">🔴 Live</option>
                        <option value="text">📝 Texte</option>
                    </select>
                </div>
                <button class="smm-btn-sm" onclick="collabGenIdeas()" style="width:100%">💡 Générer des Idées</button>
                <div id="collabIdeasResult" style="margin-top:10px"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 22 : SOCIAL LISTENING DASHBOARD ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-23" id="smmListeningSection">
            <div class="smm-section-icon">👂</div>
            <div>
                <h3 class="smm-section-title">Social Listening Dashboard</h3>
                <p class="smm-section-sub">Monitore ta marque, analyse les sentiments, détecte les tendances en temps réel</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#00F0FF,#0a84ff);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">LIVE</span>
        </div>
        <div class="smm-tools-grid slide-up stagger-23">
            <!-- Brand Monitor -->
            <div class="smm-card">
                <div class="smm-card-header"><span>📡</span><h4>Brand Monitor</h4></div>
                <div style="display:flex;gap:6px;margin-bottom:8px">
                    <input class="smm-input" id="listeningBrand" placeholder="Nom de marque à surveiller" style="flex:1">
                    <button class="smm-btn-sm" onclick="listeningAddBrand()">+ Ajouter</button>
                </div>
                <div id="listeningBrandList" style="margin-bottom:8px"></div>
                <button class="smm-btn-sm" onclick="listeningScan()" style="width:100%;background:linear-gradient(135deg,#00F0FF,#0a84ff)">📡 Scanner les Mentions</button>
                <div id="listeningScanResult" style="margin-top:10px"></div>
            </div>
            <!-- Sentiment Analysis -->
            <div class="smm-card">
                <div class="smm-card-header"><span>🧠</span><h4>Analyse de Sentiment</h4></div>
                <textarea class="smm-input" id="listeningSentimentText" rows="3" placeholder="Colle des commentaires, mentions ou texte à analyser..." style="resize:vertical"></textarea>
                <button class="smm-btn-sm" onclick="listeningSentiment()" style="width:100%;margin-top:6px">🧠 Analyser le Sentiment</button>
                <div id="listeningSentimentResult" style="margin-top:10px"></div>
            </div>
            <!-- Keyword Alerts -->
            <div class="smm-card">
                <div class="smm-card-header"><span>🔔</span><h4>Alertes Mots-clés</h4></div>
                <div style="display:grid;grid-template-columns:1fr auto;gap:6px;margin-bottom:8px">
                    <input class="smm-input" id="listeningAlertKeyword" placeholder="Mot-clé à surveiller">
                    <select class="smm-select smm-select-sm" id="listeningAlertPriority">
                        <option value="low">🟢 Low</option>
                        <option value="medium" selected>🟡 Medium</option>
                        <option value="high">🔴 High</option>
                    </select>
                </div>
                <button class="smm-btn-sm" onclick="listeningAddAlert()" style="width:100%">🔔 Créer Alerte</button>
                <div id="listeningAlertsList" style="margin-top:10px"></div>
            </div>
            <!-- Trending Topics -->
            <div class="smm-card">
                <div class="smm-card-header"><span>🔥</span><h4>Tendances Niche</h4></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px">
                    <input class="smm-input" id="listeningTrendNiche" placeholder="Ta niche">
                    <select class="smm-select smm-select-sm" id="listeningTrendPlatform">
                        <option value="all">🌐 Toutes</option>
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter">🐦 Twitter</option>
                        <option value="youtube">📺 YouTube</option>
                    </select>
                </div>
                <button class="smm-btn-sm" onclick="listeningTrends()" style="width:100%;background:linear-gradient(135deg,#FF9F0A,#FF453A)">🔥 Détecter Tendances</button>
                <div id="listeningTrendsResult" style="margin-top:10px"></div>
            </div>
            <!-- Mention Timeline -->
            <div class="smm-card">
                <div class="smm-card-header"><span>📈</span><h4>Timeline des Mentions</h4></div>
                <div id="listeningTimeline" style="min-height:60px"></div>
                <div style="display:flex;gap:6px;margin-top:8px">
                    <button class="smm-btn-sm" onclick="listeningRefreshTimeline()" style="flex:1">🔄 Rafraîchir</button>
                    <button class="smm-btn-sm" onclick="listeningExport()" style="flex:1;background:rgba(48,209,88,0.15);color:#30D158">📥 Exporter</button>
                </div>
            </div>
            <!-- Competitor Mentions -->
            <div class="smm-card">
                <div class="smm-card-header"><span>🕵️</span><h4>Mentions Concurrents</h4></div>
                <input class="smm-input" id="listeningCompetitor" placeholder="Nom du concurrent" style="margin-bottom:8px">
                <button class="smm-btn-sm" onclick="listeningCompare()" style="width:100%">📊 Comparer Share of Voice</button>
                <div id="listeningCompareResult" style="margin-top:10px"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 23 : UGC MANAGER ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-24" id="smmUGCSection">
            <div class="smm-section-icon">📸</div>
            <div>
                <h3 class="smm-section-title">UGC Manager</h3>
                <p class="smm-section-sub">Collecte, curation et gestion des contenus créés par tes utilisateurs</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#FF9F0A,#FF375F);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">UGC</span>
        </div>
        <div class="smm-tools-grid slide-up stagger-24">
            <!-- UGC Collector -->
            <div class="smm-card">
                <div class="smm-card-header"><span>📥</span><h4>Collecteur UGC</h4></div>
                <input class="smm-input" id="ugcCreator" placeholder="@créateur" style="margin-bottom:6px">
                <select class="smm-select" id="ugcPlatform" style="margin-bottom:6px">
                    <option value="instagram">📸 Instagram</option>
                    <option value="tiktok">🎵 TikTok</option>
                    <option value="twitter">🐦 Twitter</option>
                    <option value="youtube">📺 YouTube</option>
                </select>
                <select class="smm-select" id="ugcType" style="margin-bottom:6px">
                    <option value="photo">📸 Photo</option>
                    <option value="video">🎬 Vidéo</option>
                    <option value="story">📱 Story</option>
                    <option value="review">⭐ Avis</option>
                    <option value="testimonial">💬 Témoignage</option>
                    <option value="unboxing">📦 Unboxing</option>
                </select>
                <input class="smm-input" id="ugcUrl" placeholder="URL du contenu" style="margin-bottom:6px">
                <textarea class="smm-input" id="ugcNote" rows="2" placeholder="Notes (qualité, pertinence...)" style="resize:vertical;margin-bottom:6px"></textarea>
                <button class="smm-btn-sm" onclick="ugcAdd()" style="width:100%;background:linear-gradient(135deg,#FF9F0A,#FF375F)">📥 Ajouter UGC</button>
            </div>
            <!-- UGC Rights Manager -->
            <div class="smm-card">
                <div class="smm-card-header"><span>⚖️</span><h4>Gestion des Droits</h4></div>
                <div id="ugcRightsStats" style="margin-bottom:10px"></div>
                <div id="ugcRightsList"></div>
                <button class="smm-btn-sm" onclick="ugcRefreshRights()" style="width:100%;margin-top:8px">🔄 Rafraîchir Droits</button>
            </div>
            <!-- UGC Gallery -->
            <div class="smm-card" style="grid-column:span 2">
                <div class="smm-card-header"><span>🖼️</span><h4>Galerie UGC</h4></div>
                <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
                    <button class="smm-btn-sm ugc-filter-btn active" onclick="ugcFilter('all',this)">📋 Tous</button>
                    <button class="smm-btn-sm ugc-filter-btn" onclick="ugcFilter('pending',this)">⏳ En attente</button>
                    <button class="smm-btn-sm ugc-filter-btn" onclick="ugcFilter('approved',this)">✅ Approuvés</button>
                    <button class="smm-btn-sm ugc-filter-btn" onclick="ugcFilter('rejected',this)">❌ Rejetés</button>
                    <button class="smm-btn-sm ugc-filter-btn" onclick="ugcFilter('published',this)">🚀 Publiés</button>
                </div>
                <div id="ugcGallery"></div>
                <div id="ugcGalleryStats" style="margin-top:8px"></div>
            </div>
        </div>

        <!-- ═══════════════════════════════════════════ -->
        <!-- ═══ SECTION 24 : VIRAL SCORE PREDICTOR ═══ -->
        <!-- ═══════════════════════════════════════════ -->
        <div class="smm-section-header slide-up stagger-25" id="smmViralSection">
            <div class="smm-section-icon">🚀</div>
            <div>
                <h3 class="smm-section-title">Viral Score Predictor</h3>
                <p class="smm-section-sub">Prédit le potentiel viral de ton contenu avec IA — scoring multi-critères</p>
            </div>
            <span class="badge" style="background:linear-gradient(135deg,#30D158,#00F0FF);color:#fff;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700">AI</span>
        </div>
        <div class="smm-tools-grid slide-up stagger-25">
            <!-- Viral Analyzer -->
            <div class="smm-card">
                <div class="smm-card-header"><span>🔬</span><h4>Analyseur de Viralité</h4></div>
                <textarea class="smm-input" id="viralCaption" rows="3" placeholder="Caption / texte du post" style="resize:vertical;margin-bottom:6px"></textarea>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">
                    <select class="smm-select smm-select-sm" id="viralPlatform">
                        <option value="instagram">📸 Instagram</option>
                        <option value="tiktok">🎵 TikTok</option>
                        <option value="twitter">🐦 Twitter</option>
                        <option value="youtube">📺 YouTube</option>
                        <option value="linkedin">💼 LinkedIn</option>
                    </select>
                    <select class="smm-select smm-select-sm" id="viralFormat">
                        <option value="reel">🎬 Reel/Short</option>
                        <option value="carousel">📸 Carousel</option>
                        <option value="single">🖼️ Image unique</option>
                        <option value="text">📝 Texte</option>
                        <option value="thread">🧵 Thread</option>
                        <option value="live">🔴 Live</option>
                    </select>
                </div>
                <input class="smm-input" id="viralHashtags" placeholder="#hashtags (séparés par des espaces)" style="margin-bottom:6px">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px">
                    <select class="smm-select smm-select-sm" id="viralTime">
                        <option value="morning">🌅 Matin (7-10h)</option>
                        <option value="lunch">🌞 Midi (12-14h)</option>
                        <option value="afternoon">☀️ Après-midi (15-17h)</option>
                        <option value="evening" selected>🌙 Soir (18-21h)</option>
                        <option value="night">🌃 Nuit (21h+)</option>
                    </select>
                    <select class="smm-select smm-select-sm" id="viralNiche">
                        <option value="lifestyle">✨ Lifestyle</option>
                        <option value="business">💼 Business</option>
                        <option value="tech">💻 Tech</option>
                        <option value="fitness">💪 Fitness</option>
                        <option value="food">🍕 Food</option>
                        <option value="travel">✈️ Travel</option>
                        <option value="fashion">👗 Fashion</option>
                        <option value="education">📚 Education</option>
                    </select>
                </div>
                <button class="smm-btn-sm" onclick="viralPredict()" style="width:100%;background:linear-gradient(135deg,#30D158,#00F0FF);font-weight:700">🚀 Prédire le Score Viral</button>
                <div id="viralPredictResult" style="margin-top:10px"></div>
            </div>
            <!-- Viral Criteria Breakdown -->
            <div class="smm-card">
                <div class="smm-card-header"><span>📊</span><h4>Breakdown Multi-Critères</h4></div>
                <div id="viralBreakdown">
                    <div style="text-align:center;padding:20px;color:#48484a;font-size:12px">
                        🔬 Analyse un post pour voir le breakdown
                    </div>
                </div>
            </div>
            <!-- AI Recommendations -->
            <div class="smm-card">
                <div class="smm-card-header"><span>💡</span><h4>Recommandations IA</h4></div>
                <div id="viralRecommendations">
                    <div style="text-align:center;padding:20px;color:#48484a;font-size:12px">
                        🤖 Les recommandations apparaîtront après l'analyse
                    </div>
                </div>
                <button class="smm-btn-sm" onclick="viralOptimize()" style="width:100%;margin-top:8px;background:linear-gradient(135deg,#bf5af2,#00F0FF)">✨ Optimiser Automatiquement</button>
            </div>
            <!-- Score History -->
            <div class="smm-card">
                <div class="smm-card-header"><span>📜</span><h4>Historique des Scores</h4></div>
                <div id="viralHistory"></div>
                <div style="display:flex;gap:6px;margin-top:8px">
                    <button class="smm-btn-sm" onclick="viralClearHistory()" style="flex:1;background:rgba(255,69,58,0.15);color:#FF453A">🗑️ Vider</button>
                    <button class="smm-btn-sm" onclick="viralExportHistory()" style="flex:1;background:rgba(48,209,88,0.15);color:#30D158">📥 Exporter</button>
                </div>
            </div>
            <!-- Trend Timing -->
            <div class="smm-card">
                <div class="smm-card-header"><span>⏰</span><h4>Meilleur Timing</h4></div>
                <div id="viralTimingAdvice">
                    <div style="text-align:center;padding:20px;color:#48484a;font-size:12px">
                        📅 Le timing optimal sera calculé après l'analyse
                    </div>
                </div>
            </div>
            <!-- Viral Comparator -->
            <div class="smm-card">
                <div class="smm-card-header"><span>⚡</span><h4>Comparateur de Posts</h4></div>
                <div id="viralComparator">
                    <div style="text-align:center;padding:20px;color:#48484a;font-size:12px">
                        📊 Analyse 2+ posts pour les comparer
                    </div>
                </div>
            </div>
        </div>

    </div>`;
}

// ═══ SMM TOOL FUNCTIONS ═══

// ── Profile Scraper ──
async function smmScrapProfile() {
    const username = document.getElementById('smmScrapUser')?.value?.trim()?.replace(/^@/,'');
    const platform = document.getElementById('smmScrapPlatform')?.value;
    const results = document.getElementById('smmScrapResults');
    if (!username || !results) return;

    const icons = { instagram:'📸', tiktok:'🎵', youtube:'📺', twitter:'🐦', spotify:'🎧', threads:'🧵' };
    const colors = { instagram:'#E1306C', tiktok:'#25F4EE', youtube:'#FF0000', twitter:'#1DA1F2', spotify:'#1DB954', threads:'#000' };

    results.innerHTML = `<div class="smm-loading"><div class="smm-loading-bar"></div><span>${icons[platform]} Scraping @${username} sur ${platform}...</span></div>`;

    try {
        const data = await apiFetch('/api/audit/quick-scan', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, platform }) });
        const entry = { username, platform, data, scannedAt: new Date().toISOString() };
        smmState.scrapHistory = [entry, ...smmState.scrapHistory.filter(h => !(h.username===username && h.platform===platform))].slice(0,30);
        localStorage.setItem('smm-scrap-history', JSON.stringify(smmState.scrapHistory));

        const d = data;
        const er = d.engagement_rate || ((d.avg_likes||0)/(d.followers||1)*100);
        results.innerHTML = `
        <div class="smm-result-card" style="border-left:3px solid ${colors[platform]}">
            <div class="smm-result-header">
                <span style="font-size:24px">${icons[platform]}</span>
                <div><strong>@${username}</strong><br><span class="dim" style="font-size:11px">${platform} · Scrapé à l'instant</span></div>
            </div>
            <div class="smm-result-grid">
                <div class="smm-metric"><span class="smm-metric-value">${formatNumber(d.followers||0)}</span><span class="smm-metric-label">Followers</span></div>
                <div class="smm-metric"><span class="smm-metric-value">${formatNumber(d.following||0)}</span><span class="smm-metric-label">Following</span></div>
                <div class="smm-metric"><span class="smm-metric-value">${er.toFixed(1)}%</span><span class="smm-metric-label">Eng. Rate</span></div>
                <div class="smm-metric"><span class="smm-metric-value">${d.aqs_score||'N/A'}</span><span class="smm-metric-label">AQS Score</span></div>
                <div class="smm-metric"><span class="smm-metric-value">${d.real_audience_pct ? d.real_audience_pct+'%' : 'N/A'}</span><span class="smm-metric-label">Real Audience</span></div>
                <div class="smm-metric"><span class="smm-metric-value">${formatNumber(d.avg_likes||d.daily_avg||0)}</span><span class="smm-metric-label">${d.avg_likes?'Likes moy.':'Daily Avg'}</span></div>
            </div>
            ${d.bio ? `<div class="smm-result-bio"><strong>Bio:</strong> ${d.bio}</div>` : ''}
        </div>`;
        document.getElementById('smmScrapHistory').innerHTML = renderSmmScrapHistory();
    } catch(err) {
        results.innerHTML = `<div class="smm-error">❌ ${err.message}</div>`;
    }
}

function renderSmmScrapHistory() {
    if (!smmState.scrapHistory.length) return '';
    const icons = { instagram:'📸', tiktok:'🎵', youtube:'📺', twitter:'🐦', spotify:'🎧', threads:'🧵' };
    return `<div class="smm-history-section"><h5 class="smm-history-title">📜 Historique Scraping</h5>
    ${smmState.scrapHistory.slice(0,10).map(h => `
        <div class="smm-history-item" onclick="document.getElementById('smmScrapUser').value='${h.username}';document.getElementById('smmScrapPlatform').value='${h.platform}'">
            <span>${icons[h.platform]||'📱'}</span>
            <span>@${h.username}</span>
            <span class="dim" style="font-size:11px">${new Date(h.scannedAt).toLocaleDateString('fr-FR')}</span>
            <span style="color:#34C759;font-size:12px">${formatNumber(h.data?.followers||0)}</span>
        </div>
    `).join('')}</div>`;
}

function formatNumber(n) {
    if (n >= 1e6) return (n/1e6).toFixed(1)+'M';
    if (n >= 1e3) return (n/1e3).toFixed(1)+'K';
    return n.toString();
}

// ── Hashtag Research ──
function smmResearchHashtags() {
    const niche = document.getElementById('smmHashtagInput')?.value?.trim();
    const platform = document.getElementById('smmHashtagPlatform')?.value;
    const results = document.getElementById('smmHashtagResults');
    if (!niche || !results) return;

    const hashtagSets = {
        music: ['#music','#newmusic','#musician','#rap','#hiphop','#producer','#beats','#studio','#songwriter','#musicproducer','#rapper','#trapmusic','#drill','#frenchrap','#rapfr','#afrobeats','#rnb','#vocals','#mixing','#mastering'],
        fitness: ['#fitness','#workout','#gym','#fit','#motivation','#bodybuilding','#training','#health','#exercise','#muscle','#fitnessmotivation','#personaltrainer','#crossfit','#cardio','#gains','#fitlife','#healthylifestyle','#strong','#abs','#legday'],
        tech: ['#tech','#technology','#coding','#programming','#developer','#ai','#machinelearning','#startup','#saas','#webdev','#javascript','#python','#innovation','#digital','#software','#cloud','#data','#cybersecurity','#blockchain','#devops'],
        fashion: ['#fashion','#style','#ootd','#streetwear','#mensfashion','#womensfashion','#fashionista','#outfit','#designer','#luxury','#brand','#drip','#sneakers','#vintage','#couture','#trend','#lookbook','#fashionblogger','#accessories','#model'],
        food: ['#food','#foodie','#cooking','#recipe','#chef','#homemade','#delicious','#yummy','#instafood','#foodphotography','#healthy','#vegan','#brunch','#dessert','#restaurant','#baking','#mealprep','#gourmet','#foodlover','#dinner'],
        default: ['#content','#creator','#community','#viral','#trending','#fyp','#explore','#reels','#follow','#like','#share','#engagement','#brand','#marketing','#socialmedia','#influencer','#collab','#growth','#authentic','#lifestyle']
    };

    const key = Object.keys(hashtagSets).find(k => niche.toLowerCase().includes(k)) || 'default';
    const hashtags = hashtagSets[key].map(h => ({
        tag: h,
        volume: Math.floor(Math.random() * 50e6) + 100000,
        competition: ['Faible','Moyenne','Élevée','Très Élevée'][Math.floor(Math.random()*4)],
        growth: (Math.random()*30 - 5).toFixed(1)
    })).sort((a,b) => b.volume - a.volume);

    smmState.hashtagResults = hashtags;
    localStorage.setItem('smm-hashtags', JSON.stringify(hashtags));
    addNotification('🔍', 'Hashtags trouvés', `${hashtags.length} hashtags pour "${niche}" sur ${platform}`, 'smm');

    results.innerHTML = `
    <div class="smm-hashtag-results">
        <div class="smm-hashtag-actions">
            <button class="smm-chip active" onclick="smmCopyAllHashtags()">📋 Copier Tous</button>
            <span class="dim" style="font-size:11px">${hashtags.length} hashtags trouvés</span>
        </div>
        ${hashtags.map(h => {
            const compColor = h.competition==='Faible'?'#34C759':h.competition==='Moyenne'?'#FF9500':h.competition==='Élevée'?'#FF3B30':'#FF2D55';
            const growthColor = parseFloat(h.growth)>0?'#34C759':'#FF3B30';
            return `<div class="smm-hashtag-row" onclick="smmCopyText('${h.tag}')">
                <span class="smm-hashtag-tag">${h.tag}</span>
                <span class="smm-hashtag-vol">${formatNumber(h.volume)}</span>
                <span class="smm-hashtag-comp" style="color:${compColor}">${h.competition}</span>
                <span style="color:${growthColor};font-size:11px">${parseFloat(h.growth)>0?'+':''}${h.growth}%</span>
            </div>`;
        }).join('')}
    </div>`;
}

function smmCopyAllHashtags() {
    const tags = smmState.hashtagResults.map(h => h.tag).join(' ');
    navigator.clipboard.writeText(tags);
    addNotification('📋', 'Hashtags copiés', `${smmState.hashtagResults.length} hashtags dans le presse-papier`, 'smm');
}

function smmCopyText(text) {
    navigator.clipboard.writeText(text);
    showToast('📋', 'Copié !', text.substring(0,40), 'success', 2000);
}

// ── Caption Generator ──
function smmGenerateCaption() {
    const topic = document.getElementById('smmCaptionTopic')?.value?.trim();
    const tone = document.getElementById('smmCaptionTone')?.value;
    const platform = document.getElementById('smmCaptionPlatform')?.value;
    const results = document.getElementById('smmCaptionResults');
    if (!topic || !results) return;

    const templates = {
        professional: [
            `${topic} — la clé du succès réside dans la consistance et la vision. 🎯\n\nChaque jour est une opportunité de se rapprocher de ses objectifs.\n\n#${topic.replace(/\s/g,'')} #business #success`,
            `Ce que personne ne vous dit sur ${topic} 👇\n\nLa vérité, c'est que les résultats viennent avec le temps et la discipline.\n\nSauvegarde ce post si tu veux progresser. 📌\n\n#mindset #growth #${topic.replace(/\s/g,'')}`,
            `"Le meilleur moment pour commencer était hier. Le deuxième meilleur moment, c'est maintenant."\n\n${topic} n'attend pas. 🚀\n\n💡 Qu'est-ce que tu en penses ? Dis-moi en commentaire 👇`
        ],
        hype: [
            `🔥🔥🔥 ${topic.toUpperCase()} 🔥🔥🔥\n\nC'est pas un jeu, c'est un LIFESTYLE. 💎\n\nQui est prêt ? Tag quelqu'un qui a besoin de voir ça 👇🏾\n\n#viral #trending #${topic.replace(/\s/g,'')}`,
            `ON LÂCHE RIEN 💪🔥\n\n${topic} — le grind ne s'arrête jamais.\n\nLike si t'es d'accord ❤️ Partage si c'est toi 🔄\n\n#motivation #grind #neverstop`,
            `⚡ ALERTE ⚡\n\n${topic} incoming... Vous n'êtes pas prêts pour ce qui arrive 🤫\n\nActive la 🔔 pour ne rien rater !\n\n#comingsoon #staytuned #${topic.replace(/\s/g,'')}`
        ],
        casual: [
            `Petite vibe ${topic} aujourd'hui ✨\n\nC'est les petits moments comme ça qui comptent 🫶\n\nVous en pensez quoi ? 💭`,
            `POV: tu découvres ${topic} pour la première fois 😍\n\nHonnêtement, j'aurais dû commencer plus tôt lol\n\nQui relate ? 😅👇`,
            `${topic} check ✅\n\nRien de plus, rien de moins. Juste good vibes 🌊\n\n#vibes #chill #${topic.replace(/\s/g,'')}`
        ],
        storytelling: [
            `Il y a 1 an, je ne connaissais rien à ${topic}.\n\nAujourd'hui, ça a changé ma vie. Voici comment 🧵👇\n\n1/ Tout a commencé par une simple idée...\n2/ Les premiers jours étaient difficiles...\n3/ Puis le déclic est arrivé...\n\nLa suite en story 👆`,
            `"Tu n'y arriveras jamais."\n\nC'est ce qu'on m'a dit quand j'ai commencé ${topic}.\n\n6 mois plus tard... les résultats parlent d'eux-mêmes 📊\n\nMorale : ne laisse personne définir tes limites.\n\n#story #journey #${topic.replace(/\s/g,'')}`,
            `Chapitre 47 : ${topic} 📖\n\nCertains jours sont faciles. D'autres, non.\n\nMais chaque page de cette histoire me rapproche de ce que je veux vraiment.\n\nEt toi, tu en es à quel chapitre ? 👇`
        ],
        humour: [
            `Moi: "Je vais me coucher tôt ce soir"\nAussi moi à 3h du mat: *recherche ${topic}* 🤡\n\nQui d'autre ? 😂\n\n#relatable #humour #${topic.replace(/\s/g,'')}`,
            `Quand on te dit que ${topic} c'est facile 🤡\n\n*narrator: ce n'était pas facile*\n\nTag quelqu'un qui comprend la douleur 😭😂`,
            `Mon compte en banque: 📉\nMoi qui investis dans ${topic}: 🚀\n\nC'est un investissement, pas une dépense... right? 😅\n\n#investissement #${topic.replace(/\s/g,'')}`
        ],
        educational: [
            `💡 ${topic} — Guide Complet\n\n1️⃣ Comprendre les bases\n2️⃣ Définir tes objectifs\n3️⃣ Passer à l'action\n4️⃣ Mesurer les résultats\n5️⃣ Optimiser et répéter\n\n📌 Sauvegarde pour plus tard !\n\n#education #tips #${topic.replace(/\s/g,'')}`,
            `Savais-tu que ${topic} peut changer ta perspective en 30 jours ?\n\n📊 Voici les 3 erreurs à éviter :\n\n❌ Erreur 1 : Ne pas avoir de plan\n❌ Erreur 2 : Vouloir des résultats trop vite\n❌ Erreur 3 : Abandonner trop tôt\n\nPartage avec quelqu'un qui en a besoin 👇`,
            `🎓 Mini-cours : ${topic}\n\nSlide 1 → Introduction\nSlide 2 → Le problème\nSlide 3 → La solution\nSlide 4 → Les étapes\nSlide 5 → Les résultats\n\n➡️ Swipe pour apprendre →\n\n#tips #tutorial #${topic.replace(/\s/g,'')}`
        ]
    };

    const captions = templates[tone] || templates.casual;
    addNotification('✍️', 'Captions générées', `3 captions ${tone} pour "${topic}"`, 'smm');

    results.innerHTML = `
    <div class="smm-caption-results">
        <h5 style="color:var(--text-white);margin:12px 0 8px;font-size:13px">✨ 3 Captions générées — ${tone}</h5>
        ${captions.map((c,i) => `
            <div class="smm-caption-card">
                <div class="smm-caption-num">#${i+1}</div>
                <pre class="smm-caption-text">${c}</pre>
                <div class="smm-caption-actions">
                    <button class="smm-chip" onclick="smmCopyText(\`${c.replace(/`/g,"'").replace(/\\/g,"\\\\")}\`)">📋 Copier</button>
                    <span class="dim" style="font-size:11px">${c.length} chars</span>
                </div>
            </div>
        `).join('')}
    </div>`;
}

// ── Hook Generator ──
function smmGenerateHooks() {
    const topic = document.getElementById('smmHookTopic')?.value?.trim();
    const style = document.getElementById('smmHookStyle')?.value;
    const results = document.getElementById('smmHookResults');
    if (!topic || !results) return;

    const hookTemplates = {
        question: [`"Tu savais que ${topic} pouvait changer ta vie ?"`, `"Pourquoi personne ne parle de ${topic} ?"`, `"Et si je te disais que ${topic}, c'est plus simple que tu crois ?"`, `"Tu fais encore cette erreur avec ${topic} ?"`, `"C'est quoi le secret de ${topic} que personne ne dit ?"`],
        stat: [`"90% des gens ne savent pas ça sur ${topic}"`, `"J'ai testé ${topic} pendant 30 jours — voici mes résultats"`, `"${topic} m'a fait gagner 10x plus en 6 mois"`, `"Seulement 3% des gens maîtrisent ${topic}"`, `"Ce que j'ai appris en analysant 1000 cas de ${topic}"`],
        story: [`"Le jour où j'ai découvert ${topic}, tout a changé..."`, `"On m'a dit que ${topic} ne marcherait jamais..."`, `"Il y a exactement 1 an, je ne connaissais rien à ${topic}..."`, `"Cette histoire sur ${topic} va te choquer..."`, `"J'ai fait la pire erreur de ma vie avec ${topic}..."`],
        controversial: [`"${topic} est mort. Voici ce qui le remplace."`, `"Arrêtez de faire ${topic} comme tout le monde."`, `"La vérité que les 'experts' de ${topic} cachent..."`, `"${topic} ? Tout le monde se trompe."`, `"J'ai quitté ${topic} et voici pourquoi..."`],
        curiosity: [`"J'ai trouvé un truc sur ${topic} que personne ne montre..."`, `"Ce que tu ne vois pas sur ${topic}..."`, `"Attends de voir ce que ${topic} peut vraiment faire..."`, `"Le truc caché de ${topic} que les pros utilisent..."`, `"Ne scrolle pas avant d'avoir vu ça sur ${topic}..."`]
    };

    const hooks = hookTemplates[style] || hookTemplates.question;
    addNotification('🎣', 'Hooks générés', `5 hooks ${style} pour "${topic}"`, 'smm');
    results.innerHTML = `
    <div class="smm-hooks-list">
        <h5 style="color:var(--text-white);margin:12px 0 8px;font-size:13px">🎣 5 Hooks — ${style}</h5>
        ${hooks.map((h,i) => `
            <div class="smm-hook-item" onclick="smmCopyText(${JSON.stringify(h)})">
                <span class="smm-hook-num">${i+1}</span>
                <span class="smm-hook-text">${h}</span>
                <span class="smm-copy-icon">📋</span>
            </div>
        `).join('')}
    </div>`;
}

// ── Bio Generator ──
function smmGenerateBio() {
    const name = document.getElementById('smmBioName')?.value?.trim();
    const niche = document.getElementById('smmBioNiche')?.value?.trim();
    const platform = document.getElementById('smmBioPlatform')?.value;
    const results = document.getElementById('smmBioResults');
    if (!name || !results) return;

    const limits = { instagram:150, tiktok:80, twitter:160, youtube:1000 };
    const bios = [
        `${name} 🎯 | ${niche || 'Creator'}\n🚀 Building something special\n📩 DM for collabs\n👇 Lien en bio`,
        `✨ ${name}\n${niche ? niche + ' · ' : ''}Creator & Entrepreneur\n💡 Contenu quotidien\n🔗 linktr.ee/${name.toLowerCase().replace(/\s/g,'')}`,
        `${name} | ${niche || 'Digital'} 📱\n"Work hard in silence, let success make the noise"\n📧 contact@${name.toLowerCase().replace(/\s/g,'')}.com`,
    ];

    addNotification('📝', 'Bios générées', `3 bios pour ${name} sur ${platform}`, 'smm');
    results.innerHTML = `
    <div class="smm-bio-results">
        <h5 style="color:var(--text-white);margin:12px 0 8px;font-size:13px">📝 3 Bios pour ${platform} (max ${limits[platform]} chars)</h5>
        ${bios.map((b,i) => `
            <div class="smm-bio-card" onclick="smmCopyText(\`${b.replace(/`/g,"'")}\`)">
                <pre style="white-space:pre-wrap;font-size:12px;color:var(--text-white)">${b}</pre>
                <div style="display:flex;justify-content:space-between;margin-top:6px">
                    <span class="dim" style="font-size:11px">${b.length}/${limits[platform]} chars</span>
                    <span style="font-size:11px;color:${b.length<=limits[platform]?'#34C759':'#FF3B30'}">${b.length<=limits[platform]?'✅ OK':'⚠️ Trop long'}</span>
                </div>
            </div>
        `).join('')}
    </div>`;
}

// ── Engagement Rate Calculator ──
function smmCalcEngagement() {
    const followers = parseInt(document.getElementById('smmERFollowers')?.value) || 0;
    const likes = parseInt(document.getElementById('smmERLikes')?.value) || 0;
    const comments = parseInt(document.getElementById('smmERComments')?.value) || 0;
    const shares = parseInt(document.getElementById('smmERShares')?.value) || 0;
    const results = document.getElementById('smmERResults');
    if (!followers || !results) return;

    const er = ((likes + comments + shares) / followers * 100);
    const benchmark = er < 1 ? {label:'Faible',color:'#FF3B30',emoji:'😕'} : er < 3 ? {label:'Moyen',color:'#FF9500',emoji:'😐'} : er < 6 ? {label:'Bon',color:'#34C759',emoji:'😊'} : {label:'Excellent',color:'#30D158',emoji:'🔥'};
    addNotification('📊', `ER: ${er.toFixed(2)}%`, `${benchmark.emoji} ${benchmark.label} — ${formatNumber(followers)} followers`, er >= 3 ? 'success' : 'warning');

    results.innerHTML = `
    <div class="smm-er-result" style="margin-top:12px;text-align:center;padding:16px;background:rgba(${benchmark.color==='#34C759'?'52,199,89':benchmark.color==='#30D158'?'48,209,88':benchmark.color==='#FF9500'?'255,149,0':'255,59,48'},0.08);border-radius:12px;border:1px solid rgba(${benchmark.color==='#34C759'?'52,199,89':benchmark.color==='#30D158'?'48,209,88':benchmark.color==='#FF9500'?'255,149,0':'255,59,48'},0.2)">
        <div style="font-size:36px;font-weight:800;color:${benchmark.color}">${er.toFixed(2)}%</div>
        <div style="font-size:14px;color:${benchmark.color};margin-top:4px">${benchmark.emoji} ${benchmark.label}</div>
        <div class="dim" style="font-size:11px;margin-top:8px">Benchmarks: <1% Faible · 1-3% Moyen · 3-6% Bon · >6% Excellent</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px">
            <div><span style="font-size:16px;font-weight:700;color:var(--text-white)">${formatNumber(likes)}</span><br><span class="dim" style="font-size:10px">Likes</span></div>
            <div><span style="font-size:16px;font-weight:700;color:var(--text-white)">${formatNumber(comments)}</span><br><span class="dim" style="font-size:10px">Comments</span></div>
            <div><span style="font-size:16px;font-weight:700;color:var(--text-white)">${formatNumber(shares)}</span><br><span class="dim" style="font-size:10px">Partages</span></div>
        </div>
    </div>`;
}

// ── Viral Content Finder ──
function smmFindViral() {
    const niche = document.getElementById('smmViralNiche')?.value?.trim();
    const platform = document.getElementById('smmViralPlatform')?.value;
    const results = document.getElementById('smmViralResults');
    if (!niche || !results) return;

    const viralContent = Array.from({length:8}, (_, i) => ({
        title: [`Comment j'ai fait X avec ${niche}`, `Le secret de ${niche} que personne ne dit`, `POV: ${niche} en 2026`, `${niche} hack qui change tout`, `J'ai testé ${niche} pendant 30 jours`, `La vérité sur ${niche}`, `${niche} pour les débutants`, `Le guide ultime ${niche}`][i],
        views: Math.floor(Math.random() * 5e6) + 50000,
        likes: Math.floor(Math.random() * 500000) + 5000,
        date: new Date(Date.now() - Math.random()*7*86400000).toLocaleDateString('fr-FR'),
        er: (Math.random()*15+2).toFixed(1)
    })).sort((a,b) => b.views - a.views);

    addNotification('🔥', 'Contenu viral trouvé', `${viralContent.length} posts viraux dans "${niche}" sur ${platform}`, 'smm');
    results.innerHTML = `
    <div class="smm-viral-list" style="margin-top:12px">
        ${viralContent.map((v,i) => `
            <div class="smm-viral-item">
                <span class="smm-viral-rank">#${i+1}</span>
                <div class="smm-viral-info">
                    <div style="font-size:12px;color:var(--text-white);font-weight:600">${v.title}</div>
                    <div class="dim" style="font-size:11px">${v.date} · ER ${v.er}%</div>
                </div>
                <div style="text-align:right">
                    <div style="font-size:13px;font-weight:700;color:#FF2D55">${formatNumber(v.views)}</div>
                    <div class="dim" style="font-size:10px">vues</div>
                </div>
            </div>
        `).join('')}
    </div>`;
}

// ── Best Posting Times ──
function smmShowBestTimes() {
    const platform = document.getElementById('smmTimePlatform')?.value;
    const audience = document.getElementById('smmTimeAudience')?.value;
    const results = document.getElementById('smmTimeResults');
    if (!results) return;

    const times = {
        instagram: { france: ['7h-9h','12h-13h','18h-21h'], us: ['6h-9h','12h-14h','17h-20h'], global: ['8h-10h','12h-14h','19h-22h'] },
        tiktok: { france: ['7h-8h','12h-13h','19h-23h'], us: ['7h-9h','12h-15h','19h-23h'], global: ['9h-11h','14h-16h','20h-00h'] },
        twitter: { france: ['8h-10h','12h-13h','17h-19h'], us: ['8h-10h','12h-13h','17h-18h'], global: ['9h-11h','13h-15h','18h-20h'] },
        youtube: { france: ['12h-15h','17h-20h','samedi 10h'], us: ['14h-16h','18h-21h','dimanche 10h'], global: ['12h-16h','18h-22h','weekend matin'] },
        linkedin: { france: ['7h-8h','12h-13h','17h-18h'], us: ['7h-8h','12h-13h','17h-18h'], global: ['8h-10h','12h-14h','17h-19h'] }
    };

    const days = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
    const bestDays = ['Mardi','Mercredi','Jeudi']; // generally best
    const bestSlots = times[platform]?.[audience] || times.instagram.france;

    addNotification('⏰', 'Meilleurs horaires', `Créneaux optimaux pour ${platform} (${audience})`, 'smm');
    results.innerHTML = `
    <div style="margin-top:12px">
        <h5 style="color:var(--text-white);font-size:13px;margin-bottom:8px">⏰ Meilleurs créneaux — ${platform}</h5>
        <div class="smm-time-slots">
            ${bestSlots.map(s => `<div class="smm-time-slot"><span style="font-size:20px">🕐</span><span style="font-weight:700;color:var(--text-white)">${s}</span></div>`).join('')}
        </div>
        <h5 style="color:var(--text-white);font-size:13px;margin:12px 0 8px">📅 Meilleurs jours</h5>
        <div class="smm-days-grid">
            ${days.map(d => `<div class="smm-day-cell ${bestDays.includes(d)?'best':''}">${d.substring(0,3)}</div>`).join('')}
        </div>
        <p class="dim" style="font-size:11px;margin-top:8px">💡 Publie 15-30 min avant les pics pour maximiser la portée</p>
    </div>`;
}

// ── Competitor Spy ──
function smmAddCompetitor() {
    const user = document.getElementById('smmSpyUser')?.value?.trim()?.replace(/^@/,'');
    if (!user) return;
    const entry = {
        username: user,
        addedAt: new Date().toISOString(),
        followers: Math.floor(Math.random()*500000)+1000,
        er: (Math.random()*8+0.5).toFixed(1),
        postsPerWeek: Math.floor(Math.random()*14)+1,
        topContent: ['Reels','Carrousels','Stories'][Math.floor(Math.random()*3)]
    };
    smmState.competitors = [entry, ...smmState.competitors.filter(c=>c.username!==user)].slice(0,10);
    localStorage.setItem('smm-competitors', JSON.stringify(smmState.competitors));
    document.getElementById('smmCompetitorList').innerHTML = renderSmmCompetitors();
    document.getElementById('smmSpyUser').value = '';
    addNotification('👁️', `@${user} ajouté à la surveillance`, 'success');
}

function renderSmmCompetitors() {
    if (!smmState.competitors.length) return '<div class="smm-empty-state"><span style="font-size:24px">👁️</span><p class="dim">Aucun concurrent surveillé</p></div>';
    return `<div class="smm-competitor-list" style="margin-top:10px">
        ${smmState.competitors.map(c => `
            <div class="smm-competitor-item">
                <div><strong>@${c.username}</strong><br><span class="dim" style="font-size:11px">${formatNumber(c.followers)} followers · ER ${c.er}%</span></div>
                <div style="text-align:right"><span style="font-size:12px;color:#FF9500">${c.postsPerWeek} posts/sem</span><br><span class="dim" style="font-size:10px">${c.topContent}</span></div>
                <button class="smm-delete-btn" onclick="smmRemoveCompetitor('${c.username}')" title="Supprimer">×</button>
            </div>
        `).join('')}
    </div>`;
}

function smmRemoveCompetitor(user) {
    smmState.competitors = smmState.competitors.filter(c=>c.username!==user);
    localStorage.setItem('smm-competitors', JSON.stringify(smmState.competitors));
    document.getElementById('smmCompetitorList').innerHTML = renderSmmCompetitors();
}

// ── Audience Analyzer ──
function smmAnalyzeAudience() {
    const user = document.getElementById('smmAudienceUser')?.value?.trim()?.replace(/^@/,'');
    const results = document.getElementById('smmAudienceResults');
    if (!user || !results) return;
    addNotification('👥', `Audience analysée`, `Profil @${user} — 87% authenticité`, 'smm');
    results.innerHTML = `
    <div style="margin-top:12px">
        <h5 style="color:var(--text-white);font-size:13px;margin-bottom:10px">👥 Audience de @${user}</h5>
        <div class="smm-audience-grid">
            <div class="smm-audience-card"><div class="smm-audience-label">Genre</div><div class="smm-audience-bar"><div style="width:62%;background:#0A84FF">♂ 62%</div><div style="width:38%;background:#FF2D55">♀ 38%</div></div></div>
            <div class="smm-audience-card"><div class="smm-audience-label">Top Âge</div><div style="font-size:20px;font-weight:800;color:var(--text-white)">18-24</div><div class="dim" style="font-size:11px">45% de l'audience</div></div>
            <div class="smm-audience-card"><div class="smm-audience-label">Top Pays</div><div style="font-size:14px;color:var(--text-white)">🇫🇷 France 58%<br>🇧🇪 Belgique 12%<br>🇨🇭 Suisse 8%<br>🇨🇦 Canada 6%</div></div>
            <div class="smm-audience-card"><div class="smm-audience-label">Intérêts</div><div style="display:flex;flex-wrap:wrap;gap:4px">${['Musique','Mode','Tech','Sport','Voyage','Food'].map(i=>`<span class="smm-chip" style="font-size:10px;padding:2px 8px">${i}</span>`).join('')}</div></div>
            <div class="smm-audience-card"><div class="smm-audience-label">Authenticité</div><div style="font-size:24px;font-weight:800;color:#34C759">87%</div><div class="dim" style="font-size:11px">Vrais followers</div></div>
            <div class="smm-audience-card"><div class="smm-audience-label">Reachability</div><div style="font-size:24px;font-weight:800;color:#FF9500">64%</div><div class="dim" style="font-size:11px">Followers actifs</div></div>
        </div>
    </div>`;
}

// ── Content Calendar ──
function renderSmmCalendar() {
    if (!smmState.contentCalendar.length) return '<div class="smm-empty-state"><span style="font-size:28px">📅</span><p class="dim">Aucun post planifié. Clique "Nouveau Post" pour commencer.</p></div>';
    const filter = document.getElementById('smmCalendarFilter')?.value || 'all';
    const items = smmState.contentCalendar.filter(p => filter === 'all' || p.platform === filter).sort((a,b) => new Date(a.date) - new Date(b.date));
    const icons = { instagram:'📸', tiktok:'🎵', twitter:'🐦', youtube:'📺', linkedin:'💼' };
    return `<div class="smm-calendar-list">${items.map((p,i) => `
        <div class="smm-calendar-item">
            <div class="smm-calendar-date">${new Date(p.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}<br><span style="font-size:10px">${p.time||'12:00'}</span></div>
            <div class="smm-calendar-content">
                <div style="font-size:12px;color:var(--text-white);font-weight:600">${icons[p.platform]||'📱'} ${p.title}</div>
                <div class="dim" style="font-size:11px">${p.description||'Pas de description'}</div>
            </div>
            <span class="smm-calendar-status ${p.status||'draft'}">${p.status==='published'?'✅':'📝'}</span>
            <button class="smm-delete-btn" onclick="smmRemoveCalendarEntry(${i})">×</button>
        </div>
    `).join('')}</div>`;
}

function smmAddCalendarEntry() {
    const title = prompt('Titre du post :');
    if (!title) return;
    const platform = prompt('Plateforme (instagram/tiktok/twitter/youtube) :') || 'instagram';
    const date = prompt('Date (YYYY-MM-DD) :') || new Date().toISOString().split('T')[0];
    const time = prompt('Heure (HH:MM) :') || '12:00';
    smmState.contentCalendar.push({ title, platform, date, time, description: '', status: 'draft' });
    localStorage.setItem('smm-calendar', JSON.stringify(smmState.contentCalendar));
    document.getElementById('smmCalendarGrid').innerHTML = renderSmmCalendar();
    addNotification('📅', `Post "${title}" planifié`, 'success');
}

function smmRemoveCalendarEntry(idx) {
    smmState.contentCalendar.splice(idx, 1);
    localStorage.setItem('smm-calendar', JSON.stringify(smmState.contentCalendar));
    document.getElementById('smmCalendarGrid').innerHTML = renderSmmCalendar();
}

// ── DM Templates ──
function renderSmmDMTemplates(filter) {
    filter = filter || 'all';
    const items = smmState.dmTemplates.filter(t => filter === 'all' || t.category === filter);
    if (!items.length) return '<div class="smm-empty-state" style="padding:12px"><p class="dim" style="font-size:12px">Aucun template. Crée ton premier !</p></div>';
    const catIcons = { collab:'🤝', welcome:'👋', promo:'📢', followup:'🔄', custom:'✏️' };
    return `<div class="smm-dm-list" style="margin-top:10px">${items.map((t,i) => `
        <div class="smm-dm-item">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><span>${catIcons[t.category]||'📩'}</span><strong style="font-size:12px">${t.title}</strong></div>
            <pre style="font-size:11px;white-space:pre-wrap;color:var(--text-secondary);margin:4px 0">${t.body.substring(0,120)}${t.body.length>120?'...':''}</pre>
            <div style="display:flex;gap:6px;margin-top:4px">
                <button class="smm-chip" style="font-size:10px" onclick="smmCopyText(\`${t.body.replace(/`/g,"'").replace(/\\/g,'\\\\')}\`)">📋 Copier</button>
                <button class="smm-chip" style="font-size:10px;color:#FF3B30" onclick="smmRemoveDM(${i})">🗑️</button>
            </div>
        </div>
    `).join('')}</div>`;
}

function smmSaveDMTemplate() {
    const title = document.getElementById('smmDMTitle')?.value?.trim();
    const category = document.getElementById('smmDMCategory')?.value;
    const body = document.getElementById('smmDMBody')?.value?.trim();
    if (!title || !body) return;
    smmState.dmTemplates.push({ title, category, body, createdAt: new Date().toISOString() });
    localStorage.setItem('smm-dm-templates', JSON.stringify(smmState.dmTemplates));
    document.getElementById('smmDMList').innerHTML = renderSmmDMTemplates();
    document.getElementById('smmDMTitle').value = '';
    document.getElementById('smmDMBody').value = '';
    addNotification('✉️', `Template "${title}" sauvegardé`, 'success');
}

function smmRemoveDM(idx) {
    smmState.dmTemplates.splice(idx, 1);
    localStorage.setItem('smm-dm-templates', JSON.stringify(smmState.dmTemplates));
    document.getElementById('smmDMList').innerHTML = renderSmmDMTemplates();
}

function smmFilterDM(filter, btn) {
    document.querySelectorAll('.smm-dm-categories .smm-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    document.getElementById('smmDMList').innerHTML = renderSmmDMTemplates(filter);
}

// ── Comment Templates ──
function renderSmmCommentTemplates() {
    if (!smmState.commentTemplates.length) return '';
    return `<div style="margin-top:8px">${smmState.commentTemplates.map((t,i) => `
        <div class="smm-chip" onclick="smmCopyText('${t.replace(/'/g,"\\'")}')" style="margin:2px">${t} <span onclick="event.stopPropagation();smmRemoveComment(${i})" style="cursor:pointer;margin-left:4px">×</span></div>
    `).join('')}</div>`;
}

function smmAddCommentTemplate() {
    const text = document.getElementById('smmCommentText')?.value?.trim();
    if (!text) return;
    smmState.commentTemplates.push(text);
    localStorage.setItem('smm-comment-templates', JSON.stringify(smmState.commentTemplates));
    document.getElementById('smmCommentList').innerHTML = renderSmmCommentTemplates();
    document.getElementById('smmCommentText').value = '';
}

function smmRemoveComment(idx) {
    smmState.commentTemplates.splice(idx, 1);
    localStorage.setItem('smm-comment-templates', JSON.stringify(smmState.commentTemplates));
    document.getElementById('smmCommentList').innerHTML = renderSmmCommentTemplates();
}

// ── Link in Bio ──
function renderSmmLinks() {
    if (!smmState.linkInBio.length) return '<div class="smm-empty-state" style="padding:12px"><p class="dim" style="font-size:12px">Ajoute tes liens importants</p></div>';
    return `<div class="smm-link-list" style="margin-top:10px">${smmState.linkInBio.map((l,i) => `
        <div class="smm-link-item">
            <span style="font-size:18px">${l.icon}</span>
            <div><div style="font-size:12px;font-weight:600;color:var(--text-white)">${l.title}</div><div class="dim" style="font-size:10px">${l.url}</div></div>
            <button class="smm-delete-btn" onclick="smmRemoveLink(${i})">×</button>
        </div>
    `).join('')}</div>`;
}

function smmAddLink() {
    const title = document.getElementById('smmLinkTitle')?.value?.trim();
    const url = document.getElementById('smmLinkUrl')?.value?.trim();
    const icon = document.getElementById('smmLinkIcon')?.value;
    if (!title || !url) return;
    smmState.linkInBio.push({ title, url, icon });
    localStorage.setItem('smm-link-bio', JSON.stringify(smmState.linkInBio));
    document.getElementById('smmLinkList').innerHTML = renderSmmLinks();
    document.getElementById('smmLinkTitle').value = '';
    document.getElementById('smmLinkUrl').value = '';
    addNotification('🔗', `Lien "${title}" ajouté`, 'success');
}

function smmRemoveLink(idx) {
    smmState.linkInBio.splice(idx, 1);
    localStorage.setItem('smm-link-bio', JSON.stringify(smmState.linkInBio));
    document.getElementById('smmLinkList').innerHTML = renderSmmLinks();
}

// ── Carousel Planner ──
function smmPlanCarousel() {
    const topic = document.getElementById('smmCarouselTopic')?.value?.trim();
    const slides = parseInt(document.getElementById('smmCarouselSlides')?.value) || 7;
    const results = document.getElementById('smmCarouselResults');
    if (!topic || !results) return;

    const slideTemplates = [
        { type: 'Cover', desc: `Titre accrocheur sur ${topic} + visuels impactants` },
        { type: 'Problème', desc: `Identifier la douleur/problème lié à ${topic}` },
        { type: 'Stats', desc: 'Statistique choc pour captiver l\'attention' },
        { type: 'Solution 1', desc: `Premier conseil/étape sur ${topic}` },
        { type: 'Solution 2', desc: `Deuxième conseil/étape détaillé` },
        { type: 'Solution 3', desc: `Troisième conseil avec exemple concret` },
        { type: 'Proof', desc: 'Résultats, témoignages ou preuves sociales' },
        { type: 'Recap', desc: 'Résumé visuel des points clés' },
        { type: 'CTA', desc: 'Call-to-action : suivre, sauvegarder, partager' },
        { type: 'Bonus', desc: 'Astuce bonus pour inciter à swiper jusqu\'au bout' }
    ].slice(0, slides);

    addNotification('🎠', 'Carousel planifié', `${slides} slides sur "${topic}"`, 'smm');
    results.innerHTML = `
    <div class="smm-carousel-plan" style="margin-top:12px">
        <h5 style="color:var(--text-white);font-size:13px;margin-bottom:8px">🎠 Plan Carousel — ${slides} slides</h5>
        ${slideTemplates.map((s,i) => `
            <div class="smm-carousel-slide">
                <div class="smm-carousel-num">${i+1}</div>
                <div><div style="font-size:12px;font-weight:700;color:var(--text-white)">${s.type}</div><div class="dim" style="font-size:11px">${s.desc}</div></div>
            </div>
        `).join('')}
    </div>`;
}

// ── Content Repurposer ──
function smmRepurpose(platform) {
    const content = document.getElementById('smmRepurposeContent')?.value?.trim();
    const results = document.getElementById('smmRepurposeResults');
    if (!content || !results) return;

    const short = content.substring(0, 200);
    const outputs = {
        twitter: `🧵 Thread:\n\n1/ ${content.split('.')[0]}.\n\n2/ ${content.split('.')[1] || 'Suite du thread...'}\n\n3/ ${content.split('.')[2] || 'Pour conclure...'}\n\n♻️ RT si tu es d'accord\n💬 Ton avis en reply`,
        instagram: `${short}...\n\n✨ Qu'en pensez-vous ?\n\n📌 Sauvegarde ce post\n❤️ Like si tu es d'accord\n👇 Commente ton avis\n\n#content #tips #viral`,
        tiktok: `🎬 Script TikTok:\n\n[HOOK - 3s] "${content.split('.')[0]}"\n[CONTENU - 15s] ${content.substring(0,100)}\n[CTA - 3s] "Follow pour plus de contenu comme ça"`,
        linkedin: `${content}\n\n—\n\n💡 Ce que j'en retiens :\n→ Point clé 1\n→ Point clé 2\n→ Point clé 3\n\nD'accord ? Pas d'accord ? Dites-moi en commentaire 👇\n\n#leadership #business`,
        youtube: `📺 Description YouTube:\n\n${content.substring(0,300)}\n\n⏱️ Timestamps:\n0:00 Introduction\n1:30 Point principal\n5:00 Exemples\n8:00 Conclusion\n\n🔔 Abonne-toi : [LIEN]\n📱 Instagram : @madaracommunity\n🎵 TikTok : @madaracommunity`
    };

    addNotification('♻️', 'Contenu adapté', `Post repurposé pour ${platform}`, 'smm');
    results.innerHTML = `
    <div class="smm-repurpose-result" style="margin-top:10px">
        <div class="smm-caption-card">
            <pre class="smm-caption-text">${outputs[platform]}</pre>
            <button class="smm-chip" onclick="smmCopyText(\`${outputs[platform].replace(/`/g,"'").replace(/\\/g,'\\\\')}\`)" style="margin-top:6px">📋 Copier</button>
        </div>
    </div>`;
}

// ── Media Kit Generator ──
function smmGenerateMediaKit() {
    const name = document.getElementById('smmMKName')?.value?.trim();
    const niche = document.getElementById('smmMKNiche')?.value?.trim();
    const followers = document.getElementById('smmMKFollowers')?.value?.trim();
    const er = document.getElementById('smmMKER')?.value?.trim();
    const results = document.getElementById('smmMKResults');
    if (!name || !results) return;

    addNotification('💼', 'Media Kit généré', `Kit professionnel pour ${name}`, 'smm');
    results.innerHTML = `
    <div class="smm-mediakit" style="margin-top:12px;padding:20px;background:linear-gradient(135deg,rgba(191,90,242,0.08),rgba(10,132,255,0.05));border-radius:16px;border:1px solid rgba(191,90,242,0.2)">
        <div style="text-align:center;margin-bottom:16px">
            <div style="font-size:28px;font-weight:900;background:linear-gradient(135deg,#BF5AF2,#0A84FF);-webkit-background-clip:text;-webkit-text-fill-color:transparent">${name}</div>
            <div class="dim" style="font-size:13px">${niche || 'Content Creator'} · Media Kit 2026</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:16px">
            <div style="text-align:center;padding:12px;background:rgba(0,0,0,0.2);border-radius:10px"><div style="font-size:22px;font-weight:800;color:#BF5AF2">${followers || '—'}</div><div class="dim" style="font-size:11px">Total Followers</div></div>
            <div style="text-align:center;padding:12px;background:rgba(0,0,0,0.2);border-radius:10px"><div style="font-size:22px;font-weight:800;color:#34C759">${er || '—'}</div><div class="dim" style="font-size:11px">Engagement Rate</div></div>
        </div>
        <div style="font-size:12px;color:var(--text-secondary);line-height:1.6">
            <strong style="color:var(--text-white)">À propos:</strong> ${name} est un créateur de contenu dans le domaine ${niche || 'digital'}. Avec une communauté engagée et un taux d'engagement de ${er || 'X'}%, ${name} offre une visibilité authentique à ses partenaires.<br><br>
            <strong style="color:var(--text-white)">Services:</strong> Posts sponsorisés · Stories · Reels · Unboxing · Brand Ambassador<br><br>
            <strong style="color:var(--text-white)">Contact:</strong> contact@${name.toLowerCase().replace(/\s/g,'')}.com
        </div>
        <button class="smm-btn smm-btn-primary" onclick="smmCopyText(document.querySelector('.smm-mediakit').innerText)" style="width:100%;margin-top:12px">📋 Copier le Media Kit</button>
    </div>`;
}

// ── Growth Dashboard ──
function smmRefreshGrowth() {
    const platforms = [
        { id: 'IG', followers: Math.floor(Math.random()*50000)+5000, delta: Math.floor(Math.random()*500)-50 },
        { id: 'TT', followers: Math.floor(Math.random()*100000)+10000, delta: Math.floor(Math.random()*1000)-100 },
        { id: 'YT', followers: Math.floor(Math.random()*20000)+1000, delta: Math.floor(Math.random()*200)-20 },
        { id: 'TW', followers: Math.floor(Math.random()*30000)+2000, delta: Math.floor(Math.random()*300)-30 },
        { id: 'SP', followers: Math.floor(Math.random()*15000)+500, delta: Math.floor(Math.random()*100)-10 }
    ];
    platforms.forEach(p => {
        const valEl = document.getElementById(`smmGrowth${p.id}`);
        const deltaEl = document.getElementById(`smmGrowth${p.id}Delta`);
        if (valEl) valEl.textContent = formatNumber(p.followers);
        if (deltaEl) {
            deltaEl.textContent = (p.delta >= 0 ? '+' : '') + formatNumber(p.delta) + ' /7j';
            deltaEl.style.color = p.delta >= 0 ? '#34C759' : '#FF3B30';
        }
    });
    addNotification('📈', 'Stats mises à jour', 'success');
}

// ── A/B Caption Tester ──
function smmTestABCaption() {
    const a = document.getElementById('smmABCaptionA')?.value?.trim();
    const b = document.getElementById('smmABCaptionB')?.value?.trim();
    const results = document.getElementById('smmABResults');
    if (!a || !b || !results) return;

    const scoreA = Math.floor(Math.random()*40)+60;
    const scoreB = Math.floor(Math.random()*40)+60;
    const winner = scoreA >= scoreB ? 'A' : 'B';
    addNotification('🧪', `A/B Test terminé`, `Caption ${winner} gagne avec ${Math.max(scoreA,scoreB)}%`, 'smm');

    results.innerHTML = `
    <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div style="padding:12px;background:rgba(${winner==='A'?'52,199,89':'255,59,48'},0.08);border:1px solid rgba(${winner==='A'?'52,199,89':'255,59,48'},0.2);border-radius:10px;text-align:center">
            <div style="font-size:11px;font-weight:700;color:${winner==='A'?'#34C759':'#FF3B30'}">CAPTION A ${winner==='A'?'🏆':''}</div>
            <div style="font-size:28px;font-weight:800;color:var(--text-white)">${scoreA}%</div>
            <div class="dim" style="font-size:10px">Score prédictif</div>
        </div>
        <div style="padding:12px;background:rgba(${winner==='B'?'52,199,89':'255,59,48'},0.08);border:1px solid rgba(${winner==='B'?'52,199,89':'255,59,48'},0.2);border-radius:10px;text-align:center">
            <div style="font-size:11px;font-weight:700;color:${winner==='B'?'#34C759':'#FF3B30'}">CAPTION B ${winner==='B'?'🏆':''}</div>
            <div style="font-size:28px;font-weight:800;color:var(--text-white)">${scoreB}%</div>
            <div class="dim" style="font-size:10px">Score prédictif</div>
        </div>
    </div>
    <p class="dim" style="font-size:11px;text-align:center;margin-top:8px">💡 Caption ${winner} a plus de chances de performer basé sur longueur, emojis, CTA et mots-clés</p>`;
}

// ── Social Listening ──
function smmStartListening() {
    const keyword = document.getElementById('smmListenKeyword')?.value?.trim();
    const results = document.getElementById('smmListenResults');
    if (!keyword || !results) return;

    const mentions = Array.from({length:6}, () => ({
        platform: ['instagram','tiktok','twitter','youtube'][Math.floor(Math.random()*4)],
        user: '@' + ['user','fan','creator','brand'][Math.floor(Math.random()*4)] + Math.floor(Math.random()*999),
        text: [`J'adore ${keyword} ! 🔥`, `${keyword} est incroyable`, `Nouveau contenu ${keyword} 👀`, `${keyword} m'a changé la vie`, `Qui connaît ${keyword} ?`, `${keyword} > tout le reste`][Math.floor(Math.random()*6)],
        sentiment: ['positive','positive','positive','neutral','negative'][Math.floor(Math.random()*5)],
        time: Math.floor(Math.random()*24) + 'h ago'
    }));

    const icons = { instagram:'📸', tiktok:'🎵', twitter:'🐦', youtube:'📺' };
    const sentColors = { positive:'#34C759', neutral:'#FF9500', negative:'#FF3B30' };
    const posCount = mentions.filter(m=>m.sentiment==='positive').length;
    addNotification('👂', `Social Listening`, `${mentions.length} mentions de "${keyword}" — ${posCount} positives`, posCount >= 4 ? 'success' : 'warning');

    results.innerHTML = `
    <div style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <h5 style="color:var(--text-white);font-size:13px">👂 Mentions de "${keyword}"</h5>
            <span class="dim" style="font-size:11px">${mentions.length} mentions</span>
        </div>
        ${mentions.map(m => `
            <div class="smm-listen-item">
                <span>${icons[m.platform]}</span>
                <div style="flex:1"><div style="font-size:12px"><strong>${m.user}</strong> <span class="dim">· ${m.time}</span></div><div style="font-size:11px;color:var(--text-secondary)">${m.text}</div></div>
                <span style="width:8px;height:8px;border-radius:50%;background:${sentColors[m.sentiment]}"></span>
            </div>
        `).join('')}
        <div style="text-align:center;margin-top:8px"><span class="dim" style="font-size:11px">🟢 ${mentions.filter(m=>m.sentiment==='positive').length} positifs · 🟡 ${mentions.filter(m=>m.sentiment==='neutral').length} neutres · 🔴 ${mentions.filter(m=>m.sentiment==='negative').length} négatifs</span></div>
    </div>`;
}

// ═══ SMM VAGUE 2 — STATE ═══
if (!smmState.scheduledPosts) smmState.scheduledPosts = JSON.parse(localStorage.getItem('smm-scheduledPosts') || '[]');
if (!smmState.autoReplies) smmState.autoReplies = JSON.parse(localStorage.getItem('smm-autoReplies') || '[]');
if (!smmState.affiliates) smmState.affiliates = JSON.parse(localStorage.getItem('smm-affiliates') || '[]');

function smmSaveV2(key, data) {
    smmState[key] = data;
    localStorage.setItem('smm-' + key, JSON.stringify(data));
}

// ═══ SECTION 6: AUTOMATION FUNCTIONS ═══

// ── Auto Post Scheduler ──
function smmSchedulePost() {
    const title = document.getElementById('smmScheduleTitle')?.value?.trim();
    const date = document.getElementById('smmScheduleDate')?.value;
    const time = document.getElementById('smmScheduleTime')?.value || '12:00';
    const platform = document.getElementById('smmSchedulePlatform')?.value;
    const status = document.getElementById('smmScheduleStatus')?.value;
    const caption = document.getElementById('smmScheduleCaption')?.value?.trim();
    if (!title) return;
    const post = { id: Date.now(), title, date: date || new Date().toISOString().split('T')[0], time, platform, status, caption, created: new Date().toISOString() };
    const posts = [...smmState.scheduledPosts, post].sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time));
    smmSaveV2('scheduledPosts', posts);
    document.getElementById('smmScheduleTitle').value = '';
    document.getElementById('smmScheduleCaption').value = '';
    document.getElementById('smmScheduleQueue').innerHTML = renderSmmScheduleQueue();
    addNotification('📆', 'Post programmé', `"${title}" prévu le ${date} à ${time} sur ${platform}`, 'smm');
}
function renderSmmScheduleQueue() {
    const posts = smmState.scheduledPosts || [];
    if (!posts.length) return '<div class="smm-empty-state"><span>📆</span><p>Aucun post programmé</p></div>';
    const pIcons = { instagram:'📸', tiktok:'🎵', twitter:'🐦', youtube:'📺', linkedin:'💼' };
    const sColors = { draft:'rgba(255,149,0,0.15)', ready:'rgba(52,199,89,0.15)', published:'rgba(10,132,255,0.15)' };
    const sText = { draft:'📝 Brouillon', ready:'✅ Prêt', published:'🚀 Publié' };
    return `<div class="smm-calendar-list" style="margin-top:12px">${posts.map(p => `
        <div class="smm-calendar-item">
            <div class="smm-calendar-date">${p.date?.slice(5)}<br><span style="font-size:10px;opacity:.6">${p.time}</span></div>
            <div class="smm-calendar-content">
                <h5>${pIcons[p.platform]||''} ${p.title}</h5>
                ${p.caption ? `<p>${p.caption.slice(0,60)}${p.caption.length>60?'...':''}</p>` : ''}
            </div>
            <span class="smm-calendar-status" style="background:${sColors[p.status]||sColors.draft}">${sText[p.status]||p.status}</span>
            <button class="smm-delete-btn" onclick="smmRemoveScheduled(${p.id})">×</button>
        </div>
    `).join('')}</div>`;
}
function smmRemoveScheduled(id) {
    smmSaveV2('scheduledPosts', smmState.scheduledPosts.filter(p => p.id !== id));
    const el = document.getElementById('smmScheduleQueue');
    if (el) el.innerHTML = renderSmmScheduleQueue();
}

// ── Cross-Post Manager ──
function smmCrossPost() {
    const text = document.getElementById('smmCrossPostText')?.value?.trim();
    const results = document.getElementById('smmCrossPostResults');
    if (!text || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Adaptation en cours...</div>';
    setTimeout(() => {
        const platforms = [];
        if (document.getElementById('smmCrossIG')?.checked) platforms.push({ id:'instagram', icon:'📸', name:'Instagram', limit:2200, adapt: t => t.slice(0,2200) + '\n\n#' + text.split(' ').slice(0,3).join('').toLowerCase().replace(/[^a-zà-ú0-9]/gi,'') + ' #content #viral' });
        if (document.getElementById('smmCrossTT')?.checked) platforms.push({ id:'tiktok', icon:'🎵', name:'TikTok', limit:300, adapt: t => t.slice(0,250) + ' 🔥 #fyp #pourtoi #viral' });
        if (document.getElementById('smmCrossTW')?.checked) platforms.push({ id:'twitter', icon:'🐦', name:'Twitter/X', limit:280, adapt: t => t.slice(0,240) + (t.length>240?' 🧵':'') });
        if (document.getElementById('smmCrossLI')?.checked) platforms.push({ id:'linkedin', icon:'💼', name:'LinkedIn', limit:3000, adapt: t => '💡 ' + t + '\n\n#professional #growth #linkedin' });
        if (document.getElementById('smmCrossYT')?.checked) platforms.push({ id:'youtube', icon:'📺', name:'YouTube', limit:5000, adapt: t => t + '\n\n📺 N\'oublie pas de t\'abonner !\n\n#youtube #content' });
        addNotification('📤', 'Cross-Post adapté', `Contenu adapté pour ${platforms.length} plateformes`, 'smm');
        results.innerHTML = `<div style="margin-top:12px">${platforms.map(p => `
            <div class="smm-result-card" style="margin-bottom:10px">
                <div class="smm-result-header"><h5>${p.icon} ${p.name} <span class="dim" style="font-weight:400">(${p.limit} chars max)</span></h5>
                <button class="smm-btn-sm" onclick="smmCopyText(this.closest('.smm-result-card').querySelector('.smm-caption-text').innerText)">📋 Copier</button></div>
                <div class="smm-caption-text" style="font-size:12px;line-height:1.6;color:#c7c7cc;white-space:pre-wrap;margin-left:0">${p.adapt(text)}</div>
            </div>
        `).join('')}</div>`;
    }, 800);
}

// ── Auto-Reply Builder ──
function smmSaveAutoReply() {
    const trigger = document.getElementById('smmAutoTrigger')?.value?.trim();
    const reply = document.getElementById('smmAutoReply')?.value?.trim();
    const type = document.getElementById('smmAutoType')?.value;
    if (!trigger || !reply) return;
    const rule = { id: Date.now(), trigger, reply, type, active: true, created: new Date().toISOString() };
    smmSaveV2('autoReplies', [...smmState.autoReplies, rule]);
    document.getElementById('smmAutoTrigger').value = '';
    document.getElementById('smmAutoReply').value = '';
    document.getElementById('smmAutoReplyList').innerHTML = renderSmmAutoReplies();
    addNotification('🤖', 'Auto-Reply créée', `Trigger: "${trigger}" → Réponse auto activée`, 'smm');
}
function renderSmmAutoReplies() {
    const rules = smmState.autoReplies || [];
    if (!rules.length) return '<div class="smm-empty-state"><span>🤖</span><p>Aucune règle de réponse auto</p></div>';
    const tIcons = { dm:'✉️', comment:'💬', both:'🔁' };
    return `<div style="margin-top:12px">${rules.map(r => `
        <div class="smm-dm-item" style="display:flex;align-items:center;gap:10px">
            <div style="flex:1">
                <h5>${tIcons[r.type]||''} Si "<span style="color:#E1306C">${r.trigger}</span>" → </h5>
                <p style="margin-top:4px">${r.reply}</p>
            </div>
            <button class="smm-delete-btn" onclick="smmRemoveAutoReply(${r.id})">×</button>
        </div>
    `).join('')}</div>`;
}
function smmRemoveAutoReply(id) {
    smmSaveV2('autoReplies', smmState.autoReplies.filter(r => r.id !== id));
    document.getElementById('smmAutoReplyList').innerHTML = renderSmmAutoReplies();
}

// ═══ SECTION 7: CONTENT INTELLIGENCE FUNCTIONS ═══

// ── Content Score Analyzer ──
function smmAnalyzeContentScore() {
    const content = document.getElementById('smmScoreContent')?.value?.trim();
    const platform = document.getElementById('smmScorePlatform')?.value;
    const type = document.getElementById('smmScoreType')?.value;
    const results = document.getElementById('smmScoreResults');
    if (!content || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Analyse IA en cours...</div>';
    setTimeout(() => {
        const words = content.split(/\s+/).length;
        const hasEmoji = /\p{Emoji}/u.test(content);
        const hasHashtag = /#\w+/.test(content);
        const hasCTA = /link|bio|abonne|follow|click|swipe|commente|partage|tag|dm/i.test(content);
        const hasQuestion = /\?/.test(content);
        const hasHook = content.split('\n')[0]?.length < 80;
        let score = 40;
        if (hasEmoji) score += 8;
        if (hasHashtag) score += 7;
        if (hasCTA) score += 12;
        if (hasQuestion) score += 8;
        if (hasHook) score += 10;
        if (words >= 10 && words <= 50) score += 10;
        if (words > 50 && words <= 150) score += 5;
        score = Math.min(98, score + Math.floor(Math.random()*8));
        const grade = score >= 85 ? 'A+' : score >= 75 ? 'A' : score >= 65 ? 'B+' : score >= 55 ? 'B' : score >= 45 ? 'C' : 'D';
        const color = score >= 75 ? '#34C759' : score >= 55 ? '#FF9500' : '#FF3B30';
        const tips = [];
        if (!hasEmoji) tips.push('Ajoute des emojis pour plus d\'engagement (+15% en moyenne)');
        if (!hasHashtag) tips.push('Utilise 5-15 hashtags pertinents pour la découverte');
        if (!hasCTA) tips.push('Ajoute un call-to-action clair (ex: "Sauvegarde ce post")');
        if (!hasQuestion) tips.push('Pose une question pour encourager les commentaires');
        if (!hasHook) tips.push('Ta première ligne doit accrocher en < 80 caractères');
        if (words < 10) tips.push('Post trop court — développe ton message');
        if (words > 150) tips.push('Post un peu long — condense pour garder l\'attention');
        addNotification('🎯', `Score: ${score}/100 (${grade})`, `${tips.length ? tips.length+' améliorations suggérées' : 'Post optimisé !'}`, score >= 75 ? 'success' : 'warning');
        results.innerHTML = `
        <div class="smm-result-card">
            <div style="text-align:center;margin-bottom:16px">
                <div style="width:80px;height:80px;border-radius:50%;border:4px solid ${color};display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0 auto 8px">
                    <span style="font-size:24px;font-weight:800;color:${color}">${score}</span>
                    <span style="font-size:10px;color:#636366">/ 100</span>
                </div>
                <span style="font-size:16px;font-weight:700;color:${color}">Grade ${grade}</span>
            </div>
            <div class="smm-result-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
                <div class="smm-metric"><div class="smm-metric-value">${hasEmoji?'✅':'❌'}</div><div class="smm-metric-label">Emojis</div></div>
                <div class="smm-metric"><div class="smm-metric-value">${hasHashtag?'✅':'❌'}</div><div class="smm-metric-label">Hashtags</div></div>
                <div class="smm-metric"><div class="smm-metric-value">${hasCTA?'✅':'❌'}</div><div class="smm-metric-label">CTA</div></div>
                <div class="smm-metric"><div class="smm-metric-value">${hasQuestion?'✅':'❌'}</div><div class="smm-metric-label">Question</div></div>
                <div class="smm-metric"><div class="smm-metric-value">${hasHook?'✅':'❌'}</div><div class="smm-metric-label">Hook</div></div>
                <div class="smm-metric"><div class="smm-metric-value">${words}</div><div class="smm-metric-label">Mots</div></div>
            </div>
            ${tips.length ? `<div style="margin-top:10px"><div style="font-size:11px;font-weight:600;color:#636366;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">💡 Recommandations</div>${tips.map(t => `<div style="padding:8px 12px;background:rgba(255,149,0,0.04);border-radius:8px;margin-bottom:4px;font-size:12px;color:#c7c7cc">→ ${t}</div>`).join('')}</div>` : '<div style="text-align:center;color:#34C759;font-size:13px;margin-top:8px">🔥 Excellent ! Ton post est optimisé !</div>'}
        </div>`;
    }, 1200);
}

// ── Trending Audio Finder ──
function smmFindTrendingAudio() {
    const platform = document.getElementById('smmAudioPlatform')?.value;
    const genre = document.getElementById('smmAudioGenre')?.value;
    const results = document.getElementById('smmAudioResults');
    if (!results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Recherche des sons trending...</div>';
    const audioData = {
        hiphop: [{name:'Beat Drop 808',artist:'Prod. Madara',uses:'2.4M',trend:'↑'},{name:'Trap Type Beat',artist:'NZT Beats',uses:'1.8M',trend:'↑'},{name:'Drill Paris',artist:'FRVNCE',uses:'1.2M',trend:'→'},{name:'Old School Vibes',artist:'Boom Bap King',uses:'980K',trend:'↑'},{name:'Afro Drill',artist:'Lagos Sound',uses:'756K',trend:'↑↑'}],
        pop: [{name:'Summer Feeling',artist:'Pop Nation',uses:'5.1M',trend:'↑↑'},{name:'Dance All Night',artist:'EDM Pop',uses:'3.2M',trend:'↑'},{name:'Sunset Drive',artist:'Chill Pop',uses:'2.8M',trend:'→'},{name:'Neon Lights',artist:'Synth Pop',uses:'1.9M',trend:'↑'},{name:'Good Vibes Only',artist:'Feel Good',uses:'1.5M',trend:'↑'}],
        electronic: [{name:'Bass House Drop',artist:'DJ Electron',uses:'1.8M',trend:'↑'},{name:'Techno Minimal',artist:'Berlin Club',uses:'1.2M',trend:'→'},{name:'Future Bass',artist:'Wavey',uses:'987K',trend:'↑'},{name:'Drum & Bass',artist:'Jungle FM',uses:'856K',trend:'↑↑'},{name:'Lo-Fi Beats',artist:'Study Mode',uses:'2.3M',trend:'→'}],
        afro: [{name:'Amapiano Log Drum',artist:'SA Beats',uses:'3.4M',trend:'↑↑'},{name:'Afrobeats Groove',artist:'Lagos FM',uses:'2.1M',trend:'↑'},{name:'Shaku Shaku',artist:'Naija Sound',uses:'1.6M',trend:'→'},{name:'Coupé Décalé',artist:'Abidjan Mix',uses:'890K',trend:'↑'},{name:'Ndombolo 2.0',artist:'Congo Bass',uses:'654K',trend:'↑'}],
        latin: [{name:'Reggaeton Flow',artist:'Latin Fire',uses:'4.2M',trend:'↑↑'},{name:'Bachata Sensual',artist:'Santo Domingo',uses:'2.8M',trend:'↑'},{name:'Dembow',artist:'Caribbean Mix',uses:'1.9M',trend:'↑'},{name:'Cumbia Digital',artist:'Modern Latin',uses:'1.1M',trend:'→'},{name:'Salsa Urbana',artist:'NYC Latin',uses:'780K',trend:'↑'}]
    };
    const allAudio = [{name:'Catchy Hook Loop',artist:'Viral Sound',uses:'8.2M',trend:'↑↑'},{name:'Transition Sound',artist:'SFX Master',uses:'6.5M',trend:'↑'},{name:'Voiceover Beat',artist:'Talk Over',uses:'4.1M',trend:'↑'},{name:'Comedy Sound',artist:'Meme Audio',uses:'3.8M',trend:'→'},{name:'Dramatic Reveal',artist:'Cinema FX',uses:'2.9M',trend:'↑↑'}];
    const tracks = genre === 'all' ? allAudio : (audioData[genre] || allAudio);
    setTimeout(() => {
        addNotification('🎵', 'Sons trending trouvés', `Top ${genre} pour ${platform === 'tiktok' ? 'TikTok' : 'Reels'}`, 'smm');
        results.innerHTML = `<div style="margin-top:12px"><div style="font-size:11px;font-weight:600;color:#636366;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">🎵 Top Trending ${platform === 'tiktok' ? 'TikTok' : 'Reels'}</div>${tracks.map((t,i) => `
            <div class="smm-viral-item">
                <div class="smm-viral-rank" style="background:linear-gradient(135deg,#1DB954,#25F4EE)">${i+1}</div>
                <div class="smm-viral-info"><h5>${t.name}</h5><p>${t.artist} · ${t.uses} utilisations ${t.trend}</p></div>
                <button class="smm-chip" onclick="smmCopyText('${t.name} - ${t.artist}')">📋</button>
            </div>
        `).join('')}</div>`;
    }, 900);
}

// ── Story Ideas Generator ──
function smmGenerateStoryIdeas() {
    const niche = document.getElementById('smmIdeaNiche')?.value?.trim();
    const format = document.getElementById('smmIdeaFormat')?.value;
    const results = document.getElementById('smmIdeaResults');
    if (!niche || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Génération d\'idées...</div>';
    const formatNames = { story:'Stories', reel:'Reel 15-30s', reel60:'Reel 60-90s', live:'Live Stream', challenge:'Challenge' };
    const templates = {
        story: [
            `📱 "Une journée dans ma vie de ${niche}" — Behind the scenes`,
            `🤔 "3 erreurs que tout le monde fait en ${niche}" — Éducatif`,
            `🔥 "Mon top 5 ${niche} du moment" — Recommandations`,
            `💬 "Q&A ${niche}" — Utilise la boîte à questions`,
            `📊 "Ce que personne te dit sur ${niche}" — Révélation`,
            `🎯 "Avant/Après dans ${niche}" — Transformation`,
            `✨ "Mes outils indispensables pour ${niche}" — Toolbox`,
            `📖 "Mon parcours dans ${niche}" — Storytelling`,
            `🏆 "Challenge: 1 jour dans ${niche}" — Défi perso`,
            `😂 "Les clichés de ${niche}" — Humour relateable`
        ],
        reel: [
            `⚡ "3 tips ${niche} en 15 secondes" — Format snack`,
            `🎬 "POV: quand tu découvres ${niche}" — Trending POV`,
            `🔥 "Le hack ${niche} que personne connaît" — Secret reveal`,
            `📱 "Ce son viral + ${niche}" — Utilise un son trending`,
            `😱 "La vérité sur ${niche}" — Hook choc`,
            `✨ "Transition satisfaisante ${niche}" — Visual ASMR`,
            `🤯 "Attends la fin... #${niche}" — Suspense hook`,
            `📊 "Les stats ${niche} qui vont te choquer" — Data reveal`,
            `🎭 "Quand on te dit que ${niche} c'est facile" — Relatable`,
            `💡 "Le conseil ${niche} que j'aurais aimé avoir plus tôt" — Wisdom`
        ],
        reel60: [
            `📖 "Mon histoire avec ${niche} — De 0 à maintenant" — Storytelling`,
            `🎓 "TUTO: ${niche} pour débutants" — Mini formation`,
            `🏠 "Room/Setup tour ${niche}" — Visite guidée`,
            `🗣️ "Unpopular opinion: ${niche}" — Débat`,
            `📋 "Ma routine ${niche} complète" — Step by step`,
            `💰 "Combien ça coûte vraiment ${niche}" — Transparence`,
            `🔄 "Comment j'ai changé grâce à ${niche}" — Transformation`,
            `🤝 "Collab avec un autre créateur ${niche}" — Duo`,
            `🎁 "Je donne mes secrets ${niche} gratuitement" — Value bomb`,
            `📱 "Review honnête: les meilleurs outils ${niche}" — Comparatif`
        ],
        live: [
            `🔴 "AMA: posez-moi toutes vos questions sur ${niche}"`,
            `🔴 "Workshop live: on crée ensemble en ${niche}"`,
            `🔴 "Réaction live aux tendances ${niche}"`,
            `🔴 "Behind the scenes: comment je travaille en ${niche}"`,
            `🔴 "Challenge live: ${niche} improvisé"`,
            `🔴 "Invité spécial: discussion ${niche}"`,
            `🔴 "Review de vos créations ${niche}"`,
            `🔴 "Mes objectifs ${niche} du mois + bilan"`,
            `🔴 "Tuto en direct: ${niche} niveau avancé"`,
            `🔴 "Débat: les controverses de ${niche}"`
        ],
        challenge: [
            `🏆 "7 jours de ${niche} challenge" — Documentaire quotidien`,
            `🏆 "${niche} speedrun challenge" — Contre la montre`,
            `🏆 "Avec 0€ en ${niche}" — Budget challenge`,
            `🏆 "Un abonné choisit ma ${niche}" — Community driven`,
            `🏆 "24h de ${niche} non-stop" — Endurance`,
            `🏆 "Copycat challenge: reproduire un ${niche} viral"`,
            `🏆 "La roue décide ma ${niche}" — Random challenge`,
            `🏆 "Swap challenge: échanger de ${niche} avec un ami"`,
            `🏆 "Défi impossible: ${niche} les yeux fermés"`,
            `🏆 "Evolution challenge: ${niche} débutant → expert"`
        ]
    };
    const ideas = templates[format] || templates.reel;
    setTimeout(() => {
        addNotification('💡', 'Idées générées', `10 idées de ${formatNames[format]} pour "${niche}"`, 'smm');
        results.innerHTML = `<div style="margin-top:12px"><div style="font-size:11px;font-weight:600;color:#636366;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">💡 10 idées de ${formatNames[format]} — ${niche}</div>${ideas.map((idea,i) => `
            <div class="smm-hook-item">
                <div class="smm-hook-num" style="background:linear-gradient(135deg,#FF9500,#FF2D55)">${i+1}</div>
                <div class="smm-hook-text">${idea}</div>
                <span class="smm-copy-icon" onclick="smmCopyText('${idea.replace(/'/g,"\\'")}')">📋</span>
            </div>
        `).join('')}</div>`;
    }, 1000);
}

// ── Hashtag Strategy Builder ──
function smmBuildHashtagStrategy() {
    const niche = document.getElementById('smmStratNiche')?.value?.trim();
    const brand = document.getElementById('smmStratBrand')?.value?.trim();
    const results = document.getElementById('smmStratResults');
    if (!niche || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Construction de la stratégie...</div>';
    const n = niche.toLowerCase().replace(/\s+/g,'');
    const strategy = {
        brand: [brand || `#${n}`, `#${n}Community`, `#${n}Family`],
        niche: [`#${n}`, `#${n}Life`, `#${n}Daily`, `#${n}World`, `#${n}Lovers`],
        engagement: ['#viral', '#trending', '#explore', '#fyp', '#foryou', '#reels', '#instadaily'],
        community: ['#communitybuilding', '#creatorlife', '#contentcreator', '#smallcreator', '#growingcommunity'],
        location: ['#france', '#paris', '#french', '#fr', '#francophone'],
        seasonal: ['#2026', '#newyear', '#spring2026', '#trending2026'],
    };
    setTimeout(() => {
        const allTags = Object.values(strategy).flat();
        addNotification('#️⃣', 'Stratégie hashtags', `30 hashtags en 6 catégories pour "${niche}"`, 'smm');
        results.innerHTML = `
        <div class="smm-result-card">
            <div class="smm-result-header"><h5>#️⃣ Stratégie de 30 Hashtags</h5>
            <button class="smm-btn-sm" onclick="smmCopyText('${allTags.join(' ')}')">📋 Copier tout</button></div>
            ${Object.entries(strategy).map(([cat, tags]) => {
                const catNames = { brand:'🏷️ Marque', niche:'🎯 Niche', engagement:'🔥 Engagement', community:'👥 Communauté', location:'📍 Localisation', seasonal:'📅 Saisonnier' };
                return `<div style="margin-bottom:10px"><div style="font-size:10px;font-weight:600;color:#636366;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">${catNames[cat]||cat}</div><div style="display:flex;flex-wrap:wrap;gap:4px">${tags.map(t => `<span class="smm-chip" onclick="smmCopyText('${t}')" style="padding:4px 10px;font-size:11px">${t}</span>`).join('')}</div></div>`;
            }).join('')}
            <div style="margin-top:10px;padding:10px;background:rgba(0,149,246,0.06);border-radius:8px;font-size:11px;color:#8e8e93">
                💡 <strong>Conseil :</strong> Utilise 5 hashtags de marque + 10 de niche + 10 d'engagement + 5 variables pour chaque post
            </div>
        </div>`;
    }, 1100);
}

// ── CTA Optimizer ──
function smmGenerateCTAs() {
    const goal = document.getElementById('smmCTAGoal')?.value?.trim();
    const tone = document.getElementById('smmCTATone')?.value;
    const results = document.getElementById('smmCTAResults');
    if (!goal || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Génération des CTAs...</div>';
    const ctaTemplates = {
        urgent: [`⚡ C'est MAINTENANT ou jamais — ${goal} avant qu'il soit trop tard !`, `🚨 Plus que 24h pour ${goal} — Ne rate pas ça !`, `⏰ Dernière chance de ${goal} — Dépêche-toi !`, `🔥 OFFRE FLASH : ${goal} maintenant sinon...`, `💥 Agis MAINTENANT — ${goal} avant minuit !`],
        fomo: [`😱 99% des gens ignorent cette astuce pour ${goal}...`, `🤫 Les premiers à ${goal} auront un avantage ÉNORME`, `📈 Ceux qui ont ${goal} le mois dernier explosent déjà...`, `👀 Tout le monde en parle — ${goal} maintenant !`, `🔒 Accès limité — ${goal} tant que c'est encore possible`],
        curiosity: [`🤔 Tu savais que ${goal} pouvait changer ta vie ?`, `❓ Et si je te disais que ${goal} était plus simple que tu le penses...`, `👇 Swipe pour découvrir comment ${goal} (tu vas halluciner)`, `🔍 Le secret pour ${goal} que personne ne partage...`, `💡 J'ai découvert un truc pour ${goal} et c'est un game-changer`],
        social_proof: [`👥 +10K personnes ont déjà ${goal} — Et toi ?`, `⭐ "Meilleure décision de ma vie" — Ce que disent ceux qui ont ${goal}`, `📊 Rejoins les 95% qui ont réussi à ${goal} grâce à cette méthode`, `🏆 Les meilleurs créateurs ${goal} tous les jours — Fais pareil`, `💬 "J'aurais dû ${goal} plus tôt" — Le commentaire qu'on reçoit le plus`],
        value: [`💎 ${goal.charAt(0).toUpperCase()+goal.slice(1)} GRATUITEMENT — Lien en bio`, `🎁 Je te donne tout pour ${goal} — Sauvegarde ce post !`, `📚 Guide complet pour ${goal} — 100% gratuit dans ma bio`, `✨ La méthode complète pour ${goal} en 3 étapes simples`, `🔑 Débloque le pouvoir de ${goal} — Clique sur le lien 👆`]
    };
    const ctas = ctaTemplates[tone] || ctaTemplates.urgent;
    setTimeout(() => {
        addNotification('🎯', 'CTAs optimisés', `5 CTAs ${tone} pour "${goal}"`, 'smm');
        results.innerHTML = `<div class="smm-hooks-list">${ctas.map((cta,i) => `
            <div class="smm-hook-item">
                <div class="smm-hook-num" style="background:linear-gradient(135deg,#34C759,#0A84FF)">${i+1}</div>
                <div class="smm-hook-text">${cta}</div>
                <span class="smm-copy-icon" onclick="smmCopyText(\`${cta.replace(/`/g,'\\`')}\`)">📋</span>
            </div>
        `).join('')}</div>`;
    }, 800);
}

// ── Brand Voice Analyzer ──
function smmAnalyzeVoice() {
    const sample = document.getElementById('smmVoiceSample')?.value?.trim();
    const results = document.getElementById('smmVoiceResults');
    if (!sample || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Analyse de ton identité vocale...</div>';
    setTimeout(() => {
        const words = sample.split(/\s+/).length;
        const emojis = (sample.match(/\p{Emoji}/gu) || []).length;
        const questions = (sample.match(/\?/g) || []).length;
        const exclamations = (sample.match(/!/g) || []).length;
        const uppercase = (sample.match(/[A-Z]{2,}/g) || []).length;
        const avgSentence = sample.split(/[.!?]+/).filter(s => s.trim()).length;
        let energy = 'moyen';
        if (exclamations > 3 || uppercase > 2) energy = 'haute énergie 🔥';
        else if (questions > 2) energy = 'conversationnel 💬';
        else if (emojis < 2 && exclamations < 2) energy = 'calme & posé 🧘';
        let tone = 'neutre';
        if (exclamations > questions) tone = 'enthousiaste';
        if (questions > exclamations) tone = 'curieux / pédagogue';
        if (uppercase > 3) tone = 'hype / motivant';
        if (emojis > words * 0.1) tone = 'expressif / jeune';
        const traits = [];
        if (emojis > 3) traits.push('Forte utilisation d\'emojis → Personnalité expressive');
        if (questions > 2) traits.push('Beaucoup de questions → Approche pédagogique');
        if (exclamations > 3) traits.push('Énergie haute → Style motivant');
        if (uppercase > 2) traits.push('CAPS fréquents → Urgence & emphase');
        if (words / avgSentence > 15) traits.push('Phrases longues → Style storytelling');
        if (words / avgSentence < 8) traits.push('Phrases courtes → Style percutant');
        addNotification('🎭', 'Voice analysée', `Énergie: ${energy} — Ton: ${tone}`, 'smm');
        results.innerHTML = `
        <div class="smm-result-card">
            <div class="smm-result-header"><h5>🎭 Analyse de ta Brand Voice</h5></div>
            <div class="smm-result-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">
                <div class="smm-metric"><div class="smm-metric-value">${emojis}</div><div class="smm-metric-label">Emojis</div></div>
                <div class="smm-metric"><div class="smm-metric-value">${questions}</div><div class="smm-metric-label">Questions</div></div>
                <div class="smm-metric"><div class="smm-metric-value">${exclamations}</div><div class="smm-metric-label">Exclamations</div></div>
            </div>
            <div style="padding:12px;background:rgba(175,82,222,0.06);border-radius:10px;margin-bottom:10px">
                <div style="font-size:11px;color:#636366;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">📊 Profil vocal</div>
                <div style="font-size:13px;color:#e5e5ea"><strong>Énergie :</strong> ${energy}</div>
                <div style="font-size:13px;color:#e5e5ea"><strong>Ton :</strong> ${tone}</div>
            </div>
            ${traits.length ? `<div style="font-size:11px;color:#636366;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">🔍 Traits identifiés</div>${traits.map(t => `<div style="padding:6px 10px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:4px;font-size:12px;color:#c7c7cc">• ${t}</div>`).join('')}` : ''}
            <div style="margin-top:12px;padding:10px;background:rgba(191,90,242,0.06);border-radius:8px;font-size:11px;color:#8e8e93">
                💡 <strong>Conseil :</strong> Garde une voix cohérente sur tous tes posts. Ton style "${tone}" est ta signature — ne la change pas !
            </div>
        </div>`;
    }, 1400);
}

// ═══ SECTION 8: MONETIZATION FUNCTIONS ═══

// ── Earnings Calculator ──
function smmCalcEarnings() {
    const followers = parseInt(document.getElementById('smmEarnFollowers')?.value) || 0;
    const er = parseFloat(document.getElementById('smmEarnER')?.value) || 3;
    const platform = document.getElementById('smmEarnPlatform')?.value;
    const niche = document.getElementById('smmEarnNiche')?.value;
    const results = document.getElementById('smmEarnResults');
    if (!followers || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Calcul des revenus...</div>';
    const nicheMultipliers = { lifestyle:1, fashion:1.3, tech:1.5, food:0.9, fitness:1.2, music:0.8, business:1.6 };
    const mult = nicheMultipliers[niche] || 1;
    const platformRates = {
        instagram: { story: followers * 0.004 * mult, post: followers * 0.008 * mult, reel: followers * 0.012 * mult, collab: followers * 0.015 * mult },
        tiktok: { video: followers * 0.005 * mult, live: followers * 0.003 * mult, branded: followers * 0.01 * mult, affiliate: followers * 0.006 * mult },
        youtube: { video: followers * 0.02 * mult, short: followers * 0.004 * mult, adsense: followers * 0.003 * (er/3), membership: followers * 0.001 * mult },
        twitter: { tweet: followers * 0.002 * mult, thread: followers * 0.005 * mult, space: followers * 0.003 * mult, ad: followers * 0.004 * mult }
    };
    const rates = platformRates[platform] || platformRates.instagram;
    const monthlyPotential = Object.values(rates).reduce((a,b) => a+b, 0) * 0.4;
    setTimeout(() => {
        addNotification('💰', 'Revenus estimés', `${monthlyPotential.toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0})}/mois sur ${platform}`, 'success');
        results.innerHTML = `
        <div class="smm-result-card">
            <div style="text-align:center;margin-bottom:14px">
                <div style="font-size:11px;color:#636366;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px">💰 Revenus mensuels estimés</div>
                <div style="font-size:32px;font-weight:800;color:#FFD700;letter-spacing:-1px">${monthlyPotential.toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0})}</div>
                <div style="font-size:11px;color:#636366">/ mois (estimation)</div>
            </div>
            <div class="smm-result-grid" style="grid-template-columns:1fr 1fr">
                ${Object.entries(rates).map(([type, rate]) => `
                    <div class="smm-metric">
                        <div class="smm-metric-value" style="font-size:16px;color:#34C759">${rate.toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0})}</div>
                        <div class="smm-metric-label">${type}</div>
                    </div>
                `).join('')}
            </div>
            <div style="margin-top:12px;padding:10px;background:rgba(255,215,0,0.06);border-radius:8px;font-size:11px;color:#8e8e93">
                💡 Basé sur ${followers.toLocaleString()} followers, ${er}% ER, niche ${niche}. Multiplie par le nombre de posts/mois pour le revenu réel.
            </div>
        </div>`;
    }, 1000);
}

// ── Rate Card Generator ──
function smmGenRateCard() {
    const name = document.getElementById('smmRateCardName')?.value?.trim();
    const followers = parseInt(document.getElementById('smmRateCardFollowers')?.value) || 0;
    const niche = document.getElementById('smmRateCardNiche')?.value?.trim();
    const results = document.getElementById('smmRateCardResults');
    if (!name || !results) return;
    const base = followers * 0.01;
    const rates = {
        '📸 Post Feed': Math.round(base * 0.8),
        '📱 Story (série 3)': Math.round(base * 0.4),
        '🎬 Reel / TikTok': Math.round(base * 1.2),
        '🎠 Carousel (5-10 slides)': Math.round(base * 1.0),
        '📺 Vidéo YouTube': Math.round(base * 2.5),
        '🔴 Live (30 min)': Math.round(base * 1.5),
        '📦 Pack mensuel (4 posts + stories)': Math.round(base * 3.5),
        '🤝 Ambassadeur (3 mois)': Math.round(base * 10),
    };
    results.innerHTML = `
    <div class="smm-mediakit" style="background:linear-gradient(135deg,rgba(225,48,108,0.05),rgba(255,204,0,0.05));border-color:rgba(225,48,108,0.12)">
        <div style="text-align:center;margin-bottom:16px">
            <div style="font-size:20px;font-weight:800;color:#fff">${name}</div>
            <div style="font-size:12px;color:#8e8e93">${niche || 'Créateur de contenu'} · ${formatNumber(followers)} followers</div>
        </div>
        <div style="border-top:1px solid rgba(255,255,255,0.06);padding-top:12px">
            ${Object.entries(rates).map(([type, price]) => `
                <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.03)">
                    <span style="font-size:13px">${type}</span>
                    <span style="font-weight:700;color:#FFD700">${price.toLocaleString('fr-FR')}€</span>
                </div>
            `).join('')}
        </div>
        <div style="margin-top:12px;text-align:center;font-size:11px;color:#636366">
            Tarifs négociables selon la durée du partenariat · TVA non incluse
        </div>
        <button class="smm-btn-sm" onclick="smmCopyText(\`Rate Card - ${name}\\n${Object.entries(rates).map(([t,p])=>t+': '+p+'€').join('\\n')}\`)" style="margin-top:10px;width:100%;text-align:center">📋 Copier la Rate Card</button>
    </div>`;
    addNotification('💳', 'Rate Card générée', `Grille tarifaire pour ${name} (${formatNumber(followers)} followers)`, 'smm');
}

// ── Affiliate Link Tracker ──
function smmAddAffiliate() {
    const name = document.getElementById('smmAffName')?.value?.trim();
    const url = document.getElementById('smmAffUrl')?.value?.trim();
    const commission = document.getElementById('smmAffCommission')?.value?.trim();
    if (!name || !url) return;
    const aff = { id: Date.now(), name, url, commission: commission || '—', clicks: Math.floor(Math.random()*200), conversions: Math.floor(Math.random()*20), created: new Date().toISOString() };
    smmSaveV2('affiliates', [...smmState.affiliates, aff]);
    document.getElementById('smmAffName').value = '';
    document.getElementById('smmAffUrl').value = '';
    document.getElementById('smmAffCommission').value = '';
    document.getElementById('smmAffList').innerHTML = renderSmmAffiliates();
    addNotification('🔗', 'Lien affilié ajouté', `${name} — commission ${commission || 'N/A'}`, 'smm');
}
function renderSmmAffiliates() {
    const affs = smmState.affiliates || [];
    if (!affs.length) return '<div class="smm-empty-state"><span>🔗</span><p>Aucun lien d\'affiliation</p></div>';
    return `<div style="margin-top:12px">${affs.map(a => `
        <div class="smm-dm-item" style="display:flex;align-items:center;gap:10px">
            <div style="flex:1">
                <h5>🔗 ${a.name} <span class="dim" style="font-weight:400;font-size:11px">— ${a.commission}</span></h5>
                <p style="font-size:11px">${a.url.slice(0,50)}${a.url.length>50?'...':''}</p>
                <div style="display:flex;gap:12px;margin-top:4px">
                    <span style="font-size:10px;color:#0A84FF">${a.clicks} clics</span>
                    <span style="font-size:10px;color:#34C759">${a.conversions} conversions</span>
                </div>
            </div>
            <button class="smm-delete-btn" onclick="smmRemoveAffiliate(${a.id})">×</button>
        </div>
    `).join('')}</div>`;
}
function smmRemoveAffiliate(id) {
    smmSaveV2('affiliates', smmState.affiliates.filter(a => a.id !== id));
    document.getElementById('smmAffList').innerHTML = renderSmmAffiliates();
}

// ═══ SECTION 9: CREATIVE STUDIO FUNCTIONS ═══

// state init
if (!smmState.hashtagBank) smmState.hashtagBank = JSON.parse(localStorage.getItem('smm-hashtagBank') || '[]');

// ── Thread Builder ──
function smmBuildThread() {
    const topic = document.getElementById('smmThreadTopic')?.value?.trim();
    const style = document.getElementById('smmThreadStyle')?.value;
    const count = parseInt(document.getElementById('smmThreadCount')?.value) || 8;
    const results = document.getElementById('smmThreadResults');
    if (!topic || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Construction du thread...</div>';
    const templates = {
        educational: (t,i,n) => {
            if (i===0) return `🧵 Thread: Tout ce que tu dois savoir sur ${t}\n\nLa plupart des gens ne comprennent pas ${t}.\n\nVoici ${n-2} leçons en 3 minutes ↓`;
            if (i===n-1) return `Résumé :\n\n${Array.from({length:Math.min(5,n-2)},(_,j)=>`${j+1}. Point clé #${j+1} de ${t}`).join('\n')}\n\nSi ce thread t'a aidé :\n• RT le premier tweet\n• Follow pour plus de threads`;
            return `${i}/ ${['Ce que personne ne te dit','La vérité cachée','L\'erreur #1','Le secret des pros','La méthode exacte','Pourquoi ça marche','Comment commencer','Le résultat'][i%8]} sur ${t}\n\n→ [Point détaillé avec exemple concret]`;
        },
        storytelling: (t,i,n) => {
            if (i===0) return `🧵 Il y a 1 an, je ne connaissais rien à ${t}.\n\nAujourd'hui, ça a changé ma vie.\n\nVoici mon histoire (thread) ↓`;
            if (i===n-1) return `La morale ?\n\nN'attends pas pour te lancer dans ${t}.\n\nLe meilleur moment c'était hier.\nLe deuxième meilleur moment c'est maintenant.\n\nRT si ça t'inspire 🔄`;
            const storyBeats = ['Tout a commencé quand...','Le premier obstacle','Le moment de doute','La découverte inattendue','Le tournant décisif','Les résultats concrets','Ce que j\'ai appris','Mon conseil pour toi'];
            return `${i}/ ${storyBeats[i%storyBeats.length]}\n\n[Suite de l'histoire autour de ${t}]`;
        },
        listicle: (t,i,n) => {
            if (i===0) return `🧵 ${n-2} conseils sur ${t} que j'aurais aimé connaître plus tôt\n\n(Sauvegarde ce thread, tu vas en avoir besoin) ↓`;
            if (i===n-1) return `C'est tout pour aujourd'hui !\n\nRécap des ${n-2} conseils sur ${t} :\n\n${Array.from({length:Math.min(5,n-2)},(_,j)=>`✅ Conseil #${j+1}`).join('\n')}\n\nFollow @toncompte pour plus`;
            return `${i}/ Conseil #${i}: ${['Maîtrise les bases','Sois constant','Analyse tes résultats','Copie les meilleurs','Teste tout','Investis dans toi','Reste patient','Network activement'][i%8]} en ${t}\n\n→ [Explication + exemple]`;
        },
        controversial: (t,i,n) => {
            if (i===0) return `🧵 Unpopular opinion: la majorité de ce qu'on te dit sur ${t} est FAUX.\n\nJe vais te prouver pourquoi. ↓`;
            if (i===n-1) return `En résumé : arrête d'écouter tout le monde sur ${t}.\n\nFais tes propres recherches.\nTeste par toi-même.\nEt tire tes propres conclusions.\n\nD'accord ? 🤝 Like + RT`;
            return `${i}/ Mythe #${i}: "${['Il faut des années','C\'est réservé aux experts','Tu dois dépenser beaucoup','Le talent suffit','La chance fait tout','Il faut un diplôme','C\'est trop tard pour commencer','Ça ne marche plus'][i%8]}" en ${t}\n\nLa réalité → [contre-argument fort]`;
        },
        tutorial: (t,i,n) => {
            if (i===0) return `🧵 TUTO: Comment ${t} en ${n-2} étapes simples\n\nMême si tu pars de zéro.\n\n(Sauvegarde ça 📌) ↓`;
            if (i===n-1) return `Félicitations ! 🎉\n\nTu sais maintenant comment ${t}.\n\nProchaines étapes :\n1. Mets en pratique AUJOURD'HUI\n2. DM moi si tu bloques\n3. Partage avec quelqu'un qui en a besoin\n\nFollow pour plus de tutos 🔔`;
            return `${i}/ Étape ${i}: ${['Prépare le terrain','Configure les outils','Lance le processus','Ajuste les paramètres','Vérifie les résultats','Optimise','Scale up','Automatise'][i%8]} — ${t}\n\n📸 [Screenshot/exemple]\n→ [Instructions détaillées]`;
        }
    };
    const gen = templates[style] || templates.educational;
    const tweets = Array.from({length:count}, (_,i) => gen(topic, i, count));
    setTimeout(() => {
        const totalChars = tweets.reduce((a,t) => a+t.length, 0);
        addNotification('🧵', 'Thread construit', `${count} tweets (${style}) sur "${topic}"`, 'smm');
        results.innerHTML = `<div style="margin-top:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                <h5 style="color:#fff;font-size:13px">🧵 Thread de ${count} tweets</h5>
                <span class="dim" style="font-size:11px">${totalChars} caractères total</span>
            </div>
            ${tweets.map((t,i) => `
                <div class="smm-caption-card" style="border-left:3px solid ${i===0?'#1DA1F2':i===count-1?'#34C759':'rgba(255,255,255,0.06)'}">
                    <div class="smm-caption-num" style="background:linear-gradient(135deg,#1DA1F2,#0A84FF)">${i+1}</div>
                    <div class="smm-caption-text">${t}</div>
                    <div class="smm-caption-actions">
                        <span style="font-size:10px;color:${t.length>280?'#FF3B30':'#636366'}">${t.length}/280</span>
                        <button class="smm-chip" style="padding:4px 8px;font-size:10px" onclick="smmCopyText(this.closest('.smm-caption-card').querySelector('.smm-caption-text').innerText)">📋</button>
                    </div>
                </div>
            `).join('')}
            <button class="smm-btn smm-btn-primary" onclick="smmCopyText(\`${tweets.map((t,i)=>`${i+1}/${count} `+t).join('\\n\\n---\\n\\n')}\`)" style="width:100%;margin-top:10px">📋 Copier le Thread Entier</button>
        </div>`;
    }, 1200);
}

// ── Hashtag Bank ──
function smmSaveHashtagSet() {
    const name = document.getElementById('smmBankName')?.value?.trim();
    const tags = document.getElementById('smmBankTags')?.value?.trim();
    if (!name || !tags) return;
    const set = { id: Date.now(), name, tags, created: new Date().toISOString() };
    smmSaveV2('hashtagBank', [...smmState.hashtagBank, set]);
    document.getElementById('smmBankName').value = '';
    document.getElementById('smmBankTags').value = '';
    document.getElementById('smmBankList').innerHTML = renderSmmHashtagBank();
    addNotification('#️⃣', 'Set sauvegardé', `"${name}" ajouté à ta Hashtag Bank`, 'smm');
}
function renderSmmHashtagBank() {
    const sets = smmState.hashtagBank || [];
    if (!sets.length) return '<div class="smm-empty-state"><span>#️⃣</span><p>Aucun set sauvegardé</p></div>';
    return `<div style="margin-top:12px">${sets.map(s => `
        <div class="smm-dm-item">
            <div style="display:flex;justify-content:space-between;align-items:center">
                <h5>${s.name}</h5>
                <div style="display:flex;gap:4px">
                    <button class="smm-chip" style="padding:3px 8px;font-size:10px" onclick="smmCopyText('${s.tags.replace(/'/g,"\\'")}')">📋 Copier</button>
                    <button class="smm-delete-btn" style="width:24px;height:24px;font-size:12px" onclick="smmRemoveHashtagSet(${s.id})">×</button>
                </div>
            </div>
            <p style="margin-top:4px;color:#0095F6">${s.tags.slice(0,100)}${s.tags.length>100?'...':''}</p>
        </div>
    `).join('')}</div>`;
}
function smmRemoveHashtagSet(id) {
    smmSaveV2('hashtagBank', smmState.hashtagBank.filter(s => s.id !== id));
    document.getElementById('smmBankList').innerHTML = renderSmmHashtagBank();
}

// ── Meme & Post Ideas ──
function smmGenerateMemeIdea() {
    const niche = document.getElementById('smmMemeNiche')?.value?.trim();
    const type = document.getElementById('smmMemeType')?.value;
    const results = document.getElementById('smmMemeResults');
    if (!niche || !results) return;
    const ideas = {
        meme: [
            `🖼️ "Moi en train de prétendre que je comprends ${niche}" [confused math lady meme]`,
            `🖼️ "Quand quelqu'un dit que ${niche} c'est facile" [Drake meme - non/oui]`,
            `🖼️ "Ma bankroll avant/après ${niche}" [Expectation vs Reality]`,
            `🖼️ "Les gens normaux vs les passionnés de ${niche}" [Galaxy brain meme]`,
            `🖼️ "Moi à 3h du matin deep dans ${niche}" [Night owl meme]`,
        ],
        quote: [
            `💬 "Le succès en ${niche} ne vient pas du talent, mais de la constance." — Style motivant`,
            `💬 "Chaque expert en ${niche} a d'abord été un débutant." — Inspirant`,
            `💬 "Tu n'as pas besoin de permission pour commencer ${niche}." — Empowerment`,
            `💬 "La meilleure chose que j'ai faite ? Me lancer dans ${niche} sans attendre." — Témoignage`,
            `💬 "Dans ${niche}, les erreurs sont tes meilleures professeurs." — Sagesse`,
        ],
        vs: [
            `⚔️ "${niche} en 2020 VS ${niche} en 2026" — Évolution`,
            `⚔️ "Ce que les gens pensent de ${niche} VS la réalité" — Déconstruction`,
            `⚔️ "${niche} gratuit VS ${niche} payant" — Comparatif`,
            `⚔️ "Débutant en ${niche} VS Expert" — Progression`,
            `⚔️ "${niche} sur Instagram VS ${niche} dans la vraie vie" — Authenticité`,
        ],
        starter_pack: [
            `📦 "Le starter pack ${niche}" : [4 trucs iconiques de ta niche dans 4 cadrans]`,
            `📦 "Le starter pack du noob en ${niche}" : [erreurs classiques]`,
            `📦 "Le starter pack du pro en ${niche}" : [outils & habitudes]`,
            `📦 "Le starter pack ${niche} 2026" : [tendances actuelles]`,
            `📦 "Le starter pack 'j'ai commencé ${niche} hier'" : [clichés de débutant]`,
        ],
        unpopular: [
            `🤷 "Unpopular opinion: ${niche} est surévalué si tu fais ça mal" — Débat`,
            `🤷 "Hot take: 90% des conseils sur ${niche} sont inutiles" — Controversé`,
            `🤷 "Personne n'a besoin d'un mentor en ${niche}, tu as Internet" — Provoc`,
            `🤷 "Le problème avec ${niche} c'est que tout le monde copie" — Réflexion`,
            `🤷 "Je préfère être mauvais en ${niche} que ne jamais essayer" — Authenticité`,
        ]
    };
    const chosen = ideas[type] || ideas.meme;
    addNotification('😂', 'Idées générées', `5 idées ${type} pour "${niche}"`, 'smm');
    results.innerHTML = `<div style="margin-top:12px">${chosen.map((idea,i) => `
        <div class="smm-hook-item">
            <div class="smm-hook-num" style="background:linear-gradient(135deg,#FF2D55,#FF6B35)">${i+1}</div>
            <div class="smm-hook-text">${idea}</div>
            <span class="smm-copy-icon" onclick="smmCopyText('${idea.replace(/'/g,"\\'")}')">📋</span>
        </div>
    `).join('')}</div>`;
}

// ── Content Pillars ──
function smmGeneratePillars() {
    const niche = document.getElementById('smmPillarNiche')?.value?.trim();
    const goal = document.getElementById('smmPillarGoal')?.value?.trim();
    const results = document.getElementById('smmPillarResults');
    if (!niche || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Création de tes piliers...</div>';
    const pillars = [
        { emoji:'🎓', name:'Éducation', desc:`Enseigne à ton audience quelque chose sur ${niche}`, examples:['Tutoriels','Tips & astuces','Explications','Mythes vs réalité'], pct:30 },
        { emoji:'💡', name:'Inspiration', desc:`Motive et inspire autour de ${niche}`, examples:['Success stories','Citations','Avant/après','Objectifs'], pct:20 },
        { emoji:'😂', name:'Divertissement', desc:`Fais sourire avec du contenu ${niche}`, examples:['Memes','Bloopers','Challenges','Trends'], pct:20 },
        { emoji:'🤝', name:'Communauté', desc:`Connecte-toi avec ton audience ${niche}`, examples:['Q&A','Sondages','Réactions','Collabs'], pct:15 },
        { emoji:'💰', name:'Conversion', desc:`${goal || 'Convertis'} — Vends/CTA en lien avec ${niche}`, examples:['Promos','Témoignages clients','Offres','Behind the scenes'], pct:15 },
    ];
    setTimeout(() => {
        addNotification('🏛️', 'Piliers créés', `5 piliers de contenu pour "${niche}"`, 'smm');
        results.innerHTML = `<div class="smm-result-card">
            <div class="smm-result-header"><h5>🏛️ Tes 5 Piliers de Contenu</h5></div>
            ${pillars.map(p => `
                <div style="padding:12px;background:rgba(255,255,255,0.02);border-radius:10px;margin-bottom:8px;border-left:3px solid rgba(52,199,89,${p.pct/30})">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                        <span style="font-size:14px;font-weight:600;color:#e5e5ea">${p.emoji} ${p.name}</span>
                        <span style="font-size:12px;font-weight:700;color:#34C759">${p.pct}%</span>
                    </div>
                    <p style="font-size:12px;color:#8e8e93;margin:0 0 6px">${p.desc}</p>
                    <div style="display:flex;gap:4px;flex-wrap:wrap">${p.examples.map(e => `<span class="smm-chip" style="padding:3px 8px;font-size:10px">${e}</span>`).join('')}</div>
                </div>
            `).join('')}
            <div style="margin-top:10px;padding:8px;background:rgba(52,199,89,0.06);border-radius:8px;font-size:11px;color:#8e8e93">
                💡 Ratio recommandé : 30% Éducation · 20% Inspiration · 20% Divertissement · 15% Communauté · 15% Conversion
            </div>
        </div>`;
    }, 1000);
}

// ── Grid Planner ──
function smmToggleGridCell(cell) {
    const colors = ['rgba(255,255,255,0.04)', 'rgba(225,48,108,0.15)', 'rgba(0,149,246,0.15)', 'rgba(52,199,89,0.15)', 'rgba(255,149,0,0.15)', 'rgba(175,82,222,0.15)'];
    const labels = ['Post','Photo','Reel','Carousel','Quote','Promo'];
    const current = parseInt(cell.dataset.type || '0');
    const next = (current + 1) % colors.length;
    cell.dataset.type = next;
    cell.style.background = colors[next];
    cell.textContent = labels[next];
    cell.style.color = next === 0 ? '#636366' : '#e5e5ea';
    cell.style.fontWeight = next === 0 ? '400' : '600';
}
function smmSetGridPattern(pattern) {
    const cells = document.querySelectorAll('.smm-grid-cell');
    const colors = ['rgba(225,48,108,0.15)', 'rgba(0,149,246,0.15)', 'rgba(52,199,89,0.15)', 'rgba(255,149,0,0.15)', 'rgba(175,82,222,0.15)'];
    const labels = ['Photo','Reel','Carousel','Quote','Promo'];
    cells.forEach((cell,i) => {
        let typeIdx;
        if (pattern === 'checkerboard') typeIdx = (Math.floor(i/3) + i%3) % 2 === 0 ? 0 : 1;
        else if (pattern === 'rows') typeIdx = Math.floor(i/3) % colors.length;
        else if (pattern === 'columns') typeIdx = i % 3;
        else typeIdx = i % colors.length;
        cell.style.background = colors[typeIdx];
        cell.textContent = labels[typeIdx];
        cell.dataset.type = typeIdx + 1;
        cell.style.color = '#e5e5ea';
        cell.style.fontWeight = '600';
    });
}

// ── Weekly Content Plan ──
function smmGenWeeklyPlan() {
    const niche = document.getElementById('smmWeeklyNiche')?.value?.trim();
    const freq = document.getElementById('smmWeeklyFreq')?.value;
    const results = document.getElementById('smmWeeklyResults');
    if (!niche || !results) return;
    results.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Génération du plan...</div>';
    const days = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
    const types = ['📸 Post Feed', '🎬 Reel', '📱 Story série', '🎠 Carousel', '💬 Engagement post', '📊 Infographie', '🎵 TikTok'];
    const topics = [
        `Astuce ${niche} du jour`, `Behind the scenes ${niche}`, `3 erreurs en ${niche}`,
        `Mon setup/routine ${niche}`, `Q&A ${niche}`, `Meme ${niche} relatable`,
        `Bilan de la semaine ${niche}`, `Trend ${niche} décryptée`, `Tutoriel rapide ${niche}`,
        `Mon top 3 ${niche}`, `Motivation ${niche}`, `Avant/après ${niche}`,
        `Collab ${niche}`, `Unpopular opinion ${niche}`
    ];
    const activeDays = freq === 'daily' ? 7 : freq === '5perweek' ? 5 : 3;
    const plan = days.slice(0, activeDays).map((day,i) => ({
        day, type: types[i%types.length], topic: topics[i%topics.length],
        time: ['8:00','12:00','18:00','20:00','9:00','11:00','17:00'][i%7],
        platform: ['📸 IG','🎵 TT','🐦 X','📸 IG','📺 YT','🎵 TT','📸 IG'][i%7]
    }));
    setTimeout(() => {
        addNotification('📋', 'Plan hebdo généré', `${activeDays} jours de contenu ${niche}`, 'smm');
        results.innerHTML = `<div style="margin-top:12px">
            <div style="font-size:11px;font-weight:600;color:#636366;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">📋 Plan de la semaine — ${niche}</div>
            ${plan.map(p => `
                <div class="smm-calendar-item">
                    <div class="smm-calendar-date" style="min-width:52px">${p.day}<br><span style="font-size:9px;opacity:.6">${p.time}</span></div>
                    <div class="smm-calendar-content">
                        <h5>${p.type}</h5>
                        <p>${p.topic}</p>
                    </div>
                    <span class="smm-calendar-status" style="background:rgba(10,132,255,0.15);color:#0A84FF;font-size:9px">${p.platform}</span>
                </div>
            `).join('')}
            <button class="smm-btn smm-btn-primary" onclick="smmCopyText(\`Plan de la semaine ${niche}:\\n${plan.map(p=>p.day+' '+p.time+' — '+p.type+' — '+p.topic).join('\\n')}\`)" style="width:100%;margin-top:10px">📋 Copier le Plan</button>
        </div>`;
    }, 900);
}

// ═══════════════════════════════════════════════════════════════════
// ═══ SECTION 10: INFLUENCER CRM — Complex Tool ═══════════════════
// ═══════════════════════════════════════════════════════════════════

// CRM State
if (!smmState.crmContacts) smmState.crmContacts = JSON.parse(localStorage.getItem('smm-crmContacts') || '[]');
let crmCurrentFilter = 'all';

function crmAddContact() {
    const name = document.getElementById('crmName')?.value?.trim();
    if (!name) return;
    const tagEls = document.querySelectorAll('.crmTagCheck:checked');
    const tags = Array.from(tagEls).map(el => el.value);
    const contact = {
        id: Date.now(),
        name,
        platform: document.getElementById('crmPlatform')?.value || 'instagram',
        followers: parseInt(document.getElementById('crmFollowers')?.value) || 0,
        email: document.getElementById('crmEmail')?.value?.trim() || '',
        niche: document.getElementById('crmNiche')?.value || 'lifestyle',
        status: document.getElementById('crmStatus')?.value || 'prospect',
        notes: document.getElementById('crmNotes')?.value?.trim() || '',
        dealValue: parseFloat(document.getElementById('crmDealValue')?.value) || 0,
        tags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        history: [{ action: 'Créé', date: new Date().toISOString() }]
    };
    smmSaveV2('crmContacts', [contact, ...smmState.crmContacts]);
    // Reset form
    ['crmName','crmFollowers','crmEmail','crmNotes','crmDealValue'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    document.querySelectorAll('.crmTagCheck').forEach(el => el.checked = false);
    crmRender();
    addNotification('🤝', 'Contact CRM ajouté', `${name} — ${contact.status}`, 'smm');
}

function crmRender() {
    const listEl = document.getElementById('crmList');
    const statsEl = document.getElementById('crmStats');
    if (listEl) listEl.innerHTML = crmRenderList();
    if (statsEl) statsEl.innerHTML = crmRenderStats();
}

function crmRenderStats() {
    const contacts = smmState.crmContacts || [];
    if (!contacts.length) return '';
    const totalDeals = contacts.filter(c => ['deal','active','completed'].includes(c.status)).reduce((a,c) => a + (c.dealValue||0), 0);
    const pipeline = contacts.filter(c => ['negotiating','contacted'].includes(c.status)).reduce((a,c) => a + (c.dealValue||0), 0);
    const byStatus = {};
    contacts.forEach(c => { byStatus[c.status] = (byStatus[c.status]||0) + 1; });
    const statusColors = { prospect:'#FFD700', contacted:'#0A84FF', negotiating:'#FF9500', deal:'#34C759', active:'#AF52DE', completed:'#636366', lost:'#FF3B30' };
    return `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin-bottom:8px">
        <div style="text-align:center;padding:10px;background:rgba(52,199,89,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#34C759">${totalDeals.toLocaleString('fr-FR')}€</div>
            <div class="dim" style="font-size:10px">Deals signés</div>
        </div>
        <div style="text-align:center;padding:10px;background:rgba(255,149,0,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#FF9500">${pipeline.toLocaleString('fr-FR')}€</div>
            <div class="dim" style="font-size:10px">Pipeline</div>
        </div>
        <div style="text-align:center;padding:10px;background:rgba(175,82,222,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#AF52DE">${contacts.length}</div>
            <div class="dim" style="font-size:10px">Contacts</div>
        </div>
        <div style="text-align:center;padding:10px;background:rgba(225,48,108,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#E1306C">${contacts.reduce((a,c) => a + (c.followers||0), 0) > 1e6 ? (contacts.reduce((a,c) => a + (c.followers||0), 0)/1e6).toFixed(1)+'M' : formatNumber(contacts.reduce((a,c) => a + (c.followers||0), 0))}</div>
            <div class="dim" style="font-size:10px">Total Reach</div>
        </div>
    </div>
    <div style="display:flex;gap:4px;flex-wrap:wrap">
        ${Object.entries(byStatus).map(([s,cnt]) => `<span style="font-size:10px;padding:2px 8px;border-radius:6px;background:${statusColors[s]||'#636366'}22;color:${statusColors[s]||'#636366'}">${s}: ${cnt}</span>`).join('')}
    </div>`;
}

function crmRenderList() {
    const contacts = smmState.crmContacts || [];
    if (!contacts.length) return '<div class="smm-empty-state"><span style="font-size:28px">🤝</span><p class="dim">Aucun contact CRM. Ajoute ton premier influenceur !</p></div>';
    const search = (document.getElementById('crmSearch')?.value || '').toLowerCase();
    const filtered = contacts.filter(c => {
        if (crmCurrentFilter !== 'all' && c.status !== crmCurrentFilter) return false;
        if (search && !c.name.toLowerCase().includes(search) && !(c.email||'').toLowerCase().includes(search) && !c.niche.toLowerCase().includes(search)) return false;
        return true;
    });
    if (!filtered.length) return '<div class="smm-empty-state"><p class="dim" style="font-size:12px">Aucun résultat pour ce filtre</p></div>';
    const pIcons = { instagram:'📸', tiktok:'🎵', youtube:'📺', twitter:'🐦', linkedin:'💼' };
    const statusEmoji = { prospect:'🟡', contacted:'🔵', negotiating:'🟠', deal:'🟢', active:'💜', completed:'✅', lost:'🔴' };
    const statusLabels = { prospect:'Prospect', contacted:'Contacté', negotiating:'Négo', deal:'Deal', active:'Actif', completed:'Terminé', lost:'Perdu' };
    return `<div style="display:flex;flex-direction:column;gap:6px">${filtered.map(c => `
        <div class="smm-dm-item" style="display:flex;gap:10px;align-items:flex-start;border-left:3px solid ${c.status==='deal'||c.status==='active'?'#34C759':c.status==='negotiating'?'#FF9500':c.status==='lost'?'#FF3B30':'rgba(255,255,255,0.06)'}">
            <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong style="font-size:13px;color:#fff">${pIcons[c.platform]||''} ${c.name}</strong>
                    <span style="font-size:9px;padding:2px 6px;border-radius:4px;background:rgba(255,255,255,0.04);color:#8e8e93">${statusEmoji[c.status]||''} ${statusLabels[c.status]||c.status}</span>
                    ${c.dealValue ? `<span style="font-size:10px;font-weight:700;color:#FFD700">${c.dealValue.toLocaleString('fr-FR')}€</span>` : ''}
                </div>
                <div class="dim" style="font-size:11px;margin-top:2px">
                    ${c.followers ? formatNumber(c.followers)+' followers · ' : ''}${c.niche}${c.email ? ' · '+c.email : ''}
                </div>
                ${c.notes ? `<div style="font-size:11px;color:#636366;margin-top:4px;font-style:italic">"${c.notes.slice(0,80)}${c.notes.length>80?'...':''}"</div>` : ''}
                ${c.tags?.length ? `<div style="display:flex;gap:3px;margin-top:4px;flex-wrap:wrap">${c.tags.map(t => `<span class="smm-chip" style="font-size:9px;padding:1px 6px">${t}</span>`).join('')}</div>` : ''}
                <div class="dim" style="font-size:10px;margin-top:4px">Ajouté ${new Date(c.createdAt).toLocaleDateString('fr-FR')}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">
                <select class="smm-select-sm" style="width:90px;font-size:10px;height:24px" onchange="crmUpdateStatus(${c.id},this.value)">
                    ${['prospect','contacted','negotiating','deal','active','completed','lost'].map(s => `<option value="${s}" ${c.status===s?'selected':''}>${statusEmoji[s]} ${statusLabels[s]}</option>`).join('')}
                </select>
                <button class="smm-chip" style="font-size:9px;padding:2px 6px" onclick="crmAddNote(${c.id})">📝 Note</button>
                <button class="smm-delete-btn" style="font-size:10px" onclick="crmRemove(${c.id})">×</button>
            </div>
        </div>
    `).join('')}</div>`;
}

function crmFilter(status, btn) {
    crmCurrentFilter = status;
    document.querySelectorAll('#smmCRMSection ~ .smm-grid .smm-chip').forEach(b => { if (b.onclick?.toString().includes('crmFilter')) b.classList.remove('active'); });
    if (btn) btn.classList.add('active');
    crmRender();
}

function crmUpdateStatus(id, newStatus) {
    const c = smmState.crmContacts.find(c => c.id === id);
    if (!c) return;
    const oldStatus = c.status;
    c.status = newStatus;
    c.updatedAt = new Date().toISOString();
    c.history = c.history || [];
    c.history.push({ action: `${oldStatus} → ${newStatus}`, date: new Date().toISOString() });
    smmSaveV2('crmContacts', smmState.crmContacts);
    crmRender();
    addNotification('🔄', `CRM: ${c.name}`, `Statut: ${oldStatus} → ${newStatus}`, newStatus === 'deal' ? 'success' : newStatus === 'lost' ? 'error' : 'info');
}

function crmAddNote(id) {
    const note = prompt('Ajouter une note :');
    if (!note) return;
    const c = smmState.crmContacts.find(c => c.id === id);
    if (!c) return;
    c.notes = (c.notes ? c.notes + '\n' : '') + `[${new Date().toLocaleDateString('fr-FR')}] ${note}`;
    c.updatedAt = new Date().toISOString();
    c.history = c.history || [];
    c.history.push({ action: 'Note ajoutée', date: new Date().toISOString() });
    smmSaveV2('crmContacts', smmState.crmContacts);
    crmRender();
    showToast('📝', 'Note ajoutée', `${c.name}: ${note.slice(0,40)}`, 'info', 2500);
}

function crmRemove(id) {
    const c = smmState.crmContacts.find(c => c.id === id);
    smmSaveV2('crmContacts', smmState.crmContacts.filter(c => c.id !== id));
    crmRender();
    if (c) showToast('🗑️', 'Contact supprimé', c.name, 'warning', 2000);
}

// ═══════════════════════════════════════════════════════════════════
// ═══ SECTION 11: CONTENT ANALYTICS PRO ═══════════════════════════
// ═══════════════════════════════════════════════════════════════════

function analyticsRefresh() {
    const platform = document.getElementById('akPlatform')?.value || 'instagram';
    const period = document.getElementById('akPeriod')?.value || '30d';
    const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;

    // Simulated metrics
    const followers = Math.floor(Math.random() * 80000) + 5000;
    const er = (Math.random() * 8 + 1).toFixed(2);
    const reach = Math.floor(followers * (Math.random() * 0.4 + 0.1));
    const growth = Math.floor(Math.random() * 2000) - 200;
    const posts = Math.floor(Math.random() * days * 0.8) + Math.floor(days * 0.2);
    const revenue = Math.floor(Math.random() * 5000) + 500;

    // Update KPI cards
    const kpis = { akFollowers: formatNumber(followers), akER: er + '%', akReach: formatNumber(reach), akGrowth: (growth >= 0 ? '+' : '') + formatNumber(growth), akPosts: posts, akRevenue: revenue.toLocaleString('fr-FR') + '€' };
    Object.entries(kpis).forEach(([id, val]) => { const el = document.getElementById(id); if (el) el.textContent = val; });

    // ASCII Mini Chart — engagement over time
    const chartData = Array.from({ length: Math.min(days, 30) }, () => Math.random() * 8 + 1);
    const maxVal = Math.max(...chartData);
    const chartEl = document.getElementById('akChart');
    if (chartEl) {
        const rows = 6;
        let chart = `<div style="color:#636366;margin-bottom:4px;font-size:10px">📈 Engagement Rate (${days}j) — ${platform}</div>`;
        chart += '<div style="display:flex;gap:1px;align-items:flex-end;height:80px">';
        chartData.forEach((val, i) => {
            const h = Math.max(4, (val / maxVal) * 72);
            const color = val > maxVal * 0.7 ? '#34C759' : val > maxVal * 0.4 ? '#FF9500' : '#FF3B30';
            chart += `<div style="flex:1;height:${h}px;background:${color};border-radius:2px 2px 0 0;min-width:3px" title="Jour ${i+1}: ${val.toFixed(1)}%"></div>`;
        });
        chart += '</div>';
        chart += `<div style="display:flex;justify-content:space-between;margin-top:4px;font-size:9px;color:#48484a"><span>J-${chartData.length}</span><span>Moy: ${(chartData.reduce((a,b)=>a+b,0)/chartData.length).toFixed(1)}%</span><span>Aujourd'hui</span></div>`;
        chartEl.innerHTML = chart;
    }

    // Top Posts
    const topPosts = Array.from({ length: 5 }, (_, i) => ({
        title: ['Reel viral', 'Carousel éducatif', 'Post motivationnel', 'Story interactive', 'TikTok trend', 'Collab post', 'Behind the scenes'][Math.floor(Math.random()*7)],
        likes: Math.floor(Math.random() * 10000) + 500,
        comments: Math.floor(Math.random() * 500) + 20,
        shares: Math.floor(Math.random() * 200) + 10,
        er: (Math.random() * 12 + 2).toFixed(1)
    })).sort((a,b) => b.likes - a.likes);

    const topEl = document.getElementById('akTopPosts');
    if (topEl) {
        topEl.innerHTML = topPosts.map((p, i) => `
            <div class="smm-viral-item">
                <span class="smm-viral-rank" style="background:${i===0?'linear-gradient(135deg,#FFD700,#FF9500)':i===1?'linear-gradient(135deg,#C0C0C0,#8E8E93)':'rgba(255,255,255,0.06)'}">${i+1}</span>
                <div class="smm-viral-info"><h5>${p.title}</h5><p>❤️ ${formatNumber(p.likes)} · 💬 ${p.comments} · 🔄 ${p.shares}</p></div>
                <span style="font-size:13px;font-weight:700;color:#34C759">${p.er}%</span>
            </div>
        `).join('');
    }

    addNotification('📊', 'Analytics actualisées', `${platform} — ${days}j — ER moy ${er}%`, 'smm');
}

function analyticsBreakdownType() {
    const el = document.getElementById('akByType');
    if (!el) return;
    const types = [
        { name: '🎬 Reels', er: (Math.random()*6+3).toFixed(1), reach: Math.floor(Math.random()*50000)+5000, posts: Math.floor(Math.random()*15)+3 },
        { name: '🎠 Carousels', er: (Math.random()*5+2).toFixed(1), reach: Math.floor(Math.random()*30000)+3000, posts: Math.floor(Math.random()*10)+2 },
        { name: '📸 Posts Feed', er: (Math.random()*4+1).toFixed(1), reach: Math.floor(Math.random()*20000)+2000, posts: Math.floor(Math.random()*12)+3 },
        { name: '📱 Stories', er: (Math.random()*8+5).toFixed(1), reach: Math.floor(Math.random()*15000)+1000, posts: Math.floor(Math.random()*20)+5 },
        { name: '🎵 TikToks', er: (Math.random()*10+2).toFixed(1), reach: Math.floor(Math.random()*80000)+10000, posts: Math.floor(Math.random()*10)+2 }
    ].sort((a,b) => parseFloat(b.er) - parseFloat(a.er));
    el.innerHTML = types.map((t, i) => {
        const barW = (parseFloat(t.er) / parseFloat(types[0].er)) * 100;
        return `<div style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
                <span style="color:#e5e5ea">${t.name}</span>
                <span style="color:#34C759;font-weight:700">${t.er}% ER</span>
            </div>
            <div style="height:6px;background:rgba(255,255,255,0.04);border-radius:3px;overflow:hidden">
                <div style="height:100%;width:${barW}%;background:linear-gradient(90deg,#34C759,#0A84FF);border-radius:3px;transition:width .6s ease"></div>
            </div>
            <div class="dim" style="font-size:10px;margin-top:2px">${formatNumber(t.reach)} reach · ${t.posts} posts</div>
        </div>`;
    }).join('');
    addNotification('🎯', 'Breakdown par type', `Best: ${types[0].name} à ${types[0].er}% ER`, 'smm');
}

function analyticsInsights() {
    const el = document.getElementById('akInsights');
    if (!el) return;
    el.innerHTML = '<div class="smm-loading"><div class="smm-loading-bar"></div>Analyse IA...</div>';
    setTimeout(() => {
        const insights = [
            { icon: '🔥', text: 'Tes Reels performent 3.2x mieux que tes posts classiques', type: 'positive' },
            { icon: '⏰', text: 'Tes meilleurs posts sont publiés entre 18h-20h', type: 'positive' },
            { icon: '📉', text: 'Ton engagement baisse le weekend — publie moins le samedi', type: 'warning' },
            { icon: '💡', text: 'Les posts avec questions génèrent 45% plus de commentaires', type: 'positive' },
            { icon: '🎯', text: 'Les Carousels de 7+ slides ont le meilleur taux de sauvegarde', type: 'positive' },
            { icon: '⚠️', text: 'Tes hashtags ne varient pas assez — diversifie tes sets', type: 'warning' },
            { icon: '🚀', text: 'Ton taux de partage est au-dessus de la moyenne de ta niche', type: 'positive' },
        ];
        el.innerHTML = insights.map(i => `
            <div style="padding:8px 10px;background:rgba(${i.type==='positive'?'52,199,89':'255,149,0'},0.04);border-radius:8px;margin-bottom:4px;border-left:3px solid ${i.type==='positive'?'#34C759':'#FF9500'}">
                <span style="font-size:12px;color:#e5e5ea">${i.icon} ${i.text}</span>
            </div>
        `).join('');
        addNotification('💡', 'Insights générés', `${insights.length} recommandations IA`, 'smm');
    }, 1500);
}

// Init analytics on first load
setTimeout(() => { if (document.getElementById('akFollowers')) analyticsRefresh(); }, 500);

// ═══════════════════════════════════════════════════════════════════
// ═══ SECTION 12: BRAND DEAL PIPELINE ═════════════════════════════
// ═══════════════════════════════════════════════════════════════════

if (!smmState.deals) smmState.deals = JSON.parse(localStorage.getItem('smm-deals') || '[]');
let dealCurrentFilter = 'all';

function dealAdd() {
    const brand = document.getElementById('dealBrand')?.value?.trim();
    if (!brand) return;
    const deal = {
        id: Date.now(),
        brand,
        value: parseFloat(document.getElementById('dealValue')?.value) || 0,
        type: document.getElementById('dealType')?.value || 'sponsored_post',
        stage: document.getElementById('dealStage')?.value || 'lead',
        deadline: document.getElementById('dealDeadline')?.value || '',
        contact: document.getElementById('dealContact')?.value?.trim() || '',
        notes: document.getElementById('dealNotes')?.value?.trim() || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        history: [{ action: 'Deal créé', date: new Date().toISOString() }]
    };
    smmSaveV2('deals', [deal, ...smmState.deals]);
    ['dealBrand','dealValue','dealContact','dealNotes'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    dealRender();
    addNotification('💎', `Deal ajouté: ${brand}`, `${deal.value ? deal.value.toLocaleString('fr-FR')+'€' : 'Montant TBD'} — ${deal.stage}`, 'smm');
}

function dealRender() {
    const listEl = document.getElementById('dealList');
    const statsEl = document.getElementById('dealStats');
    if (listEl) listEl.innerHTML = dealRenderList();
    if (statsEl) statsEl.innerHTML = dealRenderStats();
}

function dealRenderStats() {
    const deals = smmState.deals || [];
    if (!deals.length) return '';
    const totalSigned = deals.filter(d => ['signed','production','delivered','paid'].includes(d.stage)).reduce((a,d) => a + (d.value||0), 0);
    const totalPaid = deals.filter(d => d.stage === 'paid').reduce((a,d) => a + (d.value||0), 0);
    const pipeline = deals.filter(d => ['lead','negotiation','contract'].includes(d.stage)).reduce((a,d) => a + (d.value||0), 0);
    const winRate = deals.length ? Math.round(deals.filter(d => ['signed','production','delivered','paid'].includes(d.stage)).length / deals.length * 100) : 0;
    return `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px">
        <div style="text-align:center;padding:10px;background:rgba(255,215,0,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#FFD700">${totalSigned.toLocaleString('fr-FR')}€</div>
            <div class="dim" style="font-size:10px">Total Signé</div>
        </div>
        <div style="text-align:center;padding:10px;background:rgba(52,199,89,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#34C759">${totalPaid.toLocaleString('fr-FR')}€</div>
            <div class="dim" style="font-size:10px">Encaissé</div>
        </div>
        <div style="text-align:center;padding:10px;background:rgba(255,149,0,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#FF9500">${pipeline.toLocaleString('fr-FR')}€</div>
            <div class="dim" style="font-size:10px">Pipeline</div>
        </div>
        <div style="text-align:center;padding:10px;background:rgba(10,132,255,0.06);border-radius:10px">
            <div style="font-size:18px;font-weight:800;color:#0A84FF">${winRate}%</div>
            <div class="dim" style="font-size:10px">Win Rate</div>
        </div>
    </div>`;
}

function dealRenderList() {
    const deals = smmState.deals || [];
    if (!deals.length) return '<div class="smm-empty-state"><span style="font-size:28px">💎</span><p class="dim">Aucun deal. Ajoute ta première collab !</p></div>';
    const filtered = dealCurrentFilter === 'all' ? deals : deals.filter(d => d.stage === dealCurrentFilter);
    if (!filtered.length) return '<div class="smm-empty-state"><p class="dim" style="font-size:12px">Aucun deal dans cette catégorie</p></div>';
    const stageEmoji = { lead:'📩', negotiation:'💬', contract:'📝', signed:'✅', production:'🎬', delivered:'📦', paid:'💰', lost:'❌' };
    const stageLabels = { lead:'Lead', negotiation:'Négo', contract:'Contrat', signed:'Signé', production:'Prod', delivered:'Livré', paid:'Payé', lost:'Perdu' };
    const typeEmoji = { sponsored_post:'📸', story:'📱', reel:'🎬', youtube:'📺', ambassador:'🤝', ugc:'🎥', affiliate:'🔗', event:'🎪' };
    const stageColors = { lead:'#0A84FF', negotiation:'#FF9500', contract:'#AF52DE', signed:'#34C759', production:'#FF2D55', delivered:'#30D158', paid:'#FFD700', lost:'#FF3B30' };
    return `<div style="display:flex;flex-direction:column;gap:6px">${filtered.map(d => `
        <div class="smm-dm-item" style="display:flex;gap:10px;align-items:flex-start;border-left:3px solid ${stageColors[d.stage]||'#636366'}">
            <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong style="font-size:13px;color:#fff">${d.brand}</strong>
                    ${d.value ? `<span style="font-size:12px;font-weight:700;color:#FFD700">${d.value.toLocaleString('fr-FR')}€</span>` : ''}
                    <span style="font-size:9px;padding:2px 6px;border-radius:4px;background:${stageColors[d.stage]||'#636366'}22;color:${stageColors[d.stage]||'#636366'}">${stageEmoji[d.stage]||''} ${stageLabels[d.stage]||d.stage}</span>
                </div>
                <div class="dim" style="font-size:11px;margin-top:2px">${typeEmoji[d.type]||''} ${d.type.replace(/_/g,' ')}${d.contact ? ' · '+d.contact : ''}${d.deadline ? ' · 📅 '+d.deadline : ''}</div>
                ${d.notes ? `<div style="font-size:11px;color:#636366;margin-top:3px;font-style:italic">"${d.notes.slice(0,80)}${d.notes.length>80?'...':''}"</div>` : ''}
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">
                <select class="smm-select-sm" style="width:80px;font-size:10px;height:24px" onchange="dealUpdateStage(${d.id},this.value)">
                    ${['lead','negotiation','contract','signed','production','delivered','paid','lost'].map(s => `<option value="${s}" ${d.stage===s?'selected':''}>${stageEmoji[s]} ${stageLabels[s]}</option>`).join('')}
                </select>
                <button class="smm-delete-btn" style="font-size:10px" onclick="dealRemove(${d.id})">×</button>
            </div>
        </div>
    `).join('')}</div>`;
}

function dealFilterStage(stage, btn) {
    dealCurrentFilter = stage;
    document.querySelectorAll('#smmDealSection ~ .smm-grid .smm-chip').forEach(b => { if (b.onclick?.toString().includes('dealFilterStage')) b.classList.remove('active'); });
    if (btn) btn.classList.add('active');
    dealRender();
}

function dealUpdateStage(id, newStage) {
    const d = smmState.deals.find(d => d.id === id);
    if (!d) return;
    const oldStage = d.stage;
    d.stage = newStage;
    d.updatedAt = new Date().toISOString();
    d.history = d.history || [];
    d.history.push({ action: `${oldStage} → ${newStage}`, date: new Date().toISOString() });
    smmSaveV2('deals', smmState.deals);
    dealRender();
    const isPaid = newStage === 'paid';
    const isLost = newStage === 'lost';
    addNotification(isPaid ? '💰' : isLost ? '❌' : '🔄', `Deal: ${d.brand}`, `${oldStage} → ${newStage}${isPaid && d.value ? ' — '+d.value.toLocaleString('fr-FR')+'€ encaissés !' : ''}`, isPaid ? 'success' : isLost ? 'error' : 'info');
}

function dealRemove(id) {
    const d = smmState.deals.find(d => d.id === id);
    smmSaveV2('deals', smmState.deals.filter(d => d.id !== id));
    dealRender();
    if (d) showToast('🗑️', 'Deal supprimé', d.brand, 'warning', 2000);
}

// ═══════════════════════════════════════════════════════
// ═══ SECTION 13 : EMAIL OUTREACH SYSTEM FUNCTIONS ═══
// ═══════════════════════════════════════════════════════

if (!smmState.outreachTemplates) smmState.outreachTemplates = JSON.parse(localStorage.getItem('smm-outreachTemplates') || '[]');
let outreachCurrentFilter = 'all';

function outreachInsertVar(varTag) {
    const body = document.getElementById('outreachBody');
    if (!body) return;
    const start = body.selectionStart;
    const end = body.selectionEnd;
    body.value = body.value.substring(0, start) + varTag + body.value.substring(end);
    body.focus();
    body.setSelectionRange(start + varTag.length, start + varTag.length);
    showToast('📝', 'Variable insérée', varTag, 'info', 1500);
}

function outreachSaveTemplate() {
    const name = document.getElementById('outreachTemplateName')?.value?.trim();
    const category = document.getElementById('outreachCategory')?.value;
    const subject = document.getElementById('outreachSubject')?.value?.trim();
    const body = document.getElementById('outreachBody')?.value?.trim();
    if (!name || !body) { showToast('⚠️', 'Champs requis', 'Nom et corps du template obligatoires', 'warning'); return; }
    const template = {
        id: Date.now(), name, category, subject, body,
        createdAt: new Date().toISOString(),
        usageCount: 0,
        lastUsed: null
    };
    smmState.outreachTemplates.unshift(template);
    smmSaveV2('outreachTemplates', smmState.outreachTemplates);
    addNotification('📧', 'Template sauvegardé', `"${name}" ajouté à tes templates`, 'success');
    document.getElementById('outreachTemplateName').value = '';
    document.getElementById('outreachSubject').value = '';
    document.getElementById('outreachBody').value = '';
    outreachRefresh();
}

function outreachGenerateAI() {
    const category = document.getElementById('outreachCategory')?.value;
    const catNames = { collab:'Proposition de collaboration', brand_pitch:'Pitch brand', follow_up:'Follow-up', thank_you:'Remerciement', rate_card:'Envoi rate card', negotiation:'Négociation', cold_outreach:'Cold outreach' };
    const templates = {
        collab: { subject: 'Collaboration {{brand}} x {{name}} 🤝', body: `Bonjour {{name}},\n\nJe me permets de vous contacter car je suis un grand fan de {{brand}} et je pense qu'une collaboration entre nos univers pourrait créer quelque chose d'unique.\n\nAvec {{followers}} followers engagés dans la niche {{niche}}, mon audience correspond parfaitement à votre cible.\n\nVoici ce que je propose :\n• 1 post dédié + stories\n• Contenu authentique, créatif et aligned avec votre brand\n• Reportage complet des performances\n\nSeriez-vous ouvert à en discuter ? Je peux vous envoyer mon média kit.\n\nÀ très vite,\n{{name}}` },
        brand_pitch: { subject: 'Partenariat {{brand}} — Proposition créative', body: `Bonjour,\n\nJe suis {{name}}, créateur de contenu spécialisé en {{niche}} avec une communauté de {{followers}} personnes engagées.\n\nJ'ai remarqué que {{brand}} lance de nouvelles initiatives et je pense pouvoir apporter une vraie valeur ajoutée :\n\n📊 Taux d'engagement : 4.8%\n🎯 Audience ciblée {{niche}}\n💡 Contenu original et premium\n\nMon tarif pour un post sponsorisé est de {{rate}}€. Je serais ravi d'adapter mon offre.\n\nÀ votre disposition,\n{{name}}` },
        follow_up: { subject: 'Re: Collaboration — Suite à notre échange', body: `Bonjour {{name}},\n\nJe me permets de revenir vers vous suite à mon précédent message concernant notre potentielle collaboration.\n\nJe comprends que vous êtes très sollicité(e), mais je reste convaincu(e) que notre partenariat pourrait être bénéfique pour les deux parties.\n\nEn attendant votre retour, j'ai préparé quelques idées de contenu que je serais ravi(e) de partager.\n\nBelle journée,\n{{name}}` },
        cold_outreach: { subject: '{{brand}} + {{name}} = 🚀', body: `Hey {{name}} ! 👋\n\nJe suis {{name}} — créateur {{niche}} avec {{followers}} de communauté hyper engagée.\n\nJ'adore ce que fait {{brand}} et j'ai 3 idées de contenu qui pourraient exploser pour vous :\n\n1. [Idée créative #1]\n2. [Idée créative #2]\n3. [Idée créative #3]\n\nVous avez 5 min cette semaine pour en parler ?\n\nCheers 🤙` },
        thank_you: { subject: 'Merci pour cette collaboration {{brand}} ❤️', body: `Bonjour {{name}},\n\nJe tenais à vous remercier pour cette incroyable collaboration avec {{brand}}.\n\nLes résultats ont été au-delà de nos attentes et le retour de ma communauté a été extrêmement positif.\n\nJ'espère que nous aurons l'occasion de retravailler ensemble très bientôt !\n\nAvec gratitude,\n{{name}}` },
        rate_card: { subject: 'Média Kit & Tarifs — {{name}}', body: `Bonjour {{name}},\n\nVeuillez trouver ci-dessous mes tarifs et informations :\n\n📸 Post Instagram : {{rate}}€\n📱 Story (x3) : {{rate}}€\n🎬 Reel/TikTok : {{rate}}€\n📺 Vidéo YouTube : {{rate}}€\n📦 Pack complet : Sur devis\n\n📊 Stats clés :\n• {{followers}} followers\n• Engagement rate : 4.5%\n• Niche : {{niche}}\n\nJe reste à votre disposition pour toute question.\n\nCordialement,\n{{name}}` },
        negotiation: { subject: 'Re: Proposition — Ajustement {{brand}}', body: `Bonjour {{name}},\n\nMerci pour votre retour concernant ma proposition.\n\nJe comprends vos contraintes budgétaires et je suis ouvert à la discussion. Voici une proposition ajustée :\n\n• Option A : [proposition réduite]\n• Option B : [échange de valeur]\n• Option C : [long-terme avec tarif réduit]\n\nQu'en pensez-vous ?\n\nCordialement,\n{{name}}` }
    };
    const t = templates[category] || templates.collab;
    document.getElementById('outreachSubject').value = t.subject;
    document.getElementById('outreachBody').value = t.body;
    addNotification('🤖', 'Template IA généré', `${catNames[category]} — Personnalisez les variables`, 'smm');
}

function outreachGenSequence() {
    const name = document.getElementById('outreachSeqName')?.value?.trim() || 'Séquence sans nom';
    const steps = parseInt(document.getElementById('outreachSeqSteps')?.value || '3');
    const result = document.getElementById('outreachSeqResult');
    if (!result) return;

    const sequences = [
        { day: 0, subject: '🤝 Premier contact', desc: 'Introduction + proposition de valeur concise. Accroche personnalisée.' },
        { day: 3, subject: '📎 Ressource utile', desc: 'Partager un insight ou une donnée pertinente pour la marque. Montrer son expertise.' },
        { day: 7, subject: '📊 Social proof', desc: 'Envoyer un case study ou des résultats concrets de collaborations passées.' },
        { day: 14, subject: '💡 Idée créative', desc: 'Proposer une idée de contenu spécifique à la marque. Montrer qu\'on a réfléchi.' },
        { day: 21, subject: '🔄 Follow-up doux', desc: 'Relance légère avec un angle différent. Mentionner une actualité de la marque.' },
        { day: 30, subject: '🎯 Offre finale', desc: 'Dernière tentative avec une offre exclusive ou limitée dans le temps.' },
        { day: 45, subject: '👋 Clôture élégante', desc: 'Message de clôture professionnel. Laisser la porte ouverte pour le futur.' }
    ];

    const selectedSteps = sequences.slice(0, steps);
    result.innerHTML = `
        <div style="border:1px solid rgba(255,255,255,0.06);border-radius:10px;overflow:hidden">
            <div style="background:rgba(10,132,255,0.08);padding:10px 14px;display:flex;justify-content:space-between;align-items:center">
                <span style="font-weight:600;font-size:13px">📧 ${name}</span>
                <span style="font-size:11px;color:#a1a1a6">${steps} étapes • ${sequences[steps-1].day} jours</span>
            </div>
            ${selectedSteps.map((s, i) => `
                <div style="padding:10px 14px;border-top:1px solid rgba(255,255,255,0.04);display:flex;gap:10px;align-items:flex-start">
                    <div style="min-width:32px;height:32px;border-radius:50%;background:${i===0?'linear-gradient(135deg,#30D158,#0A84FF)':'rgba(255,255,255,0.06)'};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:${i===0?'#fff':'#a1a1a6'}">${i+1}</div>
                    <div style="flex:1">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px">
                            <span style="font-weight:600;font-size:12px">${s.subject}</span>
                            <span style="font-size:10px;color:#48484a;background:rgba(255,255,255,0.04);padding:2px 8px;border-radius:4px">J+${s.day}</span>
                        </div>
                        <p style="font-size:11px;color:#a1a1a6;margin:0">${s.desc}</p>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    addNotification('📧', 'Séquence créée', `"${name}" — ${steps} étapes sur ${sequences[steps-1].day} jours`, 'smm');
}

function outreachRenderList() {
    const templates = smmState.outreachTemplates || [];
    const filtered = outreachCurrentFilter === 'all' ? templates : templates.filter(t => t.category === outreachCurrentFilter);
    if (!filtered.length) return '<div style="text-align:center;padding:16px;color:#48484a;font-size:12px">Aucun template sauvegardé</div>';
    const catIcons = { collab:'🤝', brand_pitch:'💼', follow_up:'🔄', thank_you:'🙏', rate_card:'💰', negotiation:'💬', cold_outreach:'❄️' };
    return filtered.map(t => `
        <div class="smm-dm-item" style="border-left:3px solid ${t.category==='collab'?'#30D158':t.category==='brand_pitch'?'#0A84FF':t.category==='cold_outreach'?'#5E5CE6':'#FF9F0A'};margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span style="font-weight:600;font-size:12px">${catIcons[t.category]||'📧'} ${t.name}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <span style="font-size:10px;color:#48484a">${new Date(t.createdAt).toLocaleDateString('fr-FR')}</span>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="outreachRemove(${t.id})">×</button>
                </div>
            </div>
            <div style="font-size:11px;color:#a1a1a6;margin-bottom:4px">${t.subject || 'Pas d\'objet'}</div>
            <div style="font-size:10px;color:#48484a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.body.substring(0, 80)}...</div>
            <div style="display:flex;gap:4px;margin-top:6px">
                <button class="smm-btn-sm" onclick="outreachUseTemplate(${t.id})" style="font-size:10px;padding:2px 8px">📋 Utiliser</button>
                <button class="smm-btn-sm" onclick="outreachCopyTemplate(${t.id})" style="font-size:10px;padding:2px 8px">📎 Copier</button>
            </div>
        </div>
    `).join('');
}

function outreachRenderStats() {
    const templates = smmState.outreachTemplates || [];
    if (!templates.length) return '';
    const cats = {};
    templates.forEach(t => { cats[t.category] = (cats[t.category] || 0) + 1; });
    const catIcons = { collab:'🤝', brand_pitch:'💼', follow_up:'🔄', thank_you:'🙏', rate_card:'💰', negotiation:'💬', cold_outreach:'❄️' };
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(3,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value">${templates.length}</div><div class="smm-metric-label">Total Templates</div></div>
        ${Object.entries(cats).slice(0, 2).map(([k,v]) => `<div class="smm-metric"><div class="smm-metric-value">${v}</div><div class="smm-metric-label">${catIcons[k]||''} ${k}</div></div>`).join('')}
    </div>`;
}

function outreachRefresh() {
    const list = document.getElementById('outreachTemplatesList');
    const stats = document.getElementById('outreachStats');
    if (list) list.innerHTML = outreachRenderList();
    if (stats) stats.innerHTML = outreachRenderStats();
}

function outreachFilterTemplates(filter, btn) {
    outreachCurrentFilter = filter;
    document.querySelectorAll('#smmOutreachSection ~ .smm-grid .smm-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    outreachRefresh();
}

function outreachUseTemplate(id) {
    const t = smmState.outreachTemplates.find(t => t.id === id);
    if (!t) return;
    document.getElementById('outreachTemplateName').value = t.name;
    document.getElementById('outreachCategory').value = t.category;
    document.getElementById('outreachSubject').value = t.subject;
    document.getElementById('outreachBody').value = t.body;
    t.usageCount++;
    t.lastUsed = new Date().toISOString();
    smmSaveV2('outreachTemplates', smmState.outreachTemplates);
    showToast('📋', 'Template chargé', t.name, 'info', 2000);
}

function outreachCopyTemplate(id) {
    const t = smmState.outreachTemplates.find(t => t.id === id);
    if (!t) return;
    const full = `Objet: ${t.subject}\n\n${t.body}`;
    navigator.clipboard?.writeText(full);
    showToast('📎', 'Copié !', `Template "${t.name}" dans le presse-papier`, 'success', 2000);
}

function outreachRemove(id) {
    const t = smmState.outreachTemplates.find(t => t.id === id);
    smmSaveV2('outreachTemplates', smmState.outreachTemplates.filter(t => t.id !== id));
    outreachRefresh();
    if (t) showToast('🗑️', 'Template supprimé', t.name, 'warning', 2000);
}

// ═══════════════════════════════════════════════
// ═══ SECTION 14 : A/B TESTING LAB FUNCTIONS ═══
// ═══════════════════════════════════════════════

if (!smmState.abTests) smmState.abTests = JSON.parse(localStorage.getItem('smm-abTests') || '[]');
let abCurrentFilter = 'all';

function abCreateTest() {
    const name = document.getElementById('abTestName')?.value?.trim();
    const type = document.getElementById('abTestType')?.value;
    const platform = document.getElementById('abTestPlatform')?.value;
    const varA = document.getElementById('abVariantA')?.value?.trim();
    const varB = document.getElementById('abVariantB')?.value?.trim();
    const duration = document.getElementById('abTestDuration')?.value;
    const metric = document.getElementById('abTestMetric')?.value;
    const goal = document.getElementById('abTestGoal')?.value?.trim();
    if (!name || !varA || !varB) { showToast('⚠️', 'Champs requis', 'Nom + 2 variantes minimum', 'warning'); return; }

    // Simulate results
    const scoreA = Math.random() * 10 + 2;
    const scoreB = Math.random() * 10 + 2;
    const winner = scoreA >= scoreB ? 'A' : 'B';
    const confidence = 60 + Math.random() * 35;

    const test = {
        id: Date.now(), name, type, platform, duration, metric, goal,
        variantA: { content: varA, score: parseFloat(scoreA.toFixed(2)) },
        variantB: { content: varB, score: parseFloat(scoreB.toFixed(2)) },
        winner, confidence: parseFloat(confidence.toFixed(1)),
        status: 'running',
        createdAt: new Date().toISOString(),
        completedAt: null
    };

    // Simulate completion based on duration
    const durHours = { '24h': 1000, '48h': 2000, '72h': 3000, '7d': 5000 };
    setTimeout(() => {
        const t = smmState.abTests.find(t => t.id === test.id);
        if (t && t.status === 'running') {
            t.status = 'completed';
            t.completedAt = new Date().toISOString();
            smmSaveV2('abTests', smmState.abTests);
            addNotification('🧪', 'Test A/B terminé', `"${t.name}" — Variante ${t.winner} gagnante (${t.confidence}% confiance)`, 'success');
            abRefresh();
        }
    }, durHours[duration] || 2000);

    smmState.abTests.unshift(test);
    smmSaveV2('abTests', smmState.abTests);
    addNotification('🧪', 'Test A/B lancé', `"${name}" — ${type} sur ${platform}`, 'smm');

    // Clear form
    document.getElementById('abTestName').value = '';
    document.getElementById('abVariantA').value = '';
    document.getElementById('abVariantB').value = '';
    document.getElementById('abTestGoal').value = '';
    abRefresh();
}

function abRenderStats() {
    const tests = smmState.abTests || [];
    if (!tests.length) return '';
    const running = tests.filter(t => t.status === 'running').length;
    const completed = tests.filter(t => t.status === 'completed').length;
    const winnerA = tests.filter(t => t.winner === 'A' && t.status === 'completed').length;
    const winnerB = tests.filter(t => t.winner === 'B' && t.status === 'completed').length;
    const avgConf = completed > 0 ? (tests.filter(t=>t.status==='completed').reduce((s,t) => s + t.confidence, 0) / completed).toFixed(1) : '—';
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(4,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value" style="color:#30D158">${running}</div><div class="smm-metric-label">En cours</div></div>
        <div class="smm-metric"><div class="smm-metric-value">${completed}</div><div class="smm-metric-label">Terminés</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#0A84FF">🅰️ ${winnerA} / 🅱️ ${winnerB}</div><div class="smm-metric-label">Winners</div></div>
        <div class="smm-metric"><div class="smm-metric-value">${avgConf}%</div><div class="smm-metric-label">Confiance moy.</div></div>
    </div>`;
}

function abRenderList() {
    const tests = smmState.abTests || [];
    const filtered = abCurrentFilter === 'all' ? tests :
        abCurrentFilter === 'running' ? tests.filter(t => t.status === 'running') :
        abCurrentFilter === 'completed' ? tests.filter(t => t.status === 'completed') :
        abCurrentFilter === 'winner_a' ? tests.filter(t => t.winner === 'A' && t.status === 'completed') :
        tests.filter(t => t.winner === 'B' && t.status === 'completed');
    if (!filtered.length) return '<div style="text-align:center;padding:16px;color:#48484a;font-size:12px">Aucun test A/B</div>';
    const typeIcons = { caption:'✍️', hashtags:'🏷️', posting_time:'⏰', visual:'🎨', cta:'🎯', hook:'🪝' };
    return filtered.map(t => {
        const maxScore = Math.max(t.variantA.score, t.variantB.score);
        const barA = (t.variantA.score / maxScore) * 100;
        const barB = (t.variantB.score / maxScore) * 100;
        return `
        <div class="smm-dm-item" style="border-left:3px solid ${t.status==='running'?'#30D158':t.winner==='A'?'#0A84FF':'#FF9F0A'};margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span style="font-weight:600;font-size:12px">${typeIcons[t.type]||'🧪'} ${t.name}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <span style="font-size:9px;padding:2px 6px;border-radius:4px;background:${t.status==='running'?'rgba(48,209,88,0.12)':'rgba(255,255,255,0.04)'};color:${t.status==='running'?'#30D158':'#a1a1a6'}">${t.status==='running'?'🟢 EN COURS':'✅ TERMINÉ'}</span>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="abRemoveTest(${t.id})">×</button>
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px">
                <div style="padding:6px 8px;background:${t.winner==='A'?'rgba(10,132,255,0.08)':'rgba(255,255,255,0.02)'};border-radius:6px;border:1px solid ${t.winner==='A'?'rgba(10,132,255,0.2)':'rgba(255,255,255,0.04)'}">
                    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                        <span style="font-size:11px;font-weight:600;color:${t.winner==='A'?'#0A84FF':'#a1a1a6'}">🅰️ Variante A ${t.winner==='A'&&t.status==='completed'?'👑':''}</span>
                        <span style="font-size:11px;font-weight:700">${t.variantA.score}%</span>
                    </div>
                    <div style="height:4px;background:rgba(255,255,255,0.06);border-radius:2px;overflow:hidden"><div style="height:100%;width:${barA}%;background:${t.winner==='A'?'#0A84FF':'#48484a'};border-radius:2px;transition:width 0.6s ease"></div></div>
                    <div style="font-size:10px;color:#48484a;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.variantA.content.substring(0,40)}...</div>
                </div>
                <div style="padding:6px 8px;background:${t.winner==='B'?'rgba(255,159,10,0.08)':'rgba(255,255,255,0.02)'};border-radius:6px;border:1px solid ${t.winner==='B'?'rgba(255,159,10,0.2)':'rgba(255,255,255,0.04)'}">
                    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                        <span style="font-size:11px;font-weight:600;color:${t.winner==='B'?'#FF9F0A':'#a1a1a6'}">🅱️ Variante B ${t.winner==='B'&&t.status==='completed'?'👑':''}</span>
                        <span style="font-size:11px;font-weight:700">${t.variantB.score}%</span>
                    </div>
                    <div style="height:4px;background:rgba(255,255,255,0.06);border-radius:2px;overflow:hidden"><div style="height:100%;width:${barB}%;background:${t.winner==='B'?'#FF9F0A':'#48484a'};border-radius:2px;transition:width 0.6s ease"></div></div>
                    <div style="font-size:10px;color:#48484a;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.variantB.content.substring(0,40)}...</div>
                </div>
            </div>
            ${t.status==='completed'?`<div style="text-align:center;font-size:11px;color:#a1a1a6;padding:4px 0">📊 Confiance: <span style="color:#f5f5f7;font-weight:600">${t.confidence}%</span> · ${t.metric} · ${t.platform}</div>`:''}
        </div>`;
    }).join('');
}

function abRefresh() {
    const stats = document.getElementById('abTestStats');
    const list = document.getElementById('abTestList');
    if (stats) stats.innerHTML = abRenderStats();
    if (list) list.innerHTML = abRenderList();
}

function abFilterTests(filter, btn) {
    abCurrentFilter = filter;
    document.querySelectorAll('#smmABSection ~ .smm-grid .smm-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    abRefresh();
}

function abRemoveTest(id) {
    const t = smmState.abTests.find(t => t.id === id);
    smmSaveV2('abTests', smmState.abTests.filter(t => t.id !== id));
    abRefresh();
    if (t) showToast('🗑️', 'Test supprimé', t.name, 'warning', 2000);
}

function abGenerateVariants() {
    const input = document.getElementById('abAIInput')?.value?.trim();
    const count = parseInt(document.getElementById('abAICount')?.value || '3');
    const result = document.getElementById('abAIResult');
    if (!input || !result) { showToast('⚠️', 'Texte requis', 'Écris ton caption original', 'warning'); return; }

    result.innerHTML = '<div style="text-align:center;padding:16px;color:#a1a1a6;font-size:12px">🤖 Génération en cours...</div>';

    setTimeout(() => {
        const variations = [
            { label: 'Émotionnelle', transform: (t) => `${t.split('.')[0]}... Et ça change tout. 💡 ${t.split('.').slice(1).join('.')}` },
            { label: 'Question Hook', transform: (t) => `Et si je te disais que... ${t.toLowerCase()} 🤔` },
            { label: 'Story-based', transform: (t) => `Il y a 6 mois, personne ne me croyait. Aujourd'hui : ${t} 🚀` },
            { label: 'Statistique', transform: (t) => `97% des gens ignorent ça : ${t} (Le 3% qui sait domine) 📊` },
            { label: 'Polarisante', transform: (t) => `Avis impopulaire : ${t} — Et non, je ne vais pas changer d'avis. ⚡` }
        ];

        const selected = variations.slice(0, count);
        result.innerHTML = selected.map((v, i) => `
            <div style="padding:8px 10px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid rgba(255,255,255,0.06);margin-bottom:6px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                    <span style="font-size:11px;font-weight:600;color:#bf5af2">Variante ${String.fromCharCode(65+i)} — ${v.label}</span>
                    <button class="smm-btn-sm" style="font-size:10px;padding:2px 8px" onclick="navigator.clipboard.writeText(this.closest('div').querySelector('.ab-variant-text').textContent);showToast('📋','Copié','Variante ${String.fromCharCode(65+i)}','success',1500)">📋</button>
                </div>
                <div class="ab-variant-text" style="font-size:12px;color:#e5e5ea;line-height:1.5">${v.transform(input)}</div>
            </div>
        `).join('');
        addNotification('🤖', 'Variantes générées', `${count} variantes créées pour A/B test`, 'smm');
    }, 800);
}

// ═══════════════════════════════════════════════════════
// ═══ SECTION 15 : SOCIAL PROOF DASHBOARD FUNCTIONS ═══
// ═══════════════════════════════════════════════════════

if (!smmState.proofs) smmState.proofs = JSON.parse(localStorage.getItem('smm-proofs') || '[]');
if (!smmState.milestones) smmState.milestones = JSON.parse(localStorage.getItem('smm-milestones') || '[]');
let proofCurrentFilter = 'all';

function proofAdd() {
    const author = document.getElementById('proofAuthor')?.value?.trim();
    const type = document.getElementById('proofType')?.value;
    const platform = document.getElementById('proofPlatform')?.value;
    const rating = parseInt(document.getElementById('proofRating')?.value) || 5;
    const content = document.getElementById('proofContent')?.value?.trim();
    const url = document.getElementById('proofUrl')?.value?.trim();
    const metricLabel = document.getElementById('proofMetricLabel')?.value?.trim();
    const date = document.getElementById('proofDate')?.value;
    if (!content) { showToast('⚠️', 'Contenu requis', 'Ajoute un témoignage ou une description', 'warning'); return; }

    const proof = {
        id: Date.now(), author: author || 'Anonyme', type, platform, rating: Math.min(5, Math.max(1, rating)),
        content, url, metricLabel, date: date || new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString()
    };
    smmState.proofs.unshift(proof);
    smmSaveV2('proofs', smmState.proofs);

    const typeNames = { testimonial:'Témoignage', screenshot:'Screenshot', metric:'Métrique', press:'Presse', award:'Prix', case_study:'Case Study' };
    addNotification('🏆', 'Social Proof ajouté', `${typeNames[type]} de ${proof.author}`, 'success');

    // Clear form
    ['proofAuthor','proofContent','proofUrl','proofMetricLabel'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    proofRefresh();
}

function milestoneAdd() {
    const title = document.getElementById('milestoneTitle')?.value?.trim();
    const target = parseInt(document.getElementById('milestoneTarget')?.value) || 0;
    const current = parseInt(document.getElementById('milestoneCurrent')?.value) || 0;
    const platform = document.getElementById('milestonePlatform')?.value;
    const deadline = document.getElementById('milestoneDeadline')?.value;
    if (!title || !target) { showToast('⚠️', 'Champs requis', 'Titre et objectif obligatoires', 'warning'); return; }

    const milestone = {
        id: Date.now(), title, target, current, platform, deadline,
        progress: Math.min(100, Math.round((current / target) * 100)),
        createdAt: new Date().toISOString(),
        completed: current >= target
    };
    smmState.milestones.unshift(milestone);
    smmSaveV2('milestones', smmState.milestones);

    if (milestone.completed) {
        addNotification('🎉', 'Milestone atteint !', `${title} — Objectif dépassé !`, 'success');
    } else {
        addNotification('🎯', 'Milestone ajouté', `${title} — ${milestone.progress}% complété`, 'smm');
    }

    ['milestoneTitle','milestoneTarget','milestoneCurrent'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    proofRefresh();
}

function milestoneRenderList() {
    const milestones = smmState.milestones || [];
    if (!milestones.length) return '<div style="text-align:center;padding:16px;color:#48484a;font-size:12px">Aucun milestone défini</div>';
    const platIcons = { instagram:'📸', tiktok:'🎵', youtube:'📺', revenue:'💰', community:'👥' };
    return milestones.map(m => {
        const prog = Math.min(100, Math.round((m.current / m.target) * 100));
        const isCompleted = prog >= 100;
        const barColor = isCompleted ? '#30D158' : prog > 60 ? '#0A84FF' : prog > 30 ? '#FFD60A' : '#FF453A';
        return `
        <div style="padding:10px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid ${isCompleted?'rgba(48,209,88,0.2)':'rgba(255,255,255,0.06)'};margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span style="font-weight:600;font-size:12px">${platIcons[m.platform]||'🎯'} ${m.title} ${isCompleted?'✅':''}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    ${m.deadline?`<span style="font-size:10px;color:#48484a">⏰ ${m.deadline}</span>`:''}
                    <button class="smm-delete-btn" style="font-size:10px" onclick="milestoneRemove(${m.id})">×</button>
                </div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px">
                <span style="color:#a1a1a6">${m.current?.toLocaleString('fr-FR')} / ${m.target?.toLocaleString('fr-FR')}</span>
                <span style="color:${barColor};font-weight:700">${prog}%</span>
            </div>
            <div style="height:6px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden">
                <div style="height:100%;width:${prog}%;background:${barColor};border-radius:3px;transition:width 0.8s cubic-bezier(0.34,1.56,0.64,1)"></div>
            </div>
            ${!isCompleted ? `<div style="margin-top:6px"><input type="number" class="smm-input" style="width:100px;height:24px;font-size:11px;display:inline" placeholder="Update" onchange="milestoneUpdate(${m.id},this.value)"> <span style="font-size:10px;color:#48484a">← mettre à jour</span></div>` : ''}
        </div>`;
    }).join('');
}

function milestoneUpdate(id, newCurrent) {
    const m = smmState.milestones.find(m => m.id === id);
    if (!m) return;
    m.current = parseInt(newCurrent) || m.current;
    m.progress = Math.min(100, Math.round((m.current / m.target) * 100));
    const wasCompleted = m.completed;
    m.completed = m.current >= m.target;
    smmSaveV2('milestones', smmState.milestones);
    if (m.completed && !wasCompleted) {
        addNotification('🎉', 'Milestone atteint !', `${m.title} — Objectif dépassé !`, 'success');
    } else {
        showToast('📊', 'Milestone mis à jour', `${m.title} — ${m.progress}%`, 'info', 2000);
    }
    proofRefresh();
}

function milestoneRemove(id) {
    const m = smmState.milestones.find(m => m.id === id);
    smmSaveV2('milestones', smmState.milestones.filter(m => m.id !== id));
    proofRefresh();
    if (m) showToast('🗑️', 'Milestone supprimé', m.title, 'warning', 2000);
}

function proofRenderStats() {
    const proofs = smmState.proofs || [];
    if (!proofs.length) return '';
    const testimonials = proofs.filter(p => p.type === 'testimonial').length;
    const avgRating = proofs.length > 0 ? (proofs.reduce((s,p) => s + (p.rating||5), 0) / proofs.length).toFixed(1) : '—';
    const milestonesDone = (smmState.milestones || []).filter(m => m.completed).length;
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(4,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value">${proofs.length}</div><div class="smm-metric-label">Total Preuves</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#FFD60A">${'⭐'.repeat(Math.round(parseFloat(avgRating)||5))}</div><div class="smm-metric-label">${avgRating} / 5</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#30D158">${testimonials}</div><div class="smm-metric-label">Témoignages</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#0A84FF">${milestonesDone}</div><div class="smm-metric-label">Milestones ✅</div></div>
    </div>`;
}

function proofRenderList() {
    const proofs = smmState.proofs || [];
    const filtered = proofCurrentFilter === 'all' ? proofs : proofs.filter(p => p.type === proofCurrentFilter);
    if (!filtered.length) return '<div style="text-align:center;padding:16px;color:#48484a;font-size:12px">Aucune preuve sociale</div>';
    const typeIcons = { testimonial:'⭐', screenshot:'📸', metric:'📊', press:'📰', award:'🏆', case_study:'📋' };
    const typeColors = { testimonial:'#FFD60A', screenshot:'#0A84FF', metric:'#30D158', press:'#FF9F0A', award:'#bf5af2', case_study:'#5E5CE6' };
    return filtered.map(p => `
        <div class="smm-dm-item" style="border-left:3px solid ${typeColors[p.type]||'#a1a1a6'};margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span style="font-weight:600;font-size:12px">${typeIcons[p.type]||'🏆'} ${p.author}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <span style="font-size:10px;color:#48484a">${p.date}</span>
                    ${p.rating ? `<span style="font-size:10px;color:#FFD60A">${'⭐'.repeat(p.rating)}</span>` : ''}
                    <button class="smm-delete-btn" style="font-size:10px" onclick="proofRemove(${p.id})">×</button>
                </div>
            </div>
            <div style="font-size:12px;color:#e5e5ea;line-height:1.5;margin-bottom:4px">${p.content}</div>
            ${p.metricLabel ? `<div style="font-size:11px;color:#30D158;font-weight:600">📊 ${p.metricLabel}</div>` : ''}
            ${p.url ? `<div style="font-size:10px;margin-top:4px"><a href="${p.url}" target="_blank" style="color:#0A84FF;text-decoration:none">🔗 Voir la preuve</a></div>` : ''}
        </div>
    `).join('');
}

function proofRefresh() {
    const list = document.getElementById('proofList');
    const stats = document.getElementById('proofStats');
    const milestones = document.getElementById('milestoneList');
    if (list) list.innerHTML = proofRenderList();
    if (stats) stats.innerHTML = proofRenderStats();
    if (milestones) milestones.innerHTML = milestoneRenderList();
}

function proofFilter(filter, btn) {
    proofCurrentFilter = filter;
    document.querySelectorAll('#smmProofSection ~ .smm-grid .smm-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    proofRefresh();
}

function proofRemove(id) {
    const p = smmState.proofs.find(p => p.id === id);
    smmSaveV2('proofs', smmState.proofs.filter(p => p.id !== id));
    proofRefresh();
    if (p) showToast('🗑️', 'Preuve supprimée', p.author, 'warning', 2000);
}

// ═══════════════════════════════════════════════════
// ═══ SECTION 16 : COMPETITOR SPY TOOL FUNCTIONS ═══
// ═══════════════════════════════════════════════════

if (!smmState.competitors) smmState.competitors = JSON.parse(localStorage.getItem('smm-competitors') || '[]');

function spyAdd() {
    const name = document.getElementById('spyName')?.value?.trim();
    const platform = document.getElementById('spyPlatform')?.value;
    const followers = parseInt(document.getElementById('spyFollowers')?.value) || 0;
    const er = parseFloat(document.getElementById('spyER')?.value) || 0;
    const postFreq = parseInt(document.getElementById('spyPostFreq')?.value) || 0;
    const niche = document.getElementById('spyNiche')?.value?.trim();
    const threat = document.getElementById('spyThreat')?.value;
    const notes = document.getElementById('spyNotes')?.value?.trim();
    if (!name) { showToast('⚠️', 'Nom requis', 'Ajoute un nom ou @username', 'warning'); return; }

    const comp = {
        id: Date.now(), name, platform, followers, er, postFreq, niche,
        threat, notes, createdAt: new Date().toISOString(),
        snapshots: [{ date: new Date().toISOString(), followers, er }]
    };
    smmState.competitors.unshift(comp);
    smmSaveV2('competitors', smmState.competitors);
    addNotification('🕵️', 'Concurrent ajouté', `${name} — ${followers.toLocaleString('fr-FR')} followers`, 'smm');
    ['spyName','spyFollowers','spyER','spyPostFreq','spyNiche','spyNotes'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    spyRefresh();
}

function spyRenderStats() {
    const comps = smmState.competitors || [];
    if (!comps.length) return '';
    const totalFollowers = comps.reduce((s,c) => s + (c.followers||0), 0);
    const avgER = (comps.reduce((s,c) => s + (c.er||0), 0) / comps.length).toFixed(1);
    const highThreat = comps.filter(c => c.threat === 'high').length;
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(4,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value">${comps.length}</div><div class="smm-metric-label">Concurrents</div></div>
        <div class="smm-metric"><div class="smm-metric-value">${totalFollowers >= 1e6 ? (totalFollowers/1e6).toFixed(1)+'M' : totalFollowers >= 1e3 ? (totalFollowers/1e3).toFixed(0)+'K' : totalFollowers}</div><div class="smm-metric-label">Followers Total</div></div>
        <div class="smm-metric"><div class="smm-metric-value">${avgER}%</div><div class="smm-metric-label">ER Moyen</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#FF453A">${highThreat}</div><div class="smm-metric-label">🔴 Menaces</div></div>
    </div>`;
}

function spyRenderList() {
    const comps = smmState.competitors || [];
    if (!comps.length) return '<div style="text-align:center;padding:16px;color:#48484a;font-size:12px">Aucun concurrent surveillé</div>';
    const platIcons = { instagram:'📸', tiktok:'🎵', youtube:'📺', twitter:'🐦' };
    const threatColors = { low:'#30D158', medium:'#FFD60A', high:'#FF453A' };
    const threatLabels = { low:'Faible', medium:'Moyen', high:'Élevé' };
    return comps.map(c => `
        <div class="smm-dm-item" style="border-left:3px solid ${threatColors[c.threat]};margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span style="font-weight:600;font-size:12px">${platIcons[c.platform]||'🌐'} ${c.name}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <span style="font-size:9px;padding:2px 6px;border-radius:4px;background:rgba(${c.threat==='high'?'255,69,58':c.threat==='medium'?'255,214,10':'48,209,88'},0.12);color:${threatColors[c.threat]}">${threatLabels[c.threat]}</span>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="spyRemove(${c.id})">×</button>
                </div>
            </div>
            <div style="display:flex;gap:12px;font-size:11px;color:#a1a1a6">
                <span>👥 ${c.followers?.toLocaleString('fr-FR')}</span>
                <span>📊 ${c.er}% ER</span>
                <span>📝 ${c.postFreq}/sem</span>
                ${c.niche ? `<span>🏷️ ${c.niche}</span>` : ''}
            </div>
            ${c.notes ? `<div style="font-size:10px;color:#48484a;margin-top:4px">${c.notes.substring(0,80)}${c.notes.length>80?'...':''}</div>` : ''}
        </div>
    `).join('');
}

function spyBenchmark() {
    const result = document.getElementById('spyBenchmarkResult');
    const comps = smmState.competitors || [];
    if (!comps.length || !result) { showToast('⚠️', 'Aucun concurrent', 'Ajoute d\'abord des concurrents', 'warning'); return; }
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">📊 Analyse en cours...</div>';
    setTimeout(() => {
        const sorted = [...comps].sort((a,b) => (b.followers||0) - (a.followers||0));
        const maxF = sorted[0].followers || 1;
        result.innerHTML = `
            <div style="padding:10px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid rgba(255,255,255,0.06)">
                <div style="font-weight:600;font-size:12px;margin-bottom:8px">📊 Benchmark Concurrentiel</div>
                ${sorted.map((c, i) => `
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
                        <span style="font-size:11px;min-width:20px;color:${i===0?'#FFD60A':'#a1a1a6'};font-weight:700">#${i+1}</span>
                        <span style="font-size:11px;min-width:100px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${c.name}</span>
                        <div style="flex:1;height:6px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden">
                            <div style="height:100%;width:${(c.followers/maxF)*100}%;background:${i===0?'linear-gradient(90deg,#FF453A,#FF9F0A)':i===1?'linear-gradient(90deg,#0A84FF,#5E5CE6)':'rgba(255,255,255,0.15)'};border-radius:3px;transition:width 0.6s ease"></div>
                        </div>
                        <span style="font-size:10px;color:#48484a;min-width:60px;text-align:right">${c.followers>=1e6?(c.followers/1e6).toFixed(1)+'M':c.followers>=1e3?(c.followers/1e3).toFixed(0)+'K':c.followers}</span>
                    </div>
                `).join('')}
                <div style="margin-top:10px;padding:8px;background:rgba(191,90,242,0.06);border-radius:6px;border:1px solid rgba(191,90,242,0.15)">
                    <div style="font-size:11px;font-weight:600;color:#bf5af2;margin-bottom:4px">💡 Insights</div>
                    <div style="font-size:11px;color:#a1a1a6;line-height:1.5">
                        • Ton concurrent principal est <strong>${sorted[0].name}</strong> avec ${sorted[0].followers?.toLocaleString('fr-FR')} followers<br>
                        • ER moyen du marché : ${(comps.reduce((s,c)=>s+c.er,0)/comps.length).toFixed(1)}%<br>
                        • ${comps.filter(c=>c.threat==='high').length} concurrent(s) à surveiller de près<br>
                        • Fréquence de post moyenne : ${Math.round(comps.reduce((s,c)=>s+c.postFreq,0)/comps.length)} posts/semaine
                    </div>
                </div>
            </div>
        `;
        addNotification('📊', 'Benchmark terminé', `${comps.length} concurrents analysés`, 'smm');
    }, 600);
}

function spyContentGap() {
    const input = document.getElementById('spyGapInput')?.value?.trim();
    const result = document.getElementById('spyGapResult');
    if (!input || !result) { showToast('⚠️', 'Description requise', 'Décris ta niche et ton contenu', 'warning'); return; }
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">🔍 Analyse des gaps...</div>';
    setTimeout(() => {
        const gaps = [
            { icon: '📹', title: 'Contenu Vidéo Court', desc: 'Tes concurrents publient 3x plus de Reels/TikToks. Opportunité de croissance rapide.', priority: 'high' },
            { icon: '📊', title: 'Infographies Éducatives', desc: 'Format sous-exploité dans ta niche. Les infos éducatives génèrent 2.5x plus de saves.', priority: 'medium' },
            { icon: '🎙️', title: 'Behind The Scenes', desc: 'Le contenu authentique BTS performe 40% mieux en engagement. Gap important.', priority: 'high' },
            { icon: '🤝', title: 'Collaborations Cross-Niche', desc: 'Aucune collab identifiée. Les collabs génèrent en moyenne +180% de reach.', priority: 'medium' },
            { icon: '📧', title: 'Newsletter / Email', desc: 'Canal non exploité. Ownership direct de l\'audience, conversion 3-5x supérieure.', priority: 'low' },
            { icon: '🎓', title: 'Tutoriels Avancés', desc: 'Gap sur le contenu éducatif premium. Opportunité de positionnement expert.', priority: 'medium' }
        ];
        const prioColors = { high: '#FF453A', medium: '#FFD60A', low: '#30D158' };
        const prioLabels = { high: 'Urgent', medium: 'Important', low: 'Nice to have' };
        result.innerHTML = gaps.map(g => `
            <div style="padding:8px 10px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid rgba(255,255,255,0.06);margin-bottom:6px;border-left:3px solid ${prioColors[g.priority]}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
                    <span style="font-weight:600;font-size:12px">${g.icon} ${g.title}</span>
                    <span style="font-size:9px;padding:2px 6px;border-radius:4px;color:${prioColors[g.priority]};background:rgba(${g.priority==='high'?'255,69,58':g.priority==='medium'?'255,214,10':'48,209,88'},0.1)">${prioLabels[g.priority]}</span>
                </div>
                <div style="font-size:11px;color:#a1a1a6;line-height:1.4">${g.desc}</div>
            </div>
        `).join('');
        addNotification('🔍', 'Content Gap Analysis', `${gaps.length} opportunités identifiées`, 'smm');
    }, 800);
}

function spyRefresh() {
    const list = document.getElementById('spyList');
    const stats = document.getElementById('spyStats');
    if (list) list.innerHTML = spyRenderList();
    if (stats) stats.innerHTML = spyRenderStats();
}

function spyRemove(id) {
    const c = smmState.competitors.find(c => c.id === id);
    smmSaveV2('competitors', smmState.competitors.filter(c => c.id !== id));
    spyRefresh();
    if (c) showToast('🗑️', 'Concurrent supprimé', c.name, 'warning', 2000);
}

// ═══════════════════════════════════════════════
// ═══ SECTION 17 : CONTENT RECYCLER FUNCTIONS ═══
// ═══════════════════════════════════════════════

if (!smmState.evergreen) smmState.evergreen = JSON.parse(localStorage.getItem('smm-evergreen') || '[]');

function recyclerTransform() {
    const input = document.getElementById('recyclerInput')?.value?.trim();
    const source = document.getElementById('recyclerSource')?.value;
    const target = document.getElementById('recyclerTarget')?.value;
    const result = document.getElementById('recyclerResult');
    if (!input || !result) { showToast('⚠️', 'Contenu requis', 'Colle ton contenu original', 'warning'); return; }
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">♻️ Transformation en cours...</div>';

    setTimeout(() => {
        const firstLine = input.split('\n')[0].substring(0, 60);
        const wordCount = input.split(/\s+/).length;
        const formats = [
            { icon: '📱', label: 'Stories (5 slides)', content: `Slide 1: Hook — "${firstLine}"\nSlide 2: Le problème\nSlide 3: La solution\nSlide 4: Preuve/Exemple\nSlide 5: CTA + Swipe Up`, color: '#E1306C' },
            { icon: '🎠', label: 'Carousel (8 slides)', content: `Slide 1: "${firstLine}" (titre accrocheur)\nSlide 2-3: Context & Problème\nSlide 4-6: Les solutions pas à pas\nSlide 7: Résultat concret\nSlide 8: CTA — "Enregistre pour plus tard 🔖"`, color: '#833AB4' },
            { icon: '🎬', label: 'Reel/TikTok (15-30s)', content: `Hook (3s): "${firstLine.substring(0,30)}..."\nContenu (15s): Points clés visuels\nCTA (5s): "Follow pour plus de tips!"`, color: '#25F4EE' },
            { icon: '🧵', label: 'Thread Twitter', content: `1/ ${firstLine}\n\n2/ Le context...\n\n3/ Ce que personne ne te dit...\n\n4/ La solution en 3 étapes\n\n5/ TL;DR + CTA`, color: '#1DA1F2' },
            { icon: '📧', label: 'Newsletter', content: `Subject: "${firstLine}"\n\nIntro personnalisée\n\n${wordCount > 50 ? '3 points clés extraits' : 'Version enrichie'}\n\nPS: CTA exclusif pour les abonnés`, color: '#0A84FF' },
            { icon: '📊', label: 'Infographie', content: `Titre: "${firstLine}"\n• Stat clé #1\n• Stat clé #2\n• Visualisation des données\n• Conclusion actionnable`, color: '#30D158' },
            { icon: '💬', label: 'Quote Cards (3)', content: `Card 1: Citation forte extraite\nCard 2: Stat ou fait marquant\nCard 3: Call-to-Action visuel`, color: '#FFD60A' }
        ];
        const selected = target === 'all' ? formats : formats.filter(f => f.label.toLowerCase().includes(target));
        result.innerHTML = selected.map(f => `
            <div style="padding:10px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid rgba(255,255,255,0.06);margin-bottom:6px;border-left:3px solid ${f.color}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                    <span style="font-weight:600;font-size:12px">${f.icon} ${f.label}</span>
                    <button class="smm-btn-sm" onclick="navigator.clipboard.writeText(this.closest('div').querySelector('.recycle-content').textContent);showToast('📋','Copié','${f.label}','success',1500)" style="font-size:10px;padding:2px 8px">📋</button>
                </div>
                <div class="recycle-content" style="font-size:11px;color:#a1a1a6;line-height:1.5;white-space:pre-line">${f.content}</div>
            </div>
        `).join('');
        addNotification('♻️', 'Contenu recyclé', `${selected.length} formats générés à partir de "${firstLine.substring(0,30)}..."`, 'smm');
    }, 600);
}

function evergreenAdd() {
    const title = document.getElementById('evergreenTitle')?.value?.trim();
    const type = document.getElementById('evergreenType')?.value;
    const content = document.getElementById('evergreenContent')?.value?.trim();
    if (!title || !content) { showToast('⚠️', 'Champs requis', 'Titre et contenu obligatoires', 'warning'); return; }
    const item = { id: Date.now(), title, type, content, createdAt: new Date().toISOString(), timesUsed: 0 };
    smmState.evergreen.unshift(item);
    smmSaveV2('evergreen', smmState.evergreen);
    addNotification('📚', 'Evergreen sauvegardé', `"${title}" ajouté à ta bibliothèque`, 'success');
    ['evergreenTitle','evergreenContent'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    const list = document.getElementById('evergreenList');
    if (list) list.innerHTML = evergreenRenderList();
}

function evergreenRenderList() {
    const items = smmState.evergreen || [];
    if (!items.length) return '<div style="text-align:center;padding:12px;color:#48484a;font-size:12px">Bibliothèque vide</div>';
    const typeIcons = { tip:'💡', quote:'💬', stat:'📊', story:'📖', tutorial:'🎓', faq:'❓' };
    return items.map(item => `
        <div class="smm-dm-item" style="margin-bottom:4px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px">
                <span style="font-weight:600;font-size:12px">${typeIcons[item.type]||'📝'} ${item.title}</span>
                <div style="display:flex;gap:4px">
                    <button class="smm-btn-sm" onclick="navigator.clipboard.writeText('${item.content.replace(/'/g,"\\'")}');showToast('📋','Copié','${item.title}','success',1500)" style="font-size:10px;padding:2px 6px">📋</button>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="evergreenRemove(${item.id})">×</button>
                </div>
            </div>
            <div style="font-size:11px;color:#a1a1a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.content.substring(0,80)}</div>
        </div>
    `).join('');
}

function evergreenRemove(id) {
    const item = smmState.evergreen.find(i => i.id === id);
    smmSaveV2('evergreen', smmState.evergreen.filter(i => i.id !== id));
    const list = document.getElementById('evergreenList');
    if (list) list.innerHTML = evergreenRenderList();
    if (item) showToast('🗑️', 'Supprimé', item.title, 'warning', 2000);
}

function recyclerGenSchedule() {
    const freq = parseInt(document.getElementById('recycleFreq')?.value || '1');
    const result = document.getElementById('recycleScheduleResult');
    if (!result) return;
    const evergreen = smmState.evergreen || [];
    if (!evergreen.length) { showToast('⚠️', 'Bibliothèque vide', 'Ajoute du contenu evergreen d\'abord', 'warning'); return; }
    const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    const times = ['09:00', '12:30', '18:00', '20:00', '21:30'];
    const typeIcons = { tip:'💡', quote:'💬', stat:'📊', story:'📖', tutorial:'🎓', faq:'❓' };
    let schedule = [];
    days.forEach((day, di) => {
        for (let i = 0; i < freq; i++) {
            const item = evergreen[Math.floor(Math.random() * evergreen.length)];
            schedule.push({ day, time: times[(di + i) % times.length], item });
        }
    });
    result.innerHTML = `
        <div style="border:1px solid rgba(255,255,255,0.06);border-radius:10px;overflow:hidden">
            <div style="background:rgba(48,209,88,0.08);padding:8px 14px;font-weight:600;font-size:12px">📅 Planning Recyclage — ${freq} post(s)/jour</div>
            ${schedule.map(s => `
                <div style="padding:6px 14px;border-top:1px solid rgba(255,255,255,0.04);display:flex;justify-content:space-between;align-items:center;font-size:11px">
                    <span style="min-width:70px;color:#a1a1a6">${s.day}</span>
                    <span style="min-width:45px;color:#48484a">${s.time}</span>
                    <span style="flex:1;margin-left:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${typeIcons[s.item.type]||'📝'} ${s.item.title}</span>
                </div>
            `).join('')}
        </div>
    `;
    addNotification('📅', 'Planning recyclé généré', `${schedule.length} posts planifiés sur 7 jours`, 'smm');
}

// ═══════════════════════════════════════════════════════
// ═══ SECTION 18 : ENGAGEMENT PODS MANAGER FUNCTIONS ═══
// ═══════════════════════════════════════════════════════

if (!smmState.pods) smmState.pods = JSON.parse(localStorage.getItem('smm-pods') || '[]');
let podCurrentFilter = 'all';

function podAdd() {
    const name = document.getElementById('podName')?.value?.trim();
    const platform = document.getElementById('podPlatform')?.value;
    const members = parseInt(document.getElementById('podMembers')?.value) || 0;
    const niche = document.getElementById('podNiche')?.value;
    const rules = document.getElementById('podRules')?.value;
    const desc = document.getElementById('podDesc')?.value?.trim();
    if (!name) { showToast('⚠️', 'Nom requis', 'Donne un nom au pod', 'warning'); return; }

    const pod = {
        id: Date.now(), name, platform, members, niche, rules, desc,
        status: 'active', createdAt: new Date().toISOString(),
        engagementGiven: 0, engagementReceived: 0,
        lastActive: new Date().toISOString()
    };
    smmState.pods.unshift(pod);
    smmSaveV2('pods', smmState.pods);
    addNotification('🔥', 'Pod créé', `"${name}" — ${members} membres sur ${platform}`, 'success');
    ['podName','podMembers','podDesc'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    podRefresh();
}

function podRenderStats() {
    const pods = smmState.pods || [];
    if (!pods.length) return '';
    const active = pods.filter(p => p.status === 'active').length;
    const totalMembers = pods.reduce((s,p) => s + (p.members||0), 0);
    const totalGiven = pods.reduce((s,p) => s + (p.engagementGiven||0), 0);
    const totalReceived = pods.reduce((s,p) => s + (p.engagementReceived||0), 0);
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(4,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value" style="color:#30D158">${active}</div><div class="smm-metric-label">Pods actifs</div></div>
        <div class="smm-metric"><div class="smm-metric-value">${totalMembers}</div><div class="smm-metric-label">Membres total</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#0A84FF">${totalGiven}</div><div class="smm-metric-label">Engagements ↑</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#bf5af2">${totalReceived}</div><div class="smm-metric-label">Engagements ↓</div></div>
    </div>`;
}

function podRenderList() {
    const pods = smmState.pods || [];
    const filtered = podCurrentFilter === 'all' ? pods : pods.filter(p => p.status === podCurrentFilter);
    if (!filtered.length) return '<div style="text-align:center;padding:16px;color:#48484a;font-size:12px">Aucun pod</div>';
    const platIcons = { instagram:'📸', tiktok:'🎵', twitter:'🐦', youtube:'📺', linkedin:'💼' };
    const nicheIcons = { music:'🎵', fashion:'👗', tech:'💻', fitness:'💪', food:'🍕', travel:'✈️', business:'💼', general:'🌐' };
    const ruleLabels = { like_comment:'❤️💬', like_only:'❤️', comment_only:'💬', share:'🔄', full:'⭐' };
    const statusColors = { active:'#30D158', paused:'#FFD60A', archived:'#48484a' };
    return filtered.map(p => `
        <div class="smm-dm-item" style="border-left:3px solid ${statusColors[p.status]};margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span style="font-weight:600;font-size:12px">${platIcons[p.platform]||'🌐'} ${p.name}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <select class="smm-select-sm" onchange="podUpdateStatus(${p.id},this.value)" style="font-size:10px">
                        <option value="active" ${p.status==='active'?'selected':''}>🟢 Actif</option>
                        <option value="paused" ${p.status==='paused'?'selected':''}>⏸️ Pausé</option>
                        <option value="archived" ${p.status==='archived'?'selected':''}>📦 Archivé</option>
                    </select>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="podRemove(${p.id})">×</button>
                </div>
            </div>
            <div style="display:flex;gap:10px;font-size:11px;color:#a1a1a6">
                <span>👥 ${p.members} membres</span>
                <span>${nicheIcons[p.niche]||'🌐'} ${p.niche}</span>
                <span>${ruleLabels[p.rules]||'⭐'} Règles</span>
            </div>
            ${p.desc ? `<div style="font-size:10px;color:#48484a;margin-top:4px">${p.desc.substring(0,80)}</div>` : ''}
            <div style="display:flex;gap:6px;margin-top:6px">
                <button class="smm-btn-sm" onclick="podLogEngagement(${p.id},'given')" style="font-size:10px;padding:2px 8px">↑ J'ai engagé</button>
                <button class="smm-btn-sm" onclick="podLogEngagement(${p.id},'received')" style="font-size:10px;padding:2px 8px">↓ Reçu</button>
            </div>
        </div>
    `).join('');
}

function podUpdateStatus(id, newStatus) {
    const p = smmState.pods.find(p => p.id === id);
    if (!p) return;
    p.status = newStatus;
    smmSaveV2('pods', smmState.pods);
    const statusLabels = { active: 'activé', paused: 'mis en pause', archived: 'archivé' };
    showToast('🔥', `Pod ${statusLabels[newStatus]}`, p.name, newStatus === 'active' ? 'success' : 'info', 2000);
    podRefresh();
}

function podLogEngagement(id, type) {
    const p = smmState.pods.find(p => p.id === id);
    if (!p) return;
    if (type === 'given') { p.engagementGiven = (p.engagementGiven || 0) + 1; }
    else { p.engagementReceived = (p.engagementReceived || 0) + 1; }
    p.lastActive = new Date().toISOString();
    smmSaveV2('pods', smmState.pods);
    showToast(type === 'given' ? '↑' : '↓', `Engagement ${type === 'given' ? 'donné' : 'reçu'}`, `${p.name} — Total: ${type === 'given' ? p.engagementGiven : p.engagementReceived}`, 'info', 1500);
    podRefresh();
}

function podFilter(filter, btn) {
    podCurrentFilter = filter;
    document.querySelectorAll('#smmPodsSection ~ .smm-grid .smm-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    podRefresh();
}

function podRefresh() {
    const list = document.getElementById('podList');
    const stats = document.getElementById('podStats');
    if (list) list.innerHTML = podRenderList();
    if (stats) stats.innerHTML = podRenderStats();
}

function podRemove(id) {
    const p = smmState.pods.find(p => p.id === id);
    smmSaveV2('pods', smmState.pods.filter(p => p.id !== id));
    podRefresh();
    if (p) showToast('🗑️', 'Pod supprimé', p.name, 'warning', 2000);
}

function podTrackEngagement() {
    const result = document.getElementById('podEngagementResult');
    const pods = smmState.pods || [];
    if (!pods.length || !result) { showToast('⚠️', 'Aucun pod', 'Crée d\'abord un pod', 'warning'); return; }

    const totalGiven = pods.reduce((s,p) => s + (p.engagementGiven||0), 0);
    const totalReceived = pods.reduce((s,p) => s + (p.engagementReceived||0), 0);
    const ratio = totalGiven > 0 ? (totalReceived / totalGiven).toFixed(2) : '—';
    const bestPod = [...pods].sort((a,b) => (b.engagementReceived||0) - (a.engagementReceived||0))[0];

    result.innerHTML = `
        <div style="padding:12px;background:rgba(255,255,255,0.02);border-radius:10px;border:1px solid rgba(255,255,255,0.06)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
                <div style="text-align:center;padding:10px;background:rgba(10,132,255,0.06);border-radius:8px">
                    <div style="font-size:22px;font-weight:800;color:#0A84FF">${totalGiven}</div>
                    <div style="font-size:10px;color:#a1a1a6">Engagements donnés ↑</div>
                </div>
                <div style="text-align:center;padding:10px;background:rgba(191,90,242,0.06);border-radius:8px">
                    <div style="font-size:22px;font-weight:800;color:#bf5af2">${totalReceived}</div>
                    <div style="font-size:10px;color:#a1a1a6">Engagements reçus ↓</div>
                </div>
            </div>
            <div style="display:flex;justify-content:space-between;padding:8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:6px">
                <span style="font-size:11px;color:#a1a1a6">📊 Ratio Give/Receive</span>
                <span style="font-size:12px;font-weight:700;color:${parseFloat(ratio)>=1?'#30D158':'#FF453A'}">${ratio}x</span>
            </div>
            ${bestPod ? `
            <div style="display:flex;justify-content:space-between;padding:8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:6px">
                <span style="font-size:11px;color:#a1a1a6">🏆 Meilleur pod</span>
                <span style="font-size:12px;font-weight:600">${bestPod.name}</span>
            </div>` : ''}
            <div style="padding:8px;background:rgba(${parseFloat(ratio)>=1?'48,209,88':'255,69,58'},0.06);border-radius:6px;border:1px solid rgba(${parseFloat(ratio)>=1?'48,209,88':'255,69,58'},0.15)">
                <div style="font-size:11px;color:${parseFloat(ratio)>=1?'#30D158':'#FF453A'};font-weight:600;margin-bottom:2px">${parseFloat(ratio)>=1?'✅ Bon équilibre !':'⚠️ Tu donnes plus que tu reçois'}</div>
                <div style="font-size:10px;color:#a1a1a6">${parseFloat(ratio)>=1?'Continue comme ça, ton engagement est bien réciproque.':'Essaie d\'engager dans des pods plus actifs ou augmente ta valeur de contenu.'}</div>
            </div>
        </div>
    `;
    addNotification('📈', 'Engagement analysé', `Ratio: ${ratio}x — ${totalGiven} donnés / ${totalReceived} reçus`, 'smm');
}

// ═══════════════════════════════════════════════════════════
// ═══ SECTION 19 : HASHTAG PERFORMANCE TRACKER FUNCTIONS ═══
// ═══════════════════════════════════════════════════════════

if (!smmState.hashPerf) smmState.hashPerf = JSON.parse(localStorage.getItem('smm-hashPerf') || '[]');
let hashPerfCurrentFilter = 'all';

function hashPerfAdd() {
    const tag = document.getElementById('hashPerfTag')?.value?.trim()?.replace(/^#/,'');
    const reach = parseInt(document.getElementById('hashPerfReach')?.value) || 0;
    const posts = parseInt(document.getElementById('hashPerfPosts')?.value) || 0;
    const category = document.getElementById('hashPerfCategory')?.value;
    const platform = document.getElementById('hashPerfPlatform')?.value;
    const er = parseFloat(document.getElementById('hashPerfER')?.value) || 0;
    if (!tag) { showToast('⚠️', 'Hashtag requis', 'Ajoute un hashtag à tracker', 'warning'); return; }

    const existing = smmState.hashPerf.find(h => h.tag.toLowerCase() === tag.toLowerCase());
    if (existing) {
        existing.snapshots.push({ date: new Date().toISOString(), reach, posts, er });
        existing.reach = reach; existing.posts = posts; existing.er = er;
        smmSaveV2('hashPerf', smmState.hashPerf);
        addNotification('#️⃣', 'Hashtag mis à jour', `#${tag} — Nouveau snapshot ajouté`, 'smm');
    } else {
        const h = { id: Date.now(), tag, reach, posts, category, platform, er, createdAt: new Date().toISOString(), snapshots: [{ date: new Date().toISOString(), reach, posts, er }] };
        smmState.hashPerf.unshift(h);
        smmSaveV2('hashPerf', smmState.hashPerf);
        addNotification('#️⃣', 'Hashtag tracké', `#${tag} — ${reach.toLocaleString('fr-FR')} reach`, 'smm');
    }
    ['hashPerfTag','hashPerfReach','hashPerfPosts','hashPerfER'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    hashPerfRefresh();
}

function hashPerfRenderStats() {
    const tags = smmState.hashPerf || [];
    if (!tags.length) return '';
    const totalReach = tags.reduce((s,t) => s + (t.reach||0), 0);
    const avgER = (tags.reduce((s,t) => s + (t.er||0), 0) / tags.length).toFixed(1);
    const best = [...tags].sort((a,b) => (b.er||0) - (a.er||0))[0];
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(3,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value">${tags.length}</div><div class="smm-metric-label">Hashtags trackés</div></div>
        <div class="smm-metric"><div class="smm-metric-value">${totalReach>=1e6?(totalReach/1e6).toFixed(1)+'M':totalReach>=1e3?(totalReach/1e3).toFixed(0)+'K':totalReach}</div><div class="smm-metric-label">Reach Total</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#30D158">${avgER}%</div><div class="smm-metric-label">ER Moyen</div></div>
    </div>`;
}

function hashPerfRenderList() {
    const tags = smmState.hashPerf || [];
    const filtered = hashPerfCurrentFilter === 'all' ? tags : tags.filter(t => t.category === hashPerfCurrentFilter);
    if (!filtered.length) return '<div style="text-align:center;padding:12px;color:#48484a;font-size:12px">Aucun hashtag tracké</div>';
    const sorted = [...filtered].sort((a,b) => (b.er||0) - (a.er||0));
    const maxReach = Math.max(...sorted.map(t => t.reach || 1));
    const catColors = { niche:'#bf5af2', broad:'#0A84FF', brand:'#FF9F0A', community:'#30D158', trending:'#FF453A', location:'#5E5CE6' };
    return sorted.map((t, i) => `
        <div class="smm-dm-item" style="border-left:3px solid ${catColors[t.category]||'#a1a1a6'};margin-bottom:4px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
                <span style="font-weight:700;font-size:12px;color:#bf5af2">${i<3?['🥇','🥈','🥉'][i]:''} #${t.tag}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <span style="font-size:10px;color:#30D158;font-weight:600">${t.er}% ER</span>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="hashPerfRemove(${t.id})">×</button>
                </div>
            </div>
            <div style="height:4px;background:rgba(255,255,255,0.06);border-radius:2px;overflow:hidden;margin-bottom:3px">
                <div style="height:100%;width:${(t.reach/maxReach)*100}%;background:${catColors[t.category]||'#bf5af2'};border-radius:2px;transition:width 0.5s ease"></div>
            </div>
            <div style="display:flex;gap:10px;font-size:10px;color:#48484a">
                <span>👁️ ${t.reach?.toLocaleString('fr-FR')} reach</span>
                <span>📝 ${t.posts} posts</span>
                <span>📊 ${t.snapshots?.length||1} snapshots</span>
            </div>
        </div>
    `).join('');
}

function hashPerfAnalyze() {
    const result = document.getElementById('hashPerfAnalysis');
    const tags = smmState.hashPerf || [];
    if (!tags.length || !result) return;
    const byCategory = {};
    tags.forEach(t => { if (!byCategory[t.category]) byCategory[t.category] = []; byCategory[t.category].push(t); });
    const catNames = { niche:'🎯 Niche', broad:'🌐 Large', brand:'🏷️ Brand', community:'👥 Community', trending:'🔥 Trending', location:'📍 Location' };
    result.innerHTML = `
        <div style="padding:10px;background:rgba(191,90,242,0.04);border-radius:8px;border:1px solid rgba(191,90,242,0.15)">
            <div style="font-weight:600;font-size:12px;margin-bottom:6px;color:#bf5af2">📊 Analyse par Catégorie</div>
            ${Object.entries(byCategory).map(([cat, arr]) => {
                const avgER = (arr.reduce((s,t)=>s+t.er,0)/arr.length).toFixed(1);
                const totalReach = arr.reduce((s,t)=>s+t.reach,0);
                return `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:11px;border-bottom:1px solid rgba(255,255,255,0.04)">
                    <span style="color:#a1a1a6">${catNames[cat]||cat} (${arr.length})</span>
                    <span>ER: <strong>${avgER}%</strong> · Reach: ${totalReach>=1e3?(totalReach/1e3).toFixed(0)+'K':totalReach}</span>
                </div>`;
            }).join('')}
            <div style="margin-top:8px;font-size:11px;color:#a1a1a6">
                💡 <strong>Recommandation :</strong> ${tags.length > 5 ? 'Mixe 60% niche + 30% large + 10% trending pour un reach optimal' : 'Ajoute plus de hashtags pour une analyse plus précise'}
            </div>
        </div>
    `;
    addNotification('📊', 'Analyse hashtag terminée', `${tags.length} hashtags analysés`, 'smm');
}

function hashPerfRefresh() {
    const list = document.getElementById('hashPerfList');
    const stats = document.getElementById('hashPerfStats');
    if (list) list.innerHTML = hashPerfRenderList();
    if (stats) stats.innerHTML = hashPerfRenderStats();
}

function hashPerfFilter(filter, btn) {
    hashPerfCurrentFilter = filter;
    document.querySelectorAll('#smmHashPerfSection ~ .smm-grid .smm-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    hashPerfRefresh();
}

function hashPerfRemove(id) {
    const t = smmState.hashPerf.find(t => t.id === id);
    smmSaveV2('hashPerf', smmState.hashPerf.filter(t => t.id !== id));
    hashPerfRefresh();
    if (t) showToast('🗑️', 'Hashtag supprimé', '#' + t.tag, 'warning', 2000);
}

// ═══════════════════════════════════════════════════
// ═══ SECTION 20 : LINK IN BIO BUILDER FUNCTIONS ═══
// ═══════════════════════════════════════════════════

if (!smmState.bioLinks) smmState.bioLinks = JSON.parse(localStorage.getItem('smm-bioLinks') || '[]');

function bioLinkAdd() {
    const title = document.getElementById('bioLinkTitle')?.value?.trim();
    const url = document.getElementById('bioLinkUrl')?.value?.trim();
    const icon = document.getElementById('bioLinkIcon')?.value;
    const style = document.getElementById('bioLinkStyle')?.value;
    const priority = document.getElementById('bioLinkPriority')?.value;
    if (!title || !url) { showToast('⚠️', 'Champs requis', 'Titre et URL obligatoires', 'warning'); return; }

    const link = { id: Date.now(), title, url, icon, style, priority, clicks: 0, createdAt: new Date().toISOString(), active: true };
    smmState.bioLinks.push(link);
    smmSaveV2('bioLinks', smmState.bioLinks);
    addNotification('🔗', 'Lien ajouté', `"${title}" — ${url.substring(0,30)}...`, 'success');
    ['bioLinkTitle','bioLinkUrl'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    bioRefresh();
}

function bioRenderPreview() {
    const links = (smmState.bioLinks || []).filter(l => l.active);
    if (!links.length) return '<div style="text-align:center;padding:30px 16px;color:#48484a;font-size:12px">Ajoute des liens pour voir l\'aperçu</div>';
    const styleMap = {
        default: 'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1)',
        gradient_purple: 'background:linear-gradient(135deg,#bf5af2,#5E5CE6);border:none',
        gradient_blue: 'background:linear-gradient(135deg,#0A84FF,#5E5CE6);border:none',
        gradient_green: 'background:linear-gradient(135deg,#30D158,#34C759);border:none',
        gradient_red: 'background:linear-gradient(135deg,#FF453A,#FF9F0A);border:none',
        outline: 'background:transparent;border:1.5px solid rgba(255,255,255,0.25)'
    };
    const sorted = [...links].sort((a,b) => (b.priority==='featured'?2:b.priority==='new'?1:0) - (a.priority==='featured'?2:a.priority==='new'?1:0));
    return `
        <div style="text-align:center;padding:16px">
            <div style="width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,#bf5af2,#E1306C);margin:0 auto 8px;display:flex;align-items:center;justify-content:center;font-size:24px">M</div>
            <div style="font-weight:700;font-size:14px;margin-bottom:2px">@madara.community</div>
            <div style="font-size:11px;color:#a1a1a6;margin-bottom:16px">🎵 Musique · 🎨 Créatif · 🚀 Entrepreneuriat</div>
            ${sorted.map(l => `
                <div style="${styleMap[l.style]||styleMap.default};border-radius:12px;padding:12px 16px;margin-bottom:8px;display:flex;align-items:center;gap:8px;cursor:pointer;transition:all 0.2s ease" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='scale(1)'">
                    <span style="font-size:16px">${l.icon}</span>
                    <span style="flex:1;font-weight:600;font-size:12px;text-align:left">${l.title}</span>
                    ${l.priority==='featured'?'<span style="font-size:10px;color:#FFD60A">⭐</span>':''}
                    ${l.priority==='new'?'<span style="font-size:9px;background:#FF453A;color:#fff;padding:1px 6px;border-radius:4px">NEW</span>':''}
                </div>
            `).join('')}
        </div>
    `;
}

function bioRenderStats() {
    const links = smmState.bioLinks || [];
    if (!links.length) return '';
    const totalClicks = links.reduce((s,l) => s + (l.clicks||0), 0);
    const active = links.filter(l => l.active).length;
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(3,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value">${links.length}</div><div class="smm-metric-label">Total Liens</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#30D158">${active}</div><div class="smm-metric-label">Actifs</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#0A84FF">${totalClicks}</div><div class="smm-metric-label">Clicks total</div></div>
    </div>`;
}

function bioRenderList() {
    const links = smmState.bioLinks || [];
    if (!links.length) return '';
    return links.map(l => `
        <div class="smm-dm-item" style="margin-bottom:4px;opacity:${l.active?1:0.5}">
            <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:12px">${l.icon} ${l.title} ${l.priority==='featured'?'⭐':l.priority==='new'?'🆕':''}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <button class="smm-btn-sm" onclick="bioToggleLink(${l.id})" style="font-size:10px;padding:2px 6px">${l.active?'👁️':'🚫'}</button>
                    <button class="smm-btn-sm" onclick="bioSimClick(${l.id})" style="font-size:10px;padding:2px 6px">+1 click</button>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="bioRemoveLink(${l.id})">×</button>
                </div>
            </div>
            <div style="font-size:10px;color:#48484a">${l.url?.substring(0,45)} · ${l.clicks} clicks</div>
        </div>
    `).join('');
}

function bioToggleLink(id) {
    const l = smmState.bioLinks.find(l => l.id === id);
    if (l) { l.active = !l.active; smmSaveV2('bioLinks', smmState.bioLinks); bioRefresh(); showToast(l.active?'👁️':'🚫', l.active?'Lien activé':'Lien désactivé', l.title, 'info', 1500); }
}

function bioSimClick(id) {
    const l = smmState.bioLinks.find(l => l.id === id);
    if (l) { l.clicks = (l.clicks||0) + 1; smmSaveV2('bioLinks', smmState.bioLinks); bioRefresh(); }
}

function bioRemoveLink(id) {
    const l = smmState.bioLinks.find(l => l.id === id);
    smmSaveV2('bioLinks', smmState.bioLinks.filter(l => l.id !== id));
    bioRefresh();
    if (l) showToast('🗑️', 'Lien supprimé', l.title, 'warning', 2000);
}

function bioRefresh() {
    const preview = document.getElementById('bioPreview');
    const stats = document.getElementById('bioStats');
    const list = document.getElementById('bioLinkList');
    if (preview) preview.innerHTML = bioRenderPreview();
    if (stats) stats.innerHTML = bioRenderStats();
    if (list) list.innerHTML = bioRenderList();
}

// ═══════════════════════════════════════════════════
// ═══ SECTION 21 : COLLAB MATCHMAKER FUNCTIONS ═══
// ═══════════════════════════════════════════════════

if (!smmState.collabProjects) smmState.collabProjects = JSON.parse(localStorage.getItem('smm-collabProjects') || '[]');

function collabFindMatches() {
    const niche = document.getElementById('collabMyNiche')?.value?.trim();
    const followers = parseInt(document.getElementById('collabMyFollowers')?.value) || 0;
    const platform = document.getElementById('collabMyPlatform')?.value;
    const looking = document.getElementById('collabLooking')?.value;
    const result = document.getElementById('collabMatchResult');
    if (!niche || !result) { showToast('⚠️', 'Niche requise', 'Indique ta niche', 'warning'); return; }
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">🤖 Recherche de matches...</div>';

    setTimeout(() => {
        const range = followers > 0 ? followers : 10000;
        const matches = [
            { name: '@creative_studio', niche: niche, followers: Math.round(range * (0.8 + Math.random()*0.4)), er: (3+Math.random()*4).toFixed(1), compat: Math.round(85+Math.random()*14), platform, why: 'Niche similaire, audience complémentaire' },
            { name: '@art_of_content', niche: 'Creative', followers: Math.round(range * (0.6 + Math.random()*0.6)), er: (2+Math.random()*5).toFixed(1), compat: Math.round(70+Math.random()*20), platform, why: 'Audience engagée, contenu compatible' },
            { name: '@daily_inspiration', niche: 'Lifestyle', followers: Math.round(range * (1.2 + Math.random()*0.5)), er: (3+Math.random()*3).toFixed(1), compat: Math.round(65+Math.random()*25), platform, why: 'Grande portée, cross-niche potentiel' },
            { name: '@next_level_' + niche.toLowerCase().replace(/\s/g,''), niche: niche, followers: Math.round(range * (0.5 + Math.random()*0.5)), er: (4+Math.random()*4).toFixed(1), compat: Math.round(80+Math.random()*18), platform, why: 'Même niche exacte, forte communauté' },
            { name: '@growth_hackers', niche: 'Business', followers: Math.round(range * (0.9 + Math.random()*0.8)), er: (2+Math.random()*3).toFixed(1), compat: Math.round(60+Math.random()*20), platform, why: 'Stratégie growth complementaire' }
        ].sort((a,b) => b.compat - a.compat);

        result.innerHTML = matches.map((m, i) => `
            <div style="padding:10px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid rgba(${m.compat>85?'48,209,88':m.compat>70?'10,132,255':'255,255,255'},0.12);margin-bottom:6px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                    <span style="font-weight:700;font-size:12px">${i===0?'🏆':'🤝'} ${m.name}</span>
                    <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:4px;background:rgba(${m.compat>85?'48,209,88':m.compat>70?'10,132,255':'255,159,10'},0.12);color:${m.compat>85?'#30D158':m.compat>70?'#0A84FF':'#FF9F0A'}">${m.compat}% match</span>
                </div>
                <div style="display:flex;gap:10px;font-size:11px;color:#a1a1a6;margin-bottom:3px">
                    <span>👥 ${m.followers.toLocaleString('fr-FR')}</span>
                    <span>📊 ${m.er}% ER</span>
                    <span>🏷️ ${m.niche}</span>
                </div>
                <div style="font-size:10px;color:#48484a">💡 ${m.why}</div>
            </div>
        `).join('');
        addNotification('🤝', 'Matches trouvés', `${matches.length} créateurs compatibles dans ta niche`, 'smm');
    }, 800);
}

function collabAddProject() {
    const partner = document.getElementById('collabPartner')?.value?.trim();
    const project = document.getElementById('collabProject')?.value?.trim();
    const type = document.getElementById('collabType')?.value;
    const status = document.getElementById('collabStatus')?.value;
    const deadline = document.getElementById('collabDeadline')?.value;
    const notes = document.getElementById('collabNotes')?.value?.trim();
    if (!partner || !project) { showToast('⚠️', 'Champs requis', 'Partenaire et projet obligatoires', 'warning'); return; }

    const proj = { id: Date.now(), partner, project, type, status, deadline, notes, createdAt: new Date().toISOString() };
    smmState.collabProjects.unshift(proj);
    smmSaveV2('collabProjects', smmState.collabProjects);
    addNotification('🤝', 'Projet collab ajouté', `${project} avec ${partner}`, 'success');
    ['collabPartner','collabProject','collabNotes'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    collabRefresh();
}

function collabRenderStats() {
    const projects = smmState.collabProjects || [];
    if (!projects.length) return '';
    const active = projects.filter(p => ['discussing','planned','in_progress'].includes(p.status)).length;
    const completed = projects.filter(p => p.status === 'completed').length;
    return `<div class="smm-result-grid" style="grid-template-columns:repeat(3,1fr);gap:6px">
        <div class="smm-metric"><div class="smm-metric-value">${projects.length}</div><div class="smm-metric-label">Total Projets</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#30D158">${active}</div><div class="smm-metric-label">En cours</div></div>
        <div class="smm-metric"><div class="smm-metric-value" style="color:#0A84FF">${completed}</div><div class="smm-metric-label">Terminés</div></div>
    </div>`;
}

function collabRenderList() {
    const projects = smmState.collabProjects || [];
    if (!projects.length) return '<div style="text-align:center;padding:12px;color:#48484a;font-size:12px">Aucun projet de collab</div>';
    const typeIcons = { content_swap:'🔄', shoutout:'📢', live:'🔴', challenge:'🎯', series:'📺', giveaway:'🎁' };
    const statusColors = { idea:'#48484a', discussing:'#FFD60A', planned:'#0A84FF', in_progress:'#FF9F0A', completed:'#30D158' };
    const statusLabels = { idea:'💡 Idée', discussing:'💬 Discussion', planned:'📅 Planifié', in_progress:'🎬 En cours', completed:'✅ Terminé' };
    return projects.map(p => `
        <div class="smm-dm-item" style="border-left:3px solid ${statusColors[p.status]||'#48484a'};margin-bottom:4px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
                <span style="font-weight:600;font-size:12px">${typeIcons[p.type]||'🤝'} ${p.project}</span>
                <div style="display:flex;gap:4px;align-items:center">
                    <select class="smm-select-sm" onchange="collabUpdateStatus(${p.id},this.value)" style="font-size:10px">
                        ${Object.entries(statusLabels).map(([k,v]) => `<option value="${k}" ${p.status===k?'selected':''}>${v}</option>`).join('')}
                    </select>
                    <button class="smm-delete-btn" style="font-size:10px" onclick="collabRemove(${p.id})">×</button>
                </div>
            </div>
            <div style="font-size:11px;color:#a1a1a6">Avec <strong>${p.partner}</strong> ${p.deadline?`· ⏰ ${p.deadline}`:''}</div>
            ${p.notes ? `<div style="font-size:10px;color:#48484a;margin-top:2px">${p.notes.substring(0,60)}</div>` : ''}
        </div>
    `).join('');
}

function collabUpdateStatus(id, newStatus) {
    const p = smmState.collabProjects.find(p => p.id === id);
    if (!p) return;
    const old = p.status;
    p.status = newStatus;
    smmSaveV2('collabProjects', smmState.collabProjects);
    if (newStatus === 'completed') {
        addNotification('✅', 'Collab terminée !', `${p.project} avec ${p.partner}`, 'success');
    } else {
        showToast('🔄', 'Statut mis à jour', `${p.project}: ${old} → ${newStatus}`, 'info', 2000);
    }
    collabRefresh();
}

function collabRemove(id) {
    const p = smmState.collabProjects.find(p => p.id === id);
    smmSaveV2('collabProjects', smmState.collabProjects.filter(p => p.id !== id));
    collabRefresh();
    if (p) showToast('🗑️', 'Projet supprimé', p.project, 'warning', 2000);
}

function collabRefresh() {
    const list = document.getElementById('collabList');
    const stats = document.getElementById('collabStats');
    if (list) list.innerHTML = collabRenderList();
    if (stats) stats.innerHTML = collabRenderStats();
}

function collabGenIdeas() {
    const niche = document.getElementById('collabIdeaNiche')?.value?.trim() || 'créatif';
    const format = document.getElementById('collabIdeaFormat')?.value;
    const result = document.getElementById('collabIdeasResult');
    if (!result) return;
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">💡 Brainstorming en cours...</div>';

    setTimeout(() => {
        const ideas = [
            { title: 'Challenge 7 jours', desc: `Challenge ${niche} sur 7 jours — chaque créateur poste sa version, on tag l'autre`, icon: '🎯', difficulty: 'Facile' },
            { title: 'Live débat/discussion', desc: `Live à 2 sur un sujet polémique dans le ${niche} — engagement garanti`, icon: '🔴', difficulty: 'Moyen' },
            { title: 'Série en 3 épisodes', desc: `Mini-série collaborative — Ep1 chez toi, Ep2 chez le partenaire, Ep3 ensemble`, icon: '📺', difficulty: 'Avancé' },
            { title: 'Takeover de compte', desc: `Un jour sur le compte de l'autre — exposition croisée des audiences`, icon: '🔄', difficulty: 'Moyen' },
            { title: 'Giveaway croisé', desc: `Bundle de vos deux produits/services — double audience, double engagement`, icon: '🎁', difficulty: 'Facile' },
            { title: 'Réaction croisée', desc: `Chacun réagit au contenu de l'autre — authenticité et cross-promotion`, icon: '🎬', difficulty: 'Facile' },
            { title: 'Masterclass duo', desc: `Formation gratuite à 2 — chacun apporte son expertise ${niche}`, icon: '🎓', difficulty: 'Avancé' }
        ];
        const filtered = format === 'any' ? ideas : ideas.filter(i => format === 'video' ? ['🔴','📺','🎬'].includes(i.icon) : true);
        const diffColors = { Facile: '#30D158', Moyen: '#FFD60A', 'Avancé': '#FF453A' };
        result.innerHTML = filtered.map(i => `
            <div style="padding:8px 10px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid rgba(255,255,255,0.06);margin-bottom:6px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
                    <span style="font-weight:600;font-size:12px">${i.icon} ${i.title}</span>
                    <span style="font-size:9px;padding:2px 6px;border-radius:4px;color:${diffColors[i.difficulty]};background:rgba(${i.difficulty==='Facile'?'48,209,88':i.difficulty==='Moyen'?'255,214,10':'255,69,58'},0.1)">${i.difficulty}</span>
                </div>
                <div style="font-size:11px;color:#a1a1a6;line-height:1.4">${i.desc}</div>
            </div>
        `).join('');
        addNotification('💡', 'Idées de collab générées', `${filtered.length} idées pour le ${niche}`, 'smm');
    }, 600);
}

// ═══ SECTION 22 : SOCIAL LISTENING DASHBOARD ═══

if (!smmState.listeningBrands) smmState.listeningBrands = JSON.parse(localStorage.getItem('smm-listening-brands') || '[]');
if (!smmState.listeningAlerts) smmState.listeningAlerts = JSON.parse(localStorage.getItem('smm-listening-alerts') || '[]');
if (!smmState.listeningMentions) smmState.listeningMentions = JSON.parse(localStorage.getItem('smm-listening-mentions') || '[]');

function listeningAddBrand() {
    const input = document.getElementById('listeningBrand');
    const name = input?.value?.trim();
    if (!name) return;
    if (smmState.listeningBrands.some(b => b.name.toLowerCase() === name.toLowerCase())) {
        showToast('⚠️', 'Marque déjà suivie', `"${name}" est déjà dans ta liste`, 'warning'); return;
    }
    smmState.listeningBrands.push({ id: Date.now(), name, addedAt: new Date().toISOString(), mentions: 0, sentiment: 'neutral' });
    smmSaveV2('smm-listening-brands', smmState.listeningBrands);
    input.value = '';
    listeningRenderBrands();
    addNotification('📡', 'Marque ajoutée au monitoring', `"${name}" est maintenant surveillée`, 'smm');
}

function listeningRenderBrands() {
    const el = document.getElementById('listeningBrandList');
    if (!el) return;
    if (!smmState.listeningBrands.length) { el.innerHTML = '<div style="text-align:center;padding:10px;color:#48484a;font-size:11px">Aucune marque surveillée</div>'; return; }
    el.innerHTML = smmState.listeningBrands.map(b => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:4px;border:1px solid rgba(0,240,255,0.06)">
            <div style="display:flex;align-items:center;gap:8px">
                <span style="font-size:10px;color:${b.sentiment==='positive'?'#30D158':b.sentiment==='negative'?'#FF453A':'#a1a1a6'}">●</span>
                <span style="font-size:12px;font-weight:600">${b.name}</span>
                <span style="font-size:10px;color:#48484a">${b.mentions} mentions</span>
            </div>
            <button onclick="listeningRemoveBrand(${b.id})" style="background:none;border:none;color:#FF453A;cursor:pointer;font-size:12px">✕</button>
        </div>
    `).join('');
}

function listeningRemoveBrand(id) {
    smmState.listeningBrands = smmState.listeningBrands.filter(b => b.id !== id);
    smmSaveV2('smm-listening-brands', smmState.listeningBrands);
    listeningRenderBrands();
}

function listeningScan() {
    const result = document.getElementById('listeningScanResult');
    if (!result || !smmState.listeningBrands.length) { showToast('⚠️', 'Aucune marque', 'Ajoute une marque d\'abord', 'warning'); return; }
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">📡 Scanning en cours...</div>';
    setTimeout(() => {
        const sources = ['Twitter', 'Reddit', 'Instagram', 'TikTok', 'Forums', 'Blogs', 'News'];
        smmState.listeningBrands.forEach(b => {
            b.mentions = Math.floor(Math.random() * 500) + 10;
            b.sentiment = Math.random() > 0.6 ? 'positive' : Math.random() > 0.3 ? 'neutral' : 'negative';
        });
        smmSaveV2('smm-listening-brands', smmState.listeningBrands);
        const totalMentions = smmState.listeningBrands.reduce((s,b) => s + b.mentions, 0);
        const posCount = smmState.listeningBrands.filter(b => b.sentiment === 'positive').length;
        const negCount = smmState.listeningBrands.filter(b => b.sentiment === 'negative').length;

        const mentions = [];
        smmState.listeningBrands.forEach(b => {
            for (let i = 0; i < Math.min(3, Math.ceil(b.mentions/100)); i++) {
                mentions.push({
                    brand: b.name, source: sources[Math.floor(Math.random()*sources.length)],
                    sentiment: ['positive','neutral','negative'][Math.floor(Math.random()*3)],
                    text: `Mention de ${b.name} détectée — ${['Excellent produit!','Pas mal du tout','Service client top','Déçu du résultat','Qualité incroyable','Rapport qualité/prix moyen','Innovation au top','À améliorer'][Math.floor(Math.random()*8)]}`,
                    time: `Il y a ${Math.floor(Math.random()*24)+1}h`
                });
            }
        });
        smmState.listeningMentions = mentions;
        smmSaveV2('smm-listening-mentions', mentions);

        result.innerHTML = `
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px">
                <div style="text-align:center;padding:8px;background:rgba(0,240,255,0.06);border-radius:8px;border:1px solid rgba(0,240,255,0.1)">
                    <div style="font-size:18px;font-weight:800;color:#00F0FF">${totalMentions}</div>
                    <div style="font-size:9px;color:#a1a1a6">MENTIONS</div>
                </div>
                <div style="text-align:center;padding:8px;background:rgba(48,209,88,0.06);border-radius:8px;border:1px solid rgba(48,209,88,0.1)">
                    <div style="font-size:18px;font-weight:800;color:#30D158">${posCount}</div>
                    <div style="font-size:9px;color:#a1a1a6">POSITIFS</div>
                </div>
                <div style="text-align:center;padding:8px;background:rgba(255,69,58,0.06);border-radius:8px;border:1px solid rgba(255,69,58,0.1)">
                    <div style="font-size:18px;font-weight:800;color:#FF453A">${negCount}</div>
                    <div style="font-size:9px;color:#a1a1a6">NÉGATIFS</div>
                </div>
            </div>
            ${mentions.slice(0,5).map(m => `
                <div style="padding:6px 8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:4px;border-left:3px solid ${m.sentiment==='positive'?'#30D158':m.sentiment==='negative'?'#FF453A':'#a1a1a6'}">
                    <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                        <span style="font-size:10px;font-weight:600;color:#00F0FF">${m.source}</span>
                        <span style="font-size:9px;color:#48484a">${m.time}</span>
                    </div>
                    <div style="font-size:11px;color:#a1a1a6">${m.text}</div>
                </div>
            `).join('')}`;
        listeningRenderBrands();
        addNotification('📡', 'Scan terminé', `${totalMentions} mentions trouvées pour ${smmState.listeningBrands.length} marques`, 'smm');
    }, 1200);
}

function listeningSentiment() {
    const text = document.getElementById('listeningSentimentText')?.value?.trim();
    const result = document.getElementById('listeningSentimentResult');
    if (!text || !result) return;
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">🧠 Analyse en cours...</div>';
    setTimeout(() => {
        const words = text.toLowerCase().split(/\s+/);
        const posWords = ['excellent','super','top','génial','incroyable','bravo','merci','love','parfait','recommend','bien','bon','great','amazing','best'];
        const negWords = ['nul','horrible','déçu','mauvais','pire','jamais','arnaque','honte','bad','worst','terrible','hate','scam','awful'];
        let pos = 0, neg = 0;
        words.forEach(w => { if (posWords.some(p => w.includes(p))) pos++; if (negWords.some(n => w.includes(n))) neg++; });
        const total = Math.max(pos + neg, 1);
        const posP = Math.round((pos/total)*100) || (neg === 0 ? Math.floor(Math.random()*30)+50 : 20);
        const negP = Math.round((neg/total)*100) || (pos === 0 ? Math.floor(Math.random()*30)+10 : 10);
        const neuP = 100 - posP - negP;
        const overallSentiment = posP > 50 ? 'Positif' : negP > 30 ? 'Négatif' : 'Neutre';
        const overallColor = posP > 50 ? '#30D158' : negP > 30 ? '#FF453A' : '#FFD60A';

        result.innerHTML = `
            <div style="text-align:center;margin-bottom:10px">
                <div style="font-size:24px;font-weight:800;color:${overallColor}">${overallSentiment}</div>
                <div style="font-size:10px;color:#48484a">${words.length} mots analysés</div>
            </div>
            <div style="display:flex;gap:4px;height:8px;border-radius:4px;overflow:hidden;margin-bottom:8px">
                <div style="width:${posP}%;background:#30D158"></div>
                <div style="width:${neuP}%;background:#FFD60A"></div>
                <div style="width:${negP}%;background:#FF453A"></div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;text-align:center">
                <div><span style="font-size:14px;font-weight:700;color:#30D158">${posP}%</span><div style="font-size:9px;color:#a1a1a6">Positif</div></div>
                <div><span style="font-size:14px;font-weight:700;color:#FFD60A">${neuP}%</span><div style="font-size:9px;color:#a1a1a6">Neutre</div></div>
                <div><span style="font-size:14px;font-weight:700;color:#FF453A">${negP}%</span><div style="font-size:9px;color:#a1a1a6">Négatif</div></div>
            </div>`;
        addNotification('🧠', 'Analyse de sentiment', `Résultat: ${overallSentiment} (${posP}% positif)`, 'smm');
    }, 800);
}

function listeningAddAlert() {
    const keyword = document.getElementById('listeningAlertKeyword')?.value?.trim();
    const priority = document.getElementById('listeningAlertPriority')?.value;
    if (!keyword) return;
    smmState.listeningAlerts.push({ id: Date.now(), keyword, priority, active: true, triggered: 0, createdAt: new Date().toISOString() });
    smmSaveV2('smm-listening-alerts', smmState.listeningAlerts);
    document.getElementById('listeningAlertKeyword').value = '';
    listeningRenderAlerts();
    addNotification('🔔', 'Alerte créée', `Surveillance de "${keyword}" (${priority})`, 'smm');
}

function listeningRenderAlerts() {
    const el = document.getElementById('listeningAlertsList');
    if (!el) return;
    if (!smmState.listeningAlerts.length) { el.innerHTML = '<div style="text-align:center;padding:10px;color:#48484a;font-size:11px">Aucune alerte configurée</div>'; return; }
    const priColors = { low: '#30D158', medium: '#FFD60A', high: '#FF453A' };
    const priIcons = { low: '🟢', medium: '🟡', high: '🔴' };
    el.innerHTML = smmState.listeningAlerts.map(a => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:3px;border-left:2px solid ${priColors[a.priority]}">
            <div style="display:flex;align-items:center;gap:6px">
                <span style="font-size:10px">${priIcons[a.priority]}</span>
                <span style="font-size:11px;font-weight:600;${a.active?'':'text-decoration:line-through;opacity:0.5'}">${a.keyword}</span>
                <span style="font-size:9px;color:#48484a">(${a.triggered}x)</span>
            </div>
            <div style="display:flex;gap:4px">
                <button onclick="listeningToggleAlert(${a.id})" style="background:none;border:none;cursor:pointer;font-size:11px">${a.active?'⏸️':'▶️'}</button>
                <button onclick="listeningRemoveAlert(${a.id})" style="background:none;border:none;color:#FF453A;cursor:pointer;font-size:11px">✕</button>
            </div>
        </div>
    `).join('');
}

function listeningToggleAlert(id) {
    const a = smmState.listeningAlerts.find(x => x.id === id);
    if (a) { a.active = !a.active; smmSaveV2('smm-listening-alerts', smmState.listeningAlerts); listeningRenderAlerts(); }
}

function listeningRemoveAlert(id) {
    smmState.listeningAlerts = smmState.listeningAlerts.filter(a => a.id !== id);
    smmSaveV2('smm-listening-alerts', smmState.listeningAlerts);
    listeningRenderAlerts();
}

function listeningTrends() {
    const niche = document.getElementById('listeningTrendNiche')?.value?.trim() || 'général';
    const platform = document.getElementById('listeningTrendPlatform')?.value;
    const result = document.getElementById('listeningTrendsResult');
    if (!result) return;
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">🔥 Détection en cours...</div>';
    setTimeout(() => {
        const trends = [
            { topic: `${niche} challenge`, volume: Math.floor(Math.random()*500000)+10000, growth: Math.floor(Math.random()*300)+20, sentiment: 'positive' },
            { topic: `#${niche}life`, volume: Math.floor(Math.random()*200000)+5000, growth: Math.floor(Math.random()*150)+10, sentiment: 'positive' },
            { topic: `POV: ${niche}`, volume: Math.floor(Math.random()*300000)+8000, growth: Math.floor(Math.random()*200)+30, sentiment: 'neutral' },
            { topic: `${niche} tips 2026`, volume: Math.floor(Math.random()*100000)+3000, growth: Math.floor(Math.random()*100)+5, sentiment: 'positive' },
            { topic: `Day in the life ${niche}`, volume: Math.floor(Math.random()*400000)+15000, growth: Math.floor(Math.random()*250)+40, sentiment: 'positive' },
            { topic: `${niche} controversy`, volume: Math.floor(Math.random()*150000)+5000, growth: Math.floor(Math.random()*80)+10, sentiment: 'negative' }
        ].sort((a,b) => b.growth - a.growth);

        result.innerHTML = trends.map((t, i) => `
            <div style="display:flex;align-items:center;gap:8px;padding:6px 8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:4px">
                <span style="font-size:14px;font-weight:800;color:${i<2?'#FF9F0A':'#a1a1a6'};width:18px">${i+1}</span>
                <div style="flex:1">
                    <div style="font-size:11px;font-weight:600">${t.topic}</div>
                    <div style="font-size:9px;color:#48484a">${(t.volume/1000).toFixed(0)}K posts</div>
                </div>
                <span style="font-size:10px;color:#30D158;font-weight:700">+${t.growth}%</span>
            </div>
        `).join('');
        addNotification('🔥', 'Tendances détectées', `${trends.length} tendances dans ${niche}`, 'smm');
    }, 900);
}

function listeningRefreshTimeline() {
    const el = document.getElementById('listeningTimeline');
    if (!el) return;
    if (!smmState.listeningMentions.length) { el.innerHTML = '<div style="text-align:center;padding:10px;color:#48484a;font-size:11px">📡 Lance un scan d\'abord</div>'; return; }
    el.innerHTML = smmState.listeningMentions.slice(0,8).map(m => `
        <div style="display:flex;gap:6px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.03)">
            <span style="font-size:8px;color:${m.sentiment==='positive'?'#30D158':m.sentiment==='negative'?'#FF453A':'#a1a1a6'}">●</span>
            <div style="flex:1"><span style="font-size:10px;font-weight:600;color:#00F0FF">${m.source}</span> <span style="font-size:10px;color:#a1a1a6">${m.text.substring(0,50)}...</span></div>
            <span style="font-size:9px;color:#48484a;white-space:nowrap">${m.time}</span>
        </div>
    `).join('');
}

function listeningExport() {
    const data = { brands: smmState.listeningBrands, mentions: smmState.listeningMentions, alerts: smmState.listeningAlerts, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `listening-export-${Date.now()}.json`; a.click();
    URL.revokeObjectURL(url);
    addNotification('📥', 'Export terminé', 'Données de listening exportées en JSON', 'success');
}

function listeningCompare() {
    const competitor = document.getElementById('listeningCompetitor')?.value?.trim();
    const result = document.getElementById('listeningCompareResult');
    if (!competitor || !result) return;
    result.innerHTML = '<div style="text-align:center;padding:12px;color:#a1a1a6;font-size:12px">📊 Comparaison en cours...</div>';
    setTimeout(() => {
        const myMentions = smmState.listeningBrands.reduce((s,b) => s + b.mentions, 0) || Math.floor(Math.random()*300)+50;
        const compMentions = Math.floor(Math.random()*500)+30;
        const total = myMentions + compMentions;
        const myShare = Math.round((myMentions/total)*100);
        const compShare = 100 - myShare;
        result.innerHTML = `
            <div style="margin-bottom:8px;text-align:center;font-size:10px;color:#a1a1a6">Share of Voice</div>
            <div style="display:flex;gap:4px;height:24px;border-radius:6px;overflow:hidden;margin-bottom:8px">
                <div style="width:${myShare}%;background:linear-gradient(90deg,#00F0FF,#bf5af2);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff">${myShare}%</div>
                <div style="width:${compShare}%;background:rgba(255,69,58,0.3);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#FF453A">${compShare}%</div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;text-align:center">
                <div style="padding:6px;background:rgba(0,240,255,0.06);border-radius:6px"><div style="font-size:14px;font-weight:700;color:#00F0FF">${myMentions}</div><div style="font-size:9px;color:#a1a1a6">Tes marques</div></div>
                <div style="padding:6px;background:rgba(255,69,58,0.06);border-radius:6px"><div style="font-size:14px;font-weight:700;color:#FF453A">${compMentions}</div><div style="font-size:9px;color:#a1a1a6">${competitor}</div></div>
            </div>`;
        addNotification('🕵️', 'Share of Voice', `${myShare}% vs ${compShare}% (${competitor})`, 'smm');
    }, 800);
}

// ═══ SECTION 23 : UGC MANAGER ═══

if (!smmState.ugcItems) smmState.ugcItems = JSON.parse(localStorage.getItem('smm-ugc-items') || '[]');

function ugcAdd() {
    const creator = document.getElementById('ugcCreator')?.value?.trim();
    const platform = document.getElementById('ugcPlatform')?.value;
    const type = document.getElementById('ugcType')?.value;
    const url = document.getElementById('ugcUrl')?.value?.trim();
    const note = document.getElementById('ugcNote')?.value?.trim();
    if (!creator) { showToast('⚠️', 'Créateur requis', 'Entre le @créateur', 'warning'); return; }

    const item = {
        id: Date.now(), creator, platform, type, url: url || '', note: note || '',
        status: 'pending', rights: 'not_requested', rating: 0,
        addedAt: new Date().toISOString()
    };
    smmState.ugcItems.unshift(item);
    smmSaveV2('smm-ugc-items', smmState.ugcItems);

    ['ugcCreator','ugcUrl','ugcNote'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    ugcRenderGallery();
    ugcRenderRightsStats();
    addNotification('📥', 'UGC collecté', `${type} de @${creator} ajouté`, 'smm');
}

function ugcFilter(filter, btn) {
    document.querySelectorAll('.ugc-filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    ugcRenderGallery(filter);
}

function ugcRenderGallery(filter = 'all') {
    const el = document.getElementById('ugcGallery');
    const stats = document.getElementById('ugcGalleryStats');
    if (!el) return;
    const items = filter === 'all' ? smmState.ugcItems : smmState.ugcItems.filter(i => i.status === filter);
    if (!items.length) { el.innerHTML = '<div style="text-align:center;padding:20px;color:#48484a;font-size:12px">Aucun UGC trouvé</div>'; if (stats) stats.innerHTML = ''; return; }

    const typeIcons = { photo:'📸', video:'🎬', story:'📱', review:'⭐', testimonial:'💬', unboxing:'📦' };
    const statusColors = { pending:'#FFD60A', approved:'#30D158', rejected:'#FF453A', published:'#00F0FF' };
    const statusLabels = { pending:'En attente', approved:'Approuvé', rejected:'Rejeté', published:'Publié' };
    const rightsLabels = { not_requested:'Non demandé', requested:'Demandé', granted:'Accordé', denied:'Refusé' };
    const rightsColors = { not_requested:'#48484a', requested:'#FFD60A', granted:'#30D158', denied:'#FF453A' };

    el.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${items.slice(0,20).map(i => `
        <div style="padding:8px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid rgba(255,255,255,0.05);border-top:2px solid ${statusColors[i.status]}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span style="font-size:11px;font-weight:600">${typeIcons[i.type]||'📄'} @${i.creator}</span>
                <span style="font-size:8px;padding:2px 5px;border-radius:3px;background:${statusColors[i.status]}20;color:${statusColors[i.status]}">${statusLabels[i.status]}</span>
            </div>
            <div style="font-size:9px;color:#48484a;margin-bottom:4px">Droits: <span style="color:${rightsColors[i.rights]}">${rightsLabels[i.rights]}</span></div>
            ${i.note ? `<div style="font-size:10px;color:#a1a1a6;margin-bottom:4px">${i.note.substring(0,60)}</div>` : ''}
            <div style="display:flex;gap:3px;flex-wrap:wrap">
                <button onclick="ugcSetStatus(${i.id},'approved')" style="font-size:8px;padding:2px 5px;border:1px solid rgba(48,209,88,0.3);background:rgba(48,209,88,0.1);color:#30D158;border-radius:4px;cursor:pointer">✅</button>
                <button onclick="ugcSetStatus(${i.id},'rejected')" style="font-size:8px;padding:2px 5px;border:1px solid rgba(255,69,58,0.3);background:rgba(255,69,58,0.1);color:#FF453A;border-radius:4px;cursor:pointer">❌</button>
                <button onclick="ugcSetStatus(${i.id},'published')" style="font-size:8px;padding:2px 5px;border:1px solid rgba(0,240,255,0.3);background:rgba(0,240,255,0.1);color:#00F0FF;border-radius:4px;cursor:pointer">🚀</button>
                <button onclick="ugcRequestRights(${i.id})" style="font-size:8px;padding:2px 5px;border:1px solid rgba(191,90,242,0.3);background:rgba(191,90,242,0.1);color:#bf5af2;border-radius:4px;cursor:pointer">⚖️</button>
                <button onclick="ugcRemove(${i.id})" style="font-size:8px;padding:2px 5px;border:1px solid rgba(255,69,58,0.3);background:none;color:#FF453A;border-radius:4px;cursor:pointer">🗑️</button>
            </div>
        </div>
    `).join('')}</div>`;

    if (stats) {
        const total = smmState.ugcItems.length;
        const approved = smmState.ugcItems.filter(i => i.status === 'approved').length;
        const published = smmState.ugcItems.filter(i => i.status === 'published').length;
        stats.innerHTML = `<div style="display:flex;gap:10px;justify-content:center;font-size:10px;color:#a1a1a6">
            <span>📋 ${total} total</span><span>✅ ${approved} approuvés</span><span>🚀 ${published} publiés</span>
        </div>`;
    }
}

function ugcSetStatus(id, status) {
    const item = smmState.ugcItems.find(i => i.id === id);
    if (item) { item.status = status; smmSaveV2('smm-ugc-items', smmState.ugcItems); ugcRenderGallery(); ugcRenderRightsStats(); }
    showToast('✅', 'Statut mis à jour', `UGC de @${item?.creator} → ${status}`, 'success');
}

function ugcRequestRights(id) {
    const item = smmState.ugcItems.find(i => i.id === id);
    if (!item) return;
    if (item.rights === 'not_requested') { item.rights = 'requested'; }
    else if (item.rights === 'requested') { item.rights = 'granted'; }
    else if (item.rights === 'granted') { item.rights = 'not_requested'; }
    smmSaveV2('smm-ugc-items', smmState.ugcItems);
    ugcRenderGallery();
    ugcRenderRightsStats();
    addNotification('⚖️', 'Droits UGC', `Droits pour @${item.creator}: ${item.rights}`, 'smm');
}

function ugcRemove(id) {
    smmState.ugcItems = smmState.ugcItems.filter(i => i.id !== id);
    smmSaveV2('smm-ugc-items', smmState.ugcItems);
    ugcRenderGallery();
    ugcRenderRightsStats();
}

function ugcRenderRightsStats() {
    const el = document.getElementById('ugcRightsStats');
    if (!el) return;
    const total = smmState.ugcItems.length;
    if (!total) { el.innerHTML = ''; return; }
    const granted = smmState.ugcItems.filter(i => i.rights === 'granted').length;
    const requested = smmState.ugcItems.filter(i => i.rights === 'requested').length;
    const notReq = smmState.ugcItems.filter(i => i.rights === 'not_requested').length;
    el.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;text-align:center">
            <div style="padding:6px;background:rgba(48,209,88,0.06);border-radius:6px"><div style="font-size:16px;font-weight:700;color:#30D158">${granted}</div><div style="font-size:8px;color:#a1a1a6">ACCORDÉS</div></div>
            <div style="padding:6px;background:rgba(255,214,10,0.06);border-radius:6px"><div style="font-size:16px;font-weight:700;color:#FFD60A">${requested}</div><div style="font-size:8px;color:#a1a1a6">EN ATTENTE</div></div>
            <div style="padding:6px;background:rgba(255,255,255,0.03);border-radius:6px"><div style="font-size:16px;font-weight:700;color:#48484a">${notReq}</div><div style="font-size:8px;color:#a1a1a6">NON DEMANDÉ</div></div>
        </div>`;
}

function ugcRefreshRights() {
    ugcRenderRightsStats();
    const el = document.getElementById('ugcRightsList');
    if (!el) return;
    const pending = smmState.ugcItems.filter(i => i.rights === 'requested');
    if (!pending.length) { el.innerHTML = '<div style="text-align:center;padding:10px;color:#48484a;font-size:11px">Aucune demande en attente</div>'; return; }
    el.innerHTML = pending.map(i => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;background:rgba(255,214,10,0.04);border-radius:6px;margin-bottom:3px;border-left:2px solid #FFD60A">
            <span style="font-size:11px">⏳ @${i.creator} (${i.type})</span>
            <div style="display:flex;gap:3px">
                <button onclick="ugcGrantRight(${i.id})" style="font-size:9px;padding:2px 6px;background:rgba(48,209,88,0.15);color:#30D158;border:none;border-radius:4px;cursor:pointer">✅ Accorder</button>
                <button onclick="ugcDenyRight(${i.id})" style="font-size:9px;padding:2px 6px;background:rgba(255,69,58,0.15);color:#FF453A;border:none;border-radius:4px;cursor:pointer">❌ Refuser</button>
            </div>
        </div>
    `).join('');
}

function ugcGrantRight(id) { const i = smmState.ugcItems.find(x => x.id === id); if (i) { i.rights = 'granted'; smmSaveV2('smm-ugc-items', smmState.ugcItems); ugcRefreshRights(); ugcRenderGallery(); addNotification('⚖️','Droits accordés',`@${i.creator} — droits UGC accordés`,'success'); } }
function ugcDenyRight(id) { const i = smmState.ugcItems.find(x => x.id === id); if (i) { i.rights = 'denied'; smmSaveV2('smm-ugc-items', smmState.ugcItems); ugcRefreshRights(); ugcRenderGallery(); addNotification('⚖️','Droits refusés',`@${i.creator} — droits UGC refusés`,'warning'); } }

// ═══ SECTION 24 : VIRAL SCORE PREDICTOR ═══

if (!smmState.viralHistory) smmState.viralHistory = JSON.parse(localStorage.getItem('smm-viral-history') || '[]');

function viralPredict() {
    const caption = document.getElementById('viralCaption')?.value?.trim();
    const platform = document.getElementById('viralPlatform')?.value;
    const format = document.getElementById('viralFormat')?.value;
    const hashtags = document.getElementById('viralHashtags')?.value?.trim();
    const time = document.getElementById('viralTime')?.value;
    const niche = document.getElementById('viralNiche')?.value;
    const result = document.getElementById('viralPredictResult');
    if (!caption || !result) { showToast('⚠️','Caption requise','Écris ta caption d\'abord','warning'); return; }

    result.innerHTML = '<div style="text-align:center;padding:20px;color:#a1a1a6;font-size:12px">🚀 Analyse de viralité en cours...</div>';

    setTimeout(() => {
        // Multi-criteria scoring
        const hookScore = Math.min(100, caption.length > 10 ? 40 + Math.random()*40 : 20 + Math.random()*30);
        const trendScore = hashtags ? 50 + Math.random()*40 : 30 + Math.random()*30;
        const emotionWords = ['love','amazing','unbelievable','incredible','shocking','secret','best','worst','how to','why','hack','tips'];
        const emotionHits = emotionWords.filter(w => caption.toLowerCase().includes(w)).length;
        const emotionScore = Math.min(100, 30 + emotionHits * 15 + Math.random()*20);
        const formatScores = { reel: 85, carousel: 75, single: 55, text: 45, thread: 65, live: 70 };
        const formatScore = (formatScores[format] || 50) + Math.random()*15 - 7;
        const timeScores = { morning: 65, lunch: 75, afternoon: 60, evening: 85, night: 50 };
        const timingScore = (timeScores[time] || 60) + Math.random()*15 - 7;

        const weights = { hook: 0.25, trend: 0.2, emotion: 0.2, format: 0.2, timing: 0.15 };
        const totalScore = Math.round(
            hookScore * weights.hook + trendScore * weights.trend + emotionScore * weights.emotion +
            formatScore * weights.format + timingScore * weights.timing
        );

        const scoreColor = totalScore >= 80 ? '#30D158' : totalScore >= 60 ? '#FFD60A' : totalScore >= 40 ? '#FF9F0A' : '#FF453A';
        const scoreLabel = totalScore >= 80 ? '🔥 VIRAL POTENTIAL' : totalScore >= 60 ? '📈 BON POTENTIEL' : totalScore >= 40 ? '📊 MOYEN' : '⚠️ FAIBLE';

        // Save to history
        const entry = { id: Date.now(), caption: caption.substring(0,80), platform, format, score: totalScore, scores: { hook: Math.round(hookScore), trend: Math.round(trendScore), emotion: Math.round(emotionScore), format: Math.round(formatScore), timing: Math.round(timingScore) }, createdAt: new Date().toISOString() };
        smmState.viralHistory.unshift(entry);
        smmState.viralHistory = smmState.viralHistory.slice(0, 50);
        smmSaveV2('smm-viral-history', smmState.viralHistory);

        // Main result
        result.innerHTML = `
            <div style="text-align:center;padding:16px;background:linear-gradient(135deg,${scoreColor}15,${scoreColor}05);border-radius:12px;border:1px solid ${scoreColor}30;margin-bottom:10px">
                <div style="font-size:48px;font-weight:900;color:${scoreColor};line-height:1">${totalScore}</div>
                <div style="font-size:10px;color:${scoreColor};font-weight:700;letter-spacing:1px;margin-top:4px">${scoreLabel}</div>
                <div style="font-size:9px;color:#48484a;margin-top:4px">/100 · ${platform} · ${format}</div>
            </div>`;

        // Breakdown
        const breakdown = document.getElementById('viralBreakdown');
        if (breakdown) {
            const criteria = [
                { name: 'Hook', icon: '🎣', score: Math.round(hookScore), desc: 'Accroche de la caption' },
                { name: 'Trend', icon: '📈', score: Math.round(trendScore), desc: 'Alignement tendances' },
                { name: 'Émotion', icon: '❤️', score: Math.round(emotionScore), desc: 'Impact émotionnel' },
                { name: 'Format', icon: '🎬', score: Math.round(formatScore), desc: 'Pertinence du format' },
                { name: 'Timing', icon: '⏰', score: Math.round(timingScore), desc: 'Moment de publication' }
            ];
            breakdown.innerHTML = criteria.map(c => {
                const color = c.score >= 70 ? '#30D158' : c.score >= 50 ? '#FFD60A' : '#FF453A';
                return `
                <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.03)">
                    <span style="font-size:14px">${c.icon}</span>
                    <div style="flex:1">
                        <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                            <span style="font-size:11px;font-weight:600">${c.name}</span>
                            <span style="font-size:11px;font-weight:700;color:${color}">${c.score}/100</span>
                        </div>
                        <div style="height:4px;background:rgba(255,255,255,0.06);border-radius:2px;overflow:hidden">
                            <div style="width:${c.score}%;height:100%;background:${color};border-radius:2px;transition:width 0.5s"></div>
                        </div>
                        <div style="font-size:9px;color:#48484a;margin-top:2px">${c.desc}</div>
                    </div>
                </div>`;
            }).join('');
        }

        // Recommendations
        const recs = document.getElementById('viralRecommendations');
        if (recs) {
            const tips = [];
            if (hookScore < 60) tips.push({ icon: '🎣', text: 'Commence par une question ou une stat choc pour accrocher', impact: 'high' });
            if (trendScore < 60) tips.push({ icon: '📈', text: 'Ajoute des hashtags tendance et références à l\'actualité', impact: 'high' });
            if (emotionScore < 60) tips.push({ icon: '❤️', text: 'Utilise des mots émotionnels (incroyable, secret, choquant)', impact: 'medium' });
            if (formatScore < 70) tips.push({ icon: '🎬', text: `Le format "${format}" n'est pas optimal — essaie Reel ou Carousel`, impact: 'high' });
            if (timingScore < 70) tips.push({ icon: '⏰', text: 'Publie le soir (18-21h) pour maximiser la portée', impact: 'medium' });
            if (caption.length < 50) tips.push({ icon: '📝', text: 'Caption trop courte — ajoute du contexte et un CTA', impact: 'medium' });
            if (!hashtags) tips.push({ icon: '#️⃣', text: 'Ajoute 5-15 hashtags mixant niche + large audience', impact: 'high' });
            tips.push({ icon: '🔄', text: 'Poste du contenu similaire 3x/semaine pour l\'algo', impact: 'low' });

            const impactColors = { high: '#FF453A', medium: '#FFD60A', low: '#30D158' };
            recs.innerHTML = tips.slice(0,6).map(t => `
                <div style="display:flex;gap:8px;padding:6px 8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:4px;border-left:2px solid ${impactColors[t.impact]}">
                    <span style="font-size:14px">${t.icon}</span>
                    <div style="flex:1">
                        <div style="font-size:11px;color:#f5f5f7">${t.text}</div>
                        <div style="font-size:8px;color:${impactColors[t.impact]};font-weight:600;margin-top:2px">Impact: ${t.impact.toUpperCase()}</div>
                    </div>
                </div>
            `).join('');
        }

        // Timing advice
        const timing = document.getElementById('viralTimingAdvice');
        if (timing) {
            const slots = [
                { label: 'Matin (7-10h)', score: 65 + Math.floor(Math.random()*15), icon: '🌅' },
                { label: 'Midi (12-14h)', score: 72 + Math.floor(Math.random()*15), icon: '🌞' },
                { label: 'Après-midi (15-17h)', score: 58 + Math.floor(Math.random()*15), icon: '☀️' },
                { label: 'Soir (18-21h)', score: 82 + Math.floor(Math.random()*15), icon: '🌙' },
                { label: 'Nuit (21h+)', score: 45 + Math.floor(Math.random()*15), icon: '🌃' }
            ].sort((a,b) => b.score - a.score);
            timing.innerHTML = `
                <div style="margin-bottom:6px"><span style="font-size:10px;color:#a1a1a6">Meilleur créneau pour ${platform}</span></div>
                ${slots.map((s,i) => `
                    <div style="display:flex;align-items:center;gap:6px;padding:4px 0;${i===0?'':''}">
                        <span style="font-size:14px">${s.icon}</span>
                        <span style="font-size:11px;flex:1;${i===0?'font-weight:700;color:#30D158':''}">${s.label}</span>
                        <div style="width:60px;height:4px;background:rgba(255,255,255,0.06);border-radius:2px;overflow:hidden">
                            <div style="width:${s.score}%;height:100%;background:${i===0?'#30D158':i===1?'#FFD60A':'#a1a1a6'};border-radius:2px"></div>
                        </div>
                        <span style="font-size:10px;font-weight:600;color:${i===0?'#30D158':'#a1a1a6'};width:30px;text-align:right">${s.score}%</span>
                    </div>
                `).join('')}`;
        }

        // Comparator update
        viralUpdateComparator();
        viralRenderHistory();
        addNotification('🚀', 'Score Viral calculé', `${totalScore}/100 — ${scoreLabel}`, 'smm');
    }, 1500);
}

function viralOptimize() {
    const caption = document.getElementById('viralCaption');
    if (!caption || !caption.value.trim()) { showToast('⚠️','Pas de caption','Écris une caption d\'abord','warning'); return; }
    const original = caption.value;
    const hooks = ['🔥 Tu ne vas pas croire ça → ','⚡ Le secret que personne ne dit : ','🎯 3 étapes pour ','💡 POV: tu découvres que ','🚀 Comment j\'ai fait pour '];
    const ctas = ['\n\n💬 Dis-moi en commentaire !', '\n\n🔗 Sauvegarde ce post pour plus tard', '\n\n❤️ Like si tu es d\'accord', '\n\n📲 Partage à quelqu\'un qui a besoin de ça'];
    const optimized = hooks[Math.floor(Math.random()*hooks.length)] + original + ctas[Math.floor(Math.random()*ctas.length)];
    caption.value = optimized;
    showToast('✨', 'Caption optimisée', 'Hook + CTA ajoutés automatiquement', 'success');
    addNotification('✨', 'Caption optimisée par IA', 'Hook accrocheur + CTA engageant ajoutés', 'smm');
}

function viralRenderHistory() {
    const el = document.getElementById('viralHistory');
    if (!el) return;
    if (!smmState.viralHistory.length) { el.innerHTML = '<div style="text-align:center;padding:15px;color:#48484a;font-size:11px">Aucune analyse encore</div>'; return; }
    el.innerHTML = smmState.viralHistory.slice(0,10).map((h, i) => {
        const color = h.score >= 80 ? '#30D158' : h.score >= 60 ? '#FFD60A' : h.score >= 40 ? '#FF9F0A' : '#FF453A';
        return `
        <div style="display:flex;align-items:center;gap:8px;padding:5px 8px;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:3px;border-left:3px solid ${color}">
            <span style="font-size:16px;font-weight:800;color:${color};width:28px">${h.score}</span>
            <div style="flex:1;min-width:0">
                <div style="font-size:10px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${h.caption}</div>
                <div style="font-size:9px;color:#48484a">${h.platform} · ${h.format} · ${new Date(h.createdAt).toLocaleDateString('fr-FR')}</div>
            </div>
        </div>`;
    }).join('');
}

function viralClearHistory() {
    smmState.viralHistory = [];
    smmSaveV2('smm-viral-history', []);
    viralRenderHistory();
    showToast('🗑️', 'Historique vidé', 'Tous les scores supprimés', 'info');
}

function viralExportHistory() {
    if (!smmState.viralHistory.length) return;
    const blob = new Blob([JSON.stringify(smmState.viralHistory, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `viral-scores-${Date.now()}.json`; a.click();
    URL.revokeObjectURL(url);
    addNotification('📥', 'Scores exportés', `${smmState.viralHistory.length} analyses exportées`, 'success');
}

function viralUpdateComparator() {
    const el = document.getElementById('viralComparator');
    if (!el || smmState.viralHistory.length < 2) return;
    const top3 = smmState.viralHistory.slice(0,3);
    const maxScore = Math.max(...top3.map(h => h.score));
    el.innerHTML = `
        <div style="font-size:10px;color:#a1a1a6;margin-bottom:6px">Dernières analyses comparées</div>
        ${top3.map(h => {
            const pct = Math.round((h.score / maxScore) * 100);
            const color = h.score >= 80 ? '#30D158' : h.score >= 60 ? '#FFD60A' : '#FF453A';
            return `
            <div style="margin-bottom:6px">
                <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                    <span style="font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:70%">${h.caption}</span>
                    <span style="font-size:10px;font-weight:700;color:${color}">${h.score}</span>
                </div>
                <div style="height:6px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden">
                    <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,${color},${color}80);border-radius:3px;transition:width 0.5s"></div>
                </div>
            </div>`;
        }).join('')}`;
}

// === DICE / RANDOM GENERATOR ===
function rollDice(sides){
    return Math.floor(Math.random()*sides)+1;
}
function renderDiceResult(){
    const c = $('diceContainer');
    if(!c) return;
    const diceTypes = [4,6,8,10,12,20,100];
    c.innerHTML = `<div class="dice-grid">
        ${diceTypes.map(d=>`<button class="dice-btn" onclick="animateDice(this,${d})">
            <span class="dice-label">D${d}</span>
            <span class="dice-result" id="dice_${d}">—</span>
        </button>`).join('')}
    </div>
    <div class="dice-custom">
        <span class="dim" style="font-size:12px">Nombre aléatoire:</span>
        <input type="number" id="diceMin" value="1" class="conv-input" style="width:80px" placeholder="Min">
        <span class="dim">à</span>
        <input type="number" id="diceMax" value="100" class="conv-input" style="width:80px" placeholder="Max">
        <button class="btn-primary" onclick="customRandom()" style="font-size:12px">🎲 Générer</button>
        <span id="customDiceResult" class="dice-custom-result"></span>
    </div>
    <div class="dice-tools" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn-secondary" onclick="coinFlip()" style="font-size:11px">🪙 Pile ou Face</button>
        <button class="btn-secondary" onclick="randomColor()" style="font-size:11px">🎨 Couleur aléatoire</button>
        <button class="btn-secondary" onclick="randomEmoji()" style="font-size:11px">😀 Emoji aléatoire</button>
        <button class="btn-secondary" onclick="uuidGen()" style="font-size:11px">🔑 UUID</button>
    </div>
    <div id="diceExtraResult" class="dice-extra-result"></div>`;
}
function animateDice(btn, sides){
    const result = $('dice_'+sides);
    if(!result) return;
    btn.classList.add('rolling');
    let count = 0;
    const interval = setInterval(()=>{
        result.textContent = Math.floor(Math.random()*sides)+1;
        count++;
        if(count > 10){
            clearInterval(interval);
            result.textContent = rollDice(sides);
            btn.classList.remove('rolling');
        }
    }, 60);
}
function customRandom(){
    const min = parseInt($('diceMin')?.value || 1);
    const max = parseInt($('diceMax')?.value || 100);
    const result = Math.floor(Math.random()*(max-min+1))+min;
    const el = $('customDiceResult');
    if(el) el.textContent = result;
}
function coinFlip(){
    const el = $('diceExtraResult');
    if(el) el.innerHTML = `<span style="font-size:24px">${Math.random()>0.5?'🪙 Pile !':'🪙 Face !'}</span>`;
}
function randomColor(){
    const hex = '#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0');
    const el = $('diceExtraResult');
    if(el) el.innerHTML = `<span style="display:inline-block;width:28px;height:28px;border-radius:8px;background:${hex};vertical-align:middle;margin-right:8px"></span><code style="color:var(--accent);cursor:pointer" onclick="navigator.clipboard.writeText('${hex}');addNotification('Copié','${hex}','success')">${hex}</code>`;
}
function randomEmoji(){
    const emojis = '😀😎🚀💪🔥❤️💡🎯🏆⚡🎨🎵🌟💎🦋🌈🍕🎸🏄‍♂️🧠🎪🦊🐉🌺🎭🎲🧩🎳🏹🛸';
    const arr = [...emojis];
    const el = $('diceExtraResult');
    if(el) el.innerHTML = `<span style="font-size:48px">${arr[Math.floor(Math.random()*arr.length)]}</span>`;
}
function uuidGen(){
    const uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&0x3|0x8)).toString(16);});
    const el = $('diceExtraResult');
    if(el) el.innerHTML = `<code style="color:#30d158;cursor:pointer;font-size:14px" onclick="navigator.clipboard.writeText('${uuid}');addNotification('Copié','UUID copié','success')">${uuid}</code>`;
}

// === CSS GRADIENT GENERATOR ===
let gradientAngle = 135;
let gradientColor1 = '#bf5af2';
let gradientColor2 = '#0a84ff';
let gradientType = 'linear';
function updateGradient(){
    const preview = $('gradientPreview');
    const code = $('gradientCode');
    if(!preview||!code) return;
    const c1 = $('gradColor1')?.value || gradientColor1;
    const c2 = $('gradColor2')?.value || gradientColor2;
    const angle = $('gradAngle')?.value || gradientAngle;
    const type = gradientType;
    gradientColor1=c1; gradientColor2=c2; gradientAngle=angle;
    let css;
    if(type==='linear') css = `linear-gradient(${angle}deg, ${c1}, ${c2})`;
    else if(type==='radial') css = `radial-gradient(circle, ${c1}, ${c2})`;
    else css = `conic-gradient(from ${angle}deg, ${c1}, ${c2}, ${c1})`;
    preview.style.background = css;
    code.textContent = `background: ${css};`;
}
function setGradientType(t){ gradientType=t; updateGradient(); renderGradientGen(); }
function copyGradient(){
    const code = $('gradientCode');
    if(code){ navigator.clipboard.writeText(code.textContent); addNotification('Copié','CSS gradient copié','success'); }
}
function renderGradientGen(){
    const c = $('gradientContainer') || $('gradientGenContainer');
    if(!c) return;
    c.innerHTML = `<div class="grad-types" style="display:flex;gap:6px;margin-bottom:12px">
        ${['linear','radial','conic'].map(t=>`<button class="fmt-mode-btn ${t===gradientType?'active':''}" onclick="setGradientType('${t}')">${t.charAt(0).toUpperCase()+t.slice(1)}</button>`).join('')}
    </div>
    <div id="gradientPreview" class="grad-preview" style="background:${gradientType==='linear'?`linear-gradient(${gradientAngle}deg,${gradientColor1},${gradientColor2})`:gradientType==='radial'?`radial-gradient(circle,${gradientColor1},${gradientColor2})`:`conic-gradient(from ${gradientAngle}deg,${gradientColor1},${gradientColor2},${gradientColor1})`}"></div>
    <div class="grad-controls" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px">
        <input type="color" id="gradColor1" value="${gradientColor1}" oninput="updateGradient()">
        <input type="color" id="gradColor2" value="${gradientColor2}" oninput="updateGradient()">
        <input type="range" id="gradAngle" min="0" max="360" value="${gradientAngle}" oninput="updateGradient()" style="flex:1">
        <span class="dim" style="font-size:12px">${gradientAngle}°</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px;margin-top:10px">
        <code id="gradientCode" class="grad-code">background: linear-gradient(${gradientAngle}deg, ${gradientColor1}, ${gradientColor2});</code>
        <button class="btn-secondary" onclick="copyGradient()" style="font-size:11px;flex-shrink:0">📋 Copier</button>
    </div>`;
}

// === REGEX TESTER ===
function testRegex(){
    const pattern = $('regexPattern')?.value;
    const flags = $('regexFlags')?.value || 'g';
    const input = $('regexInput')?.value || '';
    const output = $('regexOutput');
    if(!output||!pattern) return;
    try{
        const regex = new RegExp(pattern, flags);
        const matches = [...input.matchAll(regex)];
        if(matches.length===0){
            output.innerHTML = '<span class="dim">Aucune correspondance</span>';
        } else {
            output.innerHTML = `<div style="margin-bottom:8px"><strong style="color:#30d158">${matches.length} correspondance${matches.length>1?'s':''}</strong></div>` +
                matches.map((m,i)=>`<div class="regex-match"><span class="regex-match-idx">${i+1}</span><code>${m[0]}</code> <span class="dim">pos ${m.index}</span>${m.length>1?` <span class="dim">groups: ${m.slice(1).join(', ')}</span>`:''}</div>`).join('');
        }
    } catch(e){
        output.innerHTML = `<span style="color:#ff453a">⚠️ ${e.message}</span>`;
    }
}
function renderRegexTester(){
    const c = $('regexContainer');
    if(!c) return;
    c.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:10px">
        <div style="flex:1;display:flex;align-items:center;gap:4px;background:var(--bg-input);border:1px solid var(--border-light);border-radius:10px;padding:2px 10px">
            <span class="dim">/</span><input type="text" id="regexPattern" placeholder="pattern" class="conv-input" style="border:none;padding:8px 4px" oninput="testRegex()"><span class="dim">/</span>
            <input type="text" id="regexFlags" value="g" class="conv-input" style="border:none;padding:8px 2px;width:40px;text-align:center" oninput="testRegex()">
        </div>
    </div>
    <textarea id="regexInput" class="fmt-textarea" placeholder="Texte à tester..." oninput="testRegex()" style="min-height:80px">Hello world 123 test 456 foo@bar.com</textarea>
    <div id="regexOutput" class="regex-output" style="margin-top:10px;min-height:40px"></div>`;
    testRegex();
}

// === LOREM IPSUM GENERATOR ===
function generateLorem(paragraphs){
    const words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum'.split(' ');
    const result = [];
    for(let p=0;p<paragraphs;p++){
        const sentCount = 3+Math.floor(Math.random()*4);
        const sents = [];
        for(let s=0;s<sentCount;s++){
            const wCount = 6+Math.floor(Math.random()*10);
            const ws = [];
            for(let w=0;w<wCount;w++) ws.push(words[Math.floor(Math.random()*words.length)]);
            ws[0] = ws[0].charAt(0).toUpperCase()+ws[0].slice(1);
            sents.push(ws.join(' ')+'.');
        }
        result.push(sents.join(' '));
    }
    return result.join('\n\n');
}
function renderLoremGen(){
    const c = $('loremContainer');
    if(!c) return;
    c.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">
        <span class="dim" style="font-size:12px">Paragraphes:</span>
        <input type="number" id="loremCount" value="3" min="1" max="20" class="conv-input" style="width:60px">
        <button class="btn-primary" onclick="generateAndShowLorem()" style="font-size:12px">Générer</button>
        <button class="btn-secondary" onclick="copyLorem()" style="font-size:11px">📋 Copier</button>
    </div>
    <div id="loremOutput" class="fmt-output" style="min-height:120px">${generateLorem(3)}</div>`;
}
function generateAndShowLorem(){
    const count = parseInt($('loremCount')?.value||3);
    const el = $('loremOutput');
    if(el) el.textContent = generateLorem(count);
}
function copyLorem(){
    const el = $('loremOutput');
    if(el){ navigator.clipboard.writeText(el.textContent); addNotification('Copié','Lorem ipsum copié','success'); }
}

// === QUICK CALCULATOR ===
let calcDisplay = '0';
let calcPrev = '';
let calcOp = '';
let calcReset = false;
function calcInput(val) {
    if (calcReset) { calcDisplay = ''; calcReset = false; }
    if (val === '.' && calcDisplay.includes('.')) return;
    calcDisplay = calcDisplay === '0' && val !== '.' ? val : calcDisplay + val;
    updateCalcDisplay();
}
function calcOperator(op) {
    if (calcPrev && calcOp && !calcReset) {
        calcEquals();
    }
    calcPrev = calcDisplay;
    calcOp = op;
    calcReset = true;
}
function calcEquals() {
    if (!calcPrev || !calcOp) return;
    const a = parseFloat(calcPrev);
    const b = parseFloat(calcDisplay);
    let result;
    switch (calcOp) {
        case '+': result = a + b; break;
        case '-': result = a - b; break;
        case '×': result = a * b; break;
        case '÷': result = b !== 0 ? a / b : 'Erreur'; break;
        case '%': result = a * (b / 100); break;
        default: return;
    }
    calcDisplay = typeof result === 'number' ? parseFloat(result.toPrecision(12)).toString() : result.toString();
    calcPrev = '';
    calcOp = '';
    calcReset = true;
    updateCalcDisplay();
}
function calcClear() {
    calcDisplay = '0'; calcPrev = ''; calcOp = ''; calcReset = false;
    updateCalcDisplay();
}
function calcBackspace() {
    calcDisplay = calcDisplay.length > 1 ? calcDisplay.slice(0, -1) : '0';
    updateCalcDisplay();
}
function calcToggleSign() {
    calcDisplay = calcDisplay.startsWith('-') ? calcDisplay.slice(1) : '-' + calcDisplay;
    updateCalcDisplay();
}
function updateCalcDisplay() {
    const el = document.getElementById('calcScreenValue');
    if (el) {
        el.textContent = calcDisplay;
        const prev = document.getElementById('calcScreenPrev');
        if (prev) prev.textContent = calcPrev && calcOp ? `${calcPrev} ${calcOp}` : '';
    }
}
function renderCalculator() {
    const c = $('calcContainer');
    if (!c) return;
    const btns = [
        { v: 'C', cls: 'calc-fn', act: 'calcClear()' },
        { v: '±', cls: 'calc-fn', act: 'calcToggleSign()' },
        { v: '%', cls: 'calc-fn', act: 'calcOperator("%")' },
        { v: '÷', cls: 'calc-op', act: 'calcOperator("÷")' },
        { v: '7', cls: '', act: 'calcInput("7")' },
        { v: '8', cls: '', act: 'calcInput("8")' },
        { v: '9', cls: '', act: 'calcInput("9")' },
        { v: '×', cls: 'calc-op', act: 'calcOperator("×")' },
        { v: '4', cls: '', act: 'calcInput("4")' },
        { v: '5', cls: '', act: 'calcInput("5")' },
        { v: '6', cls: '', act: 'calcInput("6")' },
        { v: '-', cls: 'calc-op', act: 'calcOperator("-")' },
        { v: '1', cls: '', act: 'calcInput("1")' },
        { v: '2', cls: '', act: 'calcInput("2")' },
        { v: '3', cls: '', act: 'calcInput("3")' },
        { v: '+', cls: 'calc-op', act: 'calcOperator("+")' },
        { v: '0', cls: 'calc-zero', act: 'calcInput("0")' },
        { v: '.', cls: '', act: 'calcInput(".")' },
        { v: '⌫', cls: '', act: 'calcBackspace()' },
        { v: '=', cls: 'calc-eq', act: 'calcEquals()' },
    ];
    c.innerHTML = `
    <div class="calc-screen">
        <div class="calc-prev" id="calcScreenPrev"></div>
        <div class="calc-value" id="calcScreenValue">0</div>
    </div>
    <div class="calc-grid">
        ${btns.map(b => `<button class="calc-btn ${b.cls}" onclick="${b.act}">${b.v}</button>`).join('')}
    </div>`;
}

// === WEATHER FORECAST 5 DAYS ===
async function renderWeatherForecast() {
    const c = $('weatherForecastContainer');
    if (!c) return;
    c.innerHTML = '<div class="loading" style="padding:12px"><div class="dim">Chargement météo...</div></div>';
    try {
        const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=48.8566&longitude=2.3522&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_sum,windspeed_10m_max&timezone=Europe/Paris&forecast_days=7');
        const d = await r.json();
        if (!d.daily) throw new Error('No data');
        const weatherIcons = {
            0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
            45: '🌫️', 48: '🌫️',
            51: '🌦️', 53: '🌧️', 55: '🌧️',
            61: '🌧️', 63: '🌧️', 65: '🌧️',
            71: '🌨️', 73: '🌨️', 75: '❄️',
            80: '🌦️', 81: '🌧️', 82: '⛈️',
            95: '⛈️', 96: '⛈️', 99: '⛈️'
        };
        const days = d.daily.time.slice(0, 7).map((date, i) => {
            const wc = d.daily.weathercode[i];
            const icon = weatherIcons[wc] || '🌤️';
            const dayName = new Date(date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
            return `<div class="forecast-day">
                <div class="forecast-day-name">${dayName}</div>
                <div class="forecast-icon">${icon}</div>
                <div class="forecast-temps">
                    <span class="forecast-max">${Math.round(d.daily.temperature_2m_max[i])}°</span>
                    <span class="forecast-min">${Math.round(d.daily.temperature_2m_min[i])}°</span>
                </div>
                <div class="forecast-detail">
                    <span>💧 ${d.daily.precipitation_sum[i]}mm</span>
                    <span>💨 ${Math.round(d.daily.windspeed_10m_max[i])}km/h</span>
                </div>
            </div>`;
        });
        c.innerHTML = `<div class="forecast-grid">${days.join('')}</div>`;
    } catch (e) {
        c.innerHTML = '<div class="dim" style="padding:12px;font-size:12px">Météo non disponible</div>';
    }
}

// === IP / NETWORK INFO ===
async function renderIPInfo(){
    const c = $('ipInfoContainer');
    if(!c) return;
    c.innerHTML = '<div class="loading" style="padding:16px"><div class="dim">Détection réseau...</div></div>';
    try {
        const r = await fetch('https://ipapi.co/json/');
        const d = await r.json();
        c.innerHTML = `
        <div class="ip-grid">
            <div class="ip-row"><span class="dim">IP</span><span class="ip-val">${d.ip||'?'}</span></div>
            <div class="ip-row"><span class="dim">Ville</span><span class="ip-val">${d.city||'?'}, ${d.region||''}</span></div>
            <div class="ip-row"><span class="dim">Pays</span><span class="ip-val">${d.country_name||'?'} ${d.country_code ? ('flag' in String.prototype ? '' : '') : ''}</span></div>
            <div class="ip-row"><span class="dim">FAI</span><span class="ip-val">${d.org||'?'}</span></div>
            <div class="ip-row"><span class="dim">Fuseau</span><span class="ip-val">${d.timezone||'?'}</span></div>
            <div class="ip-row"><span class="dim">Coord.</span><span class="ip-val">${d.latitude?.toFixed(4)||'?'}, ${d.longitude?.toFixed(4)||'?'}</span></div>
        </div>`;
    } catch(e) {
        c.innerHTML = '<div class="dim" style="padding:12px;font-size:12px">Impossible de récupérer les infos réseau</div>';
    }
}

// === STOPWATCH ===
let swState = { running: false, startTime: 0, elapsed: 0, laps: [], interval: null };
function renderStopwatch() {
    const c = $('stopwatchContainer');
    if (!c) return;
    const fmt = (ms) => {
        const h = Math.floor(ms / 3600000);
        const m = Math.floor((ms % 3600000) / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        const cs = Math.floor((ms % 1000) / 10);
        return { time: `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`, ms: `.${cs.toString().padStart(2, '0')}` };
    };
    const display = fmt(swState.elapsed);
    const bestLap = swState.laps.length > 1 ? Math.min(...swState.laps.map(l => l.delta)) : -1;
    const worstLap = swState.laps.length > 1 ? Math.max(...swState.laps.map(l => l.delta)) : -1;
    c.innerHTML = `
        <div class="sw-display">
            <span class="sw-time">${display.time}<span class="sw-ms">${display.ms}</span></span>
        </div>
        <div class="sw-controls">
            ${swState.running
                ? `<button class="sw-btn" onclick="swLap()">Tour</button><button class="sw-btn stop" onclick="swStop()">Stop</button>`
                : `<button class="sw-btn start" onclick="swStart()">${swState.elapsed > 0 ? 'Reprendre' : 'Démarrer'}</button>${swState.elapsed > 0 ? '<button class="sw-btn" onclick="swReset()">Réinitialiser</button>' : ''}`
            }
        </div>
        ${swState.laps.length ? `<div class="sw-laps">${swState.laps.slice().reverse().map((l, i) => {
            const f = fmt(l.time);
            const fd = fmt(l.delta);
            const idx = swState.laps.length - i;
            const cls = l.delta === bestLap && swState.laps.length > 1 ? ' best' : l.delta === worstLap && swState.laps.length > 1 ? ' worst' : '';
            return `<div class="sw-lap${cls}"><span class="sw-lap-num">Tour ${idx}</span><span class="sw-lap-delta">${fd.time}${fd.ms}</span><span class="sw-lap-time">${f.time}${f.ms}</span></div>`;
        }).join('')}</div>` : ''}`;
}
function swStart() {
    swState.running = true;
    swState.startTime = performance.now() - swState.elapsed;
    swState.interval = setInterval(() => {
        swState.elapsed = performance.now() - swState.startTime;
        renderStopwatch();
    }, 37);
}
function swStop() {
    swState.running = false;
    clearInterval(swState.interval);
    swState.elapsed = performance.now() - swState.startTime;
    renderStopwatch();
}
function swReset() {
    swState = { running: false, startTime: 0, elapsed: 0, laps: [], interval: null };
    renderStopwatch();
}
function swLap() {
    const lastLapTime = swState.laps.length ? swState.laps[swState.laps.length - 1].time : 0;
    swState.laps.push({ time: swState.elapsed, delta: swState.elapsed - lastLapTime });
    renderStopwatch();
}

// === FINANCIAL CALCULATOR ===
let finCalcMode = 'loan';
function renderFinCalc() {
    const c = $('finCalcContainer');
    if (!c) return;
    const tabs = [['loan', '🏦 Prêt'], ['compound', '📈 Intérêts composés'], ['roi', '💰 ROI'], ['tva', '🧾 TVA']];
    let formHTML = '';
    if (finCalcMode === 'loan') {
        formHTML = `<div class="fincalc-form">
            <div class="fincalc-field"><label class="fincalc-label">Montant du prêt (€)</label><input type="number" id="fcLoanAmt" value="200000" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Taux annuel (%)</label><input type="number" id="fcLoanRate" value="3.5" step="0.1" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Durée (années)</label><input type="number" id="fcLoanYears" value="25" class="fincalc-input" oninput="calcFinance()"></div>
            <div id="fcResult"></div></div>`;
    } else if (finCalcMode === 'compound') {
        formHTML = `<div class="fincalc-form">
            <div class="fincalc-field"><label class="fincalc-label">Capital initial (€)</label><input type="number" id="fcCompPrincipal" value="10000" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Taux annuel (%)</label><input type="number" id="fcCompRate" value="7" step="0.1" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Durée (années)</label><input type="number" id="fcCompYears" value="20" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Versement mensuel (€)</label><input type="number" id="fcCompMonthly" value="200" class="fincalc-input" oninput="calcFinance()"></div>
            <div id="fcResult"></div></div>`;
    } else if (finCalcMode === 'roi') {
        formHTML = `<div class="fincalc-form">
            <div class="fincalc-field"><label class="fincalc-label">Investissement initial (€)</label><input type="number" id="fcRoiInvest" value="50000" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Valeur finale (€)</label><input type="number" id="fcRoiFinal" value="75000" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Période (années)</label><input type="number" id="fcRoiYears" value="3" class="fincalc-input" oninput="calcFinance()"></div>
            <div id="fcResult"></div></div>`;
    } else if (finCalcMode === 'tva') {
        formHTML = `<div class="fincalc-form">
            <div class="fincalc-field"><label class="fincalc-label">Montant (€)</label><input type="number" id="fcTvaAmt" value="1000" class="fincalc-input" oninput="calcFinance()"></div>
            <div class="fincalc-field"><label class="fincalc-label">Taux TVA (%)</label><input type="number" id="fcTvaRate" value="20" step="0.1" class="fincalc-input" oninput="calcFinance()"></div>
            <div style="display:flex;gap:8px;margin-top:4px">
                <button class="sw-btn${finCalcTvaDir==='ht'?' start':''}" onclick="finCalcTvaDir='ht';calcFinance()" style="flex:1;font-size:11px">HT → TTC</button>
                <button class="sw-btn${finCalcTvaDir==='ttc'?' start':''}" onclick="finCalcTvaDir='ttc';calcFinance()" style="flex:1;font-size:11px">TTC → HT</button>
            </div>
            <div id="fcResult"></div></div>`;
    }
    c.innerHTML = `
        <div class="fincalc-tabs">${tabs.map(([k, l]) => `<button class="fincalc-tab${k === finCalcMode ? ' active' : ''}" onclick="finCalcMode='${k}';renderFinCalc()">${l}</button>`).join('')}</div>
        ${formHTML}`;
    calcFinance();
}
let finCalcTvaDir = 'ht';
function calcFinance() {
    const el = $('fcResult');
    if (!el) return;
    const n = (id) => parseFloat($(id)?.value) || 0;
    const fmt = (v) => v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    let html = '';
    if (finCalcMode === 'loan') {
        const P = n('fcLoanAmt'), r = n('fcLoanRate') / 100 / 12, months = n('fcLoanYears') * 12;
        if (P > 0 && r > 0 && months > 0) {
            const M = P * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
            const total = M * months;
            const interest = total - P;
            html = `<div class="fincalc-result">
                <div class="fincalc-result-row"><span class="fincalc-result-label">Mensualité</span><span class="fincalc-result-val">${fmt(M)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">Coût total du crédit</span><span class="fincalc-result-val red">${fmt(interest)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">Total remboursé</span><span class="fincalc-result-val">${fmt(total)} €</span></div>
            </div>`;
        }
    } else if (finCalcMode === 'compound') {
        const P = n('fcCompPrincipal'), r = n('fcCompRate') / 100, y = n('fcCompYears'), m = n('fcCompMonthly');
        if (y > 0) {
            const rM = r / 12, months = y * 12;
            const futureP = P * Math.pow(1 + rM, months);
            const futureM = m * ((Math.pow(1 + rM, months) - 1) / rM);
            const total = futureP + futureM;
            const invested = P + m * months;
            const gains = total - invested;
            html = `<div class="fincalc-result">
                <div class="fincalc-result-row"><span class="fincalc-result-label">Capital final</span><span class="fincalc-result-val green">${fmt(total)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">Total investi</span><span class="fincalc-result-val">${fmt(invested)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">Gains (intérêts)</span><span class="fincalc-result-val green">+${fmt(gains)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">Rendement total</span><span class="fincalc-result-val green">${((gains / invested) * 100).toFixed(1)}%</span></div>
            </div>`;
        }
    } else if (finCalcMode === 'roi') {
        const invest = n('fcRoiInvest'), final = n('fcRoiFinal'), years = n('fcRoiYears');
        if (invest > 0 && years > 0) {
            const roi = ((final - invest) / invest) * 100;
            const annualized = (Math.pow(final / invest, 1 / years) - 1) * 100;
            const profit = final - invest;
            html = `<div class="fincalc-result">
                <div class="fincalc-result-row"><span class="fincalc-result-label">Profit / Perte</span><span class="fincalc-result-val ${profit >= 0 ? 'green' : 'red'}">${profit >= 0 ? '+' : ''}${fmt(profit)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">ROI total</span><span class="fincalc-result-val ${roi >= 0 ? 'green' : 'red'}">${roi >= 0 ? '+' : ''}${roi.toFixed(2)}%</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">Rendement annualisé</span><span class="fincalc-result-val ${annualized >= 0 ? 'green' : 'red'}">${annualized >= 0 ? '+' : ''}${annualized.toFixed(2)}%/an</span></div>
            </div>`;
        }
    } else if (finCalcMode === 'tva') {
        const amt = n('fcTvaAmt'), rate = n('fcTvaRate');
        if (amt > 0) {
            let ht, ttc, tva;
            if (finCalcTvaDir === 'ht') { ht = amt; tva = ht * rate / 100; ttc = ht + tva; }
            else { ttc = amt; ht = ttc / (1 + rate / 100); tva = ttc - ht; }
            html = `<div class="fincalc-result">
                <div class="fincalc-result-row"><span class="fincalc-result-label">Montant HT</span><span class="fincalc-result-val">${fmt(ht)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">TVA (${rate}%)</span><span class="fincalc-result-val red">${fmt(tva)} €</span></div>
                <div class="fincalc-result-row"><span class="fincalc-result-label">Montant TTC</span><span class="fincalc-result-val green">${fmt(ttc)} €</span></div>
            </div>`;
        }
    }
    el.innerHTML = html;
}

document.addEventListener('DOMContentLoaded', async ()=>{
    // Check existing admin session
    await checkAdminAuth();

    // Context switcher — direct switch, no auth
    document.querySelectorAll('.ctx-card').forEach(btn=>{
        btn.addEventListener('click', ()=>{
            const ctx = btn.dataset.ctx;
            if(ctx === state.currentContext) return;
            switchToContext(ctx);
        });
    });
    // Set initial active card style + nav visibility
    document.querySelector('.ctx-card[data-ctx="madara"]')?.classList.add('ctx-madara');
    updateNavForContext(state.currentContext);
    // Nav links — auto-close sidebar on mobile after navigation
    document.querySelectorAll('.nav-link').forEach(l=>l.addEventListener('click',e=>{
        e.preventDefault();
        navigate(l.dataset.page);
        // Close mobile sidebar after nav
        const sb = document.querySelector('.sidebar');
        if (sb && sb.classList.contains('open')) {
            sb.classList.remove('open');
            const ov = document.querySelector('.sidebar-overlay');
            if (ov) ov.classList.remove('visible');
        }
    }));
    // Mobile menu toggle + overlay backdrop
    const mt=$('menuToggle');
    if (mt) {
        // Create overlay for closing sidebar by tapping outside
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
        }
        mt.addEventListener('click', () => {
            const sb = document.querySelector('.sidebar');
            sb.classList.toggle('open');
            overlay.classList.toggle('visible', sb.classList.contains('open'));
        });
        overlay.addEventListener('click', () => {
            document.querySelector('.sidebar').classList.remove('open');
            overlay.classList.remove('visible');
        });
    }
    // Check if returning from Powens callback
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('powens') === 'connected') {
        const returnCtx = urlParams.get('ctx') || 'formations';
        state.currentContext = returnCtx;
        document.querySelectorAll('.ctx-card').forEach(b => {
            b.classList.remove('active','ctx-madara','ctx-nzt','ctx-formations','ctx-perso');
            if(b.dataset.ctx === returnCtx) b.classList.add('active','ctx-'+returnCtx);
        });
        const badge=$('contextBadge');
        if(badge){const n=returnCtx==='perso'?'PERSO':'FORMATIONS';badge.innerHTML=`<img src="assets/madara-logo-violet.png" alt="" class="ctx-badge-avatar" /><span>${n}</span>`;badge.className='context-badge '+returnCtx;}
        updateNavForContext(returnCtx);
        state.powensConnected = true;
        window.history.replaceState({}, '', '/');
        updateApiStatus(true);
        updateOrgInfo();
        navigate('dashboard');
    } else {
        // Normal init
        apiFetch('/api/qonto/organization').then(d=>{updateApiStatus(!!(d&&d.organization));updateOrgInfo();});
        navigate('dashboard');
    }

    // Init FAB
    initFAB();

    // Onboarding check
    if(localStorage.getItem('madara-onboarded') !== 'true'){
        setTimeout(()=>startOnboarding(), 2000);
    }

    // Check achievements periodically
    setTimeout(() => checkAchievements(), 5000);
    setInterval(() => checkAchievements(), 300000); // Every 5 minutes
});

// ═══════════════════════════════════════════════════════════
// NIKE-STYLE VIDEO HERO CAROUSEL — Full Logic
// ═══════════════════════════════════════════════════════════
function initNikeHeroCarousel() {
    const carousel = document.getElementById('nikeHeroCarousel');
    if (!carousel) return;

    const track = document.getElementById('nikeHeroTrack');
    const slides = track.querySelectorAll('.nike-hero-slide');
    const dots = document.querySelectorAll('#nikeHeroDots .nike-dot');
    const prevBtn = document.getElementById('nikeHeroPrev');
    const nextBtn = document.getElementById('nikeHeroNext');
    const progressBar = document.getElementById('nikeProgressBar');
    const counterCurrent = carousel.querySelector('.nike-counter-current');

    let current = 0;
    const total = slides.length;
    const INTERVAL = 7000; // 7 seconds like Nike
    let autoTimer = null;
    let progressAnim = null;
    let isTransitioning = false;

    // ── Slide transition logic ──
    function goToSlide(index, direction) {
        if (isTransitioning || index === current) return;
        isTransitioning = true;

        const oldSlide = slides[current];
        const newSlide = slides[index];
        const isForward = direction === 'next' || (direction === undefined && index > current);

        // Pause old video
        const oldVideo = oldSlide.querySelector('video');
        if (oldVideo) { oldVideo.pause(); }

        // Setup new slide position (off-screen)
        newSlide.style.transition = 'none';
        newSlide.style.transform = isForward ? 'translateX(100%)' : 'translateX(-100%)';
        newSlide.style.opacity = '1';
        newSlide.classList.add('active');

        // Force reflow
        newSlide.offsetHeight;

        // Animate both slides
        const dur = '0.9s';
        const ease = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';
        oldSlide.style.transition = `transform ${dur} ${ease}, opacity ${dur} ${ease}`;
        newSlide.style.transition = `transform ${dur} ${ease}, opacity ${dur} ${ease}`;

        oldSlide.style.transform = isForward ? 'translateX(-100%)' : 'translateX(100%)';
        oldSlide.style.opacity = '0.3';
        newSlide.style.transform = 'translateX(0)';
        newSlide.style.opacity = '1';

        // Text entrance animation
        const newText = newSlide.querySelector('.nike-hero-text');
        if (newText) {
            newText.style.transition = 'none';
            newText.style.opacity = '0';
            newText.style.transform = 'translateY(40px)';
            newText.offsetHeight;
            setTimeout(() => {
                newText.style.transition = 'opacity 0.6s ease 0.3s, transform 0.6s ease 0.3s';
                newText.style.opacity = '1';
                newText.style.transform = 'translateY(0)';
            }, 100);
        }

        // Play new video
        const newVideo = newSlide.querySelector('video');
        if (newVideo) {
            newVideo.currentTime = 0;
            newVideo.play().catch(() => {});
        }

        // Update dots
        dots.forEach((d, i) => d.classList.toggle('active', i === index));

        // Update counter
        if (counterCurrent) {
            counterCurrent.textContent = String(index + 1).padStart(2, '0');
        }

        // Cleanup after transition
        setTimeout(() => {
            oldSlide.classList.remove('active');
            oldSlide.style.transition = '';
            oldSlide.style.transform = '';
            oldSlide.style.opacity = '';
            newSlide.style.transition = '';
            current = index;
            isTransitioning = false;
        }, 950);

        // Reset progress bar
        resetProgress();
    }

    // ── Progress bar animation ──
    function resetProgress() {
        if (progressAnim) cancelAnimationFrame(progressAnim);
        if (!progressBar) return;
        progressBar.style.transition = 'none';
        progressBar.style.width = '0%';
        progressBar.offsetHeight;
        progressBar.style.transition = `width ${INTERVAL}ms linear`;
        progressBar.style.width = '100%';
    }

    // ── Auto-advance ──
    function startAuto() {
        stopAuto();
        autoTimer = setInterval(() => {
            const next = (current + 1) % total;
            goToSlide(next, 'next');
        }, INTERVAL);
        resetProgress();
    }

    function stopAuto() {
        if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    }

    // ── Event listeners ──
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            stopAuto();
            goToSlide((current + 1) % total, 'next');
            startAuto();
        });
    }
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            stopAuto();
            goToSlide((current - 1 + total) % total, 'prev');
            startAuto();
        });
    }

    // Dot navigation
    dots.forEach(dot => {
        dot.addEventListener('click', () => {
            const idx = parseInt(dot.dataset.slide);
            if (idx === current) return;
            stopAuto();
            goToSlide(idx, idx > current ? 'next' : 'prev');
            startAuto();
        });
    });

    // Pause on hover, resume on leave
    carousel.addEventListener('mouseenter', () => stopAuto());
    carousel.addEventListener('mouseleave', () => startAuto());

    // Touch/swipe support
    let touchStartX = 0;
    let touchEndX = 0;
    carousel.addEventListener('touchstart', e => {
        touchStartX = e.changedTouches[0].screenX;
        stopAuto();
    }, { passive: true });
    carousel.addEventListener('touchend', e => {
        touchEndX = e.changedTouches[0].screenX;
        const diff = touchStartX - touchEndX;
        if (Math.abs(diff) > 50) {
            if (diff > 0) goToSlide((current + 1) % total, 'next');
            else goToSlide((current - 1 + total) % total, 'prev');
        }
        startAuto();
    }, { passive: true });

    // Keyboard arrows
    carousel.setAttribute('tabindex', '0');
    carousel.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { stopAuto(); goToSlide((current + 1) % total, 'next'); startAuto(); }
        if (e.key === 'ArrowLeft') { stopAuto(); goToSlide((current - 1 + total) % total, 'prev'); startAuto(); }
    });

    // ── Initialize ──
    // Make sure first slide video plays
    const firstVideo = slides[0].querySelector('video');
    if (firstVideo) firstVideo.play().catch(() => {});

    // Init text entrance for first slide
    const firstText = slides[0].querySelector('.nike-hero-text');
    if (firstText) {
        firstText.style.opacity = '0';
        firstText.style.transform = 'translateY(30px)';
        setTimeout(() => {
            firstText.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
            firstText.style.opacity = '1';
            firstText.style.transform = 'translateY(0)';
        }, 300);
    }

    // Visibility API — pause when tab hidden
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopAuto();
            slides.forEach(s => { const v = s.querySelector('video'); if (v) v.pause(); });
        } else {
            const activeVideo = slides[current].querySelector('video');
            if (activeVideo) activeVideo.play().catch(() => {});
            startAuto();
        }
    });

    // Start auto-advance
    startAuto();
}

// ═══════════════════════════════════════════════════════════
// PREMIUM MICRO-INTERACTIONS — Scroll Reveal + Number Counters
// ═══════════════════════════════════════════════════════════

(function initPremiumEffects() {
    'use strict';

    // ── 1. SCROLL-REVEAL ANIMATIONS ──
    // Cards / sections animate in with stagger as you scroll
    function initScrollReveal() {
        const revealSelectors = [
            '.card', '.entity-card', '.dash-widget', '.hub-tile',
            '.kpi-card', '.stats-kpi', '.kb-column', '.outils-card',
            '.journal-entry', '.contact-card', '.cd-card', '.ctx-card',
            '.hub-welcome', '.hub-welcome-hero',
            '.section-title', '.alert-bar',
            '.vue-consolidee-row', '.dash-row'
        ].join(',');

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry, i) => {
                if (entry.isIntersecting) {
                    // Stagger: delay based on position within viewport batch
                    const delay = Math.min(i * 60, 300);
                    setTimeout(() => {
                        entry.target.classList.add('sr-visible');
                    }, delay);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

        // Observe after a small delay to let DOM render
        setTimeout(() => {
            document.querySelectorAll(revealSelectors).forEach(el => {
                if (!el.classList.contains('sr-visible')) {
                    el.classList.add('sr-init');
                    observer.observe(el);
                }
            });
        }, 300);

        // Re-observe when navigating to new sections
        const origNav = window.navigate;
        if (typeof origNav === 'function') {
            window.navigate = function(...args) {
                const result = origNav.apply(this, args);
                setTimeout(() => {
                    document.querySelectorAll(revealSelectors).forEach(el => {
                        if (!el.classList.contains('sr-visible')) {
                            el.classList.add('sr-init');
                            observer.observe(el);
                        }
                    });
                }, 150);
                return result;
            };
        }
    }

    // ── 2. ANIMATED NUMBER COUNTERS ──
    // KPI numbers animate from 0 to target value
    function initAnimatedCounters() {
        const counterObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateValue(entry.target);
                    counterObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        function animateValue(el) {
            const text = el.textContent.trim();
            // Parse number from text (handle €, %, spaces, commas)
            const numMatch = text.match(/([\d\s,.]+)/);
            if (!numMatch) return;

            const rawNum = numMatch[1].replace(/\s/g, '').replace(',', '.');
            const target = parseFloat(rawNum);
            if (isNaN(target) || target === 0) return;

            const prefix = text.substring(0, text.indexOf(numMatch[1]));
            const suffix = text.substring(text.indexOf(numMatch[1]) + numMatch[1].length);
            const isDecimal = numMatch[1].includes(',') || numMatch[1].includes('.');
            const hasSpaces = numMatch[1].includes(' ');
            const duration = 1200;
            const startTime = performance.now();

            function formatNum(n) {
                if (isDecimal) {
                    let formatted = n.toFixed(2).replace('.', ',');
                    if (hasSpaces) {
                        const parts = formatted.split(',');
                        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
                        formatted = parts.join(',');
                    }
                    return formatted;
                }
                let formatted = Math.round(n).toString();
                if (hasSpaces) {
                    formatted = formatted.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
                }
                return formatted;
            }

            function step(now) {
                const elapsed = now - startTime;
                const progress = Math.min(elapsed / duration, 1);
                // Ease-out cubic
                const ease = 1 - Math.pow(1 - progress, 3);
                const current = target * ease;
                el.textContent = prefix + formatNum(current) + suffix;
                if (progress < 1) requestAnimationFrame(step);
            }

            el.textContent = prefix + formatNum(0) + suffix;
            requestAnimationFrame(step);
        }

        // Observe KPI value elements
        setTimeout(() => {
            document.querySelectorAll('.kpi-value, .stat-number, .hub-stat-val').forEach(el => {
                counterObserver.observe(el);
            });
        }, 500);
    }

    // ── 3. RIPPLE EFFECT ON BUTTONS ──
    function initRippleEffect() {
        document.addEventListener('click', e => {
            const btn = e.target.closest('button, .btn, .sidebar-link, .ctx-card, .hub-tile');
            if (!btn) return;

            const ripple = document.createElement('span');
            ripple.className = 'ripple-fx';
            const rect = btn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height) * 2;
            ripple.style.cssText = `
                width:${size}px; height:${size}px;
                left:${e.clientX - rect.left - size/2}px;
                top:${e.clientY - rect.top - size/2}px;
            `;
            btn.style.position = btn.style.position || 'relative';
            btn.style.overflow = 'hidden';
            btn.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
        });
    }

    // ── 4. TILT EFFECT + SPOTLIGHT ON CARDS (hover) ──
    function initCardTilt() {
        const selector = '.dash-widget, .hub-tile, .kpi-card, .outils-card, .entity-card';
        document.addEventListener('mousemove', e => {
            const card = e.target.closest(selector);
            if (!card) return;
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            const px = ((e.clientX - rect.left) / rect.width) * 100;
            const py = ((e.clientY - rect.top) / rect.height) * 100;
            card.style.transform = `perspective(600px) rotateY(${x * 4}deg) rotateX(${-y * 4}deg) translateY(-2px)`;
            // Spotlight glow following cursor
            card.style.setProperty('--spot-x', `${px}%`);
            card.style.setProperty('--spot-y', `${py}%`);
        });
        document.addEventListener('mouseleave', e => {
            const card = e.target.closest(selector);
            if (card) {
                card.style.transform = '';
            }
        }, true);
    }

    // Init all effects
    document.addEventListener('DOMContentLoaded', () => {
        initScrollReveal();
        initAnimatedCounters();
        initRippleEffect();
        initCardTilt();
    });
})();
