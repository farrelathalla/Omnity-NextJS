CREATE TABLE `html_works` (
	`id` varchar(16) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`name` varchar(160) NOT NULL,
	`category` varchar(80) NOT NULL,
	`type` varchar(40) NOT NULL,
	`year` varchar(8),
	`summary` varchar(600) NOT NULL,
	`url` varchar(400),
	`html_path` varchar(255) NOT NULL,
	`html_size` int NOT NULL DEFAULT 0,
	`original_name` varchar(160),
	`cover_path` varchar(255),
	`status` varchar(12) NOT NULL DEFAULT 'draft',
	`created_by` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `html_works_id` PRIMARY KEY(`id`),
	CONSTRAINT `html_works_slug_uq` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE INDEX `html_works_status_idx` ON `html_works` (`status`,`created_at`);