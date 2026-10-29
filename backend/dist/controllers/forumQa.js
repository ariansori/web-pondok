"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteQA = exports.answerQA = exports.createQA = exports.getAdminQAs = exports.getPublicQAs = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
// Filter menerima istilah lama (Indonesia) maupun baru (Inggris)
const STATUS_FILTER = {
    pending: ['pending'],
    answered: ['answered', 'dijawab'],
    dijawab: ['answered', 'dijawab'],
    closed: ['closed', 'ditolak'],
    ditolak: ['closed', 'ditolak'],
};
// Nilai yang disimpan ke DB
const toDbStatus = (s) => {
    if (s === 'answered' || s === 'dijawab')
        return 'answered';
    if (s === 'closed' || s === 'ditolak')
        return 'closed';
    return null;
};
// Kolom yang boleh dilihat publik (tanpa email penanya)
const PUBLIC_COLUMNS = 'id, penanya, pertanyaan, jawaban, dijawab_oleh, dijawab_at, status, verified, created_at';
function getPaging(req) {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const page = Math.max(Number(req.query.page) || 1, 1);
    return { limit, offset: (page - 1) * limit };
}
// GET /api/forum/qa?limit=&page= (publik)
// Hanya pertanyaan yang sudah dijawab, tanpa email penanya.
exports.getPublicQAs = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { limit, offset } = getPaging(req);
    const [rows] = await connection_1.default.query(`SELECT ${PUBLIC_COLUMNS} FROM forum_qa
         WHERE status IN (?)
         ORDER BY COALESCE(dijawab_at, created_at) DESC
         LIMIT ? OFFSET ?`, [STATUS_FILTER.answered, limit, offset]);
    res.json({ success: true, data: rows });
});
// GET /api/forum/qa/admin?status=&limit=&page= (admin)
exports.getAdminQAs = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { limit, offset } = getPaging(req);
    const statuses = STATUS_FILTER[String(req.query.status)];
    const where = statuses ? 'WHERE status IN (?)' : '';
    const params = statuses ? [statuses] : [];
    const [rows] = await connection_1.default.query(`SELECT * FROM forum_qa ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    res.json({ success: true, data: rows });
});
// POST /api/forum/qa (publik)
exports.createQA = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const penanya = (0, validate_1.text)(body.penanya, 100);
    const email = (0, validate_1.text)(body.email, 150) || null;
    const pertanyaan = (0, validate_1.text)(body.pertanyaan, 3000);
    if (!penanya || !pertanyaan) {
        (0, validate_1.fail)(res, 400, 'Nama dan pertanyaan wajib diisi');
        return;
    }
    const [result] = await connection_1.default.query('INSERT INTO forum_qa (penanya, email, pertanyaan) VALUES (?, ?, ?)', [penanya, email, pertanyaan]);
    res.status(201).json({
        success: true,
        message: 'Pertanyaan berhasil dikirim. Kami akan segera membalas.',
        data: { id: result.insertId },
    });
});
// PUT /api/forum/qa/:id (admin) — menjawab atau menolak
exports.answerQA = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const body = req.body ?? {};
    const status = toDbStatus(body.status ?? 'answered');
    if (!status) {
        (0, validate_1.fail)(res, 400, 'Status tidak valid');
        return;
    }
    const jawaban = (0, validate_1.text)(body.jawaban, 10000);
    if (status === 'answered' && !jawaban) {
        (0, validate_1.fail)(res, 400, 'Jawaban wajib diisi');
        return;
    }
    const dijawabOleh = (0, validate_1.text)(body.dijawab_oleh, 100) || 'Dewan Asatidz Al-Fatich';
    // Pertanyaan yang ditolak tidak boleh bertanda "terverifikasi"
    const verified = status === 'answered' && body.verified !== false ? 1 : 0;
    const [result] = await connection_1.default.query('UPDATE forum_qa SET jawaban = ?, dijawab_oleh = ?, status = ?, verified = ?, dijawab_at = NOW() WHERE id = ?', [jawaban, dijawabOleh, status, verified, id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Pertanyaan tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Jawaban konsultasi berhasil diperbarui' });
});
// DELETE /api/forum/qa/:id (admin)
exports.deleteQA = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM forum_qa WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Pertanyaan tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Pertanyaan berhasil dihapus' });
});
//# sourceMappingURL=forumQa.js.map