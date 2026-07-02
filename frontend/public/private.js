async function loadSession() {
  const response = await fetch('/api/me');
  if (!response.ok) {
    window.location.href = '/';
    return;
  }
  const data = await response.json();
  document.getElementById('welcomeTitle').textContent = `Bienvenido, ${data.user.name}`;
  await loadServices();
  await loadAppointments();
}

async function loadServices() {
  const services = await fetch('/api/services').then(r => r.json());
  const select = document.getElementById('serviceSelect');
  select.innerHTML = services.map(service => `<option value="${service.id}">${service.name} - ${service.price} €</option>`).join('');
}

async function loadAppointments() {
  const appointments = await fetch('/api/appointments').then(r => r.json());
  const container = document.getElementById('appointmentsList');
  if (!appointments.length) {
    container.innerHTML = '<p>No tienes citas aún.</p>';
    return;
  }
  container.innerHTML = appointments.map(appointment => `
    <div class="card" style="margin-top:0.6rem;">
      <strong>${appointment.service_name}</strong>
      <p>${new Date(appointment.scheduled_at).toLocaleString('es-ES')}</p>
      <p>${appointment.status}</p>
    </div>
  `).join('');
}

async function createAppointment(e) {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  const response = await fetch('/api/appointments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (response.ok) {
    alert('Cita creada');
    e.target.reset();
    loadAppointments();
  }
}

document.getElementById('appointmentForm').addEventListener('submit', createAppointment);
document.getElementById('logoutBtn').addEventListener('click', async (e) => {
  e.preventDefault();
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/';
});

loadSession();
