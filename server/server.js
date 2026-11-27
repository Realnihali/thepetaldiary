/**
 * The Petal Diary — Production Express Server
 * Serves the static storefront, handles image uploads, persistent JSON DB,
 * secure HMAC-signed admin sessions, and SMTP email enquiries.
 */
require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");
const nodemailer = require("nodemailer");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_FILE = path.join(__dirname, "data", "db.json");
const UPLOADS_DIR = path.join(__dirname, "uploads");
const TOKEN_SECRET = process.env.TOKEN_SECRET || crypto.randomBytes(32).toString("hex");

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(path.dirname(DATA_FILE))) fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });

app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(UPLOADS_DIR));
app.use(express.static(ROOT_DIR));

/* ---------------- Database Helpers ---------------- */
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(derived, "hex"));
}

function loadDB() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = {
      designs: [
        {
          id: "tpd-wed-001",
          name: "Blush Rose & Eucalyptus Suite",
          category: "Wedding Invitations",
          price: 1899,
          featured: true,
          image: "assets/images/design-wedding-rose.jpg",
          description:
            "A romantic watercolor floral wedding invitation featuring hand-painted blush roses, delicate sage foliage, and a fine muted gold border.",
          customisationInfo:
            "Includes customisation of couple names, family names, ceremony dates, venue details, and RSVP contact.",
          createdAt: new Date().toISOString()
        },
        {
          id: "tpd-trad-001",
          name: "Shubh Vivah Mughal Arch",
          category: "Traditional Invitations",
          price: 2199,
          featured: true,
          image: "assets/images/design-traditional-arch.jpg",
          description:
            "Regal cream and dusty rose invitation framed by a muted gold Mughal arch, marigold blooms, and jasmine accents.",
          customisationInfo:
            "Customisable with regional language blessings, Ganesh/kalash motif preferences, and multi-event itinerary pages.",
          createdAt: new Date().toISOString()
        },
        {
          id: "tpd-baby-001",
          name: "Oh Baby Meadow Wildflowers",
          category: "Baby Shower Invitations",
          price: 1199,
          featured: true,
          image: "assets/images/design-baby-shower.jpg",
          description:
            "Gentle sage green and blush ivory baby shower invite adorned with soft wildflowers and warm gold calligraphy.",
          customisationInfo:
            "Personalise parent names, date, time, venue, dress code, and gift registry or blessing note.",
          createdAt: new Date().toISOString()
        },
        {
          id: "tpd-bday-001",
          name: "Pressed Botanical Wreath",
          category: "Birthday Invitations",
          price: 999,
          featured: true,
          image: "assets/images/design-botanical-wreath.jpg",
          description:
            "Sophisticated pressed-flower wreath and minimalist gold geometric frame on warm beige linen texture.",
          customisationInfo:
            "Tailored for milestone birthdays or intimate dinner soirées. Custom wording and colour palette included.",
          createdAt: new Date().toISOString()
        }
      ],
      orders: [],
      enquiries: [],
      settings: {
        whatsappNumber: process.env.WHATSAPP_NUMBER || "919384755948",
        businessEmail: process.env.BUSINESS_EMAIL || "akshayakraman23@gmail.com",
        instagramUrl: "https://instagram.com/thepetaldiary",
        pinterestUrl: "https://pinterest.com/thepetaldiary",
        studioCity: "Jaipur & Mumbai, India",
        currencySymbol: "₹",
        paymentGatewayEnabled: process.env.PAYMENT_GATEWAY_ENABLED === "true"
      },
      adminPasswordHash: hashPassword(process.env.ADMIN_PASSWORD || "admin123")
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveDB(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

/* ---------------- Auth Helpers ---------------- */
function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(data).digest("base64url");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  if (parsed.exp && Date.now() > parsed.exp) return null;
  return parsed;
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const decoded = verifyToken(token);
  if (!decoded || decoded.role !== "admin") {
    return res.status(401).json({ error: "Administrator authentication required." });
  }
  next();
}

/* ---------------- Image Upload Config ---------------- */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `design-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPEG, PNG, WebP, or GIF images are allowed."));
  }
});

/* ---------------- Email Helper ---------------- */
async function sendStudioEmail(subject, text) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return false;
  }
  const db = loadDB();
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transporter.sendMail({
    from: `"The Petal Diary Website" <${process.env.SMTP_USER}>`,
    to: db.settings.businessEmail,
    subject,
    text
  });
  return true;
}

/* ---------------- API Routes ---------------- */
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, studio: "The Petal Diary" });
});

app.post("/api/auth/login", (req, res) => {
  const { password } = req.body || {};
  const db = loadDB();
  if (!verifyPassword(password || "", db.adminPasswordHash)) {
    return res.status(401).json({ error: "Invalid password." });
  }
  const token = signToken({ role: "admin", exp: Date.now() + 24 * 60 * 60 * 1000 });
  res.json({ token });
});

app.post("/api/auth/change-password", requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const db = loadDB();
  if (!verifyPassword(currentPassword || "", db.adminPasswordHash)) {
    return res.status(400).json({ error: "Current password is incorrect." });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters." });
  }
  db.adminPasswordHash = hashPassword(newPassword);
  saveDB(db);
  res.json({ ok: true });
});

app.get("/api/designs", (_req, res) => {
  const db = loadDB();
  res.json(db.designs);
});

app.post("/api/designs", requireAdmin, upload.single("image"), (req, res) => {
  const db = loadDB();
  const { name, category, price, featured, description, customisationInfo } = req.body;
  const design = {
    id: "tpd-" + Date.now(),
    name: String(name || "").trim(),
    category: String(category || "").trim(),
    price: Number(price) || 0,
    featured: featured === "true" || featured === true,
    description: String(description || "").trim(),
    customisationInfo: String(customisationInfo || "").trim(),
    image: req.file ? `/uploads/${req.file.filename}` : String(req.body.image || ""),
    createdAt: new Date().toISOString()
  };
  db.designs.unshift(design);
  saveDB(db);
  res.status(201).json(design);
});

app.put("/api/designs/:id", requireAdmin, upload.single("image"), (req, res) => {
  const db = loadDB();
  const idx = db.designs.findIndex((d) => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Design not found." });

  const existing = db.designs[idx];
  const { name, category, price, featured, description, customisationInfo } = req.body;
  db.designs[idx] = {
    ...existing,
    name: name !== undefined ? String(name).trim() : existing.name,
    category: category !== undefined ? String(category).trim() : existing.category,
    price: price !== undefined ? Number(price) : existing.price,
    featured: featured !== undefined ? (featured === "true" || featured === true) : existing.featured,
    description: description !== undefined ? String(description).trim() : existing.description,
    customisationInfo:
      customisationInfo !== undefined ? String(customisationInfo).trim() : existing.customisationInfo,
    image: req.file ? `/uploads/${req.file.filename}` : existing.image,
    updatedAt: new Date().toISOString()
  };
  saveDB(db);
  res.json(db.designs[idx]);
});

app.delete("/api/designs/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  db.designs = db.designs.filter((d) => d.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

app.post("/api/orders", async (req, res) => {
  const db = loadDB();
  const order = {
    ...req.body,
    id: req.body.id || "ORD-" + Date.now().toString().slice(-6),
    status: "New",
    createdAt: new Date().toISOString()
  };
  db.orders.unshift(order);
  saveDB(db);

  let emailDispatched = false;
  if (order.channel === "email") {
    try {
      emailDispatched = await sendStudioEmail(
        `New Invitation Order (${order.id}) — ${order.designName}`,
        `Design: ${order.designName} (${order.category})\nPrice: ₹${order.price}\nCustomer: ${order.customerName}\nEmail: ${order.customerEmail}\nWhatsApp: ${order.customerWhatsApp}\nEvent: ${order.eventDetails}\nCustomisation: ${order.customisation}`
      );
    } catch (e) {
      console.error("SMTP error:", e.message);
    }
  }
  res.status(201).json({ ...order, emailDispatched });
});

app.get("/api/orders", requireAdmin, (_req, res) => {
  const db = loadDB();
  res.json(db.orders);
});

app.patch("/api/orders/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  order.status = req.body.status || order.status;
  saveDB(db);
  res.json(order);
});

app.post("/api/enquiries", async (req, res) => {
  const db = loadDB();
  const enquiry = {
    ...req.body,
    id: req.body.id || "ENQ-" + Date.now().toString().slice(-6),
    createdAt: new Date().toISOString()
  };
  db.enquiries.unshift(enquiry);
  saveDB(db);

  let emailDispatched = false;
  try {
    emailDispatched = await sendStudioEmail(
      `New Studio Enquiry (${enquiry.id}) from ${enquiry.name}`,
      `Name: ${enquiry.name}\nEmail: ${enquiry.email}\nWhatsApp: ${enquiry.whatsapp}\nOccasion: ${enquiry.occasion || "General"}\nMessage:\n${enquiry.message}`
    );
  } catch (e) {
    console.error("SMTP error:", e.message);
  }
  res.status(201).json({ ...enquiry, emailDispatched });
});

app.get("/api/enquiries", requireAdmin, (_req, res) => {
  const db = loadDB();
  res.json(db.enquiries);
});

app.get("/api/settings", (_req, res) => {
  const db = loadDB();
  res.json(db.settings);
});

app.put("/api/settings", requireAdmin, (req, res) => {
  const db = loadDB();
  db.settings = { ...db.settings, ...req.body };
  saveDB(db);
  res.json(db.settings);
});

app.use("/api/payments", require("./routes/payments"));

app.listen(PORT, () => {
  console.log(`The Petal Diary studio running at http://localhost:${PORT}`);
});
