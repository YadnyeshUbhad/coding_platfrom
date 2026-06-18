import { Router } from 'express';
import {
  getQuestions,
  createQuestion,
  getQuestion,
  updateQuestion,
  deleteQuestion,
  getCategories,
} from '../controllers/question.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { questionSchema } from '../validators/question.validators';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

router.get('/categories', getCategories);
router.get('/', getQuestions);
router.post('/', authorize('staff', 'admin'), validate(questionSchema), logAuditAction('create_question', 'question'), createQuestion);
router.get('/:id', getQuestion);
router.put('/:id', authorize('staff', 'admin'), validate(questionSchema), logAuditAction('update_question', 'question'), updateQuestion);
router.delete('/:id', authorize('staff', 'admin'), logAuditAction('delete_question', 'question'), deleteQuestion);

export default router;
