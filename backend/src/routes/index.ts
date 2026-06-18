import { Router, Request, Response, NextFunction } from 'express';
import authRouter from './auth.routes';
import adminRouter from './admin.routes';
import sessionRouter from './session.routes';
import questionRouter from './question.routes';
import sessionQuestionRouter from './sessionQuestion.routes';
import executionRouter from './execution.routes';
import submissionRouter from './submission.routes';
import leaderboardRouter from './leaderboard.routes';
import solutionRouter from './solution.routes';
import analyticsRouter from './analytics.routes';
import notificationRouter from './notification.routes';
import discussionRouter from './discussion.routes';
import collectionRouter from './collection.routes';
import profileRouter from './profile.routes';
import { getSessionSubmissions } from '../controllers/submission.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// ─── Core auth & profile ────────────────────────────────────────────────────
router.use('/auth', authRouter);
router.use('/profile', profileRouter);

// ─── Admin panel ─────────────────────────────────────────────────────────────
router.use('/admin', adminRouter);

// ─── Sessions ─────────────────────────────────────────────────────────────────
router.use('/sessions', sessionRouter);

// ─── Session-scoped sub-routes (mergeParams: true) ───────────────────────────
// Published questions in a session
router.use('/sessions/:sessionId/questions', sessionQuestionRouter);

// Session leaderboard
router.use('/sessions/:sessionId/leaderboard', leaderboardRouter);

// Session submissions (staff)
router.get(
  '/sessions/:sessionId/submissions',
  authenticate,
  authorize('staff', 'admin'),
  getSessionSubmissions
);

// Solution for a specific session question
router.use('/sessions/:sessionId/questions/:qid/solution', solutionRouter);

// ─── Question bank ────────────────────────────────────────────────────────────
router.use('/questions', questionRouter);

// ─── Discussion (mounted under /questions) ────────────────────────────────────
router.use('/questions', discussionRouter);

// ─── Code execution ───────────────────────────────────────────────────────────
router.use('/execute', executionRouter);

// ─── Submissions (own) ────────────────────────────────────────────────────────
router.use('/submissions', submissionRouter);

// ─── Analytics ────────────────────────────────────────────────────────────────
router.use('/analytics', analyticsRouter);

// ─── Notifications ────────────────────────────────────────────────────────────
router.use('/notifications', notificationRouter);

// ─── Collections ─────────────────────────────────────────────────────────────
router.use('/collections', collectionRouter);

export default router;
