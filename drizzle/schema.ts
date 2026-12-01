import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  phone: varchar("phone", { length: 32 }).unique(),
  status: mysqlEnum("status", ["active", "suspended"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const djCategories = mysqlTable("dj_categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull().unique(),
  slug: varchar("slug", { length: 140 }).notNull().unique(),
  imageUrl: text("imageUrl"),
  description: text("description"),
  isPublished: int("isPublished").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const movies = mysqlTable("movies", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  title: varchar("title", { length: 220 }).notNull(),
  slug: varchar("slug", { length: 240 }).notNull().unique(),
  djName: varchar("djName", { length: 120 }).notNull(),
  description: text("description").notNull(),
  keywords: text("keywords"),
  releaseYear: int("releaseYear").notNull(),
  durationSeconds: int("durationSeconds").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("KES").notNull(),
  posterUrl: text("posterUrl"),
  trailerUrl: text("trailerUrl"),
  playbackAssetKey: text("playbackAssetKey"),
  downloadAssetKey: text("downloadAssetKey"),
  isPublished: int("isPublished").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const moviePurchases = mysqlTable("movie_purchases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  movieId: int("movieId").notNull(),
  paymentId: int("paymentId"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("KES").notNull(),
  status: mysqlEnum("status", ["pending", "paid", "refunded", "failed"]).default("pending").notNull(),
  purchasedAt: timestamp("purchasedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const payments = mysqlTable("payments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  provider: mysqlEnum("provider", ["paystack", "mpesa", "stripe", "manual"]).notNull(),
  providerReference: varchar("providerReference", { length: 180 }).unique(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("KES").notNull(),
  status: mysqlEnum("status", ["initiated", "processing", "succeeded", "failed", "cancelled", "refunded"]).default("initiated").notNull(),
  processedEventId: varchar("processedEventId", { length: 180 }).unique(),
  refundStatus: varchar("refundStatus", { length: 32 }),
  refundReference: varchar("refundReference", { length: 180 }).unique(),
  refundReason: text("refundReason"),
  refundedAmount: int("refundedAmount"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const walletBalances = mysqlTable("wallet_balances", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  balanceCents: int("balanceCents").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const walletTopups = mysqlTable("wallet_topups", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  paymentId: int("paymentId").notNull(),
  amountCents: int("amountCents").notNull(),
  phone: varchar("phone", { length: 32 }),
  status: mysqlEnum("status", ["pending", "successful", "failed"]).default("pending").notNull(),
  providerReference: varchar("providerReference", { length: 180 }).unique(),
  displayText: text("displayText"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const downloads = mysqlTable("downloads", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  movieId: int("movieId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const watchHistory = mysqlTable("watch_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  movieId: int("movieId").notNull(),
  progressSeconds: int("progressSeconds").default(0).notNull(),
  completed: int("completed").default(0).notNull(),
  lastWatchedAt: timestamp("lastWatchedAt").defaultNow().onUpdateNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Movie = typeof movies.$inferSelect;
export type InsertMovie = typeof movies.$inferInsert;
export type DjCategory = typeof djCategories.$inferSelect;
export type InsertDjCategory = typeof djCategories.$inferInsert;
