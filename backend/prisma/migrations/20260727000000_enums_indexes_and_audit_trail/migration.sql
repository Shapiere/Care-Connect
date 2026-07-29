-- =====================================================================
-- Normalisasi data SEBELUM konversi ke enum.
-- Kolom lama bertipe TEXT bebas, jadi baris dengan nilai di luar daftar
-- yang sah akan menggagalkan cast. Normalkan dulu ke nilai valid.
-- =====================================================================

UPDATE "users" SET "role" = 'user' WHERE "role" NOT IN ('user', 'admin');

UPDATE "projects" SET "status" = 'pending' WHERE "status" NOT IN ('pending', 'approved', 'rejected');

UPDATE "donations" SET "status" = 'pending' WHERE "status" NOT IN ('pending', 'success', 'failed');

-- "approved" dan "accepted" dulu dipakai bergantian untuk arti yang sama.
UPDATE "volunteers" SET "status" = 'accepted' WHERE "status" = 'approved';
UPDATE "volunteers" SET "status" = 'pending' WHERE "status" NOT IN ('pending', 'accepted', 'rejected');

UPDATE "notifications" SET "type" = 'info' WHERE "type" NOT IN ('info', 'donation', 'volunteer', 'project');

-- Sisakan satu pendaftaran relawan terbaru per (user, project) sebelum
-- unique constraint dipasang.
DELETE FROM "volunteers" v
USING "volunteers" other
WHERE v."user_id" = other."user_id"
  AND v."project_id" = other."project_id"
  AND (v."joined_at" < other."joined_at" OR (v."joined_at" = other."joined_at" AND v."id" < other."id"));

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('user', 'admin');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "ProjectCategory" AS ENUM ('PENDIDIKAN', 'KESEHATAN', 'LINGKUNGAN', 'BENCANA_ALAM', 'SOSIAL', 'PANTI_ASUHAN', 'INFRASTRUKTUR', 'LAINNYA');

-- CreateEnum
CREATE TYPE "DonationStatus" AS ENUM ('pending', 'success', 'failed');

-- CreateEnum
CREATE TYPE "VolunteerStatus" AS ENUM ('pending', 'accepted', 'rejected');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('info', 'donation', 'volunteer', 'project');

-- DropForeignKey
ALTER TABLE "donations" DROP CONSTRAINT "donations_project_id_fkey";

-- DropForeignKey
ALTER TABLE "notifications" DROP CONSTRAINT "notifications_user_id_fkey";

-- DropForeignKey
ALTER TABLE "volunteers" DROP CONSTRAINT "volunteers_project_id_fkey";

-- DropForeignKey
ALTER TABLE "volunteers" DROP CONSTRAINT "volunteers_user_id_fkey";

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT,
ALTER COLUMN "role" TYPE "Role" USING ("role"::text::"Role"),
ALTER COLUMN "role" SET DEFAULT 'user';

-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "category" "ProjectCategory" NOT NULL DEFAULT 'LAINNYA',
ADD COLUMN     "rejection_reason" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "status" DROP DEFAULT,
ALTER COLUMN "status" TYPE "ProjectStatus" USING ("status"::text::"ProjectStatus"),
ALTER COLUMN "status" SET DEFAULT 'pending';

ALTER TABLE "projects" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
-- snap_token dihapus: sisa rencana integrasi Midtrans yang tidak pernah ada.
ALTER TABLE "donations" DROP COLUMN "snap_token",
ADD COLUMN     "verified_at" TIMESTAMP(3),
ADD COLUMN     "verified_by_id" TEXT,
ALTER COLUMN "status" DROP DEFAULT,
ALTER COLUMN "status" TYPE "DonationStatus" USING ("status"::text::"DonationStatus"),
ALTER COLUMN "status" SET DEFAULT 'pending';

-- AlterTable
ALTER TABLE "volunteers" ALTER COLUMN "status" DROP DEFAULT,
ALTER COLUMN "status" TYPE "VolunteerStatus" USING ("status"::text::"VolunteerStatus"),
ALTER COLUMN "status" SET DEFAULT 'pending';

-- AlterTable
ALTER TABLE "notifications" ALTER COLUMN "type" DROP DEFAULT,
ALTER COLUMN "type" TYPE "NotificationType" USING ("type"::text::"NotificationType"),
ALTER COLUMN "type" SET DEFAULT 'info';

-- CreateIndex
CREATE INDEX "projects_status_created_at_idx" ON "projects"("status", "created_at");

-- CreateIndex
CREATE INDEX "projects_owner_id_idx" ON "projects"("owner_id");

-- CreateIndex
CREATE INDEX "donations_project_id_status_idx" ON "donations"("project_id", "status");

-- CreateIndex
CREATE INDEX "donations_user_id_created_at_idx" ON "donations"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "volunteers_user_id_project_id_key" ON "volunteers"("user_id", "project_id");

-- CreateIndex
CREATE INDEX "volunteers_project_id_status_idx" ON "volunteers"("project_id", "status");

-- CreateIndex
CREATE INDEX "notifications_user_id_is_read_idx" ON "notifications"("user_id", "is_read");

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volunteers" ADD CONSTRAINT "volunteers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volunteers" ADD CONSTRAINT "volunteers_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
