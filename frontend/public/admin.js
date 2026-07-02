async function loadAdmin() {
  const summary = await fetch('/api/admin/summary', { headers: { 'Content-Type': 'application/json' } }).then(r => r.json());
  document.getElementById('summaryText').textContent = `Citas: ${summary.totalAppointments} · Clientes: ${summary.totalClients} · Próximas: ${summary.upcoming} · Completadas: ${summary.completed} · Canceladas: ${summary.cancelled}`;

  const clients = await fetch('/api/admin/clients').then(r => r.json());
  const clientsTable = document.getElementById('clientsTable');
  clientsTable.innerHTML = clients.map(client => `
    <tr>
      <td>${client.name}</td>
      <td>${client.email}</td>
      <td>${client.status}</td>
    </tr>
  `).join('');

  const settings = await fetch('/api/admin/settings').then(r => r.json());
  const form = document.getElementById('settingsForm');
  Object.entries(settings).forEach(([key, value]) => {
    const input = form.elements[key];
    if (!input) return;
    if (input.type === 'checkbox') input.checked = Boolean(value);
    else input.value = value;
  });

  const appointments = await fetch('/api/admin/appointments').then(r => r.json());
  const tbody = document.getElementById('adminAppointments');
  tbody.innerHTML = appointments.map(appointment => `
    <tr>
      <td>${appointment.client_name}</td>
      <td>${appointment.service_name}</td>
      <td>${new Date(appointment.scheduled_at).toLocaleString('es-ES')}</td>
      <td>
        <select data-id="${appointment.id}" class="status-select">
          <option value="pending" ${appointment.status === 'pending' ? 'selected' : ''}>Pendiente</option>
          <option value="completed" ${appointment.status === 'completed' ? 'selected' : ''}>Completada</option>
          <option value="cancelled" ${appointment.status === 'cancelled' ? 'selected' : ''}>Cancelada</option>
        </select>
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('.status-select').forEach(select => {
    select.addEventListener('change', async (event) => {
      const id = event.target.getAttribute('data-id');
      await fetch(`/api/admin/appointments/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: event.target.value }) });
      alert('Estado actualizado');
    });
  });
}

document.getElementById('settingsForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());
  payload.popup_enabled = Boolean(payload.popup_enabled);
  await fetch('/api/admin/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  alert('Configuración guardada');
});

document.getElementById('postForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());
  payload.published = Boolean(payload.published);
  await fetch('/api/admin/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  alert('Artículo guardado');
  event.target.reset();
});

async function loadCalendar(monthOffset = 0) {
  const today = new Date();
  const base = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const monthLabel = base.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  document.getElementById('calendarHeader').textContent = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

  const startDay = new Date(base.getFullYear(), base.getMonth(), 1).getDay();
  const daysInMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const grid = document.getElementById('calendarGrid');
  const firstDayOffset = (startDay + 6) % 7;
  const cells = [];
  for (let i = 0; i < firstDayOffset; i += 1) cells.push('<div class="calendar-cell muted"></div>');

  const appointments = await fetch(`/api/admin/appointments`).then(r => r.json());
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const count = appointments.filter(item => item.scheduled_at.startsWith(dateKey)).length;
    cells.push(`<div class="calendar-cell"><strong>${day}</strong><div class="calendar-count">${count} cita${count === 1 ? '' : 's'}</div></div>`);
  }

  grid.innerHTML = cells.join('');
}

loadAdmin();
loadCalendar();
