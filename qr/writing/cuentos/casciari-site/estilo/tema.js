/* Comparte el tema con index.html */
(() => {
  const h = document.documentElement, b = document.getElementById('tema');
  const rot = () => b.setAttribute('aria-label', h.dataset.theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro');
  b.onclick = () => { h.dataset.theme = h.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('casciari-tema', h.dataset.theme) } catch (e) { } rot() };
  rot();
})();
