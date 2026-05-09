import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  try {
    const count = await prisma.videoProject.count();
    console.log("Project count:", count);
  } catch (e) {
    console.error("Prisma test failed:", e);
  } finally {
    await prisma.$disconnect();
  }
}
main();
