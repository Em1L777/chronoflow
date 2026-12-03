import { Router } from 'express';
import resourceRoutes from './resource.routes';
import appointmentRoutes from './appointment.routes';
import analyticsRoutes from './analytics.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/resources', resourceRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/analytics', analyticsRoutes);

export default router;