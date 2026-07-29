-- Donation records are financial audit data and must not be cascade-deleted.
ALTER TABLE "donations" DROP CONSTRAINT "donations_project_id_fkey";

ALTER TABLE "donations"
ADD CONSTRAINT "donations_project_id_fkey"
FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
