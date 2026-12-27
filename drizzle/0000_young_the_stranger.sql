CREATE TABLE `admin_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`expires` integer NOT NULL,
	`key_hash` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `inventory` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`quantity` real NOT NULL,
	`unit` text NOT NULL,
	`threshold` real NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `menu` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`price` integer NOT NULL,
	`original_price` integer DEFAULT 0 NOT NULL,
	`image` text NOT NULL,
	`minutes` integer NOT NULL,
	`diet` text NOT NULL,
	`rating` real DEFAULT 4.5 NOT NULL,
	`stock` integer NOT NULL,
	`available` integer DEFAULT 1 NOT NULL,
	`surplus` integer DEFAULT 0 NOT NULL,
	`deadline` text DEFAULT '' NOT NULL,
	`ingredients` text DEFAULT '' NOT NULL,
	`tags` text DEFAULT '' NOT NULL,
	`featured` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "menu_stock_nonnegative" CHECK("menu"."stock" >= 0),
	CONSTRAINT "menu_price_nonnegative" CHECK("menu"."price" >= 0)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`food_id` text NOT NULL,
	`name` text NOT NULL,
	`price` integer NOT NULL,
	`qty` integer NOT NULL,
	`surplus` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`customer` text NOT NULL,
	`created` text NOT NULL,
	`status` text NOT NULL,
	`pickup` text NOT NULL,
	`payment` text NOT NULL,
	`total` integer NOT NULL,
	`discount` integer DEFAULT 0 NOT NULL,
	`fulfilment` text DEFAULT 'Pickup' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`favorites` text DEFAULT '[]' NOT NULL,
	`preference` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`food_id` text NOT NULL,
	`rating` integer NOT NULL,
	`comment` text NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `support` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`customer` text NOT NULL,
	`order_id` text NOT NULL,
	`topic` text NOT NULL,
	`description` text NOT NULL,
	`status` text NOT NULL,
	`response` text DEFAULT '' NOT NULL,
	`created` text NOT NULL
);
