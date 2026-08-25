import { Router } from 'express';
import {
  createHabit,
  getHabits,
  getHabitById,
  updateHabit,
  deleteHabit,
} from '../controllers/habitController';
import {
  checkInToday,
  backfillCheckIn,
  deleteCheckIn,
  getHabitHistory,
} from '../controllers/checkinController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Habit routes
router.post('/', createHabit);          
router.get('/', getHabits);             
router.get('/:id', getHabitById);       router.patch('/:id', updateHabit);      
router.delete('/:id', deleteHabit);     

// Check-in routes
router.post('/:id/checkin', checkInToday);            
router.post('/:id/backfill', backfillCheckIn);        
router.delete('/:id/checkin/:localDate', deleteCheckIn); 
router.get('/:id/history', getHabitHistory);         

export default router;