/* ------------------------------------ HEADER sacola --------------------------------------*/
const toggle = document.querySelector('.menu-toggle');
const menu = document.getElementById('mobile-menu');
toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
});
/* --------------------- FOOTER data autpmática ---------------------------- */
document.getElementById('ano').textContent = new Date().getFullYear();
