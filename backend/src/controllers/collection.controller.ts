import { Response, NextFunction } from 'express';
import { query } from '../db/pool';

export const getCollections = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  try {
    const cols = await query(
      `SELECT qc.*, COUNT(cq.question_id)::integer as question_count
       FROM question_collections qc
       LEFT JOIN collection_questions cq ON cq.collection_id = qc.id
       WHERE qc.created_by = $1 OR qc.is_shared = true
       GROUP BY qc.id
       ORDER BY qc.name ASC`,
      [userId]
    );
    res.json({ success: true, data: cols.rows });
  } catch (error) {
    next(error);
  }
};

export const createCollection = async (req: any, res: Response, next: NextFunction) => {
  const { name, description, isShared } = req.body;
  const userId = req.user.id;
  try {
    const colRes = await query(
      `INSERT INTO question_collections (created_by, name, description, is_shared)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, name, description || null, isShared || false]
    );
    res.json({ success: true, data: colRes.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const deleteCollection = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  try {
    const resDelete = await query(
      'DELETE FROM question_collections WHERE id = $1 AND created_by = $2 RETURNING id',
      [id, userId]
    );
    if (resDelete.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Collection not found' });
    }
    res.json({ success: true, message: 'Collection deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const addQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { id: collectionId } = req.params;
  const { questionId, orderIndex } = req.body;
  try {
    await query(
      `INSERT INTO collection_questions (collection_id, question_id, order_index)
       VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [collectionId, questionId, orderIndex || 0]
    );
    res.json({ success: true, message: 'Question added to collection' });
  } catch (error) {
    next(error);
  }
};

export const removeQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { id: collectionId, qid } = req.params;
  try {
    await query(
      'DELETE FROM collection_questions WHERE collection_id = $1 AND question_id = $2',
      [collectionId, qid]
    );
    res.json({ success: true, message: 'Question removed from collection' });
  } catch (error) {
    next(error);
  }
};

export const getCollectionQuestions = async (req: any, res: Response, next: NextFunction) => {
  const { id: collectionId } = req.params;
  try {
    const questions = await query(
      `SELECT q.id, q.title, q.difficulty, cq.order_index 
       FROM collection_questions cq
       JOIN questions q ON q.id = cq.question_id
       WHERE cq.collection_id = $1
       ORDER BY cq.order_index ASC`,
      [collectionId]
    );
    res.json({ success: true, data: questions.rows });
  } catch (error) {
    next(error);
  }
};
