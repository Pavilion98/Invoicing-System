import "dotenv/config";
import { runReminderDispatch } from "@/jobs/reminder-dispatch";
import { prisma } from "@/lib/db";

runReminderDispatch()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : "Job failed");
    await prisma.$disconnect();
    process.exitCode = 1;
  });
