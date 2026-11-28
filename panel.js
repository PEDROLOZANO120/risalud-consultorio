'use strict';

const config = window.RISALUD_CONFIG || {};
const baseUrl = (config.SUPABASE_URL || '').replace(/\/$/, '');
const apiKey = config.SUPABASE_ANON_KEY || '';
const authView = document.querySelector('#auth-view');
const dashboard = document.querySelector('#dashboard');
const loginForm = document.querySelector('#login-form');
const authStatus = document.querySelector('#auth-status');
const appointments = document.querySelector('#appointments');
const empty = document.querySelector('#empty');
const filter = document.querySelector('#filter');
const syncStatus = document.querySelector('#sync-status');
let session = readSession();
let currentRows = [];

function readSession() {
  try { return JSON.parse(sessionStorage.getItem('risalud-session') || 'null'); } catch { return null; }
}
function saveSession(value) {
  session = value;
  if (value) sessionStorage.setItem('risalud-session', JSON.stringify(value));
  else sessionStorage.removeItem('risalud-session');
}
function authHeaders() {
  return { apikey: apiKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' };
}
async function refreshSession() {
  if (!session?.refresh_token) return false;
  const response = await fetch(baseUrl + '/auth/v1/token?grant_type=refresh_token', {
    method: 'POST',
    headers: { apikey: apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh_token })
  });
  if (!response.ok) return false;
  saveSession(await response.json());
  return true;
}
async function api(path, options = {}, retry = true) {
  const response = await fetch(baseUrl + path, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  if (response.status === 401 && retry && await refreshSession()) return api(path, options, false);
  if (response.status === 401) {
    saveSession(null);
    showLogin('La sesión terminó. Ingresa nuevamente.');
    throw new Error('Sesión vencida');
  }
  if (response.status === 403) throw new Error('Este correo no está autorizado para revisar las citas.');
  if (!response.ok) throw new Error((await response.text()) || 'No se pudo completar la operación.');
  return response.status === 204 ? null : response.json();
}
function showLogin(message = '') {
  dashboard.hidden = true;
  authView.hidden = false;
  authStatus.textContent = message;
}
function showDashboard() {
  authView.hidden = true;
  dashboard.hidden = false;
  document.querySelector('#account').textContent = session.user.email;
  loadAppointments();
}
function localDate(value) {
  return value ? new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Sin definir';
}
function dateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}
function whatsappPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.startsWith('0') ? '593' + digits.slice(1) : digits;
}

async function authenticate(mode) {
  authStatus.textContent = '';
  if (!baseUrl || !apiKey) { authStatus.textContent = 'El panel todavía no está conectado a la base de datos.'; return; }
  const email = loginForm.email.value.trim().toLowerCase();
  const password = loginForm.password.value;
  if (!email || password.length < 8) { authStatus.textContent = 'Escribe el correo autorizado y una contraseña de al menos ocho caracteres.'; return; }
  const endpoint = mode === 'signup' ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
  try {
    const response = await fetch(baseUrl + endpoint, {
      method: 'POST',
      headers: { apikey: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.msg || data.error_description || data.message || 'No fue posible ingresar.');
    if (mode === 'signup' && !data.access_token) {
      authStatus.textContent = 'Revisa tu correo y confirma la cuenta. Después podrás ingresar.';
      return;
    }
    saveSession(data);
    loginForm.reset();
    showDashboard();
  } catch (error) { authStatus.textContent = error.message; }
}
loginForm.addEventListener('submit', event => { event.preventDefault(); authenticate('login'); });
document.querySelector('#activate').addEventListener('click', () => authenticate('signup'));
document.querySelector('#logout').addEventListener('click', async () => {
  if (session) fetch(baseUrl + '/auth/v1/logout', { method: 'POST', headers: authHeaders() }).catch(() => {});
  saveSession(null);
  showLogin('Sesión cerrada correctamente.');
});
document.querySelector('#refresh').addEventListener('click', loadAppointments);
filter.addEventListener('change', renderAppointments);

async function loadAppointments() {
  syncStatus.textContent = 'Actualizando…';
  try {
    currentRows = await api('/rest/v1/leads?select=*&order=created_at.desc&limit=200');
    updateMetrics();
    renderAppointments();
    syncStatus.textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
  } catch (error) { syncStatus.textContent = error.message; }
}
function updateMetrics() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  document.querySelector('#metric-pending').textContent = currentRows.filter(row => row.estado === 'pendiente').length;
  document.querySelector('#metric-confirmed').textContent = currentRows.filter(row => row.estado === 'confirmada').length;
  document.querySelector('#metric-today').textContent = currentRows.filter(row => new Date(row.created_at) >= today).length;
}
function renderAppointments() {
  appointments.replaceChildren();
  const rows = filter.value ? currentRows.filter(row => row.estado === filter.value) : currentRows;
  empty.hidden = rows.length > 0;
  rows.forEach(row => {
    const card = document.querySelector('#appointment-template').content.cloneNode(true);
    card.querySelector('.kind').textContent = row.tipo === 'cambio' ? 'Cambio de cita' : 'Nueva cita';
    card.querySelector('.patient').textContent = row.nombre;
    const phone = card.querySelector('.phone');
    phone.textContent = row.telefono;
    phone.href = 'https://wa.me/' + whatsappPhone(row.telefono);
    card.querySelector('.received').textContent = localDate(row.created_at);
    card.querySelector('.received').dateTime = row.created_at;
    card.querySelector('.service').textContent = row.servicio;
    card.querySelector('.preference').textContent = row.dia + ' · ' + row.horario;
    const currentRow = card.querySelector('.current-row');
    currentRow.hidden = row.tipo !== 'cambio';
    card.querySelector('.current').textContent = row.fecha_actual || '';
    const form = card.querySelector('.review-form');
    form.elements.id.value = row.id;
    form.elements.estado.value = row.estado;
    form.elements.fecha_confirmada.value = dateInput(row.fecha_confirmada);
    form.elements.notas.value = row.notas || '';
    form.addEventListener('submit', saveReview);
    appointments.append(card);
  });
}
async function saveReview(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  const message = form.querySelector('.save-status');
  const rowId = form.elements.id.value;
  const data = {
    estado: form.elements.estado.value,
    fecha_confirmada: form.elements.fecha_confirmada.value ? new Date(form.elements.fecha_confirmada.value).toISOString() : null,
    notas: form.elements.notas.value.trim() || null
  };
  button.disabled = true;
  message.textContent = 'Guardando…';
  try {
    await api('/rest/v1/leads?id=eq.' + encodeURIComponent(rowId), {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(data)
    });
    const row = currentRows.find(item => item.id === rowId);
    if (row) Object.assign(row, data);
    updateMetrics();
    message.textContent = 'Cambios guardados.';
  } catch (error) { message.textContent = error.message; }
  finally { button.disabled = false; }
}

if (!baseUrl || !apiKey) showLogin('El panel todavía no está conectado a la base de datos.');
else if (session?.access_token && session?.user) showDashboard();
else showLogin();
