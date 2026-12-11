import { ready, getClient } from '../core/auth.js?v=20261212-10';

export async function initResetPasswordPage() {
  const form = document.getElementById('resetPasswordForm');
  const msg = document.getElementById('resetPasswordMsg');
  if (!form || !msg) return;
  await ready;
  const client = getClient();
  if (!client) { msg.textContent = 'Üyelik servisine ulaşılamadı. Sayfayı yenileyip tekrar dene.'; form.hidden = true; return; }

  let recoveryReady = false;
  const checkSession = async () => {
    const { data, error } = await client.auth.getSession();
    recoveryReady = !!data?.session;
    if (error || !recoveryReady) {
      msg.textContent = 'Şifre yenileme bağlantısı geçersiz veya süresi dolmuş olabilir. Giriş ekranından yeni bağlantı iste.';
      form.hidden = true;
    } else {
      msg.textContent = 'Yeni şifreni belirleyebilirsin.';
      form.hidden = false;
    }
  };
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' && session) {
      recoveryReady = true;
      form.hidden = false;
      msg.textContent = 'Yeni şifreni belirleyebilirsin.';
    }
  });
  await checkSession();

  form.onsubmit = async event => {
    event.preventDefault();
    const data = new FormData(form);
    const password = String(data.get('password') || '');
    const repeat = String(data.get('password2') || '');
    const button = form.querySelector('button[type="submit"]');
    if (password.length < 8) { msg.textContent = 'Şifre en az 8 karakter olmalı.'; return; }
    if (password !== repeat) { msg.textContent = 'Girdiğin şifreler aynı değil.'; return; }
    if (!recoveryReady) { msg.textContent = 'Önce e-postana gelen geçerli yenileme bağlantısını açmalısın.'; return; }
    button.disabled = true;
    msg.textContent = 'Şifren güncelleniyor…';
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      await client.auth.signOut();
      form.hidden = true;
      msg.textContent = 'Şifren başarıyla değiştirildi. Artık yeni şifrenle giriş yapabilirsin.';
    } catch (error) {
      console.error('Şifre güncellenemedi:', error);
      msg.textContent = error?.message || 'Şifre güncellenemedi. Yeni bir bağlantı isteyip tekrar dene.';
    } finally {
      button.disabled = false;
    }
  };
}
