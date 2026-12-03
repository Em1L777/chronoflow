import { Router } from 'express';
import {
  handleCreateAppointment,
  handleDeleteAppointment,
  handleUpdateAppointment,
  listAppointments,
} from '../controllers/appointment.controller';

const router = Router();

router.get('/', listAppointments);
router.post('/', handleCreateAppointment);
router.patch('/:id', handleUpdateAppointment);
router.delete('/:id', handleDeleteAppointment);

export default router;