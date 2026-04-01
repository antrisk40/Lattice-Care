import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding the Lattice Care database...');

  const passwordHash = await bcrypt.hash('Admin@123', 10);

  // 1. Create Super Admin
  const superAdmin = await prisma.staff.upsert({
    where: { email: 'admin@lattice.care' },
    update: { ward: 'SYSTEM' },
    create: {
      email: 'admin@lattice.care',
      passwordHash,
      role: 'SUPER_ADMIN',
      ward: 'SYSTEM',
      isActive: true,
    },
  });
  console.log('✅ Created Super Admin');

  // 2. Create Doctors
  await prisma.staff.upsert({
    where: { email: 'doctor1@lattice.care' },
    update: { ward: 'ICU_A' },
    create: {
      email: 'doctor1@lattice.care',
      passwordHash,
      role: 'DOCTOR',
      ward: 'ICU_A',
      isActive: true,
    },
  });

  await prisma.staff.upsert({
    where: { email: 'doctor2@lattice.care' },
    update: { ward: 'ICU_B' },
    create: {
      email: 'doctor2@lattice.care',
      passwordHash,
      role: 'DOCTOR',
      ward: 'ICU_B',
      isActive: true,
    },
  });
  console.log('✅ Created 2 Doctors');

  // 3. Create Nurses
  const nurses = [
    { email: 'nurse1@lattice.care', ward: 'ICU_A' },
    { email: 'nurse2@lattice.care', ward: 'ICU_B' },
    { email: 'nurse3@lattice.care', ward: 'ER' },
  ];

  for (const nurse of nurses) {
    await prisma.staff.upsert({
      where: { email: nurse.email },
      update: { ward: nurse.ward },
      create: {
        email: nurse.email,
        passwordHash,
        role: 'NURSE',
        ward: nurse.ward,
        isActive: true,
      },
    });
  }
  console.log('✅ Created 3 Nurses');

  console.log('✨ Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
