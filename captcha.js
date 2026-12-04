/* =========================================================
   SF URBAN — Captcha anti-bots (hCaptcha) para Supabase Auth
   Supabase exige una prueba de "soy humano" al entrar, registrarse
   o recuperar la contraseña. Aquí se pide en modo invisible: la
   mayoría de personas no ve nada; si hCaptcha duda, muestra un reto.
   La clave del sitio (siteKey) es PÚBLICA; la secreta vive solo en Supabase.
   ========================================================= */
window.SF = window.SF || {};
(() => {
  const siteKey = () => SF.config?.captcha?.siteKey || '';
  let loading = null, widget = null;

  const load = () => loading || (loading = new Promise((resolve, reject) => {
    if (window.hcaptcha) return resolve(window.hcaptcha);
    // hCaptcha avisa por "onload" cuando ya se puede usar (antes no se debe dibujar)
    window.sfCaptchaListo = () => resolve(window.hcaptcha);
    const s = document.createElement('script');
    s.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&hl=es&onload=sfCaptchaListo';
    s.async = true;
    s.onerror = () => { loading = null; reject(new Error('No se pudo cargar la verificación anti-bots. Revisa tu conexión.')); };
    document.head.appendChild(s);
  }));

  SF.captcha = {
    get enabled() { return !!siteKey(); },
    // Precarga (al abrir un formulario de inicio de sesión) para que sea instantáneo
    warm() { if (siteKey()) load().catch(() => {}); },
    // Devuelve un token de un solo uso, o null si el captcha no está configurado
    async token() {
      if (!siteKey()) return null;
      const h = await load();
      if (widget === null) {
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;bottom:0;right:0;z-index:2147483000';
        document.body.appendChild(box);
        widget = h.render(box, { sitekey: siteKey(), size: 'invisible' });
      }
      try {
        const r = await h.execute(widget, { async: true });
        return r?.response || null;
      } catch (e) {
        throw new Error(e === 'challenge-closed' ? 'Cerraste la verificación anti-bots. Intenta de nuevo.' : 'No pudimos verificar que no eres un robot. Intenta de nuevo.');
      } finally {
        try { h.reset(widget); } catch {}
      }
    },
    // Agrega el token al cuerpo de una petición a Supabase Auth
    async body(data) {
      const t = await SF.captcha.token();
      return t ? { ...data, gotrue_meta_security: { captcha_token: t } } : data;
    },
  };
})();
