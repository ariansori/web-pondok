"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const compression_1 = __importDefault(require("compression"));
const path_1 = __importDefault(require("path"));
const errorHandler_1 = require("./middleware/errorHandler");
const migrate_1 = require("./db/migrate");
const profil_1 = __importDefault(require("./routes/profil"));
const lembaga_1 = __importDefault(require("./routes/lembaga"));
const agenda_1 = __importDefault(require("./routes/agenda"));
const maklumat_1 = __importDefault(require("./routes/maklumat"));
const galeri_1 = __importDefault(require("./routes/galeri"));
const artikel_1 = __importDefault(require("./routes/artikel"));
const forum_1 = __importDefault(require("./routes/forum"));
const psmb_1 = __importDefault(require("./routes/psmb"));
const stats_1 = __importDefault(require("./routes/stats"));
const auth_1 = __importDefault(require("./routes/auth"));
const users_1 = __importDefault(require("./routes/users"));
const adminStats_1 = __importDefault(require("./routes/adminStats"));
const upload_1 = __importDefault(require("./routes/upload"));
const penulis_1 = __importDefault(require("./routes/penulis"));
const pendiri_1 = __importDefault(require("./routes/pendiri"));
const app = (0, express_1.default)();
// Percayai reverse proxy (Railway, Nginx, Cloudflare) agar express-rate-limit membaca IP klien asli
app.set('trust proxy', 1);
const PORT = process.env.PORT || process.env.BACKEND_PORT || 5500;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3500';
const PSMB_FRONTEND_URL = process.env.PSMB_FRONTEND_URL || 'http://localhost:3501';
const UPLOADS_DIR = process.env.UPLOAD_DIR
    ? path_1.default.resolve(process.env.UPLOAD_DIR)
    : path_1.default.resolve(__dirname, '../uploads');
// ── Security & Performance Middleware ──
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use((0, compression_1.default)());
// Di production, log tanpa query string agar tidak membocorkan parameter sensitif
morgan_1.default.token('path-only', (req) => (req.url || '').split('?')[0]);
app.use(IS_PRODUCTION
    ? (0, morgan_1.default)(':remote-addr :method :path-only :status :response-time ms')
    : (0, morgan_1.default)('dev'));
// ── CORS ──
const parseOrigins = (value) => (value || '')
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
const allowedOrigins = Array.from(new Set([
    ...parseOrigins(FRONTEND_URL),
    ...parseOrigins(PSMB_FRONTEND_URL),
    ...devOrigins,
]));
app.use((0, cors_1.default)({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Psmb-No', 'X-Psmb-Code'],
}));
// ── Body Parsing ──
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// ── Static Files (uploads) ──
app.use('/uploads', express_1.default.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        // Sandbox konten non-gambar (mis. PDF) agar tidak bisa mengeksekusi skrip di origin API
        if (!/\.(jpe?g|png|webp|gif)$/i.test(filePath)) {
            res.setHeader('Content-Security-Policy', 'sandbox');
        }
    },
}));
// ── Health Check ──
app.get('/health', (_req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString(), service: 'alfatich-api' });
});
// ── API Routes ──
app.use('/api/auth', auth_1.default);
app.use('/api/upload', upload_1.default);
app.use('/api/users', users_1.default);
app.use('/api/admin/stats', adminStats_1.default);
app.use('/api/profil', profil_1.default);
app.use('/api/lembaga', lembaga_1.default);
app.use('/api/agenda', agenda_1.default);
app.use('/api/maklumat', maklumat_1.default);
app.use('/api/galeri', galeri_1.default);
app.use('/api/artikel', artikel_1.default);
app.use('/api/penulis', penulis_1.default);
app.use('/api/pendiri', pendiri_1.default);
app.use('/api/forum', forum_1.default);
app.use('/api/psmb', psmb_1.default);
app.use('/api/stats', stats_1.default);
// ── 404 Handler ──
app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});
// ── Error Handler ──
app.use(errorHandler_1.errorHandler);
// ── Start Server ──
async function startServer() {
    try {
        await (0, migrate_1.runStartupMigrations)();
    }
    catch (err) {
        console.error('❌ [Auto-Migrate] Gagal saat startup:', err.message);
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
exports.default = app;
//# sourceMappingURL=index.js.map