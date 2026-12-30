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

import multer from 'multer';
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
import fs from 'fs';


const uploadDir = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname);
    cb(null, `${Date.now()}${extension}`);
  }
});

const upload = multer({ storage });

// Mostrar productos
app.get('/api/products', async (_req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products ORDER BY id DESC'
    );
    res.json({ products: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al cargar productos' });
  }
});

// Mostrar imágenes
app.use('/uploads', express.static(uploadDir));

// Agregar productos
app.post('/api/admin/products', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price } = req.body;

    if (!name || !description || price === undefined || price === '') {
      return res.status(400).json({ error: 'Completa todos los campos' });
    }

    const image = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await pool.query(
      `INSERT INTO products (name, image, description, price)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, image, description, price]
    );

    res.status(201).json({ product: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al guardar el producto' });
  }
});

// Editar productos
app.put('/api/admin/products/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await pool.query(
      `UPDATE products
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           image = COALESCE($4, image)
       WHERE id = $5
       RETURNING *`,
      [name || null, description || null, price || null, image, req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json({ product: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al editar el producto' });
  }
});

// Eliminar productos
app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM products WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json({ message: 'Producto eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar el producto' });
  }
});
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
