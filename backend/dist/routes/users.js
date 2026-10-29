"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const users_1 = require("../controllers/users");
const router = (0, express_1.Router)();
router.use(auth_1.requireSuperAdmin);
router.get('/', users_1.listUsers);
router.post('/', users_1.createUser);
router.put('/:id', users_1.updateUser);
router.delete('/:id', users_1.deleteUser);
exports.default = router;
//# sourceMappingURL=users.js.map