require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const bcrypt = require('bcryptjs');

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is required for seeding');
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

async function ensureDocument(data) {
  const existing = await prisma.document.findFirst({
    where: {
      membre_id: data.membre_id,
      titre: data.titre,
      type: data.type,
    },
  });

  if (!existing) {
    await prisma.document.create({ data });
  }
}

async function ensureNotification(data) {
  const existing = await prisma.notification.findFirst({
    where: {
      destinataire_id: data.destinataire_id,
      titre: data.titre,
      type: data.type,
      contenu: data.contenu,
    },
  });

  if (!existing) {
    await prisma.notification.create({ data });
  }
}

async function ensurePayment(data) {
  const existing = await prisma.paiement.findFirst({
    where: {
      membre_id: data.membre_id,
      type: data.type,
      montant: data.montant,
      statut: data.statut,
    },
  });

  if (!existing) {
    await prisma.paiement.create({ data });
  }
}

async function ensureHeadquarters(data) {
  const existing = await prisma.headquarters.findFirst({
    where: {
      name: data.name,
      region: data.region,
      address: data.address,
    },
  });

  if (existing) {
    await prisma.headquarters.update({
      where: { id: existing.id },
      data,
    });
    return existing;
  }

  return prisma.headquarters.create({ data });
}

async function ensureElection(data) {
  const existing = await prisma.election.findFirst({
    where: {
      title: data.title,
      region: data.region,
    },
  });

  if (existing) {
    await prisma.election.update({
      where: { id: existing.id },
      data,
    });
    return existing;
  }

  return prisma.election.create({ data });
}

async function ensureElectoralPosition(data) {
  return prisma.electoralPosition.upsert({
    where: { id: data.id },
    update: data,
    create: data,
  });
}

async function ensureParticipation(data) {
  const existing = await prisma.electoralParticipation.findFirst({
    where: {
      member_id: data.member_id,
      election_id: data.election_id,
      role: data.role,
    },
  });

  if (!existing) {
    await prisma.electoralParticipation.create({ data });
  }
}

async function main() {
  console.log('Seeding database...');

  const memberRole = await prisma.role.upsert({
    where: { nom: 'MEMBRE' },
    update: {},
    create: { nom: 'MEMBRE' },
  });

  const adminRole = await prisma.role.upsert({
    where: { nom: 'ADMIN_SECRETARIAT' },
    update: {},
    create: { nom: 'ADMIN_SECRETARIAT' },
  });

  const memberPasswordHash = await bcrypt.hash('1234', 10);
  const adminPasswordHash = await bcrypt.hash('admin1234', 10);

  const memberUser = await prisma.utilisateur.upsert({
    where: { numero_national: 'N23456/894' },
    update: {
      nom: 'Mahmoud',
      prenom: 'Mohamed',
      email: 'mo.mahmoud@party.org',
      telephone: '+222 26740004',
      mot_de_passe_hash: memberPasswordHash,
      statut: 'ACTIF',
      role_id: memberRole.id,
    },
    create: {
      nom: 'Mahmoud',
      prenom: 'Mohamed',
      numero_national: 'N23456/894',
      email: 'mo.mahmoud@party.org',
      telephone: '+222 26740004',
      mot_de_passe_hash: memberPasswordHash,
      statut: 'ACTIF',
      role_id: memberRole.id,
    },
  });

  await prisma.membre.upsert({
    where: { utilisateur_id: memberUser.id },
    update: {
      numero_adhesion: 'MRT-2024-0001',
      date_adhesion: new Date('2021-01-15'),
      federation: 'Nouakchott Nord',
      statut_cotisation: 'VALIDE',
    },
    create: {
      utilisateur_id: memberUser.id,
      numero_adhesion: 'MRT-2024-0001',
      date_adhesion: new Date('2021-01-15'),
      federation: 'Nouakchott Nord',
      statut_cotisation: 'VALIDE',
    },
  });

  await prisma.preferenceUtilisateur.upsert({
    where: { utilisateur_id: memberUser.id },
    update: {},
    create: { utilisateur_id: memberUser.id },
  });

  const adminUser = await prisma.utilisateur.upsert({
    where: { numero_national: 'ADMIN-0001' },
    update: {
      nom: 'Platform',
      prenom: 'Admin',
      email: 'admin.secretariat@party.org',
      telephone: '+222 26 74 00 99',
      mot_de_passe_hash: adminPasswordHash,
      statut: 'ACTIF',
      role_id: adminRole.id,
    },
    create: {
      nom: 'Platform',
      prenom: 'Admin',
      numero_national: 'ADMIN-0001',
      email: 'admin.secretariat@party.org',
      telephone: '+222 26 74 00 99',
      mot_de_passe_hash: adminPasswordHash,
      statut: 'ACTIF',
      role_id: adminRole.id,
    },
  });

  await prisma.preferenceUtilisateur.upsert({
    where: { utilisateur_id: adminUser.id },
    update: {
      notifications_push: true,
      notifications_email: true,
      two_factor_enabled: true,
      language: 'fr',
    },
    create: {
      utilisateur_id: adminUser.id,
      notifications_push: true,
      notifications_email: true,
      two_factor_enabled: true,
      language: 'fr',
    },
  });

  const documentsData = [
    { membre_id: memberUser.id, titre: "Certificat d'adhesion", type: 'Certificat', lecture_seule: true, fichier: '/docs/certificat.pdf' },
    { membre_id: memberUser.id, titre: 'Code de conduite', type: 'Politique', lecture_seule: false, fichier: '/docs/code_conduite.pdf' },
    { membre_id: memberUser.id, titre: 'Guide regional', type: 'Guide', lecture_seule: false, fichier: '/docs/guide_regional.pdf' },
  ];

  for (const document of documentsData) {
    await ensureDocument(document);
  }

  const notificationsData = [
    {
      destinataire_id: memberUser.id,
      titre: 'Bienvenue sur la plateforme',
      contenu: 'Votre adhesion a bien ete activee.',
      type: 'SYSTEME',
      lue: false,
    },
    {
      destinataire_id: memberUser.id,
      titre: 'Reunion regionale',
      contenu: 'Une reunion regionale est prevue la semaine prochaine au siege central.',
      type: 'REGION',
      lue: false,
    },
    {
      destinataire_id: memberUser.id,
      titre: 'Paiement recu',
      contenu: 'Votre cotisation annuelle a bien ete enregistree.',
      type: 'PAIEMENT',
      lue: false,
    },
  ];

  for (const notification of notificationsData) {
    await ensureNotification(notification);
  }

  await ensurePayment({
    membre_id: memberUser.id,
    montant: 50,
    type: 'COTISATION_ANNUELLE',
    statut: 'VALIDE',
  });

  const headquartersData = [
    {
      name: 'Central Headquarters',
      region: 'North Nouakchott',
      address: '123 Tevragh Zeina, Nouakchott',
      phone: '+222 26 74 00 01',
      hours: 'Mon-Fri: 9:00 AM - 5:00 PM',
      distance_km: 2.3,
      latitude: 18.1015,
      longitude: -15.9651,
      is_primary: true,
    },
    {
      name: 'Regional Office - North',
      region: 'North Nouadhibou',
      address: '456 Le Bon Choix, Nouadhibou',
      phone: '+222 26 74 00 02',
      hours: 'Mon-Fri: 9:00 AM - 5:00 PM',
      distance_km: 5.8,
      latitude: 20.9425,
      longitude: -17.0384,
      is_primary: false,
    },
    {
      name: 'Branch Office - Central',
      region: 'Central Nouakchott',
      address: '789 Unity Road, Nouakchott',
      phone: '+222 26 74 00 03',
      hours: 'Mon-Fri: 9:00 AM - 5:00 PM',
      distance_km: 8.2,
      latitude: 18.0735,
      longitude: -15.9582,
      is_primary: false,
    },
  ];

  for (const headquarters of headquartersData) {
    await ensureHeadquarters(headquarters);
  }

  const electionRecords = [];
  electionRecords.push(
    await ensureElection({
      title: 'Regional Leadership Election',
      region: 'North Region',
      election_date: new Date('2026-06-15T09:00:00.000Z'),
      status: 'Nominations Open',
    }),
  );
  electionRecords.push(
    await ensureElection({
      title: 'Branch Committee Election',
      region: 'Central Branch',
      election_date: new Date('2026-07-20T09:00:00.000Z'),
      status: 'Upcoming',
    }),
  );

  await ensureElectoralPosition({
    id: 'party-chairperson',
    title: 'Party Chairperson',
    party_group: 'National Leadership Council',
    opened_at: new Date('2026-01-15T00:00:00.000Z'),
    application_deadline: new Date('2026-06-10T23:59:59.000Z'),
  });
  await ensureElectoralPosition({
    id: 'organizing-secretary',
    title: 'Organizing Secretary',
    party_group: 'Regional Coordination Group',
    opened_at: new Date('2025-10-01T00:00:00.000Z'),
    application_deadline: new Date('2026-07-01T23:59:59.000Z'),
  });

  await ensureParticipation({
    member_id: memberUser.id,
    election_id: electionRecords[0].id,
    role: 'Voter',
    date: new Date('2025-10-10T10:00:00.000Z'),
    status: 'Voted',
  });

  await ensureParticipation({
    member_id: memberUser.id,
    election_id: electionRecords[1].id,
    role: 'Voter',
    date: new Date('2025-09-05T10:00:00.000Z'),
    status: 'Voted',
  });

  console.log('Seed complete. Test accounts:');
  console.log('Member login: MRT-2024-0001 / 1234');
  console.log('Admin login: ADMIN-0001 / admin1234');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
