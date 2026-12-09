'use strict';

const header = document.getElementById('header');
const nav = document.querySelector('.nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const toast = document.getElementById('toast');
let toastTimer = null;

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function closeNav() {
  nav.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'Открыть меню');
}

navToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});

navLinks.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeNav();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeNav();
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 860) closeNav();
});

function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 8);
}

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

document.querySelectorAll('.hash-row').forEach((row) => {
  const button = row.querySelector('button');
  const code = row.querySelector('[data-hash]');
  if (!button || !code) return;

  button.addEventListener('click', async () => {
    const value = code.dataset.hash || '';
    const label = button.textContent;
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = 'Скопировано';
      showToast('SHA-256 скопирован');
      setTimeout(() => { button.textContent = label; }, 1800);
    } catch {
      window.prompt('Скопируйте SHA-256:', value);
    }
  });
});

document.getElementById('year').textContent = String(new Date().getFullYear());

const revealItems = [...document.querySelectorAll('.reveal')];

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.1, rootMargin: '0px 0px -36px' });

  for (const item of revealItems) observer.observe(item);
} else {
  for (const item of revealItems) item.classList.add('visible');
}
