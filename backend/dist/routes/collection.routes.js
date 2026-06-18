"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const collection_controller_1 = require("../controllers/collection.controller");
const auth_1 = require("../middleware/auth");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate, (0, auth_1.authorize)('staff', 'admin'));
router.get('/', collection_controller_1.getCollections);
router.post('/', (0, auditLog_1.logAuditAction)('create_collection', 'collection'), collection_controller_1.createCollection);
router.get('/:id/questions', collection_controller_1.getCollectionQuestions);
router.post('/:id/questions', (0, auditLog_1.logAuditAction)('add_question_to_collection', 'collection'), collection_controller_1.addQuestion);
router.delete('/:id/questions/:qid', (0, auditLog_1.logAuditAction)('remove_question_from_collection', 'collection'), collection_controller_1.removeQuestion);
router.delete('/:id', (0, auditLog_1.logAuditAction)('delete_collection', 'collection'), collection_controller_1.deleteCollection);
exports.default = router;
//# sourceMappingURL=collection.routes.js.map