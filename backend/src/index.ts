import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import path from 'path';

import { errorHandler } from './middleware/errorHandler';
import { runStartupMigrations } from './db/migrate';
import profilRoutes from './routes/profil';
import lembagaRoutes from './routes/lembaga';
import agendaRoutes from './routes/agenda';
import maklumatRoutes from './routes/maklumat';
import galeriRoutes from './routes/galeri';
import artikelRoutes from './routes/artikel';
import forumRoutes from './routes/forum';
import psmbRoutes from './routes/psmb';
import statsRoutes from './routes/stats';

import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import adminStatsRoutes from './routes/adminStats';
import uploadRoutes from './routes/upload';
import penulisRoutes from './routes/penulis';
import pendiriRoutes from './routes/pendiri';

const app = express();
// Percayai reverse proxy (Railway, Nginx, Cloudflare) agar express-rate-limit membaca IP klien asli
app.set('trust proxy', 1);

const PORT = process.env.PORT || process.env.BACKEND_PORT || 5500;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3500';
const PSMB_FRONTEND_URL = process.env.PSMB_FRONTEND_URL || 'http://localhost:3501';
const UPLOADS_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../uploads');

// ── Security & Performance Middleware ──
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(compression() as any);

// Di production, log tanpa query string agar tidak membocorkan parameter sensitif
morgan.token('path-only', (req) => (req.url || '').split('?')[0]);
app.use(
  IS_PRODUCTION
    ? morgan(':remote-addr :method :path-only :status :response-time ms')
    : morgan('dev'),
);

// ── CORS ──
const parseOrigins = (value?: string): string[] =>
  (value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const devOrigins = IS_PRODUCTION
  ? []
  : [
      'http://localhost:3500',
      'http://127.0.0.1:3500',
      'http://localhost:3501',
      'http://127.0.0.1:3501',
      'http://localhost:3000',
      'http://localhost:3001',
    ];

const allowedOrigins = Array.from(
  new Set([
    ...parseOrigins(FRONTEND_URL),
    ...parseOrigins(PSMB_FRONTEND_URL),
    ...devOrigins,
  ]),
);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Psmb-No', 'X-Psmb-Code'],
}));

// ── Body Parsing ──
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Static Files (uploads) ──
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      // Sandbox konten non-gambar (mis. PDF) agar tidak bisa mengeksekusi skrip di origin API
      if (!/\.(jpe?g|png|webp|gif)$/i.test(filePath)) {
        res.setHeader('Content-Security-Policy', 'sandbox');
      }
    },
  }),
);

// ── Health Check ──
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString(), service: 'alfatich-api' });
});

// ── API Routes ──
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/admin/stats', adminStatsRoutes);
app.use('/api/profil', profilRoutes);
app.use('/api/lembaga', lembagaRoutes);
app.use('/api/agenda', agendaRoutes);
app.use('/api/maklumat', maklumatRoutes);
app.use('/api/galeri', galeriRoutes);
app.use('/api/artikel', artikelRoutes);
app.use('/api/penulis', penulisRoutes);
app.use('/api/pendiri', pendiriRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/psmb', psmbRoutes);
app.use('/api/stats', statsRoutes);

// ── 404 Handler ──
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

// ── Error Handler ──
app.use(errorHandler);

// ── Start Server ──
async function startServer() {
  try {
    await runStartupMigrations();
  } catch (err) {
    console.error('❌ [Auto-Migrate] Gagal saat startup:', (err as Error).message);
    if (process.env.MIGRATE_STRICT === 'true') {
      process.exit(1);
    }
  }

  app.listen(PORT, () => {
    console.log(`✅ Al-Fatich API server running on http://localhost:${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();

export default app;
