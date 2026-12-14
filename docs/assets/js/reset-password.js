import { initAuth, getClient, ready } from './core/auth.js?v=20261214-authready1';
import { initI18n } from './core/i18n.js?v=20261214-mobilelang1';

initI18n();

const form = document.querySelector('#resetForm');
const message = document.querySelector('#resetMessage');
const submit = form.querySelector('button[type="submit"]');
const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
const searchParams = new URLSearchParams(location.search);
const recoveryLink = hashParams.get('type') === 'recovery' || searchParams.has('code');

function showMessage(text, kind = '') {
  message.textContent = text;
  message.dataset.kind = kind;
}

async function start() {
  await initAuth();
  await ready;
  const client = getClient();
  if (!client) {
    form.hidden = true;
    showMessage('Üyelik servisine şu anda ulaşılamıyor. Biraz sonra tekrar dene.', 'error');
    return;
  }

  if (!recoveryLink) {
    form.hidden = true;
    showMessage('Bu bağlantı geçerli bir şifre yenileme bağlantısı değil. Giriş ekranından yeni bağlantı iste.', 'error');
    return;
  }

  try {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      form.hidden = true;
      showMessage('Bu bağlantı geçersiz veya süresi dolmuş. Giriş ekranından yeni bir şifre yenileme bağlantısı iste.', 'error');
      return;
    }
  } catch (error) {
    console.error('Şifre yenileme oturumu doğrulanamadı:', error);
    form.hidden = true;
    showMessage('Bağlantı doğrulanamadı. Giriş ekranından yeni bir şifre yenileme bağlantısı iste.', 'error');
    return;
  }

  history.replaceState(null, '', location.pathname);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const password = form.elements.password.value;
    const confirm = form.elements.confirm.value;
    if (password.length < 8) {
      showMessage('Şifre en az 8 karakter olmalı.', 'error');
      return;
    }
    if (password !== confirm) {
      showMessage('Şifreler aynı değil. Lütfen tekrar kontrol et.', 'error');
      return;
    }
    submit.disabled = true;
    showMessage('Şifren güncelleniyor…');
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      form.hidden = true;
      showMessage('Şifren başarıyla değiştirildi. Artık yeni şifrenle giriş yapabilirsin.', 'success');
    } catch (error) {
      console.error('Şifre güncellenemedi:', error);
      showMessage(/password/i.test(error.message || '') ? 'Şifre en az 8 karakter olmalı.' : 'Şifre güncellenemedi. Yeni bir yenileme bağlantısı isteyip tekrar dene.', 'error');
      submit.disabled = false;
    }
  });
}

start();
