import crypto from "node:crypto";
import type { Express, Request, Response } from "express";
import { asc, desc, eq } from "drizzle-orm";
import { ENV } from "./_core/env";
import { getDb } from "./db";
import { products, settings } from "../drizzle/schema";

const ADMIN_COOKIE = "velska_admin";
const DEFAULT_ADMIN_PASSWORD = process.env.VELSKA_ADMIN_PASSWORD || "Velska2026!";
const SESSION_SECRET = process.env.VELSKA_SESSION_SECRET || ENV.cookieSecret || "velska-local-session-secret";
const PASSWORD_SETTING = "admin_password_hash";
const PASSWORD_SALT = "velska-password-v1";

const seedProducts = [
  { name: "Reloj Tomi", price: 20000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4410-8e153854e26aa47bb517965002286577-480-0.webp", category: "Relojes", featured: 1 },
  { name: "Reloj Casio vintage", price: 45000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4219-f5601bf11976ff930717953676239888-480-0.webp", category: "Relojes", featured: 1 },
  { name: "Reloj LACOSTE", price: 20000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4208-37878af2e85948581e17953675052186-480-0.webp", category: "Relojes", featured: 1 },
  { name: "Reloj Tomi", price: 40000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4211-5cf5cc14a1281aa2a817953674477469-480-0.webp", category: "Relojes" },
  { name: "Reloj LACOSTE negro", price: 15000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4176-1f6c767d2f0086e7fd17953673793104-480-0.webp", category: "Relojes", featured: 1 },
  { name: "Rolex A", price: 30000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4205-71e10b1eb4bbd0ebc517953672136966-480-0.webp", category: "Relojes" },
  { name: "Reloj hombre fondo blanco", price: 20000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4210-7f4ca8363949043af217953671212406-480-0.webp", category: "Relojes" },
  { name: "Estuche 6 relojes", price: 35000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4080-1f4a6553d27d14196717950639456803-480-0.webp", category: "Accesorios" },
  { name: "Billetera hombre Polo", price: 16000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_3985-2b45f2bda27f27a1c817934214281593-480-0.webp", category: "Accesorios" },
  { name: "Reloj Armani", price: 20000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4023-995c86a14d6d2168cb17934168032281-480-0.webp", category: "Relojes" },
  { name: "Casio Turquesa AAA Dama", price: 36000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4020-201991dfe91dc2a08917934162652829-480-0.webp", category: "Relojes" },
  { name: "Casio rosa AAA dama", price: 36000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4019-7195bff7738664748917934161728754-480-0.webp", category: "Relojes" },
  { name: "Casio plata AAA Dama", price: 36000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4018-55699aa5c780cf43f317934159999191-480-0.webp", category: "Relojes" },
  { name: "Casio dorado AAA Dama", price: 36000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4017-45529e27bc6bce996b17934159336766-480-0.webp", category: "Relojes" },
  { name: "Reloj AP blanco resina unisex", price: 30000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4021-88a02c3d07f02a728717934154805338-480-0.webp", category: "Relojes" },
  { name: "Reloj AP negro resina unisex", price: 30000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4022-cdb41e0727714e797d17934152262635-480-0.webp", category: "Relojes" },
  { name: "Reloj Tommy", price: 20000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_3327-7311466553126d026917917659817690-480-0.webp", category: "Relojes" },
  { name: "Reloj Tommy", price: 30000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_3331-ed8a29017fbdd6f88917917657619690-480-0.webp", category: "Relojes" },
  { name: "Reloj Armani", price: 20000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_3318-3fe1582eab80eaa71f17917653835857-480-0.webp", category: "Relojes" },
  { name: "Reloj All White Scmi", price: 25000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_3321-4074da1f680850947917917651892325-480-0.webp", category: "Relojes" },
  { name: "Reloj All Black Scmi", price: 25000, imageUrl: "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_3325-b995d3622eae01cd7217917649717974-480-0.webp", category: "Relojes" },
];

function hashPassword(password: string) {
  return crypto.scryptSync(password, PASSWORD_SALT, 64).toString("hex");
}

function passwordMatches(password: string, storedHash: string) {
  const actual = Buffer.from(hashPassword(password), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function parseGallery(value: unknown, fallback: string) {
  if (Array.isArray(value)) return value.filter(item => typeof item === "string" && item.trim()).slice(0, 8);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.filter(item => typeof item === "string" && item.trim()).slice(0, 8);
    } catch { /* legacy or empty value */ }
  }
  return fallback ? [fallback] : [];
}

function safeProduct(product: any) {
  const gallery = parseGallery(product.gallery, product.imageUrl);
  return { ...product, price: Number(product.price), originalPrice: product.originalPrice ? Number(product.originalPrice) : null, gallery, available: Boolean(product.available), stock: Number(product.stock ?? 5), featured: Boolean(product.featured), badge: product.badge || null };
}

async function ensureAdminPassword() {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select().from(settings).where(eq(settings.key, PASSWORD_SETTING)).limit(1);
  if (existing.length === 0) await db.insert(settings).values({ key: PASSWORD_SETTING, value: hashPassword(DEFAULT_ADMIN_PASSWORD) });
}

async function getAdminPasswordHash() {
  const db = await getDb();
  if (!db) return hashPassword(DEFAULT_ADMIN_PASSWORD);
  await ensureAdminPassword();
  const [row] = await db.select().from(settings).where(eq(settings.key, PASSWORD_SETTING)).limit(1);
  return row?.value || hashPassword(DEFAULT_ADMIN_PASSWORD);
}

async function ensureSeeded() {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select({ id: products.id }).from(products).limit(1);
  if (existing.length === 0) {
    await db.insert(products).values(seedProducts.map(product => ({ ...product, originalPrice: null, gallery: JSON.stringify([product.imageUrl]), description: "Una pieza elegida para sumar presencia a todos los días.", available: 1, stock: 5, badge: product.featured ? "Más vendido" : null })));
  }
  await ensureAdminPassword();
}

let catalogInitialization: Promise<void> | null = null;
function initializeCatalog() {
  if (!catalogInitialization) {
    catalogInitialization = ensureSeeded().catch(error => {
      catalogInitialization = null;
      throw error;
    });
  }
  return catalogInitialization;
}

function parseCookies(req: Request) {
  const header = req.headers.cookie || "";
  return Object.fromEntries(header.split(";").filter(Boolean).map(pair => {
    const index = pair.indexOf("=");
    return [pair.slice(0, index).trim(), decodeURIComponent(pair.slice(index + 1).trim())];
  }));
}

function sign(value: string) { return crypto.createHmac("sha256", SESSION_SECRET).update(value).digest("hex"); }
function createSession() { const timestamp = String(Date.now()); return `${timestamp}.${sign(timestamp)}`; }

function isAdmin(req: Request) {
  const raw = parseCookies(req).velska_admin;
  if (!raw) return false;
  const [timestamp, signature] = raw.split(".");
  if (!timestamp || !signature || !Number.isFinite(Number(timestamp)) || Date.now() - Number(timestamp) > 1000 * 60 * 60 * 24) return false;
  const expected = sign(timestamp);
  return signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

function requireAdmin(req: Request, res: Response) { if (isAdmin(req)) return true; res.status(401).json({ error: "No autorizado" }); return false; }
function setAdminCookie(res: Response, value: string) { res.setHeader("Set-Cookie", `velska_admin=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=86400`); }

function normalizeProductInput(body: any) {
  const imageUrl = String(body.imageUrl || "").trim();
  const gallery = parseGallery(body.gallery, imageUrl);
  return {
    name: String(body.name || "").trim().slice(0, 180),
    price: Math.max(0, Math.round(Number(body.price) || 0)),
    originalPrice: Number(body.originalPrice) > 0 ? Math.round(Number(body.originalPrice)) : null,
    imageUrl: gallery[0] || imageUrl,
    gallery: JSON.stringify(gallery),
    description: String(body.description || "Una pieza elegida para sumar presencia a todos los días.").trim().slice(0, 1000),
    category: String(body.category || "Relojes").trim().slice(0, 80),
    available: body.available === false ? 0 : 1,
    stock: Math.max(0, Math.round(Number(body.stock) || 0)),
    featured: body.featured ? 1 : 0,
    badge: String(body.badge || "").trim().slice(0, 60) || null,
  };
}

export function registerCatalogRoutes(app: Express) {
  app.get("/api/catalog/products", async (_req, res) => {
    await initializeCatalog();
    const db = await getDb();
    if (!db) return res.json({ products: seedProducts.map((p, index) => safeProduct({ ...p, id: index + 1, gallery: JSON.stringify([p.imageUrl]), available: 1, stock: 5 })) });
    const rows = await db.select().from(products).orderBy(desc(products.featured), asc(products.id));
    res.json({ products: rows.map(safeProduct) });
  });

  app.get("/api/admin/status", (req, res) => res.json({ authenticated: isAdmin(req) }));

  app.post("/api/admin/login", async (req, res) => {
    const password = String(req.body?.password || "");
    if (!password || !passwordMatches(password, await getAdminPasswordHash())) return res.status(401).json({ error: "Contraseña incorrecta" });
    setAdminCookie(res, createSession());
    res.json({ authenticated: true });
  });

  app.post("/api/admin/password", async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const currentPassword = String(req.body?.currentPassword || "");
    const newPassword = String(req.body?.newPassword || "");
    if (newPassword.length < 8) return res.status(400).json({ error: "La nueva contraseña debe tener al menos 8 caracteres" });
    if (!passwordMatches(currentPassword, await getAdminPasswordHash())) return res.status(401).json({ error: "La contraseña actual no coincide" });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Base de datos no disponible" });
    await db.insert(settings).values({ key: PASSWORD_SETTING, value: hashPassword(newPassword) }).onDuplicateKeyUpdate({ set: { value: hashPassword(newPassword) } });
    res.json({ ok: true });
  });

  app.post("/api/admin/logout", (_req, res) => { res.setHeader("Set-Cookie", "velska_admin=; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=0"); res.json({ authenticated: false }); });

  app.post("/api/admin/upload", async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const dataUrl = String(req.body?.dataUrl || "");
    const fileName = String(req.body?.fileName || "imagen").replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80);
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return res.status(400).json({ error: "Imagen inválida" });
    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length > 8 * 1024 * 1024) return res.status(413).json({ error: "La imagen supera 8 MB" });
    const objectKey = `public/velska/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${fileName}`;
    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) return res.json({ url: dataUrl });
    const presignResponse = await fetch(`${ENV.forgeApiUrl}/v1/storage/presign/put?path=${encodeURIComponent(objectKey)}`, { headers: { Authorization: `Bearer ${ENV.forgeApiKey}` } });
    const presign = await presignResponse.json() as { url?: string; error?: string };
    if (!presign.url) return res.status(502).json({ error: presign.error || "No se pudo preparar la imagen" });
    const uploadResponse = await fetch(presign.url, { method: "PUT", headers: { "Content-Type": match[1] }, body: bytes });
    if (!uploadResponse.ok) return res.status(502).json({ error: "No se pudo guardar la imagen" });
    res.json({ url: `/manus-storage/${objectKey}` });
  });

  app.post("/api/admin/products", async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const input = normalizeProductInput(req.body);
    if (!input.name || !input.imageUrl) return res.status(400).json({ error: "Nombre e imagen son obligatorios" });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Base de datos no disponible" });
    const result = await db.insert(products).values(input);
    const [created] = await db.select().from(products).where(eq(products.id, Number(result[0].insertId))).limit(1);
    res.status(201).json({ product: safeProduct(created) });
  });

  app.put("/api/admin/products/:id", async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const id = Number(req.params.id);
    const input = normalizeProductInput(req.body);
    if (!id || !input.name || !input.imageUrl) return res.status(400).json({ error: "Datos incompletos" });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Base de datos no disponible" });
    await db.update(products).set(input).where(eq(products.id, id));
    const [updated] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    res.json({ product: safeProduct(updated) });
  });

  app.delete("/api/admin/products/:id", async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Base de datos no disponible" });
    await db.delete(products).where(eq(products.id, Number(req.params.id)));
    res.json({ ok: true });
  });
}
