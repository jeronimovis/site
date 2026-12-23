/* tema claro / oscuro, compartido con index.html */
(() => {
  const r = document.documentElement, b = document.getElementById('tema');
  const nombre = () => b.setAttribute('aria-label', r.dataset.theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro');
  b.onclick = () => { r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('enriquez-tema', r.dataset.theme) } catch (e) { } nombre() };
  nombre();
})();
