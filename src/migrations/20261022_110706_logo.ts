import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`settings\` ADD \`logo_id\` integer REFERENCES media(id);`)
  await db.run(sql`CREATE INDEX \`settings_logo_idx\` ON \`settings\` (\`logo_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_settings\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`first_name\` text DEFAULT '[PRÉNOM]',
  	\`email\` text,
  	\`phone\` text,
  	\`address\` text,
  	\`postal_code\` text,
  	\`city\` text,
  	\`radius_km\` numeric,
  	\`instagram\` text,
  	\`facebook\` text,
  	\`notification_email\` text,
  	\`accent\` text DEFAULT '#E8B48A',
  	\`cal_origin\` text,
  	\`cal_link\` text,
  	\`cal_display\` text DEFAULT 'inline',
  	\`cal_button_label\` text DEFAULT 'Choisir un créneau en ligne',
  	\`site_title\` text DEFAULT 'Montre moi ta bouille ! — Photographe grossesse, naissance, bébé et enfant',
  	\`site_description\` text DEFAULT 'Séances photo grossesse, naissance, bébé, enfant, bain de lait et smash the cake. Des portraits doux et sincères, au studio, à domicile ou en extérieur.',
  	\`share_image_id\` integer,
  	\`analytics_provider\` text DEFAULT 'none',
  	\`analytics_script_url\` text,
  	\`analytics_site_id\` text,
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`share_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_settings\`("id", "first_name", "email", "phone", "address", "postal_code", "city", "radius_km", "instagram", "facebook", "notification_email", "accent", "cal_origin", "cal_link", "cal_display", "cal_button_label", "site_title", "site_description", "share_image_id", "analytics_provider", "analytics_script_url", "analytics_site_id", "updated_at", "created_at") SELECT "id", "first_name", "email", "phone", "address", "postal_code", "city", "radius_km", "instagram", "facebook", "notification_email", "accent", "cal_origin", "cal_link", "cal_display", "cal_button_label", "site_title", "site_description", "share_image_id", "analytics_provider", "analytics_script_url", "analytics_site_id", "updated_at", "created_at" FROM \`settings\`;`)
  await db.run(sql`DROP TABLE \`settings\`;`)
  await db.run(sql`ALTER TABLE \`__new_settings\` RENAME TO \`settings\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`settings_share_image_idx\` ON \`settings\` (\`share_image_id\`);`)
}
