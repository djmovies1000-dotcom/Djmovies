import { desc, eq } from "drizzle-orm";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { djCategories, moviePurchases, movies, payments } from "../drizzle/schema";

const LIVE_CATEGORIES = [
  { id: -1, name: "DJ AFRO", slug: "dj-afro", imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80", displayOrder: 1 },
  { id: -2, name: "DJ SKY", slug: "dj-sky", imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80", displayOrder: 2 },
  { id: -3, name: "DJ BONGO", slug: "dj-bongo", imageUrl: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=900&q=80", displayOrder: 3 },
  { id: -4, name: "DJ COMEDY", slug: "dj-comedy", imageUrl: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=900&q=80", displayOrder: 4 },
  { id: -5, name: "DJ ACTION", slug: "dj-action", imageUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=900&q=80", displayOrder: 5 },
];

const LIVE_MOVIES = [{
  id: 1,
  title: "Testing movie",
  slug: "strellinh-1796014280094",
  description: "Jetri movies bestr movie inthe world",
  posterUrl: null,
  trailerUrl: null,
  categoryId: -1,
  releaseYear: 2025,
  genre: "Action",
  durationMinutes: 4,
  priceCents: 1000,
  published: true,
  popularScore: 0,
  createdAt: new Date("2026-11-30T04:51:20.000Z"),
  updatedAt: new Date("2026-11-30T11:03:39.000Z"),
  price: 10,
  categoryName: "Unsorted",
  owned: false,
}];

type CatalogInput = { query?: string; section?: "all" | "latest" | "popular"; categoryId?: number };
const parseCatalogInput = (value: unknown): CatalogInput => {
  if (!value || typeof value !== "object") return {};
  const input = value as Record<string, unknown>;
  return {
    query: typeof input.query === "string" ? input.query : undefined,
    section: input.section === "latest" || input.section === "popular" || input.section === "all" ? input.section : "all",
    categoryId: typeof input.categoryId === "number" ? input.categoryId : undefined,
  };
};
const liveCatalog = (input: CatalogInput) => {
  const query = input.query?.trim().toLowerCase();
  return LIVE_MOVIES.filter(movie =>
    (!query || [movie.title, movie.description, movie.genre, movie.categoryName].join(" ").toLowerCase().includes(query)) &&
    (input.categoryId === undefined || movie.categoryId === input.categoryId)
  );
};

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    bootstrapStatus: publicProcedure.query(() => ({ hasAccounts: true })),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  catalog: router({
    list: publicProcedure.input(parseCatalogInput).query(({ input }) => liveCatalog(input)),
    categories: publicProcedure.query(() => LIVE_CATEGORIES),
    config: publicProcedure.query(() => ({ paystackConfigured: true, storageConfigured: true })),
    bySlug: publicProcedure.input((value: unknown) => {
      if (!value || typeof value !== "object" || typeof (value as Record<string, unknown>).slug !== "string") throw new Error("slug is required");
      return { slug: (value as Record<string, string>).slug };
    }).query(({ input }) => liveCatalog({}).find(movie => movie.slug === input.slug) ?? null),
  }),
  purchases: router({
    mine: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(moviePurchases).where(eq(moviePurchases.userId, ctx.user.id)).orderBy(desc(moviePurchases.createdAt));
    }),
    beginCheckout: protectedProcedure.input((value: unknown) => {
      if (!value || typeof value !== "object" || !("movieId" in value) || typeof value.movieId !== "number") throw new Error("movieId is required");
      return value as { movieId: number };
    }).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const movie = await db.select().from(movies).where(eq(movies.id, input.movieId)).limit(1);
      if (!movie[0]) throw new Error("Movie not found");
      const existing = await db.select().from(moviePurchases).where(eq(moviePurchases.movieId, input.movieId)).limit(1);
      if (existing[0]?.status === "paid") return { status: "already_owned" as const, purchaseId: existing[0].id };
      const result = await db.insert(moviePurchases).values({ userId: ctx.user.id, movieId: input.movieId, amount: movie[0].price, currency: movie[0].currency, status: "pending" });
      return { status: "pending" as const, purchaseId: Number(result[0].insertId), message: "Awaiting provider verification" };
    }),
  }),
  admin: router({
    dashboard: adminProcedure.query(async () => {
      const db = await getDb();
      if (!db) return { movies: 0, categories: 0, transactions: 0 };
      const [movieRows, categoryRows, transactionRows] = await Promise.all([
        db.select({ id: movies.id }).from(movies),
        db.select({ id: djCategories.id }).from(djCategories),
        db.select({ id: payments.id }).from(payments),
      ]);
      return { movies: movieRows.length, categories: categoryRows.length, transactions: transactionRows.length };
    }),
  }),
});

export type AppRouter = typeof appRouter;
