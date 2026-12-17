-- Additive only: keep all existing Muscle IDs and ExerciseMuscle relations.
ALTER TABLE "muscles" ADD COLUMN "parentId" UUID;

CREATE INDEX "muscles_parentId_idx" ON "muscles"("parentId");

ALTER TABLE "muscles" ADD CONSTRAINT "muscles_parentId_fkey"
  FOREIGN KEY ("parentId") REFERENCES "muscles"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
