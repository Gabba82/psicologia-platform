import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';
import session from 'express-session';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = process.env.PORT || 3000;
const dbPath = path.join(__dirname, '..', 'data', 'app.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const dbPromise = open({
  filename: dbPath,
  driver: sqlite3.Database,
});

function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'No autenticado' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') return res.status(403).json({ error: 'No autorizado' });
  next();
}

function slugify(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function defaultSettings() {
  return {
    site_name: 'Psicología Clara',
    hero_title: 'Acompañamiento psicológico cercano y profesional',
    hero_body: 'Sesiones individuales, online y presenciales para cuidar tu bienestar emocional.',
    popup_enabled: false,
    popup_title: 'Nueva apertura',
    popup_body: 'Próximamente habrá nuevas plazas disponibles.',
    popup_cta_label: 'Reservar cita',
    popup_cta_url: '#contact',
    blog_enabled: true,
  };
}

function parseSettings(value) {
  try {
    return JSON.parse(value);
  } catch {
    return defaultSettings();
  }
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: false },
}));

app.use(express.static(path.join(__dirname, '..', '..', 'frontend', 'public')));

app.get('/admin', requireAuth, (req, res, next) => {
  if (req.session.user.role !== 'admin') return res.status(403).send('No autorizado');
  next();
}, (req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'frontend', 'public', 'admin.html'));
});

app.get('/blog', (req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'frontend', 'public', 'blog.html'));
});

app.get('/blog/:slug', (req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'frontend', 'public', 'article.html'));
});

async function initDb() {
  const db = await dbPromise;
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'client',
      phone TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      consent TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      price REAL NOT NULL,
      modality TEXT NOT NULL DEFAULT 'online',
      description TEXT,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      service_id INTEGER NOT NULL,
      scheduled_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(service_id) REFERENCES services(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS content_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      excerpt TEXT,
      content TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      author_id INTEGER
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      detail TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const adminCount = await db.get('SELECT COUNT(*) as count FROM users WHERE role = ?', ['admin']);
  if (adminCount.count === 0) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await db.run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', ['Administradora', 'admin@clinic.test', hashedPassword, 'admin']);
  }

  const clientCount = await db.get('SELECT COUNT(*) as count FROM users WHERE email = ?', ['cliente@clinic.test']);
  if (clientCount.count === 0) {
    const hashedPassword = await bcrypt.hash('cliente123', 10);
    await db.run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', ['Cliente Demo', 'cliente@clinic.test', hashedPassword, 'client']);
  }

  const serviceCount = await db.get('SELECT COUNT(*) as count FROM services');
  if (serviceCount.count === 0) {
    await db.run('INSERT INTO services (name, duration_minutes, price, modality, description) VALUES (?, ?, ?, ?, ?)', ['Terapia individual', 50, 70, 'online', 'Sesión online de 50 minutos']);
    await db.run('INSERT INTO services (name, duration_minutes, price, modality, description) VALUES (?, ?, ?, ?, ?)', ['Terapia presencial', 50, 80, 'presencial', 'Sesión presencial de 50 minutos']);
  }

  const appointmentCount = await db.get('SELECT COUNT(*) as count FROM appointments');
  if (appointmentCount.count === 0) {
    const client = await db.get('SELECT id FROM users WHERE email = ?', ['cliente@clinic.test']);
    const service = await db.get('SELECT id FROM services WHERE name = ?', ['Terapia individual']);
    const now = new Date().toISOString();
    await db.run('INSERT INTO appointments (user_id, service_id, scheduled_at, status, notes) VALUES (?, ?, ?, ?, ?)', [client.id, service.id, now, 'pending', 'Primera sesión de prueba']);
  }

  const contentCount = await db.get('SELECT COUNT(*) as count FROM content_blocks');
  if (contentCount.count === 0) {
    await db.run('INSERT INTO content_blocks (slug, title, body) VALUES (?, ?, ?)', ['hero', 'Inicio', 'Atención psicológica cercana, profesional y personalizada.']);
    await db.run('INSERT INTO content_blocks (slug, title, body) VALUES (?, ?, ?)', ['about', 'Sobre mí', 'Soy psicóloga especializada en acompañamiento clínico y emocional.']);
    await db.run('INSERT INTO content_blocks (slug, title, body) VALUES (?, ?, ?)', ['contact', 'Contacto', 'Puedes escribirnos para solicitar información o reservar una primera sesión.']);
  }

  const settingsCount = await db.get('SELECT COUNT(*) as count FROM settings');
  if (settingsCount.count === 0) {
    await db.run('INSERT INTO settings (key, value) VALUES (?, ?)', ['site_config', JSON.stringify(defaultSettings())]);
  }

  const postsCount = await db.get('SELECT COUNT(*) as count FROM posts');
  if (postsCount.count === 0) {
    await db.run('INSERT INTO posts (slug, title, excerpt, content, published) VALUES (?, ?, ?, ?, ?)', [
      'bienestar-mental-en-la-vida-diaria',
      'Bienestar mental en la vida diaria',
      'Pequeños hábitos que ayudan a mantener un equilibrio emocional.',
      'Mantener el bienestar mental requiere una combinación de descanso, movimiento, límites claros y espacios de escucha. En este artículo compartimos ideas prácticas para cuidarte de forma sostenible.',
      1,
    ]);
  }
}

await initDb();

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  const db = await dbPromise;
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return res.status(400).json({ error: 'El correo ya existe' });
  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await db.run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, hashedPassword, 'client']);
  req.session.user = { id: result.lastID, name, email, role: 'client' };
  res.json({ ok: true, user: req.session.user });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const db = await dbPromise;
  const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ error: 'Credenciales inválidas' });
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.json({ ok: true, user: req.session.user });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', requireAuth, async (req, res) => {
  res.json({ user: req.session.user });
});

app.get('/api/content', async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all('SELECT slug, title, body FROM content_blocks ORDER BY id');
  res.json(rows);
});

app.get('/api/settings', async (req, res) => {
  const db = await dbPromise;
  const row = await db.get('SELECT value FROM settings WHERE key = ?', ['site_config']);
  res.json(parseSettings(row?.value || '{}'));
});

app.get('/api/services', async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all('SELECT * FROM services WHERE active = 1 ORDER BY id');
  res.json(rows);
});

app.get('/api/posts', async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all('SELECT * FROM posts WHERE published = 1 ORDER BY created_at DESC');
  res.json(rows);
});

app.get('/api/posts/:slug', async (req, res) => {
  const db = await dbPromise;
  const post = await db.get('SELECT * FROM posts WHERE slug = ? AND published = 1', [req.params.slug]);
  if (!post) return res.status(404).json({ error: 'Artículo no encontrado' });
  res.json(post);
});

app.get('/api/appointments', requireAuth, async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all('SELECT a.*, s.name as service_name FROM appointments a JOIN services s ON s.id = a.service_id WHERE a.user_id = ? ORDER BY a.scheduled_at DESC', [req.session.user.id]);
  res.json(rows);
});

app.post('/api/appointments', requireAuth, async (req, res) => {
  const db = await dbPromise;
  const { service_id, scheduled_at, notes } = req.body;
  await db.run('INSERT INTO appointments (user_id, service_id, scheduled_at, notes) VALUES (?, ?, ?, ?)', [req.session.user.id, service_id, scheduled_at, notes || '']);
  res.json({ ok: true });
});

app.get('/api/admin/appointments', requireAdmin, async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all('SELECT a.*, u.name as client_name, s.name as service_name FROM appointments a JOIN users u ON u.id = a.user_id JOIN services s ON s.id = a.service_id ORDER BY a.scheduled_at DESC');
  res.json(rows);
});

app.get('/api/admin/summary', requireAdmin, async (req, res) => {
  const db = await dbPromise;
  const totalAppointments = await db.get('SELECT COUNT(*) as count FROM appointments');
  const totalClients = await db.get('SELECT COUNT(*) as count FROM users WHERE role = ?', ['client']);
  const upcoming = await db.get('SELECT COUNT(*) as count FROM appointments WHERE status = ? AND scheduled_at >= ?', ['pending', new Date().toISOString()]);
  const completed = await db.get('SELECT COUNT(*) as count FROM appointments WHERE status = ?', ['completed']);
  const cancelled = await db.get('SELECT COUNT(*) as count FROM appointments WHERE status = ?', ['cancelled']);
  res.json({ totalAppointments: totalAppointments.count, totalClients: totalClients.count, upcoming: upcoming.count, completed: completed.count, cancelled: cancelled.count });
});

app.get('/api/admin/clients', requireAdmin, async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all('SELECT id, name, email, role, status, created_at FROM users WHERE role = ? ORDER BY created_at DESC', ['client']);
  res.json(rows);
});

app.get('/api/admin/settings', requireAdmin, async (req, res) => {
  const db = await dbPromise;
  const row = await db.get('SELECT value FROM settings WHERE key = ?', ['site_config']);
  res.json(parseSettings(row?.value || '{}'));
});

app.patch('/api/admin/settings', requireAdmin, async (req, res) => {
  const db = await dbPromise;
  const row = await db.get('SELECT value FROM settings WHERE key = ?', ['site_config']);
  const current = parseSettings(row?.value || '{}');
  const merged = { ...current, ...req.body };
  await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', ['site_config', JSON.stringify(merged)]);
  res.json(merged);
});

app.post('/api/admin/posts', requireAdmin, async (req, res) => {
  const db = await dbPromise;
  const { title, excerpt, content, published } = req.body;
  const slug = slugify(title);
  await db.run('INSERT INTO posts (slug, title, excerpt, content, published) VALUES (?, ?, ?, ?, ?)', [slug, title, excerpt || '', content, published ? 1 : 0]);
  res.json({ ok: true });
});

app.patch('/api/admin/appointments/:id', requireAdmin, async (req, res) => {
  const db = await dbPromise;
  const { status } = req.body;
  await db.run('UPDATE appointments SET status = ? WHERE id = ?', [status, req.params.id]);
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`Servidor listo en http://localhost:${port}`);
});
