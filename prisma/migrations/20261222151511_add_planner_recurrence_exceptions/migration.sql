-- CreateTable
CREATE TABLE "planner_recurrence_exceptions" (
    "id" UUID NOT NULL,
    "recurrenceId" UUID NOT NULL,
    "occurrenceDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "planner_recurrence_exceptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "planner_recurrence_exceptions_recurrenceId_occurrenceDate_key" ON "planner_recurrence_exceptions"("recurrenceId", "occurrenceDate");

-- AddForeignKey
ALTER TABLE "planner_recurrence_exceptions" ADD CONSTRAINT "planner_recurrence_exceptions_recurrenceId_fkey" FOREIGN KEY ("recurrenceId") REFERENCES "planner_recurrences"("id") ON DELETE CASCADE ON UPDATE CASCADE;
