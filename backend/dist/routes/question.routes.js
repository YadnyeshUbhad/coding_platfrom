"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const question_controller_1 = require("../controllers/question.controller");
const auth_1 = require("../middleware/auth");
const validate_1 = require("../middleware/validate");
const question_validators_1 = require("../validators/question.validators");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/categories', question_controller_1.getCategories);
router.get('/', question_controller_1.getQuestions);
router.post('/', (0, auth_1.authorize)('staff', 'admin'), (0, validate_1.validate)(question_validators_1.questionSchema), (0, auditLog_1.logAuditAction)('create_question', 'question'), question_controller_1.createQuestion);
router.get('/:id', question_controller_1.getQuestion);
router.put('/:id', (0, auth_1.authorize)('staff', 'admin'), (0, validate_1.validate)(question_validators_1.questionSchema), (0, auditLog_1.logAuditAction)('update_question', 'question'), question_controller_1.updateQuestion);
router.delete('/:id', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('delete_question', 'question'), question_controller_1.deleteQuestion);
exports.default = router;
//# sourceMappingURL=question.routes.js.map