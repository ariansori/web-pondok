"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const agenda_1 = require("../controllers/agenda");
const router = (0, express_1.Router)();
router.get('/', agenda_1.getAgendas);
router.get('/:id', agenda_1.getAgendaById);
router.post('/', auth_1.requireAdmin, agenda_1.createAgenda);
router.put('/:id', auth_1.requireAdmin, agenda_1.updateAgenda);
router.delete('/:id', auth_1.requireAdmin, agenda_1.deleteAgenda);
exports.default = router;
//# sourceMappingURL=agenda.js.map