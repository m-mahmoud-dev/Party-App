-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "RoleType" AS ENUM ('MEMBRE', 'ADMIN_SECTION', 'ADMIN_SECRETARIAT', 'ADMIN_MEDIA', 'BUREAU_EXECUTIF', 'COMMISSION_ELECTORALE');

-- CreateEnum
CREATE TYPE "StatutCompte" AS ENUM ('ACTIF', 'EN_ATTENTE', 'SUSPENDU', 'BLOQUE');

-- CreateEnum
CREATE TYPE "StatutPaiement" AS ENUM ('EN_ATTENTE', 'VALIDE', 'REFUSE');

-- CreateTable
CREATE TABLE "Role" (
    "id" SERIAL NOT NULL,
    "nom" "RoleType" NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Utilisateur" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "numero_national" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "mot_de_passe_hash" TEXT NOT NULL,
    "statut" "StatutCompte" NOT NULL DEFAULT 'EN_ATTENTE',
    "role_id" INTEGER NOT NULL,

    CONSTRAINT "Utilisateur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membre" (
    "utilisateur_id" INTEGER NOT NULL,
    "numero_adhesion" TEXT NOT NULL,
    "date_adhesion" TIMESTAMP(3),
    "federation" TEXT,
    "statut_cotisation" "StatutPaiement" NOT NULL DEFAULT 'EN_ATTENTE',

    CONSTRAINT "Membre_pkey" PRIMARY KEY ("utilisateur_id")
);

-- CreateTable
CREATE TABLE "SessionUtilisateur" (
    "id" SERIAL NOT NULL,
    "utilisateur_id" INTEGER NOT NULL,
    "token" TEXT NOT NULL,
    "expiration" TIMESTAMP(3) NOT NULL,
    "ip_adresse" TEXT,

    CONSTRAINT "SessionUtilisateur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" SERIAL NOT NULL,
    "utilisateur_id" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "date_action" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cible_type" TEXT NOT NULL,
    "cible_id" INTEGER,
    "details" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Paiement" (
    "id" SERIAL NOT NULL,
    "membre_id" INTEGER NOT NULL,
    "montant" DECIMAL(65,30) NOT NULL,
    "date_paiement" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" TEXT NOT NULL,
    "statut" "StatutPaiement" NOT NULL DEFAULT 'EN_ATTENTE',

    CONSTRAINT "Paiement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" SERIAL NOT NULL,
    "membre_id" INTEGER NOT NULL,
    "titre" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "lecture_seule" BOOLEAN NOT NULL DEFAULT true,
    "fichier" TEXT NOT NULL,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" SERIAL NOT NULL,
    "emetteur_id" INTEGER,
    "destinataire_id" INTEGER NOT NULL,
    "titre" TEXT,
    "contenu" TEXT NOT NULL,
    "lue" BOOLEAN NOT NULL DEFAULT false,
    "date_envoi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" TEXT NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreferenceUtilisateur" (
    "utilisateur_id" INTEGER NOT NULL,
    "notifications_push" BOOLEAN NOT NULL DEFAULT true,
    "notifications_email" BOOLEAN NOT NULL DEFAULT true,
    "two_factor_enabled" BOOLEAN NOT NULL DEFAULT false,
    "language" TEXT NOT NULL DEFAULT 'fr',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreferenceUtilisateur_pkey" PRIMARY KEY ("utilisateur_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_nom_key" ON "Role"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "Utilisateur_numero_national_key" ON "Utilisateur"("numero_national");

-- CreateIndex
CREATE UNIQUE INDEX "Utilisateur_email_key" ON "Utilisateur"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Membre_numero_adhesion_key" ON "Membre"("numero_adhesion");

-- CreateIndex
CREATE UNIQUE INDEX "SessionUtilisateur_token_key" ON "SessionUtilisateur"("token");

-- CreateIndex
CREATE INDEX "SessionUtilisateur_utilisateur_id_idx" ON "SessionUtilisateur"("utilisateur_id");

-- CreateIndex
CREATE INDEX "AuditLog_utilisateur_id_date_action_idx" ON "AuditLog"("utilisateur_id", "date_action" DESC);

-- CreateIndex
CREATE INDEX "Paiement_membre_id_date_paiement_idx" ON "Paiement"("membre_id", "date_paiement" DESC);

-- CreateIndex
CREATE INDEX "Notification_destinataire_id_date_envoi_idx" ON "Notification"("destinataire_id", "date_envoi" DESC);

-- AddForeignKey
ALTER TABLE "Utilisateur" ADD CONSTRAINT "Utilisateur_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membre" ADD CONSTRAINT "Membre_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionUtilisateur" ADD CONSTRAINT "SessionUtilisateur_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paiement" ADD CONSTRAINT "Paiement_membre_id_fkey" FOREIGN KEY ("membre_id") REFERENCES "Membre"("utilisateur_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_membre_id_fkey" FOREIGN KEY ("membre_id") REFERENCES "Membre"("utilisateur_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_destinataire_id_fkey" FOREIGN KEY ("destinataire_id") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_emetteur_id_fkey" FOREIGN KEY ("emetteur_id") REFERENCES "Utilisateur"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreferenceUtilisateur" ADD CONSTRAINT "PreferenceUtilisateur_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;
