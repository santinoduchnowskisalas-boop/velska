CREATE TABLE `settings` (
	`key` varchar(80) NOT NULL,
	`value` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
ALTER TABLE `products` ADD `originalPrice` int;--> statement-breakpoint
ALTER TABLE `products` ADD `gallery` text NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `stock` int DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `badge` varchar(60);