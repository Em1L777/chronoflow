import { Router } from 'express';
import {
  handleExportAnalyticsCsv,
  handleGetAnalyticsOverview,
} from '../controllers/analytics.controller';

const router = Router();

router.get('/overview', handleGetAnalyticsOverview);
router.get('/export', handleExportAnalyticsCsv);

export default router;