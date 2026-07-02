async function loadContent() {
  const hero = document.getElementById('heroTitle');
  const heroBody = document.getElementById('heroBody');
  const aboutTitle = document.getElementById('aboutTitle');
  const aboutBody = document.getElementById('aboutBody');
  const contactBody = document.getElementById('contactBody');
  const servicesList = document.getElementById('servicesList');
  const settings = await fetch('/api/settings').then(r => r.json());
  const content = await fetch('/api/content').then(r => r.json());
  const contentMap = Object.fromEntries(content.map(item => [item.slug, item]));

  const brand = document.querySelector('.brand');
  if (brand) brand.textContent = settings.site_name || 'Psicología Clara';
  document.title = settings.site_name || 'Consulta de Psicología';
  hero.textContent = settings.hero_title || contentMap.hero?.title || 'Acompañamiento psicológico cercano y profesional';
  heroBody.textContent = settings.hero_body || contentMap.hero?.body || 'Sesiones individuales, online y presenciales para cuidar tu bienestar emocional.';
  aboutTitle.textContent = contentMap.about?.title || 'Sobre mí';
  aboutBody.textContent = contentMap.about?.body || 'Soy psicóloga especializada en acompañamiento terapéutico y seguimiento emocional.';
  contactBody.textContent = contentMap.contact?.body || 'Puedes escribirnos para solicitar información o reservar una primera sesión.';

  const services = await fetch('/api/services').then(r => r.json());
  servicesList.innerHTML = services.map(service => `
    <article class="card">
      <h3>${service.name}</h3>
      <p>${service.description}</p>
      <p><strong>${service.duration_minutes} min</strong></p>
      <p>${service.price} €</p>
    </article>
  `).join('');

  if (settings.popup_enabled) {
    const popup = document.createElement('div');
    popup.className = 'popup';
    popup.innerHTML = `
      <div class="card popup-card">
        <h3>${settings.popup_title}</h3>
        <p>${settings.popup_body}</p>
        <a class="btn primary" href="${settings.popup_cta_url || '#contact'}">${settings.popup_cta_label || 'Reservar cita'}</a>
      </div>`;
    document.body.appendChild(popup);
  }
}

function setupAuthTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  const forms = document.querySelectorAll('.auth-form');
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      buttons.forEach(btn => btn.classList.remove('active'));
      forms.forEach(form => form.classList.add('hidden'));
      button.classList.add('active');
      const target = document.getElementById(button.dataset.target);
      if (target) target.classList.remove('hidden');
    });
  });
}

async function login(e) {
  e.preventDefault();
  const form = e.target;
  const payload = Object.fromEntries(new FormData(form).entries());
  const response = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const result = await response.json();
  if (response.ok) {
    window.location.href = result.user?.role === 'admin' ? '/admin' : '/private.html';
  } else {
    alert(result.error || 'No se pudo iniciar sesión');
  }
}

async function register(e) {
  e.preventDefault();
  const form = e.target;
  const payload = Object.fromEntries(new FormData(form).entries());
  const response = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const result = await response.json();
  if (response.ok) {
    window.location.href = result.user?.role === 'admin' ? '/admin' : '/private.html';
  } else {
    alert(result.error || 'No se pudo crear la cuenta');
  }
}

loadContent();
setupAuthTabs();

document.getElementById('loginForm').addEventListener('submit', login);
document.getElementById('registerForm').addEventListener('submit', register);
document.getElementById('contactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  alert('Gracias por tu mensaje. En un MVP real se enviaría por email.');
});
