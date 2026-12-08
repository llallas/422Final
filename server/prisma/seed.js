require("dotenv").config();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const products = [
  {
    name: "Aria Desk Lamp",
    price: 34.99,
    image: "https://picsum.photos/seed/shop1/400/400",
    description: "A dimmable LED desk lamp with a warm-white finish.",
    stock: 25,
  },
  {
    name: "Trailhead Backpack",
    price: 68.0,
    image: "https://picsum.photos/seed/shop2/400/400",
    description: "A 22L daypack with a padded laptop sleeve.",
    stock: 15,
  },
  {
    name: "Ceramic Pour-Over Set",
    price: 42.5,
    image: "https://picsum.photos/seed/shop3/400/400",
    description: "A hand-glazed ceramic dripper with matching mug.",
    stock: 30,
  },
  {
    name: "Wool Throw Blanket",
    price: 55.0,
    image: "https://picsum.photos/seed/shop4/400/400",
    description: "A woven throw in a cream herringbone pattern.",
    stock: 20,
  },
  {
    name: "Mechanical Keyboard",
    price: 89.99,
    image: "https://picsum.photos/seed/shop5/400/400",
    description: "A compact 65% keyboard with hot-swappable switches.",
    stock: 12,
  },
  {
    name: "Enamel Camp Mug",
    price: 12.0,
    image: "https://picsum.photos/seed/shop6/400/400",
    description: "A speckled enamel mug built for the trail.",
    stock: 50,
  },
  {
    name: "Canvas Sneakers",
    price: 47.25,
    image: "https://picsum.photos/seed/shop7/400/400",
    description: "Low-top canvas sneakers with a rubber sole.",
    stock: 18,
  },
  {
    name: "Terrarium Kit",
    price: 29.99,
    image: "https://picsum.photos/seed/shop8/400/400",
    description: "Everything needed to build a small closed terrarium.",
    stock: 22,
  },
  {
    name: "Leather Notebook Cover",
    price: 38.0,
    image: "https://picsum.photos/seed/shop9/400/400",
    description: "A refillable leather cover sized for A5 notebooks.",
    stock: 27,
  },
  {
    name: "Bluetooth Speaker",
    price: 59.99,
    image: "https://picsum.photos/seed/shop10/400/400",
    description: "A water-resistant speaker with 12-hour battery life.",
    stock: 14,
  },
  {
    name: "Wooden Chess Set",
    price: 74.5,
    image: "https://picsum.photos/seed/shop11/400/400",
    description: "A hand-finished walnut and maple chess set.",
    stock: 9,
  },
  {
    name: "Insulated Water Bottle",
    price: 24.0,
    image: "https://picsum.photos/seed/shop12/400/400",
    description: "24oz stainless bottle that keeps drinks cold for 24 hours.",
    stock: 40,
  },
  {
    name: "Linen Throw Pillow",
    price: 19.99,
    image: "https://picsum.photos/seed/shop13/400/400",
    description: "A soft linen pillow cover in sand.",
    stock: 33,
  },
  {
    name: "Cast Iron Skillet",
    price: 45.0,
    image: "https://picsum.photos/seed/shop14/400/400",
    description: "A pre-seasoned 10-inch cast iron skillet.",
    stock: 16,
  },
  {
    name: "Desk Plant — Pothos",
    price: 16.5,
    image: "https://picsum.photos/seed/shop15/400/400",
    description: "A low-maintenance pothos in a ceramic pot.",
    stock: 28,
  },
  {
    name: "Wireless Earbuds",
    price: 79.99,
    image: "https://picsum.photos/seed/shop16/400/400",
    description: "Compact earbuds with a 20-hour charging case.",
    stock: 11,
  },
  {
    name: "Hand-Poured Candle",
    price: 22.0,
    image: "https://picsum.photos/seed/shop17/400/400",
    description: "A soy candle in cedar and sage.",
    stock: 45,
  },
  {
    name: "Travel Journal",
    price: 18.0,
    image: "https://picsum.photos/seed/shop18/400/400",
    description: "A dot-grid journal with a fold-out map pocket.",
    stock: 37,
  },
];

async function main() {
  for (const item of products) {
    await prisma.product.upsert({
      where: { name: item.name },
      update: {
        price: item.price,
        image: item.image,
        description: item.description,
        stock: item.stock,
      },
      create: item,
    });
  }
  console.log(`Seeded ${products.length} products into Neon.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
