"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema, ProductInput, stockAdjustmentSchema } from "@/lib/schemas";

async function getOrgId() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return (session.user as any).organizationId as string;
}

export async function getProducts() {
  const organizationId = await getOrgId();
  return prisma.product.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createProduct(data: ProductInput) {
  const organizationId = await getOrgId();
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const existing = await prisma.product.findUnique({
    where: { organizationId_sku: { organizationId, sku: parsed.data.sku } },
  });
  if (existing) return { error: "A product with this SKU already exists." };

  await prisma.product.create({
    data: { ...parsed.data, organizationId },
  });

  revalidatePath("/products");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateProduct(id: string, data: ProductInput) {
  const organizationId = await getOrgId();
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const product = await prisma.product.findFirst({
    where: { id, organizationId },
  });
  if (!product) return { error: "Product not found." };

  await prisma.product.update({
    where: { id },
    data: parsed.data,
  });

  revalidatePath("/products");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteProduct(id: string) {
  const organizationId = await getOrgId();

  const product = await prisma.product.findFirst({
    where: { id, organizationId },
  });
  if (!product) return { error: "Product not found." };

  await prisma.product.delete({ where: { id } });

  revalidatePath("/products");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function adjustStock(productId: string, adjustment: number) {
  const organizationId = await getOrgId();
  const parsed = stockAdjustmentSchema.safeParse({ productId, adjustment });
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const product = await prisma.product.findFirst({
    where: { id: productId, organizationId },
  });
  if (!product) return { error: "Product not found." };

  const newQty = product.quantity + adjustment;
  if (newQty < 0) return { error: "Stock cannot go below zero." };

  await prisma.product.update({
    where: { id: productId },
    data: { quantity: newQty },
  });

  revalidatePath("/products");
  revalidatePath("/dashboard");
  return { success: true };
}
