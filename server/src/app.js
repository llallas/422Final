require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const Stripe = require("stripe");
const prisma = require("./prisma");

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

const app = express();
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;
// Needed so express-rate-limit works behind Netlify's proxy
app.set("trust proxy", 1);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));
const allowedOrigin = allowedOrigins[0];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Origin not allowed"));
      }
    },
    credentials: true,
  }),
);
app.use(express.json());

// Week 12 security hardening: rate limit login attempts
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many login attempts. Please try again in 15 minutes.",
  },
});

// Auth middleware: extracts user exclusively from verified JWT
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.userId, email: payload.email };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

const router = express.Router();

// Health check
router.get("/health", (req, res) => {
  res.json({ ok: true });
});

// --- AUTH ROUTES ---
router.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res
        .status(400)
        .json({ error: "Name must be at least 2 characters." });
    }
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return res
        .status(400)
        .json({ error: "Please provide a valid email address." });
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return res
        .status(409)
        .json({ error: "An account with that email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
      },
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Failed to create account." });
  }
});

router.post("/auth/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      !email ||
      !password ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed." });
  }
});

// --- PUBLIC PRODUCT ROUTES ---
router.get("/products", async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { id: "asc" },
    });
    res.json(products);
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ error: "Failed to load products." });
  }
});

router.get("/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Invalid product ID." });
    }

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    res.json(product);
  } catch (err) {
    console.error("Get product detail error:", err);
    res.status(500).json({ error: "Failed to load product." });
  }
});

// --- AUTHENTICATED CART ROUTES (Scoped strictly to req.user.id) ---
router.get("/cart", requireAuth, async (req, res) => {
  try {
    const items = await prisma.cartItem.findMany({
      where: { userId: req.user.id },
      include: { product: true },
      orderBy: { id: "asc" },
    });
    res.json(items);
  } catch (err) {
    console.error("Get cart error:", err);
    res.status(500).json({ error: "Failed to load cart." });
  }
});

router.post("/cart", requireAuth, async (req, res) => {
  try {
    const productId = Number(req.body.productId);
    const quantity = Number(req.body.quantity ?? 1);

    if (
      !Number.isInteger(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return res
        .status(400)
        .json({ error: "Valid productId and quantity >= 1 required." });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    const existing = await prisma.cartItem.findUnique({
      where: {
        userId_productId: { userId: req.user.id, productId },
      },
    });

    const newQuantity = (existing ? existing.quantity : 0) + quantity;
    if (newQuantity > product.stock) {
      return res
        .status(400)
        .json({ error: `Only ${product.stock} left in stock.` });
    }

    const saved = await prisma.cartItem.upsert({
      where: {
        userId_productId: { userId: req.user.id, productId },
      },
      update: { quantity: newQuantity },
      create: {
        userId: req.user.id,
        productId,
        quantity,
      },
      include: { product: true },
    });

    res.status(201).json(saved);
  } catch (err) {
    console.error("Add to cart error:", err);
    res.status(500).json({ error: "Failed to add item to cart." });
  }
});

router.patch("/cart/:id", requireAuth, async (req, res) => {
  try {
    const cartItemId = Number(req.params.id);
    const quantity = Number(req.body.quantity);

    if (!Number.isInteger(cartItemId) || !Number.isInteger(quantity)) {
      return res
        .status(400)
        .json({ error: "Valid cart item ID and quantity required." });
    }

    // Verify ownership before modifying
    const existing = await prisma.cartItem.findFirst({
      where: { id: cartItemId, userId: req.user.id },
      include: { product: true },
    });

    if (!existing) {
      return res.status(404).json({ error: "Cart item not found." });
    }

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: cartItemId } });
      return res.json({ deleted: true, id: cartItemId });
    }

    if (quantity > existing.product.stock) {
      return res
        .status(400)
        .json({ error: `Only ${existing.product.stock} left in stock.` });
    }

    const updated = await prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
      include: { product: true },
    });

    res.json(updated);
  } catch (err) {
    console.error("Update cart error:", err);
    res.status(500).json({ error: "Failed to update cart item." });
  }
});

router.delete("/cart/:id", requireAuth, async (req, res) => {
  try {
    const cartItemId = Number(req.params.id);
    if (!Number.isInteger(cartItemId)) {
      return res.status(400).json({ error: "Invalid cart item ID." });
    }

    const deleted = await prisma.cartItem.deleteMany({
      where: { id: cartItemId, userId: req.user.id },
    });

    if (deleted.count === 0) {
      return res.status(404).json({ error: "Cart item not found." });
    }

    res.json({ deleted: true, id: cartItemId });
  } catch (err) {
    console.error("Delete cart item error:", err);
    res.status(500).json({ error: "Failed to remove item from cart." });
  }
});

// --- STRIPE CHECKOUT & ORDER RECORDING ---
router.post("/create-checkout-session", requireAuth, async (req, res) => {
  try {
    if (!stripe) {
      return res
        .status(503)
        .json({ error: "Stripe is not configured on the server." });
    }

    const cartItems = await prisma.cartItem.findMany({
      where: { userId: req.user.id },
      include: { product: true },
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ error: "Your cart is empty." });
    }

    for (const item of cartItems) {
      if (item.quantity > item.product.stock) {
        return res.status(400).json({
          error: `${item.product.name} only has ${item.product.stock} in stock.`,
        });
      }
    }

    // Build line items strictly from database product prices
    const lineItems = cartItems.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.product.name,
          description: item.product.description,
          images: [item.product.image],
        },
        unit_amount: Math.round(item.product.price * 100),
      },
      quantity: item.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: lineItems,
      metadata: {
        userId: String(req.user.id),
        cart: JSON.stringify(
          cartItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        ),
      },
      success_url: `${allowedOrigin}/order-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${allowedOrigin}/cart`,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout session error:", err);
    res
      .status(500)
      .json({ error: "Failed to create Stripe checkout session." });
  }
});

// Verify payment with Stripe, create Order + OrderItems, decrement stock, clear cart
router.post("/orders/confirm", requireAuth, async (req, res) => {
  try {
    if (!stripe) {
      return res
        .status(503)
        .json({ error: "Stripe is not configured on the server." });
    }

    const { sessionId } = req.body;
    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({ error: "Missing Stripe sessionId." });
    }

    // Idempotency: if this session was already recorded, return it
    const existingOrder = await prisma.order.findUnique({
      where: { stripeSessionId: sessionId },
      include: {
        items: { include: { product: true } },
      },
    });

    if (existingOrder) {
      if (existingOrder.userId !== req.user.id) {
        return res.status(403).json({ error: "Unauthorized order access." });
      }
      return res.json(existingOrder);
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") {
      return res.status(400).json({ error: "Payment has not been completed." });
    }

    if (
      session.metadata?.userId &&
      Number(session.metadata.userId) !== req.user.id
    ) {
      return res
        .status(403)
        .json({ error: "Session does not belong to current user." });
    }

    let purchasedItems = [];
    if (session.metadata?.cart) {
      try {
        const snapshot = JSON.parse(session.metadata.cart);
        for (const item of snapshot) {
          const productId = Number(item.productId);
          const quantity = Number(item.quantity);
          if (
            !Number.isInteger(productId) ||
            !Number.isInteger(quantity) ||
            quantity < 1
          ) {
            throw new Error("Invalid checkout snapshot.");
          }
          const product = await prisma.product.findUnique({
            where: { id: productId },
          });
          if (!product) {
            throw new Error("A purchased product no longer exists.");
          }
          purchasedItems.push({ productId, quantity, product });
        }
      } catch (err) {
        return res.status(400).json({ error: err.message });
      }
    } else {
      purchasedItems = await prisma.cartItem.findMany({
        where: { userId: req.user.id },
        include: { product: true },
      });
    }

    if (purchasedItems.length === 0) {
      return res.status(400).json({ error: "No purchased items found." });
    }

    for (const item of purchasedItems) {
      if (item.quantity > item.product.stock) {
        return res.status(400).json({
          error: `${item.product.name} only has ${item.product.stock} in stock.`,
        });
      }
    }

    const cartItems = purchasedItems;

    const totalAmount = cartItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );

    const createdOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          userId: req.user.id,
          totalAmount: Number(totalAmount.toFixed(2)),
          status: "PAID",
          stripeSessionId: sessionId,
          items: {
            create: cartItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price,
            })),
          },
        },
        include: {
          items: { include: { product: true } },
        },
      });

      for (const item of cartItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: Math.min(item.quantity, item.product.stock),
            },
          },
        });
      }

      for (const item of cartItems) {
        const currentItem = await tx.cartItem.findUnique({
          where: {
            userId_productId: {
              userId: req.user.id,
              productId: item.productId,
            },
          },
        });
        if (currentItem) {
          const remainingQuantity = currentItem.quantity - item.quantity;
          if (remainingQuantity > 0) {
            await tx.cartItem.update({
              where: { id: currentItem.id },
              data: { quantity: remainingQuantity },
            });
          } else {
            await tx.cartItem.delete({ where: { id: currentItem.id } });
          }
        }
      }

      return order;
    });

    res.status(201).json(createdOrder);
  } catch (err) {
    console.error("Order confirmation error:", err);
    res.status(500).json({ error: "Failed to confirm order." });
  }
});

router.get("/orders", requireAuth, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: {
        items: { include: { product: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(orders);
  } catch (err) {
    console.error("Get orders error:", err);
    res.status(500).json({ error: "Failed to load order history." });
  }
});

// Mount on both paths so local dev (/api) and Netlify Functions both resolve cleanly
app.use("/api", router);
app.use("/.netlify/functions/api", router);
app.use("/", router);

module.exports = app;
