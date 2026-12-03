import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../middlewares/errorHandler';
import {
  generateAnalyticsCsv,
  getAnalyticsOverview,
} from '../services/analytics.service';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function validateDateRange(from: unknown, to: unknown): { from: string; to: string } {
  if (typeof from !== 'string' || typeof to !== 'string') {
    throw new ApiError(400, 'Query parameters "from" and "to" are required (YYYY-MM-DD)');
  }
  if (!ISO_DATE_REGEX.test(from) || !ISO_DATE_REGEX.test(to)) {
    throw new ApiError(400, 'Invalid date format. Expected YYYY-MM-DD');
  }
  if (from > to) {
    throw new ApiError(400, '"from" date must be less than or equal to "to" date');
  }
  return { from, to };
}

export async function handleGetAnalyticsOverview(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { from, to } = validateDateRange(req.query.from, req.query.to);
    const overview = await getAnalyticsOverview(from, to);
    res.json({ success: true, data: overview });
  } catch (error) {
    next(error);
  }
}

export async function handleExportAnalyticsCsv(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { from, to } = validateDateRange(req.query.from, req.query.to);
    const csvContent = await generateAnalyticsCsv(from, to);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="chronoflow-analytics-${from}_${to}.csv"`
    );
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
}