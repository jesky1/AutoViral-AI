export default {
  schema: "prisma/schema.prisma",
  out: "generated/prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
};
