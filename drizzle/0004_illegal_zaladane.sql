ALTER TABLE `payments` MODIFY COLUMN `status` enum('initiated','processing','succeeded','failed','cancelled','refunded') NOT NULL DEFAULT 'initiated';--> statement-breakpoint
ALTER TABLE `payments` ADD `refundStatus` varchar(32);--> statement-breakpoint
ALTER TABLE `payments` ADD `refundReference` varchar(180);--> statement-breakpoint
ALTER TABLE `payments` ADD `refundReason` text;--> statement-breakpoint
ALTER TABLE `payments` ADD `refundedAmount` int;--> statement-breakpoint
ALTER TABLE `wallet_topups` ADD `phone` varchar(32);--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_refundReference_unique` UNIQUE(`refundReference`);