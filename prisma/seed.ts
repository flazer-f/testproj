import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database…");

  // Clean up existing data
  await prisma.product.deleteMany();
  await prisma.settings.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  // Create org + user
  const passwordHash = await bcrypt.hash("password123", 12);

  const org = await prisma.organization.create({
    data: {
      name: "Acme Supplies Co.",
      users: {
        create: {
          name: "Jane Smith",
          email: "jane@acme.com",
          passwordHash,
        },
      },
      settings: {
        create: { lowStockThreshold: 10 },
      },
    },
  });

  // Create products
  const products = [
    { name: "USB-C Cable 2m", sku: "USB-C-2M", description: "Braided USB-C cable, 2 metre length", quantity: 142, costPrice: 4.5, sellingPrice: 14.99, lowStockThreshold: 20 },
    { name: "Wireless Mouse", sku: "WL-MOUSE-01", description: "Ergonomic wireless mouse with 2.4GHz dongle", quantity: 38, costPrice: 12.0, sellingPrice: 39.99 },
    { name: "Mechanical Keyboard", sku: "MECH-KB-TKL", description: "Tenkeyless mechanical keyboard, brown switches", quantity: 7, costPrice: 45.0, sellingPrice: 129.99, lowStockThreshold: 10 },
    { name: "HDMI Cable 1m", sku: "HDMI-1M", description: "4K HDMI 2.0 cable", quantity: 0, costPrice: 2.0, sellingPrice: 9.99, lowStockThreshold: 15 },
    { name: "Laptop Stand", sku: "LAPSTND-ALU", description: "Aluminium adjustable laptop stand", quantity: 23, costPrice: 18.0, sellingPrice: 59.99 },
    { name: "Monitor Arm", sku: "MON-ARM-SGL", description: "Single monitor arm, VESA 75/100", quantity: 5, costPrice: 22.0, sellingPrice: 79.99, lowStockThreshold: 8 },
    { name: "Webcam 1080p", sku: "CAM-1080P", description: "Full HD webcam with built-in mic", quantity: 14, costPrice: 25.0, sellingPrice: 69.99, lowStockThreshold: 10 },
    { name: "USB Hub 7-Port", sku: "USB-HUB-7P", description: "7-port USB 3.0 hub with power adapter", quantity: 55, costPrice: 15.0, sellingPrice: 44.99 },
    { name: "Desk Pad XL", sku: "DESKPAD-XL", description: "900×400mm extended mouse pad / desk mat", quantity: 9, costPrice: 8.0, sellingPrice: 29.99, lowStockThreshold: 12 },
    { name: "LED Desk Lamp", sku: "LAMP-LED-USB", description: "Touch-dimming USB-powered LED desk lamp", quantity: 31, costPrice: 14.0, sellingPrice: 49.99 },
  ];

  for (const p of products) {
    await prisma.product.create({
      data: { ...p, organizationId: org.id },
    });
  }

  console.log(`✅ Done! Seeded ${products.length} products.`);
  console.log(`\n📧  Login: jane@acme.com`);
  console.log(`🔒  Password: password123\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
