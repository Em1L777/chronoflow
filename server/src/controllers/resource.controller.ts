import type { NextFunction, Request, Response } from 'express';
import { getAllActiveResources } from '../services/resource.service';

export async function listResources(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const resources = await getAllActiveResources();
    res.json({ success: true, data: resources });
  } catch (error) {
    next(error);
  }
}