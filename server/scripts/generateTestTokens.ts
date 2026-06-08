import "dotenv/config";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

async function main() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("Falta JWT_SECRET en .env");
    process.exit(1);
  }

  const passwordPlain = "Test1234!";
  const passwordHash = await bcrypt.hash(passwordPlain, 12);

  const userTest = await prisma.user.upsert({
    where: { email: "user.test@uvaqi.local" },
    update: { role: "USER" },
    create: {
      email: "user.test@uvaqi.local",
      password: passwordHash,
      name: "Test USER",
      role: "USER",
    },
  });

  const adminTest = await prisma.user.upsert({
    where: { email: "admin.test@uvaqi.local" },
    update: { role: "ADMIN" },
    create: {
      email: "admin.test@uvaqi.local",
      password: passwordHash,
      name: "Test ADMIN",
      role: "ADMIN",
    },
  });

  const sign = (u: { id: number; email: string; role: string }) =>
    jwt.sign(
      { userId: u.id, email: u.email, role: u.role },
      secret,
      { expiresIn: "7d" }
    );

  const tokenUser = sign(userTest);
  const tokenAdmin = sign(adminTest);

  console.log("");
  console.log("============================================================");
  console.log("           TOKENS DE PRUEBA (validos 7 dias)");
  console.log("============================================================");
  console.log("");
  console.log(`USER  (id=${userTest.id})   email=${userTest.email}`);
  console.log(`Authorization: Bearer ${tokenUser}`);
  console.log("");
  console.log(`ADMIN (id=${adminTest.id})  email=${adminTest.email}`);
  console.log(`Authorization: Bearer ${tokenAdmin}`);
  console.log("");
  console.log("------------------------------------------------------------");
  console.log("Login alternativo (POST /api/auth/login):");
  console.log(`  user.test@uvaqi.local  /  ${passwordPlain}`);
  console.log(`  admin.test@uvaqi.local /  ${passwordPlain}`);
  console.log("============================================================");

  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error("[generateTestTokens] error:", e);
  await prisma.$disconnect();
  process.exit(1);
});
