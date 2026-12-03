import { PrismaClient, AppointmentStatus, ResourceType } from '@prisma/client';

const prisma = new PrismaClient();

const RESOURCES = [
  {
    id: 'res-anna',
    name: 'Anna Kovacs',
    role: 'Senior Stylist',
    type: ResourceType.STAFF,
    avatarInitials: 'AK',
    avatarBgColor: '#EEF2FF',
    weeklyCapacityHours: 42,
  },
  {
    id: 'res-lena',
    name: 'Lena Fischer',
    role: 'Colorist',
    type: ResourceType.STAFF,
    avatarInitials: 'LF',
    avatarBgColor: '#FCE7F3',
    weeklyCapacityHours: 42,
  },
  {
    id: 'res-marco',
    name: 'Marco Reyes',
    role: 'Master Barber',
    type: ResourceType.STAFF,
    avatarInitials: 'MR',
    avatarBgColor: '#E0F2FE',
    weeklyCapacityHours: 42,
  },
  {
    id: 'res-studio-a',
    name: 'Studio A',
    role: 'Treatment Suite',
    type: ResourceType.ROOM,
    avatarInitials: 'SA',
    avatarBgColor: '#F1F5F9',
    weeklyCapacityHours: 42,
  },
  {
    id: 'res-room-2',
    name: 'Room 2',
    role: 'Private Room',
    type: ResourceType.ROOM,
    avatarInitials: 'R2',
    avatarBgColor: '#FEF3C7',
    weeklyCapacityHours: 42,
  },
];

const SERVICES = [
  { name: 'Haircut & Style', durationMinutes: 60, price: 55, color: 'slate' },
  { name: 'Full Color & Gloss', durationMinutes: 120, price: 110, color: 'sky' },
  { name: 'Beard & Fade', durationMinutes: 60, price: 40, color: 'rose' },
  { name: 'Keratin Therapy', durationMinutes: 90, price: 85, color: 'sky' },
  { name: 'Express Trim', durationMinutes: 30, price: 30, color: 'slate' },
  { name: 'Studio Session', durationMinutes: 60, price: 45, color: 'rose' },
];

const CLIENTS = [
  'J. Morgan',
  'E. Vance',
  'M. Lindqvist',
  'S. Morales',
  'D. Kovalenko',
  'C. Dubois',
  'T. Novak',
  'H. Sato',
  'L. Moretti',
  'A. Bergstrom',
];

function formatDateISO(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Простой детерминированный генератор псевдослучайных чисел
function createRng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

async function main() {
  console.log('Cleaning existing records...');
  await prisma.appointment.deleteMany();
  await prisma.resource.deleteMany();

  console.log('Seeding resources...');
  await prisma.resource.createMany({
    data: RESOURCES,
  });

  const rng = createRng(20261031);
  const appointments: Array<{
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
  }> = [];

  // 1. Базовые записи для SchedulePage на 2026-10-22
  appointments.push(
    {
      resourceId: 'res-anna',
      date: '2026-10-22',
      startTime: '09:00',
      endTime: '10:00',
      serviceName: 'Haircut & Style',
      clientName: 'J. Morgan',
      price: 55,
      colorVariant: 'slate',
      status: AppointmentStatus.CONFIRMED,
      notes: 'Regular client',
    },
    {
      resourceId: 'res-lena',
      date: '2026-10-22',
      startTime: '11:00',
      endTime: '13:00',
      serviceName: 'Full Color & Gloss',
      clientName: 'E. Vance',
      price: 110,
      colorVariant: 'sky',
      status: AppointmentStatus.IN_PROGRESS,
      notes: '',
    },
    {
      resourceId: 'res-marco',
      date: '2026-10-22',
      startTime: '14:30',
      endTime: '15:30',
      serviceName: 'Beard & Fade',
      clientName: 'M. Lindqvist',
      price: 40,
      colorVariant: 'rose',
      status: AppointmentStatus.CONFIRMED,
      notes: '',
    }
  );

  // 2. Генерация записей с 1 сентября по 31 октября 2026
  const startDate = new Date(Date.UTC(2026, 8, 1)); // 2026-09-01
  const endDate = new Date(Date.UTC(2026, 9, 31));  // 2026-10-31

  // Веса загрузки ресурсов (Anna ~88%, Lena ~81%, Marco ~74%, Studio A ~69%, Room 2 ~52%)
  const resourceLoadWeights: Record<string, number> = {
    'res-anna': 0.86,
    'res-lena': 0.79,
    'res-marco': 0.73,
    'res-studio-a': 0.68,
    'res-room-2': 0.51,
  };

  for (
    let d = new Date(startDate);
    d <= endDate;
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    const dateStr = formatDateISO(d);
    if (dateStr === '2026-10-22') continue; // Уже добавили вручную выше

    const dayOfWeek = d.getUTCDay(); // 0 = Sun, 5 = Fri, 6 = Sat
    const isPeakDay = dayOfWeek === 5 || dayOfWeek === 6;
    const isSunday = dayOfWeek === 0;
    const isOctober = d.getUTCMonth() === 9;

    for (const resource of RESOURCES) {
      let currentMin = 9 * 60; // 09:00
      const endOfDayMin = 18 * 60; // 18:00

      while (currentMin < endOfDayMin) {
        const hour = Math.floor(currentMin / 60);
        const isPeakHour = hour >= 15 && hour < 17;

        let probability = resourceLoadWeights[resource.id] ?? 0.65;
        if (isPeakDay && isPeakHour) probability = Math.min(0.96, probability + 0.22);
        if (isSunday) probability *= 0.65;
        if (!isOctober) probability *= 0.92; // Сентябрь чуть ниже октября (+8.6% рост)

        const service = SERVICES[Math.floor(rng() * SERVICES.length)];
        if (currentMin + service.durationMinutes > endOfDayMin) break;

        if (rng() < probability) {
          // Определяем статус (около 73% Completed, 13% Confirmed, 10% Cancelled, 4% Pending/InProgress)
          const statusRoll = rng();
          let status: AppointmentStatus = AppointmentStatus.COMPLETED;
          if (statusRoll > 0.90) {
            status = AppointmentStatus.CANCELLED;
          } else if (statusRoll > 0.77) {
            status = AppointmentStatus.CONFIRMED;
          } else if (statusRoll > 0.74) {
            status = AppointmentStatus.PENDING;
          } else if (statusRoll > 0.73) {
            status = AppointmentStatus.IN_PROGRESS;
          }

          const client = CLIENTS[Math.floor(rng() * CLIENTS.length)];

          appointments.push({
            resourceId: resource.id,
            date: dateStr,
            startTime: minutesToTime(currentMin),
            endTime: minutesToTime(currentMin + service.durationMinutes),
            serviceName: service.name,
            clientName: client,
            price: service.price,
            colorVariant: service.color,
            status,
            notes: '',
          });

          currentMin += service.durationMinutes;
        } else {
          currentMin += 30;
        }
      }
    }
  }

  console.log(`Seeding ${appointments.length} appointments...`);
  await prisma.appointment.createMany({
    data: appointments,
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });