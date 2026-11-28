'use strict';

const header = document.querySelector('header');
const menuButton = document.querySelector('.burger');
function setMenu(open) {
  header.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}
menuButton.addEventListener('click', () => setMenu(!header.classList.contains('open')));
document.querySelector('#menu').addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setMenu(false);
});

const config = window.RISALUD_CONFIG || {};
const directForm = Boolean(config.SUPABASE_URL && config.SUPABASE_ANON_KEY);
const form = document.querySelector('#book');
const fields = form.elements;
const send = document.querySelector('#send');
const statusText = document.querySelector('#status');
const retry = document.querySelector('#retry');
const phoneRow = document.querySelector('#phone-row');
const actualRow = document.querySelector('#actual-row');
const phone = fields.telefono;
let busy = false;

function fieldError(field, message) {
  const error = document.getElementById(field.id + '-error');
  field.setAttribute('aria-invalid', String(Boolean(message)));
  error.hidden = !message;
  error.textContent = message;
}
function updateMode() {
  const changing = fields.tipo.value === 'cambio';
  actualRow.hidden = !changing;
  fields.actual.disabled = !changing;
  fields.actual.required = changing;
  if (!changing) fieldError(fields.actual, '');
}
function clearResponse() {
  statusText.textContent = '';
  retry.hidden = true;
  retry.removeAttribute('href');
}

phoneRow.hidden = !directForm;
phone.disabled = !directForm;
phone.required = directForm;
if (directForm) {
  send.textContent = 'Enviar solicitud';
  document.querySelector('#hint').textContent = 'Recibiremos tus preferencias y te contactaremos por WhatsApp para confirmar la cita.';
}
form.addEventListener('input', event => {
  if (document.getElementById(event.target.id + '-error')) fieldError(event.target, '');
  clearResponse();
});
form.addEventListener('change', updateMode);
updateMode();
form.hidden = false;

function validatedRequest() {
  const nombre = fields.nombre.value.trim();
  const cambio = fields.tipo.value === 'cambio';
  const telefono = phone.value.trim();
  const errors = [
    [fields.nombre, nombre.length < 2 ? 'Escribe tu nombre y apellido (al menos dos caracteres).' : ''],
    [fields.actual, cambio && (!fields.actual.value || !fields.actual.validity.valid) ? 'Selecciona la fecha de tu cita actual.' : ''],
    [phone, directForm && (!/^[+\d\s()-]+$/.test(telefono) || !/^\d{7,15}$/.test(telefono.replace(/\D/g, ''))) ? 'Escribe un número de WhatsApp válido con su código de área o país.' : ''],
    [fields.consent, fields.consent.checked ? '' : 'Marca la casilla para autorizar el uso de tus datos y continuar.']
  ];
  errors.forEach(([field, message]) => fieldError(field, message));
  const first = errors.find(([, message]) => message);
  if (first) {
    first[0].focus();
    return null;
  }
  return {
    nombre, telefono: directForm ? telefono : null, tipo: fields.tipo.value,
    fecha_actual: cambio ? fields.actual.value : null,
    servicio: fields.servicio.value, dia: fields.dia.value, horario: fields.horario.value
  };
}
function whatsappUrl(data) {
  const lines = ['Hola, soy ' + data.nombre + '.'];
  if (data.tipo === 'cambio') {
    const [year, month, day] = data.fecha_actual.split('-');
    lines.push('Quisiera cambiar mi cita del ' + day + '/' + month + '/' + year + '.');
  } else {
    lines.push('Quisiera solicitar una cita en Risalud.');
  }
  lines.push('Motivo: ' + data.servicio, 'Día de preferencia: ' + data.dia, 'Horario de preferencia: ' + data.horario);
  if (data.telefono) lines.push('WhatsApp de contacto: ' + data.telefono);
  return 'https://wa.me/593999686419?text=' + encodeURIComponent(lines.join('\n'));
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  clearResponse();
  const data = validatedRequest();
  if (!data) return;
  if (fields.website.value) return;
  retry.href = whatsappUrl(data);
  if (!directForm) {
    retry.hidden = false;
    statusText.textContent = 'Mensaje preparado. Completa el envío en WhatsApp.';
    window.open(retry.href, '_blank', 'noopener,noreferrer');
    return;
  }
  busy = true;
  send.disabled = true;
  form.setAttribute('aria-busy', 'true');
  statusText.textContent = 'Enviando tu solicitud…';
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  try {
    const result = await fetch(config.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/leads', {
      method: 'POST', signal: controller.signal,
      headers: {
        apikey: config.SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify(data)
    });
    if (!result.ok) throw new Error('save failed');
    retry.href = whatsappUrl(data);
    retry.hidden = false;
    form.reset();
    updateMode();
    statusText.textContent = 'Solicitud recibida. Risalud te escribirá por WhatsApp para confirmar el horario.';
  } catch {
    retry.href = whatsappUrl(data);
    retry.hidden = false;
    statusText.textContent = 'No pudimos comprobar la recepción. Puedes consultar al equipo por WhatsApp con los datos de tu solicitud.';
  } finally {
    window.clearTimeout(timeout);
    busy = false;
    send.disabled = false;
    form.removeAttribute('aria-busy');
  }
});
