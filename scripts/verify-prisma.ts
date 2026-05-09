import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config();

async function main() {
  const prisma = new PrismaClient();
  try {
    const count = await prisma.videoProject.count();
    console.log(`✅ Connected. Found ${count} projects.`);
  } catch (err) {
    console.error("❌ Failed to connect:");
    console.error(err);
    process.exit(1);
  }
}

main();
