"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { settingsSchema, SettingsInput } from "@/lib/schemas";

async function getOrgId() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return (session.user as any).organizationId as string;
}

export async function getSettings() {
  const organizationId = await getOrgId();
  return prisma.settings.findUnique({ where: { organizationId } });
}

export async function updateSettings(data: SettingsInput) {
  const organizationId = await getOrgId();
  const parsed = settingsSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  await prisma.settings.upsert({
    where: { organizationId },
    update: parsed.data,
    create: { organizationId, ...parsed.data },
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { success: true };
}
