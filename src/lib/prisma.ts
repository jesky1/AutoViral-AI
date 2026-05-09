import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config();

// Direct connection to Prisma Postgres
export const prisma = new PrismaClient();
