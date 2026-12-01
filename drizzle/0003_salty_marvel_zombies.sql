CREATE TABLE `wallet_balances` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`balanceCents` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `wallet_balances_id` PRIMARY KEY(`id`),
	CONSTRAINT `wallet_balances_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `wallet_topups` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`paymentId` int NOT NULL,
	`amountCents` int NOT NULL,
	`status` enum('pending','successful','failed') NOT NULL DEFAULT 'pending',
	`providerReference` varchar(180),
	`displayText` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `wallet_topups_id` PRIMARY KEY(`id`),
	CONSTRAINT `wallet_topups_providerReference_unique` UNIQUE(`providerReference`)
);
--> statement-breakpoint
ALTER TABLE `payments` MODIFY COLUMN `provider` enum('paystack','mpesa','stripe','manual') NOT NULL;