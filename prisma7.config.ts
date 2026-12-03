import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Schema validation/client generation work without any database credentials.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
});
