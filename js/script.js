/* ==========================================================
   Cabeçalho e rodapé – InsanoBurguer
   Usado em todas as páginas que têm o menu do site.
   ========================================================== */

// ---------- Menu do celular ----------
const toggle = document.querySelector('.menu-toggle');
const menu = document.getElementById('mobile-menu');
toggle.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
});

// ---------- Rodapé: ano automático ----------
document.getElementById('ano').textContent = new Date().getFullYear();
