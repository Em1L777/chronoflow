import type { NextFunction, Request, Response } from 'express';
import {
  createAppointment,
  deleteAppointment,
  getAppointments,
  updateAppointment,
} from '../services/appointment.service';
import { ApiError } from '../middlewares/errorHandler';

export async function listAppointments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { date, from, to, resourceId } = req.query;
    const appointments = await getAppointments({
      date: typeof date === 'string' ? date : undefined,
      from: typeof from === 'string' ? from : undefined,
      to: typeof to === 'string' ? to : undefined,
      resourceId: typeof resourceId === 'string' ? resourceId : undefined,
    });
    res.json({ success: true, data: appointments });
  } catch (error) {
    next(error);
  }
}

export async function handleCreateAppointment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { resourceId, date, startTime, endTime, serviceName, clientName } =
      req.body;

    if (!resourceId || !date || !startTime || !endTime || !serviceName || !clientName) {
      throw new ApiError(400, 'Missing required appointment fields');
    }

    const created = await createAppointment(req.body);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateAppointment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (typeof id !== 'string') {
      throw new ApiError(400, 'Invalid appointment ID');
    }
    const updated = await updateAppointment(id, req.body);
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function handleDeleteAppointment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (typeof id !== 'string') {
      throw new ApiError(400, 'Invalid appointment ID');
    }
    await deleteAppointment(id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}