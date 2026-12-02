import { and, desc, eq, or } from "drizzle-orm";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { createMpesaCharge, createRefund, getPaystackBalance, normalizeKenyanPhone, paystackConfigured, verifyTransaction } from "./paystack";
import { storageCreateKey } from "./storage";
import { djCategories, moviePurchases, movies, payments, users, walletBalances, walletTopups } from "../drizzle/schema";

type AuthInput = { identifier: string; password: string };
const parseAuthInput = (value: unknown): AuthInput => {
  if (!value || typeof value !== "object") throw new Error("Login details are required");
  const input = value as Record<string, unknown>;
  if (typeof input.identifier !== "string" || typeof input.password !== "string" || !input.identifier.trim() || !input.password) throw new Error("Identifier and password are required");
  return { identifier: input.identifier.trim(), password: input.password };
};
const parseAdminLoginInput = (value: unknown): { email: string; password: string } => {
  if (!value || typeof value !== "object") throw new Error("Login details are required");
  const input = value as Record<string, unknown>;
  if (typeof input.email !== "string" || typeof input.password !== "string" || !input.email.trim() || !input.password) throw new Error("Email and password are required");
  return { email: input.email.trim(), password: input.password };
};
const parseRegisterInput = (value: unknown) => {
  if (!value || typeof value !== "object") throw new Error("Registration details are required");
  const input = value as Record<string, unknown>;
  if (typeof input.phone !== "string" || !input.phone.trim()) throw new Error("Phone number is required");
  if (typeof input.password !== "string" || input.password.length < 8) throw new Error("Password must be at least 8 characters");
  if (input.confirmPassword !== input.password) throw new Error("Passwords do not match");
  return { phone: input.phone.trim(), email: typeof input.email === "string" && input.email.trim() ? input.email.trim().toLowerCase() : null, password: input.password };
};
const verifyPassword = (password: string, stored: string | null) => {
  if (!stored?.startsWith("scrypt$")) return false;
  const [, saltHex, hashHex] = stored.split("$");
  if (!saltHex || !hashHex) return false;
  try { const expected = Buffer.from(hashHex, "hex"); const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length); return expected.length === actual.length && timingSafeEqual(expected, actual); } catch { return false; }
};
const hashPassword = (password: string) => {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${scryptSync(password, salt, 64).toString("hex")}`;
};

const LIVE_CATEGORIES = [
  { id: -1, name: "DJ AFRO", slug: "dj-afro", imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80", displayOrder: 1 },
  { id: -2, name: "DJ SKY", slug: "dj-sky", imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80", displayOrder: 2 },
  { id: -3, name: "DJ BONGO", slug: "dj-bongo", imageUrl: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=900&q=80", displayOrder: 3 },
  { id: -4, name: "DJ COMEDY", slug: "dj-comedy", imageUrl: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=900&q=80", displayOrder: 4 },
  { id: -5, name: "DJ ACTION", slug: "dj-action", imageUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=900&q=80", displayOrder: 5 },
];
const LIVE_MOVIES = [{ id: 1, title: "Testing movie", slug: "strellinh-1796014280094", description: "Jetri movies bestr movie inthe world", posterUrl: null, trailerUrl: null, playbackUrl: "/api/media/strellinh-1796014280094", categoryId: -1, releaseYear: 2025, genre: "Action", durationMinutes: 4, priceCents: 1000, published: true, popularScore: 0, createdAt: new Date("2026-11-30T04:51:20.000Z"), updatedAt: new Date("2026-11-30T11:03:39.000Z"), price: 10, categoryName: "Unsorted", owned: false }];
type CatalogInput = { query?: string; section?: "all" | "latest" | "popular"; categoryId?: number };
const parseCatalogInput = (value: unknown): CatalogInput => { if (!value || typeof value !== "object") return {}; const input = value as Record<string, unknown>; return { query: typeof input.query === "string" ? input.query : undefined, section: input.section === "latest" || input.section === "popular" || input.section === "all" ? input.section : "all", categoryId: typeof input.categoryId === "number" ? input.categoryId : undefined }; };
const liveCatalog = (input: CatalogInput) => { const query = input.query?.trim().toLowerCase(); return LIVE_MOVIES.filter(movie => (!query || [movie.title, movie.description, movie.genre, movie.categoryName].join(" ").toLowerCase().includes(query)) && (input.categoryId === undefined || movie.categoryId === input.categoryId)); };
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 220) || "movie";
const numeric = (value: unknown, fallback: number) => { const n = Number(value); return Number.isFinite(n) ? n : fallback; };
const adminMovieInput = (value: unknown) => {
  if (!value || typeof value !== "object") throw new Error("Movie details are required");
  const input = value as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) throw new Error("Movie title is required");
  const releaseYear = Math.trunc(numeric(input.releaseYear, new Date().getFullYear()));
  const durationMinutes = Math.max(0, Math.trunc(numeric(input.durationMinutes, 0)));
  const priceCents = Math.max(0, Math.trunc(numeric(input.priceCents, 0)));
  const categoryId = Math.trunc(numeric(input.categoryId, 0));
  return { title, description: typeof input.description === "string" && input.description.trim() ? input.description.trim() : title, categoryId, releaseYear, durationMinutes, priceCents, genre: typeof input.genre === "string" ? input.genre.trim() : "", posterUrl: typeof input.posterUrl === "string" && input.posterUrl.trim() ? input.posterUrl.trim() : null, videoKey: typeof input.videoKey === "string" && input.videoKey.trim() ? input.videoKey.trim() : null, published: input.published === true };
};
const categoryInput = (value: unknown) => { if (!value || typeof value !== "object") throw new Error("Category details are required"); const input = value as Record<string, unknown>; const name = typeof input.name === "string" ? input.name.trim() : ""; if (!name) throw new Error("Category name is required"); return { name, imageUrl: typeof input.imageUrl === "string" && input.imageUrl.trim() ? input.imageUrl.trim() : null }; };
const uploadInput = (value: unknown) => { if (!value || typeof value !== "object") throw new Error("Upload details are required"); const input = value as Record<string, unknown>; const fileName = typeof input.fileName === "string" ? input.fileName.trim().replace(/[^a-zA-Z0-9._-]/g, "-") : "upload.bin"; const kind = input.kind === "poster" ? "posters" : "movies"; const contentType = typeof input.contentType === "string" ? input.contentType : "application/octet-stream"; return { fileName: fileName || "upload.bin", kind, contentType }; };
const extractEmbedUrl = (value: unknown) => { if (typeof value !== "string") return null; const iframe = value.match(/<iframe[^>]+src=["']([^"']+)["']/i)?.[1]; if (iframe?.startsWith("https://") || iframe?.startsWith("http://")) return iframe; if (/^https?:\/\/[^\s]+$/i.test(value.trim())) return value.trim(); return null; };
const mapDbMovie = (movie: any, category?: any) => { const embedUrl = extractEmbedUrl(movie.playbackAssetKey); return { id: movie.id, title: movie.title, slug: movie.slug, description: movie.description, posterUrl: movie.posterUrl, trailerUrl: movie.trailerUrl, playbackUrl: embedUrl || (movie.playbackAssetKey ? `/api/media/${movie.slug}` : null), playbackKind: embedUrl ? "embed" as const : "video" as const, categoryId: movie.categoryId, releaseYear: movie.releaseYear, genre: movie.keywords || category?.name || "", durationMinutes: Math.ceil(movie.durationSeconds / 60), priceCents: Math.round(Number(movie.price) * 100), published: Boolean(movie.isPublished), popularScore: 0, createdAt: movie.createdAt, updatedAt: movie.updatedAt, price: Number(movie.price), categoryName: category?.name ?? "Unsorted", owned: false }; };
async function catalogWithDatabase(db: any) { const rows = await db.select().from(movies); const categories = await db.select().from(djCategories); const categoryById = new Map(categories.map((category: any) => [category.id, category])); const dbMovies = rows.filter((movie: any) => Boolean(movie.isPublished)).map((movie: any) => mapDbMovie(movie, categoryById.get(movie.categoryId))); const seen = new Set<string>(); return [...LIVE_MOVIES, ...dbMovies].filter(movie => { if (seen.has(movie.slug)) return false; seen.add(movie.slug); return true; }); }
async function resolveCategoryId(db: any, requested: number) { if (requested > 0) { const found = await db.select({ id: djCategories.id }).from(djCategories).where(eq(djCategories.id, requested)).limit(1); if (found[0]) return requested; } const first = await db.select({ id: djCategories.id }).from(djCategories).orderBy(djCategories.id).limit(1); if (first[0]) return first[0].id; const inserted = await db.insert(djCategories).values({ name: "Unsorted", slug: `unsorted-${Date.now()}`, description: "Default category", isPublished: 1 }); return Number(inserted[0].insertId); }
const parseSlug = (value: unknown) => { if (!value || typeof value !== "object" || typeof (value as Record<string, unknown>).slug !== "string") throw new Error("slug is required"); return { slug: (value as Record<string, string>).slug }; };
const parseTransaction = (value: unknown) => { if (!value || typeof value !== "object" || typeof (value as Record<string, unknown>).transactionId !== "number") throw new Error("transactionId is required"); return { transactionId: (value as Record<string, number>).transactionId }; };
const parseTopup = (value: unknown) => { if (!value || typeof value !== "object") throw new Error("Top-up details are required"); const input = value as Record<string, unknown>; const amountCents = Number(input.amountCents); if (!Number.isInteger(amountCents) || amountCents < 10000 || amountCents > 500000) throw new Error("Top-up must be between KES 100 and KES 5,000"); if (typeof input.phone !== "string" || !input.phone.trim()) throw new Error("Phone number is required"); return { amountCents, phone: input.phone.trim() }; };

async function getBalance(db: any, userId: number) { const row = (await db.select().from(walletBalances).where(eq(walletBalances.userId, userId)).limit(1))[0]; return row?.balanceCents ?? 0; }
export async function fulfillPayment(db: any, reference: string) {
  const verification = await verifyTransaction(reference);
  const data = verification.data;
  const payment = (await db.select().from(payments).where(eq(payments.providerReference, reference)).limit(1))[0];
  if (!payment) return { status: "failed" as const, message: "Payment record not found" };
  if (data?.status === "success" && data.amount === Math.round(Number(payment.amount) * 100) && data.currency === payment.currency) {
    if (payment.status !== "succeeded") await db.update(payments).set({ status: "succeeded" }).where(eq(payments.id, payment.id));
    const topup = (await db.select().from(walletTopups).where(eq(walletTopups.paymentId, payment.id)).limit(1))[0];
    if (topup && topup.status !== "successful") {
      const topupUpdate = await db.update(walletTopups).set({ status: "successful" }).where(and(eq(walletTopups.id, topup.id), eq(walletTopups.status, "pending")));
      const changed = Number((topupUpdate as unknown as [{ affectedRows?: number }])[0]?.affectedRows ?? 0);
      if (changed === 1) {
        const existing = (await db.select().from(walletBalances).where(eq(walletBalances.userId, payment.userId)).limit(1))[0];
        if (!existing) await db.insert(walletBalances).values({ userId: payment.userId, balanceCents: topup.amountCents });
        else await db.update(walletBalances).set({ balanceCents: existing.balanceCents + topup.amountCents }).where(and(eq(walletBalances.id, existing.id), eq(walletBalances.balanceCents, existing.balanceCents)));
      }
    }
    const purchase = (await db.select().from(moviePurchases).where(eq(moviePurchases.paymentId, payment.id)).limit(1))[0];
    if (purchase && purchase.status !== "paid") await db.update(moviePurchases).set({ status: "paid", purchasedAt: new Date() }).where(eq(moviePurchases.id, purchase.id));
    return { status: "successful" as const, message: "Payment confirmed" };
  }
  if (payment.status === "initiated" || payment.status === "processing") await db.update(payments).set({ status: "failed" }).where(eq(payments.id, payment.id));
  const topup = (await db.select().from(walletTopups).where(eq(walletTopups.paymentId, payment.id)).limit(1))[0];
  if (topup?.status === "pending") await db.update(walletTopups).set({ status: "failed" }).where(eq(walletTopups.id, topup.id));
  return { status: "failed" as const, message: data?.gateway_response || "Payment was not completed" };
}

async function adminPaymentRows(db: any, status?: string): Promise<any[]> {
  const paymentRows = await db.select().from(payments).orderBy(desc(payments.createdAt));
  const userRows = await db.select().from(users);
  const purchaseRows = await db.select().from(moviePurchases);
  const userById = new Map<number, any>(userRows.map((user: any) => [user.id, user] as [number, any]));
  const purchaseByPayment = new Map<number, any>(purchaseRows.map((purchase: any) => [purchase.paymentId, purchase] as [number, any]));
  return paymentRows
    .filter((payment: any) => !status || status === "all" || payment.status === status || (status === "successful" && payment.status === "succeeded"))
    .map((payment: any) => {
      const purchase = purchaseByPayment.get(payment.id);
      const movie = purchase ? LIVE_MOVIES.find(item => item.id === purchase.movieId) ?? null : null;
      return {
        payment: { ...payment, status: payment.status === "succeeded" ? "successful" : payment.status === "refunded" ? "refunded" : payment.status, amountCents: Math.round(Number(payment.amount) * 100), customerEmail: userById.get(payment.userId)?.email ?? null },
        user: userById.get(payment.userId) ?? null,
        movie,
      };
    });
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user), bootstrapStatus: publicProcedure.query(() => ({ hasAccounts: true })),
    register: publicProcedure.input(parseRegisterInput).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const existing = await db.select({ id: users.id }).from(users).where(eq(users.phone, input.phone)).limit(1);
      if (existing.length) throw new Error("An account with this phone number already exists");
      const accounts = await db.select({ id: users.id }).from(users).limit(1);
      const openId = `phone:${input.phone}`;
      await db.insert(users).values({ openId, phone: input.phone, email: input.email, passwordHash: hashPassword(input.password), loginMethod: "password", role: accounts.length ? "user" : "admin", status: "active", name: input.phone });
      const user = (await db.select().from(users).where(eq(users.openId, openId)).limit(1))[0];
      if (!user) throw new Error("Account could not be created");
      const token = await sdk.signSession({ openId: user.openId, appId: process.env.MANUS_PROJECT_ID ?? "", name: user.name ?? "" });
      ctx.res.cookie(COOKIE_NAME, token, getSessionCookieOptions(ctx.req));
      return { user };
    }),
    login: publicProcedure.input(parseAuthInput).mutation(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const identifier = input.identifier.toLowerCase(); const rows = await db.select().from(users).where(or(eq(users.phone, input.identifier), eq(users.email, identifier))).limit(1); const user = rows[0]; if (!user || user.status !== "active" || !verifyPassword(input.password, user.passwordHash)) throw new Error("Invalid login details"); const token = await sdk.signSession({ openId: user.openId, appId: process.env.MANUS_PROJECT_ID ?? "", name: user.name ?? "" }); ctx.res.cookie(COOKIE_NAME, token, getSessionCookieOptions(ctx.req)); return { user }; }),
    adminLogin: publicProcedure.input(parseAdminLoginInput).mutation(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const email = input.email.trim().toLowerCase(); const rows = await db.select().from(users).where(eq(users.email, email)).limit(1); const user = rows[0]; if (!user || user.role !== "admin" || user.status !== "active" || !verifyPassword(input.password, user.passwordHash)) throw new Error("Invalid admin credentials"); const token = await sdk.signSession({ openId: user.openId, appId: process.env.MANUS_PROJECT_ID ?? "", name: user.name ?? "" }); ctx.res.cookie(COOKIE_NAME, token, getSessionCookieOptions(ctx.req)); return { user }; }),
    logout: publicProcedure.mutation(({ ctx }) => { const cookieOptions = getSessionCookieOptions(ctx.req); ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 }); return { success: true } as const; }),
  }),
  catalog: router({
    list: publicProcedure.input(parseCatalogInput).query(async ({ ctx, input }) => {
      const db = await getDb();
      const allCatalog = db ? await catalogWithDatabase(db) : LIVE_MOVIES;
      const query = input.query?.trim().toLowerCase();
      const catalog = allCatalog.filter(movie => (!query || [movie.title, movie.description, movie.genre, movie.categoryName].join(" ").toLowerCase().includes(query)) && (input.categoryId === undefined || movie.categoryId === input.categoryId));
      if (!ctx.user || !db) return catalog;
      const owned = await db.select({ movieId: moviePurchases.movieId }).from(moviePurchases).where(and(eq(moviePurchases.userId, ctx.user.id), eq(moviePurchases.status, "paid")));
      const ownedIds = new Set(owned.map(row => row.movieId));
      return catalog.map(movie => ({ ...movie, owned: ownedIds.has(movie.id) }));
    }),
    categories: publicProcedure.query(async () => { const db = await getDb(); if (!db) return LIVE_CATEGORIES; const rows = await db.select().from(djCategories).orderBy(djCategories.id); return rows.length ? rows.map((row: any, index: number) => ({ ...row, displayOrder: index + 1 })) : LIVE_CATEGORIES; }),
    config: publicProcedure.query(() => ({ paystackConfigured: paystackConfigured(), storageConfigured: true })),
    bySlug: publicProcedure.input(parseSlug).query(async ({ ctx, input }) => {
      const db = await getDb();
      const movie = (db ? await catalogWithDatabase(db) : LIVE_MOVIES).find(item => item.slug === input.slug);
      if (!movie || !ctx.user) return movie ?? null;
      if (!db) return movie;
      const purchase = await db.select({ id: moviePurchases.id }).from(moviePurchases).where(and(eq(moviePurchases.userId, ctx.user.id), eq(moviePurchases.movieId, movie.id), eq(moviePurchases.status, "paid"))).limit(1);
      return { ...movie, owned: purchase.length > 0 };
    })
  }),
  wallet: router({
    balance: protectedProcedure.query(async ({ ctx }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); return { balanceCents: await getBalance(db, ctx.user.id), currency: "KES" }; }),
    topups: protectedProcedure.query(async ({ ctx }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); return db.select().from(walletTopups).where(eq(walletTopups.userId, ctx.user.id)).orderBy(desc(walletTopups.createdAt)); }),
    startTopup: protectedProcedure.input(parseTopup).mutation(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); if (!paystackConfigured()) return { status: "not_configured" as const, topupId: 0, message: "Payments are not configured yet" }; const phone = normalizeKenyanPhone(input.phone); const paymentInsert = await db.insert(payments).values({ userId: ctx.user.id, provider: "paystack", amount: (input.amountCents / 100).toFixed(2), currency: "KES", status: "initiated" }); const paymentId = Number(paymentInsert[0].insertId); const topupInsert = await db.insert(walletTopups).values({ userId: ctx.user.id, paymentId, amountCents: input.amountCents, phone, status: "pending" }); const topupId = Number(topupInsert[0].insertId); const reference = `DJWALLET-${paymentId}-${Date.now()}`; try { const charge = await createMpesaCharge({ amountCents: input.amountCents, phone, email: ctx.user.email, reference, metadata: { type: "wallet_topup", userId: ctx.user.id, topupId } }); await db.update(payments).set({ providerReference: charge.data?.reference ?? reference, status: "processing" }).where(eq(payments.id, paymentId)); await db.update(walletTopups).set({ providerReference: charge.data?.reference ?? reference, displayText: charge.data?.display_text ?? "Approve the M-PESA prompt on your phone." }).where(eq(walletTopups.id, topupId)); return { status: "pending" as const, topupId, message: charge.data?.display_text ?? "Approve the M-PESA prompt on your phone." }; } catch (error) { await db.update(payments).set({ status: "failed" }).where(eq(payments.id, paymentId)); await db.update(walletTopups).set({ status: "failed" }).where(eq(walletTopups.id, topupId)); const message = error instanceof Error && error.message.startsWith("Paystack rejected") ? error.message : "Unable to start the M-PESA prompt"; throw new Error(message); } }),
    topupStatus: protectedProcedure.input((value: unknown) => { if (!value || typeof value !== "object" || typeof (value as Record<string, unknown>).topupId !== "number") throw new Error("topupId is required"); return { topupId: (value as Record<string, number>).topupId }; }).query(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const topup = (await db.select().from(walletTopups).where(and(eq(walletTopups.id, input.topupId), eq(walletTopups.userId, ctx.user.id))).limit(1))[0]; if (!topup) throw new Error("Top-up not found"); if (topup.status === "pending" && topup.providerReference) await fulfillPayment(db, topup.providerReference); const updated = (await db.select().from(walletTopups).where(eq(walletTopups.id, input.topupId)).limit(1))[0] ?? topup; return { topup: updated, balanceCents: await getBalance(db, ctx.user.id) }; }),
  }),
  purchase: router({
    start: protectedProcedure.input((value: unknown) => { if (!value || typeof value !== "object") throw new Error("Purchase details are required"); const input = value as Record<string, unknown>; if (typeof input.slug !== "string" || typeof input.phone !== "string") throw new Error("Movie and phone are required"); return { slug: input.slug, phone: input.phone, email: typeof input.email === "string" ? input.email : undefined }; }).mutation(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const movie = (await catalogWithDatabase(db)).find(item => item.slug === input.slug); if (!movie) throw new Error("Movie not found"); const existing = (await db.select().from(moviePurchases).where(and(eq(moviePurchases.userId, ctx.user.id), eq(moviePurchases.movieId, movie.id), eq(moviePurchases.status, "paid"))).limit(1))[0]; if (existing) return { status: "owned" as const, message: "You already own this movie" }; if (!paystackConfigured()) return { status: "not_configured" as const, message: "Payments are not configured yet" }; const paymentInsert = await db.insert(payments).values({ userId: ctx.user.id, provider: "paystack", amount: (movie.priceCents / 100).toFixed(2), currency: "KES", status: "initiated" }); const paymentId = Number(paymentInsert[0].insertId); const purchaseInsert = await db.insert(moviePurchases).values({ userId: ctx.user.id, movieId: movie.id, paymentId, amount: (movie.priceCents / 100).toFixed(2), currency: "KES", status: "pending" }); const reference = `DJMOVIE-${paymentId}-${Date.now()}`; try { const charge = await createMpesaCharge({ amountCents: movie.priceCents, phone: input.phone, email: input.email ?? ctx.user.email, reference, metadata: { type: "movie_purchase", userId: ctx.user.id, movieId: movie.id, purchaseId: Number(purchaseInsert[0].insertId) } }); const providerReference = charge.data?.reference ?? reference; await db.update(payments).set({ providerReference, status: "processing" }).where(eq(payments.id, paymentId)); return { status: "pending" as const, transactionId: paymentId, message: charge.data?.display_text ?? "Approve the M-PESA prompt on your phone." }; } catch (error) { await db.update(payments).set({ status: "failed" }).where(eq(payments.id, paymentId)); await db.update(moviePurchases).set({ status: "failed" }).where(eq(moviePurchases.paymentId, paymentId)); const message = error instanceof Error && error.message.startsWith("Paystack rejected") ? error.message : "Unable to start the M-PESA prompt"; throw new Error(message); } }),
    status: protectedProcedure.input(parseTransaction).query(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const payment = (await db.select().from(payments).where(and(eq(payments.id, input.transactionId), eq(payments.userId, ctx.user.id))).limit(1))[0]; if (!payment) throw new Error("Transaction not found"); if (payment.providerReference) await fulfillPayment(db, payment.providerReference); const updated = (await db.select().from(payments).where(eq(payments.id, input.transactionId)).limit(1))[0] ?? payment; return { status: updated.status === "succeeded" ? "successful" : updated.status === "failed" ? "failed" : "pending", payment: updated }; }),
    fromBalance: protectedProcedure.input(parseSlug).mutation(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const movie = (await catalogWithDatabase(db)).find(item => item.slug === input.slug); if (!movie) throw new Error("Movie not found"); const balance = await getBalance(db, ctx.user.id); if (balance < movie.priceCents) throw new Error("Your balance is too low"); const existing = (await db.select().from(moviePurchases).where(and(eq(moviePurchases.userId, ctx.user.id), eq(moviePurchases.movieId, movie.id), eq(moviePurchases.status, "paid"))).limit(1))[0]; if (existing) return { message: "You already own this movie" }; const paymentInsert = await db.insert(payments).values({ userId: ctx.user.id, provider: "manual", amount: (movie.priceCents / 100).toFixed(2), currency: "KES", status: "succeeded" }); const paymentId = Number(paymentInsert[0].insertId); await db.insert(moviePurchases).values({ userId: ctx.user.id, movieId: movie.id, paymentId, amount: (movie.priceCents / 100).toFixed(2), currency: "KES", status: "paid", purchasedAt: new Date() }); const wallet = (await db.select().from(walletBalances).where(eq(walletBalances.userId, ctx.user.id)).limit(1))[0]; if (wallet) await db.update(walletBalances).set({ balanceCents: wallet.balanceCents - movie.priceCents }).where(eq(walletBalances.id, wallet.id)); return { message: "Movie unlocked from your balance" }; }),
  }),
  account: router({
    paymentHistory: protectedProcedure.query(async ({ ctx }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const rows = await db.select().from(payments).where(eq(payments.userId, ctx.user.id)).orderBy(desc(payments.createdAt)); return rows.map(payment => ({ payment: { ...payment, status: payment.status === "succeeded" ? "successful" : payment.status === "refunded" ? "refunded" : payment.status, amountCents: Math.round(Number(payment.amount) * 100), customerEmail: ctx.user.email }, movie: null })); }),
    purchases: protectedProcedure.query(async ({ ctx }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); return db.select().from(moviePurchases).where(and(eq(moviePurchases.userId, ctx.user.id), eq(moviePurchases.status, "paid"))).orderBy(desc(moviePurchases.createdAt)); }),
    mediaAccess: protectedProcedure.input((value: unknown) => { if (!value || typeof value !== "object") throw new Error("Media details are required"); return value as { slug: string; mode?: string }; }).mutation(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const movie = (await catalogWithDatabase(db)).find(item => item.slug === input.slug); if (!movie) throw new Error("Movie not found"); const owned = (await db.select().from(moviePurchases).where(and(eq(moviePurchases.userId, ctx.user.id), eq(moviePurchases.movieId, movie.id), eq(moviePurchases.status, "paid"))).limit(1))[0]; if (!owned) throw new Error("Purchase required"); if (!movie.playbackUrl) throw new Error("Movie media is not configured yet"); if (input.mode === "download" && movie.playbackKind === "embed") throw new Error("This title is available for streaming only"); return { url: movie.playbackUrl, kind: input.mode === "download" ? "download" as const : movie.playbackKind === "embed" ? "embed" as const : "video" as const }; }),
  }),
  purchases: router({ mine: protectedProcedure.query(async ({ ctx }) => { const db = await getDb(); if (!db) return []; return db.select().from(moviePurchases).where(eq(moviePurchases.userId, ctx.user.id)).orderBy(desc(moviePurchases.createdAt)); }), beginCheckout: protectedProcedure.input((value: unknown) => { if (!value || typeof value !== "object" || typeof (value as Record<string, unknown>).movieId !== "number") throw new Error("movieId is required"); return value as { movieId: number }; }).mutation(async ({ ctx, input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const movie = await db.select().from(movies).where(eq(movies.id, input.movieId)).limit(1); if (!movie[0]) throw new Error("Movie not found"); const result = await db.insert(moviePurchases).values({ userId: ctx.user.id, movieId: input.movieId, amount: movie[0].price, currency: movie[0].currency, status: "pending" }); return { status: "pending" as const, purchaseId: Number(result[0].insertId), message: "Awaiting provider verification" }; }) }),
  admin: router({
    movies: router({
      list: adminProcedure.query(async () => { const db = await getDb(); if (!db) return []; const rows = await db.select().from(movies); const categories = await db.select().from(djCategories); const categoryById = new Map(categories.map((category: any) => [category.id, category])); return rows.map((movie: any) => mapDbMovie(movie, categoryById.get(movie.categoryId))); }),
      create: adminProcedure.input(adminMovieInput).mutation(async ({ input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const categoryId = await resolveCategoryId(db, input.categoryId); const base = slugify(input.title); let slug = base; for (let i = 2; (await db.select({ id: movies.id }).from(movies).where(eq(movies.slug, slug)).limit(1)).length; i += 1) slug = `${base}-${i}`; const result = await db.insert(movies).values({ categoryId, title: input.title, slug, djName: "DJ MOVIES", description: input.description, keywords: input.genre || null, releaseYear: input.releaseYear, durationSeconds: input.durationMinutes * 60, price: (input.priceCents / 100).toFixed(2), currency: "KES", posterUrl: input.posterUrl, playbackAssetKey: input.videoKey, isPublished: input.published ? 1 : 0 }); const created = (await db.select().from(movies).where(eq(movies.id, Number(result[0].insertId))).limit(1))[0]; return mapDbMovie(created, (await db.select().from(djCategories).where(eq(djCategories.id, categoryId)).limit(1))[0]); }),
      update: adminProcedure.input((value: unknown) => { if (!value || typeof value !== "object") throw new Error("Movie details are required"); const input = value as Record<string, unknown>; const id = Math.trunc(numeric(input.id, 0)); if (id <= 0) throw new Error("Movie id is required"); return { id, ...adminMovieInput(input) }; }).mutation(async ({ input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const existing = (await db.select().from(movies).where(eq(movies.id, input.id)).limit(1))[0]; if (!existing) throw new Error("Movie not found"); const categoryId = await resolveCategoryId(db, input.categoryId || existing.categoryId); await db.update(movies).set({ categoryId, title: input.title, description: input.description, keywords: input.genre || null, releaseYear: input.releaseYear, durationSeconds: input.durationMinutes * 60, price: (input.priceCents / 100).toFixed(2), posterUrl: input.posterUrl, playbackAssetKey: input.videoKey, isPublished: input.published ? 1 : 0 }).where(eq(movies.id, input.id)); const updated = (await db.select().from(movies).where(eq(movies.id, input.id)).limit(1))[0]; return mapDbMovie(updated, (await db.select().from(djCategories).where(eq(djCategories.id, categoryId)).limit(1))[0]); }),
      remove: adminProcedure.input((value: unknown) => { if (!value || typeof value !== "object") throw new Error("Movie id is required"); const id = Math.trunc(numeric((value as Record<string, unknown>).id, 0)); if (id <= 0) throw new Error("Movie id is required"); return { id }; }).mutation(async ({ input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.delete(movies).where(eq(movies.id, input.id)); return { success: true }; }),
    }),
    categories: router({
      list: adminProcedure.query(async () => { const db = await getDb(); if (!db) return LIVE_CATEGORIES; const rows = await db.select().from(djCategories).orderBy(djCategories.id); return rows.map((row: any, index: number) => ({ ...row, displayOrder: index + 1 })); }),
      create: adminProcedure.input(categoryInput).mutation(async ({ input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const base = slugify(input.name); let slug = base; for (let i = 2; (await db.select({ id: djCategories.id }).from(djCategories).where(eq(djCategories.slug, slug)).limit(1)).length; i += 1) slug = `${base}-${i}`; const result = await db.insert(djCategories).values({ name: input.name, slug, imageUrl: input.imageUrl, isPublished: 1 }); return (await db.select().from(djCategories).where(eq(djCategories.id, Number(result[0].insertId))).limit(1))[0]; }),
      update: adminProcedure.input((value: unknown) => { if (!value || typeof value !== "object") throw new Error("Category details are required"); const input = value as Record<string, unknown>; const id = Math.trunc(numeric(input.id, 0)); if (id <= 0) throw new Error("Category id is required"); return { id, ...categoryInput(input) }; }).mutation(async ({ input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.update(djCategories).set({ name: input.name, imageUrl: input.imageUrl }).where(eq(djCategories.id, input.id)); return (await db.select().from(djCategories).where(eq(djCategories.id, input.id)).limit(1))[0]; }),
      remove: adminProcedure.input((value: unknown) => { if (!value || typeof value !== "object") throw new Error("Category id is required"); const id = Math.trunc(numeric((value as Record<string, unknown>).id, 0)); if (id <= 0) throw new Error("Category id is required"); return { id }; }).mutation(async ({ input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.delete(djCategories).where(eq(djCategories.id, input.id)); return { success: true }; }),
    }),
    requestUpload: adminProcedure.input(uploadInput).mutation(async ({ input }) => { const scope = input.kind === "posters" ? "public" : "private"; const key = storageCreateKey(`${scope}/djmovies/${input.kind}/${Date.now()}-${input.fileName}`); return { key, uploadUrl: `/api/admin/upload?key=${encodeURIComponent(key)}&contentType=${encodeURIComponent(input.contentType)}`, url: `/manus-storage/${key}`, contentType: input.contentType }; }),
    overview: adminProcedure.query(async () => { const db = await getDb(); if (!db) return { summary: { customers: 0, movies: LIVE_MOVIES.length, categories: LIVE_CATEGORIES.length, successfulPayments: 0, revenueCents: 0 } }; const [customerRows, movieRows, categoryRows, paymentRows] = await Promise.all([db.select({ id: users.id }).from(users), db.select({ id: movies.id }).from(movies), db.select({ id: djCategories.id }).from(djCategories), db.select({ id: payments.id }).from(payments).where(eq(payments.status, "succeeded"))]); return { summary: { customers: customerRows.length, movies: movieRows.length, categories: categoryRows.length, successfulPayments: paymentRows.length, revenueCents: 0 } }; }),
    payments: router({
      list: adminProcedure.input((value: unknown) => { const status = value && typeof value === "object" && typeof (value as Record<string, unknown>).status === "string" ? String((value as Record<string, unknown>).status) : "all"; return { status }; }).query(async ({ input }) => { const db = await getDb(); if (!db) return []; return adminPaymentRows(db, input.status); }),
      overview: adminProcedure.query(async () => { const db = await getDb(); if (!db) return { payments: { successfulCents: 0, successfulCount: 0, pendingCount: 0 }, topups: { successfulCents: 0, successfulCount: 0, pendingCount: 0, recentTopups: [] } }; const rows = await adminPaymentRows(db); const successful = rows.filter((row: any) => row.payment.status === "successful"); const pending = rows.filter((row: any) => row.payment.status === "processing" || row.payment.status === "initiated"); const topupRows: any[] = await db.select().from(walletTopups).orderBy(desc(walletTopups.createdAt)); const successfulTopups = topupRows.filter((row: any) => row.status === "successful"); const pendingTopups = topupRows.filter((row: any) => row.status === "pending"); const userRows = await db.select().from(users); const userById = new Map(userRows.map((user: any) => [user.id, user])); return { payments: { successfulCents: successful.reduce((sum: number, row: any) => sum + row.payment.amountCents, 0), successfulCount: successful.length, pendingCount: pending.length }, topups: { successfulCents: successfulTopups.reduce((sum: number, row: any) => sum + row.amountCents, 0), successfulCount: successfulTopups.length, pendingCount: pendingTopups.length, recentTopups: topupRows.slice(0, 20).map((topup: any) => ({ topup, user: userById.get(topup.userId) ?? null })) } }; }),
      balance: adminProcedure.query(async () => { if (!paystackConfigured()) return { balances: [] }; const result = await getPaystackBalance(); return { balances: (result.data ?? []).map(item => ({ currency: item.currency ?? "KES", balanceCents: item.balance ?? 0 })) }; }),
      syncPending: adminProcedure.mutation(async () => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const pending = await db.select().from(payments).where(or(eq(payments.status, "processing"), eq(payments.status, "initiated"))); let checked = 0; for (const payment of pending) { if (payment.providerReference) { await fulfillPayment(db, payment.providerReference); checked += 1; } } return { checked }; }),
      refund: adminProcedure.input((value: unknown) => { if (!value || typeof value !== "object") throw new Error("Refund details are required"); const input = value as Record<string, unknown>; const transactionId = Number(input.transactionId); if (!Number.isInteger(transactionId) || transactionId <= 0) throw new Error("transactionId is required"); const reason = typeof input.reason === "string" && input.reason.trim() ? input.reason.trim() : "Customer refund requested by administrator"; return { transactionId, reason }; }).mutation(async ({ input }) => { const db = await getDb(); if (!db) throw new Error("Database is not available"); const payment = (await db.select().from(payments).where(eq(payments.id, input.transactionId)).limit(1))[0]; if (!payment || payment.provider !== "paystack" || payment.status !== "succeeded" || !payment.providerReference) throw new Error("Only verified Paystack payments can be refunded"); if (payment.refundStatus && payment.refundStatus !== "failed") throw new Error("A refund has already been requested for this payment"); const refundReference = `DJREFUND-${payment.id}-${Date.now()}`; const refund = await createRefund({ transaction: payment.providerReference, amountCents: Math.round(Number(payment.amount) * 100), reference: refundReference, customerNote: input.reason, merchantNote: input.reason }); const refundStatus = refund.data?.status ?? "pending"; await db.update(payments).set({ refundStatus, refundReference, refundReason: input.reason, refundedAmount: refund.data?.amount ?? Math.round(Number(payment.amount) * 100) }).where(eq(payments.id, payment.id)); return { status: refundStatus, message: refund.message, refundReference }; }),
    }),
    analytics: adminProcedure.input((value: unknown) => { if (!value || typeof value !== "object") return { days: 30 }; const days = Number((value as Record<string, unknown>).days); return { days: Number.isFinite(days) && days > 0 ? Math.min(days, 365) : 30 }; }).query(() => ({ statusBreakdown: [], topTitles: [], daily: [] })),
    dashboard: adminProcedure.query(async () => { const db = await getDb(); if (!db) return { movies: 0, categories: 0, transactions: 0 }; const [movieRows, categoryRows, transactionRows] = await Promise.all([db.select({ id: movies.id }).from(movies), db.select({ id: djCategories.id }).from(djCategories), db.select({ id: payments.id }).from(payments)]); return { movies: movieRows.length, categories: categoryRows.length, transactions: transactionRows.length }; })
  }),
});
export type AppRouter = typeof appRouter;
