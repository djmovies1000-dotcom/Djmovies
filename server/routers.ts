import { desc, eq } from "drizzle-orm";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { djCategories, moviePurchases, movies, payments } from "../drizzle/schema";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  catalog: router({
    list: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(movies).where(eq(movies.isPublished, 1)).orderBy(desc(movies.createdAt));
    }),
    categories: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(djCategories).where(eq(djCategories.isPublished, 1)).orderBy(djCategories.name);
    }),
  }),
  purchases: router({
    mine: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(moviePurchases).where(eq(moviePurchases.userId, ctx.user.id)).orderBy(desc(moviePurchases.createdAt));
    }),
    beginCheckout: protectedProcedure.input((value: unknown) => {
      if (!value || typeof value !== "object" || !("movieId" in value) || typeof value.movieId !== "number") {
        throw new Error("movieId is required");
      }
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
