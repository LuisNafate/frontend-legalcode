const views = [...document.querySelectorAll('[data-view]')];
const links = [...document.querySelectorAll('[data-route]')];
const navLinks = [...document.querySelectorAll('.nav-link')];
const menu = document.querySelector('.primary-nav');
const menuButton = document.querySelector('.menu-button');

function showView(route) {
  const target = route === 'curso' ? 'curso' : (views.some(v => v.dataset.view === route) ? route : 'inicio');
  views.forEach(view => view.classList.toggle('active', view.dataset.view === target));
  navLinks.forEach(link => link.classList.toggle('active', link.dataset.route === target || (target === 'curso' && link.dataset.route === 'cursos')));
  menu.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  window.scrollTo({top: 0, behavior: 'smooth'});
}

links.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  const route = link.dataset.route;
  history.pushState({route}, '', link.getAttribute('href'));
  showView(route);
}));

menuButton.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});

document.querySelectorAll('.chip').forEach(chip => chip.addEventListener('click', () => {
  document.querySelectorAll('.chip').forEach(item => item.classList.remove('active'));
  chip.classList.add('active');
}));

const dialog = document.querySelector('#lesson-dialog');
document.querySelector('#start-level').addEventListener('click', () => dialog.showModal());
document.querySelectorAll('[data-answer]').forEach(answer => answer.addEventListener('click', () => {
  const feedback = document.querySelector('.feedback');
  if (answer.dataset.answer === 'true') {
    feedback.innerHTML = '<strong>¡Correcto!</strong> Un correo puede identificar a su titular y por eso es un dato personal. <small>LFPDPPP, art. 3, fr. V.</small>';
  } else {
    feedback.innerHTML = '<strong>Revisemos juntos.</strong> Sí puede ser un dato personal cuando identifica o hace identificable a alguien. <small>LFPDPPP, art. 3, fr. V.</small>';
  }
  feedback.classList.add('show');
}));

window.addEventListener('popstate', event => showView(event.state?.route || location.hash.replace('#curso-lfpdppp', 'curso').replace('#', '') || 'inicio'));
const requestedScreen = new URLSearchParams(location.search).get('screen');
showView(requestedScreen || location.hash.replace('#curso-lfpdppp', 'curso').replace('#', '') || 'inicio');

