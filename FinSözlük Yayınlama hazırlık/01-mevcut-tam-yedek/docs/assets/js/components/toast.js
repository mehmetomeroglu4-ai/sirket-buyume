let timer;

export function mountToast() {
  if (document.getElementById('toast')) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.id = 'toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  document.body.appendChild(el);
}

export function showToast(message, ms = 2600) {
  mountToast();
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), ms);
}
