document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => {
    const service = document.getElementById('servicio');
    service.value = link.dataset.service;
    service.dispatchEvent(new Event('input', { bubbles: true }));
  });
});
