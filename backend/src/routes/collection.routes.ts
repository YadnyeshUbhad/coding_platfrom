import { Router } from 'express';
import {
  getCollections,
  createCollection,
  deleteCollection,
  addQuestion,
  removeQuestion,
  getCollectionQuestions,
} from '../controllers/collection.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate, authorize('staff', 'admin'));

router.get('/', getCollections);
router.post('/', logAuditAction('create_collection', 'collection'), createCollection);
router.get('/:id/questions', getCollectionQuestions);
router.post('/:id/questions', logAuditAction('add_question_to_collection', 'collection'), addQuestion);
router.delete('/:id/questions/:qid', logAuditAction('remove_question_from_collection', 'collection'), removeQuestion);
router.delete('/:id', logAuditAction('delete_collection', 'collection'), deleteCollection);

export default router;
