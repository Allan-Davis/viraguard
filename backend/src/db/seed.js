const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding ViraGuard database...');

  const hash = (p) => bcrypt.hash(p, 10);

  // ── Admin ────────────────────────────────────────────────
  const adminUser = await prisma.user.upsert({
    where: { phone: '+254700000000' },
    update: {},
    create: {
      name: 'Health Admin',
      phone: '+254700000000',
      email: 'admin@viraguard.app',
      password: await hash('Admin1234!'),
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin:', adminUser.phone);

  // ── Doctors ──────────────────────────────────────────────
  const doc1 = await prisma.user.upsert({
    where: { phone: '+254711000001' },
    update: {},
    create: {
      name: 'Dr. Fatuma Ali',
      phone: '+254711000001',
      email: 'fatuma@viraguard.app',
      password: await hash('Doctor1234!'),
      role: 'DOCTOR',
      doctorProfile: {
        create: { specialty: 'Infectious Disease', facility: 'Kenyatta National Hospital', licenseNo: 'KMD-4521' },
      },
    },
    include: { doctorProfile: true },
  });

  const doc2 = await prisma.user.upsert({
    where: { phone: '+254711000002' },
    update: {},
    create: {
      name: 'Dr. John Mwenda',
      phone: '+254711000002',
      email: 'john@viraguard.app',
      password: await hash('Doctor1234!'),
      role: 'DOCTOR',
      doctorProfile: {
        create: { specialty: 'Emergency Medicine', facility: 'Nairobi West Hospital', licenseNo: 'KMD-3812' },
      },
    },
    include: { doctorProfile: true },
  });
  console.log('✅ Doctors seeded');

  // ── Patients ─────────────────────────────────────────────
  const patientsData = [
    {
      phone: '+254722000001', name: 'Amara Osei', age: 34,
      location: 'Kibera, Nairobi', lat: -1.3167, lng: 36.7892,
      risk: 'HIGH', day: 7, temp: 39.2,
      symptoms: { fever: true, vomiting: true, headache: true },
    },
    {
      phone: '+254722000002', name: 'Faith Wanjiku', age: 28,
      location: 'Westlands, Nairobi', lat: -1.2677, lng: 36.8052,
      risk: 'MEDIUM', day: 6, temp: 38.1,
      symptoms: { fever: true, fatigue: true },
    },
    {
      phone: '+254722000003', name: 'David Mwangi', age: 52,
      location: 'Kasarani, Nairobi', lat: -1.2208, lng: 36.8985,
      risk: 'LOW', day: 10, temp: 37.4,
      symptoms: { fatigue: true },
    },
    {
      phone: '+254722000004', name: 'Grace Achieng', age: 23,
      location: 'Mathare, Nairobi', lat: -1.2630, lng: 36.8494,
      risk: 'HIGH', day: 2, temp: 40.1,
      symptoms: { fever: true, bleeding: true, vomiting: true },
    },
    {
      phone: '+254722000005', name: 'James Kimani', age: 45,
      location: 'Ruiru, Nairobi', lat: -1.1456, lng: 36.9642,
      risk: 'MEDIUM', day: 8, temp: 37.9,
      symptoms: { fever: true, rash: true },
    },
  ];

  for (const pd of patientsData) {
    const quarantineStart = new Date(Date.now() - pd.day * 86400000);
    const quarantineEnd = new Date(quarantineStart.getTime() + 21 * 86400000);

    const patient = await prisma.user.upsert({
      where: { phone: pd.phone },
      update: {},
      create: {
        name: pd.name,
        phone: pd.phone,
        email: `${pd.name.toLowerCase().replace(' ', '.')}@example.com`,
        password: await hash('Patient1234!'),
        role: 'PATIENT',
        patientProfile: {
          create: {
            age: pd.age,
            location: pd.location,
            latitude: pd.lat,
            longitude: pd.lng,
            quarantineStart,
            quarantineEnd,
            riskLevel: pd.risk,
            assignedDoctorId: doc1.doctorProfile?.id,
          },
        },
      },
      include: { patientProfile: true },
    });

    // Seed daily reports
    for (let d = 0; d < pd.day; d++) {
      const baseTemp = pd.temp - (pd.day - d) * 0.1;
      await prisma.dailyReport.upsert({
        where: { id: `seed-report-${pd.phone}-${d}` },
        update: {},
        create: {
          id: `seed-report-${pd.phone}-${d}`,
          patientId: patient.patientProfile.id,
          temperature: parseFloat((baseTemp + Math.random() * 0.3 - 0.15).toFixed(1)),
          oxygenSat: 95 + Math.random() * 4,
          heartRate: 80 + Math.floor(Math.random() * 20),
          symptoms: pd.symptoms,
          medications: [{ name: 'ORS Sachets', taken: true }, { name: 'Ribavirin 200mg', taken: d % 2 === 0 }],
          hydration: 'moderate',
          weakness: pd.risk === 'HIGH' ? 'severe' : pd.risk === 'MEDIUM' ? 'moderate' : 'mild',
          createdAt: new Date(Date.now() - (pd.day - d) * 86400000),
        },
      }).catch(() => {});
    }

    // Seed alerts for high risk
    if (pd.risk === 'HIGH') {
      await prisma.alert.create({
        data: {
          patientId: patient.patientProfile.id,
          type: 'HIGH_TEMPERATURE',
          message: `Critical temperature: ${pd.temp}°C. Immediate attention required.`,
          severity: 'HIGH',
        },
      }).catch(() => {});
    }
  }
  console.log('✅ Patients seeded');

  // ── Outbreak config ───────────────────────────────────────
  await prisma.outbreakConfig.upsert({
    where: { id: 'default-config' },
    update: {},
    create: {
      id: 'default-config',
      disease: 'Ebola Virus Disease',
      quarantineDays: 21,
      highRiskTempC: 38.5,
      movementRestriction: 'ACTIVE',
      activeZones: ['Kibera', 'Mathare', 'Westlands', 'Kasarani', 'Ruiru'],
    },
  });
  console.log('✅ Outbreak config seeded');

  console.log('\n🎉 Seeding complete!\n');
  console.log('Demo login credentials:');
  console.log('  Admin:   +254700000000 / Admin1234!');
  console.log('  Doctor:  +254711000001 / Doctor1234!');
  console.log('  Patient: +254722000001 / Patient1234!\n');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
