/* ==========================================================================
   BulkBasket - Shared Frontend API & Auth Helper (js/api.js)
   Include this file BEFORE js/script.js on every HTML page.
   ========================================================================== */

const BB_TOKEN_KEY = 'bb_token';
const BB_USER_KEY = 'bb_user';

/**
 * Safely escape HTML special characters to prevent XSS when rendering user data.
 */
function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAuthToken() {
  return localStorage.getItem(BB_TOKEN_KEY) || '';
}

function getCurrentUser() {
  const raw = localStorage.getItem(BB_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setAuthSession(token, user) {
  if (token) localStorage.setItem(BB_TOKEN_KEY, token);
  if (user) {
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      businessName: user.businessName || user.business_name || '',
      category: user.category || '',
      gstin: user.gstin || '',
      role: user.role || 'Wholesale Buyer',
    };
    localStorage.setItem(BB_USER_KEY, JSON.stringify(safeUser));
  }
}

function clearAuthSession() {
  localStorage.removeItem(BB_TOKEN_KEY);
  localStorage.removeItem(BB_USER_KEY);
}

function isLoggedIn() {
  return Boolean(getAuthToken() && getCurrentUser());
}

function isAdmin() {
  const user = getCurrentUser();
  return Boolean(isLoggedIn() && user && user.role === 'Admin');
}

/**
 * Show a Bootstrap-styled toast notification.
 * Supports both showToast(title, message, type) and showToast(message, type).
 */
function showToast(titleOrMsg, messageOrType = 'success', maybeType = 'success') {
  let title = titleOrMsg;
  let message = messageOrType;
  let type = maybeType;

  if (['success', 'danger', 'info', 'warning'].includes(messageOrType) && arguments.length <= 2) {
    type = messageOrType;
    title = type === 'danger' ? 'Error' : type === 'info' ? 'Notice' : 'Success';
    message = titleOrMsg;
  }

  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `custom-toast border-${type}`;

  const iconClass =
    type === 'success'
      ? 'bi-check-circle-fill text-success'
      : type === 'info'
      ? 'bi-info-circle-fill text-primary'
      : 'bi-exclamation-triangle-fill text-danger';

  toast.innerHTML = `
    <i class="bi ${iconClass} fs-4"></i>
    <div class="flex-grow-1">
      <strong class="d-block text-dark">${escapeHTML(title)}</strong>
      <small class="text-muted">${escapeHTML(message)}</small>
    </div>
    <button type="button" class="btn-close ms-2" onclick="this.parentElement.remove()"></button>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.4s ease';
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

/**
 * Render a loading spinner inside a target container element.
 */
function showLoader(containerOrId, text = 'Loading...') {
  const el =
    typeof containerOrId === 'string'
      ? document.getElementById(containerOrId)
      : containerOrId;
  if (!el) return;
  el.innerHTML = `
    <div class="col-12 text-center py-5">
      <div class="spinner-border text-success mb-2" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <div class="text-muted small">${escapeHTML(text)}</div>
    </div>
  `;
}

/**
 * Shared fetch wrapper for all /api/* requests.
 * Automatically attaches Authorization: Bearer <token>, parses JSON,
 * and handles 401 (session expired) and 403 (access denied).
 */
async function apiRequest(url, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuthRedirect = false,
  } = options;

  const token = getAuthToken();
  const reqHeaders = { ...headers };

  if (body !== undefined && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (token && !reqHeaders['Authorization']) {
    reqHeaders['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: reqHeaders,
      credentials: 'same-origin',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Unable to reach the server. Please check that the server is running.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (response.status === 401) {
    clearAuthSession();
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (!skipAuthRedirect && currentPage !== 'login.html' && currentPage !== 'register.html') {
      showToast('Session Expired', 'Please sign in to continue.', 'info');
      setTimeout(() => {
        window.location.href = `login.html?redirect=${encodeURIComponent(currentPage)}`;
      }, 600);
    }
    throw new Error(data?.error || 'Authentication required.');
  }

  if (response.status === 403) {
    if (!skipAuthRedirect) {
      showToast('Access Denied', data?.error || 'You do not have permission to perform this action.', 'danger');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 900);
    }
    throw new Error(data?.error || 'Access denied.');
  }

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status}).`);
  }

  return data;
}

async function logout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  } catch {
    // Ignore network errors on logout
  }
  clearAuthSession();
  showToast('Logged Out', 'You have been signed out successfully.', 'info');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 500);
}

/**
 * Update the top navbar auth dropdown and live cart count badge.
 */
async function updateNavbar() {
  const authNav = document.getElementById('navbarAuthArea');
  const user = getCurrentUser();

  if (authNav) {
    if (user && isLoggedIn()) {
      const adminUser = user.role === 'Admin';
      const firstName = escapeHTML((user.name || 'Partner').split(' ')[0]);
      authNav.innerHTML = `
        <div class="dropdown">
          <button class="btn btn-outline-green dropdown-toggle d-flex align-items-center gap-2" type="button" data-bs-toggle="dropdown">
            <i class="bi bi-person-circle fs-5"></i>
            <span>${firstName}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow-sm border-0">
            <li><h6 class="dropdown-header">Signed in as <strong>${escapeHTML(user.role || 'Wholesale Buyer')}</strong></h6></li>
            <li><span class="dropdown-item-text text-muted small">${escapeHTML(user.email)}</span></li>
            <li><hr class="dropdown-divider"></li>
            ${
              adminUser
                ? `<li><a class="dropdown-item text-success fw-semibold" href="admin.html"><i class="bi bi-speedometer2 me-2"></i>Admin Dashboard</a></li>`
                : `<li><a class="dropdown-item" href="orders.html"><i class="bi bi-receipt me-2"></i>My Orders & Tracking</a></li>
                   <li><a class="dropdown-item" href="cart.html"><i class="bi bi-cart me-2"></i>My Bulk Cart</a></li>`
            }
            <li><hr class="dropdown-divider"></li>
            <li><button class="dropdown-item text-danger" onclick="logout()"><i class="bi bi-box-arrow-right me-2"></i>Sign Out</button></li>
          </ul>
        </div>
      `;
    } else {
      authNav.innerHTML = `
        <a href="login.html" class="btn btn-outline-green"><i class="bi bi-box-arrow-in-right me-1"></i>Login</a>
        <a href="register.html" class="btn btn-primary-green"><i class="bi bi-person-plus-fill me-1"></i>Register</a>
      `;
    }
  }

  // Update live cart count badge (skip for admins and on cart.html where renderCartPage() fetches /api/cart)
  const badges = document.querySelectorAll('.cart-count-badge');
  if (badges.length === 0) return;

  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  if (currentPage === 'cart.html') return;

  if (!isLoggedIn() || isAdmin()) {
    badges.forEach((b) => {
      b.textContent = '0';
    });
    return;
  }

  try {
    const cartData = await apiRequest('/api/cart', { skipAuthRedirect: true });
    const count = cartData?.summary?.totalUnits ?? 0;
    badges.forEach((b) => {
      b.textContent = String(count);
    });
  } catch {
    badges.forEach((b) => {
      b.textContent = '0';
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateNavbar();
});
