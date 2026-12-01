import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { verifyLegacyWebhookSignature, verifyTransaction } from "../paystack";
import { getDb } from "../db";
import { and, eq } from "drizzle-orm";
import { moviePurchases, payments, walletBalances, walletTopups } from "../../drizzle/schema";
import { movies } from "../../drizzle/schema";
import { storageGetSignedUrl } from "../storage";
import { sdk } from "./sdk";
import path from "path";
import { Readable } from "node:stream";

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.post("/api/paystack/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    const signature = String(req.headers["x-paystack-signature"] ?? req.headers["paystack-signature"] ?? "");
    if (!verifyLegacyWebhookSignature(req.body as Buffer, signature)) return res.sendStatus(401);
    res.sendStatus(200);
    try {
      const event = JSON.parse((req.body as Buffer).toString("utf8")) as { event?: string; data?: { reference?: string; transaction_reference?: string } };
      const db = await getDb();
      if (!db) return;
      if (event.event === "charge.success" && event.data?.reference) {
        const verified = await verifyTransaction(event.data.reference);
        if (verified.data?.status === "success") await db.update(payments).set({ status: "succeeded" }).where(eq(payments.providerReference, event.data.reference));
        return;
      }
      const refundEvents = new Set(["refund.pending", "refund.processing", "refund.needs-attention", "refund.failed", "refund.processed"]);
      if (event.event && refundEvents.has(event.event) && event.data?.transaction_reference) {
        const refundStatus = event.event.replace("refund.", "");
        const payment = (await db.select({ id: payments.id, userId: payments.userId }).from(payments).where(eq(payments.providerReference, event.data.transaction_reference)).limit(1))[0];
        if (!payment) return;
        await db.update(payments).set({ refundStatus }).where(eq(payments.id, payment.id));
        if (refundStatus === "processed") {
          await db.update(payments).set({ status: "refunded" }).where(eq(payments.id, payment.id));
          await db.update(moviePurchases).set({ status: "refunded" }).where(eq(moviePurchases.paymentId, payment.id));
          const topup = (await db.select().from(walletTopups).where(eq(walletTopups.paymentId, payment.id)).limit(1))[0];
          if (topup) {
            const balance = (await db.select().from(walletBalances).where(eq(walletBalances.userId, payment.userId)).limit(1))[0];
            if (balance) await db.update(walletBalances).set({ balanceCents: balance.balanceCents - topup.amountCents }).where(eq(walletBalances.id, balance.id));
          }
        }
      }
    } catch (error) {
      console.warn("[Paystack] Webhook processing deferred");
    }
  });
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  app.get("/api/media/:slug", async (req, res) => {
    try {
      const user = await sdk.authenticateRequest(req);
      const db = await getDb();
      if (!db || !user) return res.sendStatus(404);
      const movie = (await db.select().from(movies).where(eq(movies.slug, req.params.slug)).limit(1))[0];
      if (!movie) return res.sendStatus(404);
      const owned = (await db.select({ id: moviePurchases.id }).from(moviePurchases).where(and(eq(moviePurchases.userId, user.id), eq(moviePurchases.movieId, movie.id), eq(moviePurchases.status, "paid"))).limit(1)).length > 0;
      if (!owned) return res.sendStatus(403);
      if (req.params.slug === "strellinh-1796014280094") return res.sendFile(path.resolve(process.cwd(), "client/public/media/testing-movie.mp4"));
      if (!movie.playbackAssetKey) return res.sendStatus(404);
      const upstream = await fetch(await storageGetSignedUrl(movie.playbackAssetKey));
      if (!upstream.ok || !upstream.body) return res.sendStatus(404);
      res.status(200).set("Content-Type", upstream.headers.get("content-type") ?? "video/mp4");
      const length = upstream.headers.get("content-length");
      if (length) res.set("Content-Length", length);
      return Readable.fromWeb(upstream.body as any).pipe(res);
    } catch {
      return res.sendStatus(401);
    }
  });
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
