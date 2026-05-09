import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Status } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config();

async function main() {
  const prisma = new PrismaClient();

  console.log("Seeding started...");

  const projects: { articleUrl: string, summaryText: string, status: Status, style: string, duration: number }[] = [
    {
      articleUrl: "https://example.com/tech-news",
      summaryText: "Modern AI is transforming the landscape of software development.",
      status: Status.COMPLETED,
      style: "Modern",
      duration: 30,
    },
    {
      articleUrl: "https://example.com/future-of-work",
      summaryText: "Remote work is becoming the new standard for global teams.",
      status: Status.PENDING,
      style: "Professional",
      duration: 60,
    }
  ];

  for (const project of projects) {
    const p = await prisma.videoProject.create({
      data: project,
    });
    console.log(`Created project with id: ${p.id}`);
  }

  console.log("Seeding finished.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
