import { prisma } from '../config/prisma';

export async function getAllActiveResources() {
  return prisma.resource.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'asc' },
  });
}