import { AppointmentStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../middlewares/errorHandler';

export interface AppointmentFilters {
  date?: string;
  from?: string;
  to?: string;
  resourceId?: string;
}

export async function getAppointments(filters: AppointmentFilters) {
  const { date, from, to, resourceId } = filters;

  return prisma.appointment.findMany({
    where: {
      ...(date ? { date } : {}),
      ...(from && to ? { date: { gte: from, lte: to } } : {}),
      ...(resourceId ? { resourceId } : {}),
    },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  });
}

export async function createAppointment(data: {
  resourceId: string;
  date: string;
  startTime: string;
  endTime: string;
  serviceName: string;
  clientName: string;
  price?: number;
  colorVariant?: string;
  status?: AppointmentStatus;
  notes?: string;
}) {
  return prisma.appointment.create({
    data: {
      resourceId: data.resourceId,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      serviceName: data.serviceName,
      clientName: data.clientName,
      price: data.price ?? 0,
      colorVariant: data.colorVariant ?? 'slate',
      status: data.status ?? AppointmentStatus.CONFIRMED,
      notes: data.notes ?? '',
    },
  });
}

export async function updateAppointment(
  id: string,
  patch: Partial<{
    resourceId: string;
    date: string;
    startTime: string;
    endTime: string;
    serviceName: string;
    clientName: string;
    price: number;
    colorVariant: string;
    status: AppointmentStatus;
    notes: string;
  }>
) {
  const existing = await prisma.appointment.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Appointment not found');
  }

  return prisma.appointment.update({
    where: { id },
    data: patch,
  });
}

export async function deleteAppointment(id: string) {
  const existing = await prisma.appointment.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Appointment not found');
  }

  await prisma.appointment.delete({ where: { id } });
}