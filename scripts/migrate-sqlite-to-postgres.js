/* eslint-disable @typescript-eslint/no-require-imports */
require('dotenv').config()

const path = require('path')
const Database = require('better-sqlite3')
const { Client } = require('pg')

const sqlite = new Database(path.resolve(__dirname, '..', 'dev.db'), { readonly: true })
const postgres = new Client({ connectionString: process.env.DATABASE_URL })

const selectAll = (table) => sqlite.prepare(`SELECT * FROM "${table}"`).all()

async function loadRoleMap() {
  const { rows } = await postgres.query('SELECT id, nom FROM "Role"')
  return new Map(rows.map((row) => [row.nom, row.id]))
}

async function upsertRoles() {
  for (const role of selectAll('Role')) {
    await postgres.query(
      `
        INSERT INTO "Role" ("nom")
        VALUES ($1)
        ON CONFLICT ("nom") DO NOTHING
      `,
      [role.nom],
    )
  }

  return loadRoleMap()
}

async function findUserId(numeroNational, email) {
  const { rows } = await postgres.query(
    `
      SELECT id
      FROM "Utilisateur"
      WHERE "numero_national" = $1 OR "email" = $2
      LIMIT 1
    `,
    [numeroNational, email],
  )

  return rows[0]?.id ?? null
}

async function upsertUsers(roleMap) {
  const roleById = new Map(selectAll('Role').map((role) => [role.id, role.nom]))
  const userIdMap = new Map()

  for (const user of selectAll('Utilisateur')) {
    const roleName = roleById.get(user.role_id)
    const targetRoleId = roleMap.get(roleName)

    if (!targetRoleId) {
      throw new Error(`Role introuvable pour ${user.numero_national}`)
    }

    const existingId = await findUserId(user.numero_national, user.email)

    if (existingId) {
      await postgres.query(
        `
          UPDATE "Utilisateur"
          SET
            "nom" = $2,
            "prenom" = $3,
            "numero_national" = $4,
            "email" = $5,
            "telephone" = $6,
            "mot_de_passe_hash" = $7,
            "statut" = $8,
            "role_id" = $9
          WHERE "id" = $1
        `,
        [
          existingId,
          user.nom,
          user.prenom,
          user.numero_national,
          user.email,
          user.telephone,
          user.mot_de_passe_hash,
          user.statut,
          targetRoleId,
        ],
      )
      userIdMap.set(user.id, existingId)
      continue
    }

    const insertResult = await postgres.query(
      `
        INSERT INTO "Utilisateur" (
          "nom",
          "prenom",
          "numero_national",
          "email",
          "telephone",
          "mot_de_passe_hash",
          "statut",
          "role_id"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING "id"
      `,
      [
        user.nom,
        user.prenom,
        user.numero_national,
        user.email,
        user.telephone,
        user.mot_de_passe_hash,
        user.statut,
        targetRoleId,
      ],
    )

    userIdMap.set(user.id, insertResult.rows[0].id)
  }

  return userIdMap
}

async function upsertMembers(userIdMap) {
  for (const member of selectAll('Membre')) {
    const utilisateurId = userIdMap.get(member.utilisateur_id)
    if (!utilisateurId) {
      continue
    }

    await postgres.query(
      `
        INSERT INTO "Membre" (
          "utilisateur_id",
          "numero_adhesion",
          "date_adhesion",
          "federation",
          "statut_cotisation"
        )
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT ("utilisateur_id") DO UPDATE SET
          "numero_adhesion" = EXCLUDED."numero_adhesion",
          "date_adhesion" = EXCLUDED."date_adhesion",
          "federation" = EXCLUDED."federation",
          "statut_cotisation" = EXCLUDED."statut_cotisation"
      `,
      [
        utilisateurId,
        member.numero_adhesion,
        member.date_adhesion,
        member.federation,
        member.statut_cotisation,
      ],
    )
  }
}

async function upsertPreferences(userIdMap) {
  for (const preference of selectAll('PreferenceUtilisateur')) {
    const utilisateurId = userIdMap.get(preference.utilisateur_id)
    if (!utilisateurId) {
      continue
    }

    await postgres.query(
      `
        INSERT INTO "PreferenceUtilisateur" (
          "utilisateur_id",
          "notifications_push",
          "notifications_email",
          "two_factor_enabled",
          "language",
          "created_at",
          "updated_at"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT ("utilisateur_id") DO UPDATE SET
          "notifications_push" = EXCLUDED."notifications_push",
          "notifications_email" = EXCLUDED."notifications_email",
          "two_factor_enabled" = EXCLUDED."two_factor_enabled",
          "language" = EXCLUDED."language",
          "updated_at" = EXCLUDED."updated_at"
      `,
      [
        utilisateurId,
        preference.notifications_push,
        preference.notifications_email,
        preference.two_factor_enabled,
        preference.language,
        preference.created_at,
        preference.updated_at,
      ],
    )
  }
}

async function insertIfMissing(table, columns, values, uniqueWhere, uniqueValues) {
  const { rows } = await postgres.query(
    `SELECT 1 FROM "${table}" WHERE ${uniqueWhere} LIMIT 1`,
    uniqueValues,
  )

  if (rows.length > 0) {
    return
  }

  const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ')
  const quotedColumns = columns.map((column) => `"${column}"`).join(', ')
  await postgres.query(
    `INSERT INTO "${table}" (${quotedColumns}) VALUES (${placeholders})`,
    values,
  )
}

async function copyDocuments(userIdMap) {
  for (const document of selectAll('Document')) {
    const membreId = userIdMap.get(document.membre_id)
    if (!membreId) {
      continue
    }

    await insertIfMissing(
      'Document',
      ['membre_id', 'titre', 'type', 'lecture_seule', 'fichier'],
      [membreId, document.titre, document.type, document.lecture_seule, document.fichier],
      '"membre_id" = $1 AND "titre" = $2 AND "type" = $3 AND "fichier" = $4',
      [membreId, document.titre, document.type, document.fichier],
    )
  }
}

async function copyNotifications(userIdMap) {
  for (const notification of selectAll('Notification')) {
    const destinataireId = userIdMap.get(notification.destinataire_id)
    if (!destinataireId) {
      continue
    }

    const emetteurId = notification.emetteur_id
      ? userIdMap.get(notification.emetteur_id) ?? null
      : null

    await insertIfMissing(
      'Notification',
      ['emetteur_id', 'destinataire_id', 'titre', 'contenu', 'lue', 'date_envoi', 'type'],
      [
        emetteurId,
        destinataireId,
        notification.titre,
        notification.contenu,
        notification.lue,
        notification.date_envoi,
        notification.type,
      ],
      '"destinataire_id" = $1 AND COALESCE("titre", \'\') = COALESCE($2, \'\') AND "contenu" = $3 AND "type" = $4 AND "date_envoi" = $5',
      [
        destinataireId,
        notification.titre,
        notification.contenu,
        notification.type,
        notification.date_envoi,
      ],
    )
  }
}

async function copyPayments(userIdMap) {
  for (const payment of selectAll('Paiement')) {
    const membreId = userIdMap.get(payment.membre_id)
    if (!membreId) {
      continue
    }

    await insertIfMissing(
      'Paiement',
      ['membre_id', 'montant', 'date_paiement', 'type', 'statut'],
      [membreId, payment.montant, payment.date_paiement, payment.type, payment.statut],
      '"membre_id" = $1 AND "montant" = $2 AND "date_paiement" = $3 AND "type" = $4 AND "statut" = $5',
      [membreId, payment.montant, payment.date_paiement, payment.type, payment.statut],
    )
  }
}

async function copyAuditLogs(userIdMap) {
  for (const log of selectAll('AuditLog')) {
    const utilisateurId = userIdMap.get(log.utilisateur_id)
    if (!utilisateurId) {
      continue
    }

    await insertIfMissing(
      'AuditLog',
      ['utilisateur_id', 'action', 'date_action', 'cible_type', 'cible_id', 'details'],
      [utilisateurId, log.action, log.date_action, log.cible_type, log.cible_id, log.details],
      '"utilisateur_id" = $1 AND "action" = $2 AND "date_action" = $3 AND "cible_type" = $4 AND COALESCE("cible_id", -1) = COALESCE($5, -1) AND COALESCE("details", \'\') = COALESCE($6, \'\')',
      [utilisateurId, log.action, log.date_action, log.cible_type, log.cible_id, log.details],
    )
  }
}

async function copySessions(userIdMap) {
  for (const session of selectAll('SessionUtilisateur')) {
    const utilisateurId = userIdMap.get(session.utilisateur_id)
    if (!utilisateurId) {
      continue
    }

    await insertIfMissing(
      'SessionUtilisateur',
      ['utilisateur_id', 'token', 'expiration', 'ip_adresse'],
      [utilisateurId, session.token, session.expiration, session.ip_adresse],
      '"token" = $1',
      [session.token],
    )
  }
}

async function printCounts(label) {
  const tables = [
    'Role',
    'Utilisateur',
    'Membre',
    'Document',
    'Notification',
    'Paiement',
    'AuditLog',
    'PreferenceUtilisateur',
    'SessionUtilisateur',
  ]

  const counts = {}
  for (const table of tables) {
    const { rows } = await postgres.query(`SELECT COUNT(*)::int AS count FROM "${table}"`)
    counts[table] = rows[0].count
  }

  console.log(label, counts)
}

async function main() {
  await postgres.connect()
  await printCounts('Before migration:')

  const roleMap = await upsertRoles()
  const userIdMap = await upsertUsers(roleMap)
  await upsertMembers(userIdMap)
  await upsertPreferences(userIdMap)
  await copyDocuments(userIdMap)
  await copyNotifications(userIdMap)
  await copyPayments(userIdMap)
  await copyAuditLogs(userIdMap)
  await copySessions(userIdMap)

  await printCounts('After migration:')
}

main()
  .catch((error) => {
    console.error('SQLite to PostgreSQL migration failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    sqlite.close()
    await postgres.end()
  })
