import pool from './database.js';
import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import 'dotenv/config';
const app = express();
async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      image TEXT,
      description TEXT NOT NULL,
      price NUMERIC(10,2) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('Base de datos de productos preparada.');
}
const PORT = Number(process.env.PORT || 3001);

app.set('trust proxy', 1);
app.use(express.json());

const required = [
  'DISCORD_CLIENT_ID',
  'DISCORD_CLIENT_SECRET',
  'DISCORD_REDIRECT_URI',
  'SESSION_SECRET',
  'ADMIN_DISCORD_ID'
];

const missing = required.filter(key => !process.env[key]);

app.use(session({
  name: 'cuxial.sid',
  secret: process.env.SESSION_SECRET || 'development-only-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));

app.get('/api/config', (_req, res) => {
  res.json({ configured: missing.length === 0, missing });
});

app.get('/auth/discord', (req, res) => {
  if (missing.length) {
    return res.status(503).send(`Falta configurar: ${missing.join(', ')}`);
  }

  const state = crypto.randomBytes(24).toString('hex');
  req.session.oauthState = state;

  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    redirect_uri: process.env.DISCORD_REDIRECT_URI,
    response_type: 'code',
    scope: 'identify',
    state
  });

  res.redirect(`https://discord.com/oauth2/authorize?${params}`);
});

app.get('/auth/discord/callback', async (req, res) => {
  try {
    if (
      !req.query.code ||
      !req.query.state ||
      req.query.state !== req.session.oauthState
    ) {
      return res.status(400).send('Verificación OAuth inválida.');
    }

    delete req.session.oauthState;

    const body = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code: String(req.query.code),
      redirect_uri: process.env.DISCORD_REDIRECT_URI
    });

    const tokenResponse = await fetch(
      'https://discord.com/api/oauth2/token',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body
      }
    );

    const token = await tokenResponse.json();

    if (!tokenResponse.ok) {
      return res.status(401).send('Discord rechazó la autorización.');
    }

    const userResponse = await fetch(
      'https://discord.com/api/users/@me',
      {
        headers: {
          Authorization: `Bearer ${token.access_token}`
        }
      }
    );

    const user = await userResponse.json();

    if (!userResponse.ok) {
      return res.status(401).send('No se pudo verificar tu cuenta.');
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      global_name: user.global_name || user.username,
      avatar: user.avatar
    };

    res.redirect('/');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error al iniciar sesión con Discord.');
  }
});

app.get('/api/me', (req, res) => {
  const user = req.session.user || null;

  res.json({
    user,
    isAdmin: !!user && user.id === process.env.ADMIN_DISCORD_ID
  });
});

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Inicia sesión con Discord.' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (
    !req.session.user ||
    req.session.user.id !== process.env.ADMIN_DISCORD_ID
  ) {
    return res.status(403).json({ error: 'Acceso reservado al administrador.' });
  }
  next();
}

app.post('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('cuxial.sid').json({ ok: true });
  });
});

app.get('/api/admin/check', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/orders', requireLogin, (_req, res) => {
  res.json({ orders: [] });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  res.json({ orders: [] });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '../dist');

app.use(express.static(dist));

app.get('*', (_req, res) => {
  res.sendFile(path.join(dist, 'index.html'));
});

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CUXIAL STORE escuchando en el puerto ${PORT}`);
    });
  })
  .catch(error => {
    console.error('Error conectando la base de datos:', error);
  });
