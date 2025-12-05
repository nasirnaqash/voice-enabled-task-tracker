import { Router } from 'express';
import {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskPosition,
  deleteTask,
  parseVoice,
} from '../controllers/tasksController.js';

const router = Router();

// Parse voice input (must be before :id route)
router.post('/parse-voice', parseVoice);

// CRUD routes
router.get('/', getAllTasks);
router.get('/:id', getTaskById);
router.post('/', createTask);
router.put('/:id', updateTask);
router.patch('/:id/position', updateTaskPosition);
router.delete('/:id', deleteTask);

export default router;
