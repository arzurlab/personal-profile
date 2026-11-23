import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "better-auth/crypto";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const url = process.env.DATABASE_URL;

if (!url) throw new Error("DATABASE_URL is not set.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const rl = createInterface({ input: stdin, output: stdout });

try {
  const targetEmail = email || (await rl.question("Admin email: ")).trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email: targetEmail } });
  if (!user) throw new Error(`User with email "${targetEmail}" not found.`);

  const password = await rl.question("Enter new password (at least 8 characters): ");
  if (password.length < 8) throw new Error("Password must have at least 8 characters.");

  const hashedPassword = await hashPassword(password);

  const account = await db.account.findFirst({
    where: { userId: user.id, providerId: "credential" },
  });

  if (account) {
    await db.account.update({
      where: { id: account.id },
      data: { password: hashedPassword },
    });
  } else {
    const { randomUUID } = await import("node:crypto");
    await db.account.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        accountId: user.id,
        providerId: "credential",
        password: hashedPassword,
      },
    });
  }

  console.log(`Password reset successfully for ${targetEmail}. You can now sign in at /login.`);
} finally {
  rl.close();
  await db.$disconnect();
}
