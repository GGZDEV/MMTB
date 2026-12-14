import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_home_hero_images\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`image_id\` integer,
  	FOREIGN KEY (\`image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`home\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_home_hero_images\`("_order", "_parent_id", "id", "image_id") SELECT "_order", "_parent_id", "id", "image_id" FROM \`home_hero_images\`;`)
  await db.run(sql`DROP TABLE \`home_hero_images\`;`)
  await db.run(sql`ALTER TABLE \`__new_home_hero_images\` RENAME TO \`home_hero_images\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`home_hero_images_order_idx\` ON \`home_hero_images\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`home_hero_images_parent_id_idx\` ON \`home_hero_images\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`home_hero_images_image_idx\` ON \`home_hero_images\` (\`image_id\`);`)
  await db.run(sql`ALTER TABLE \`home\` ADD \`cadrages\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_home_hero_images\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`image_id\` integer NOT NULL,
  	FOREIGN KEY (\`image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`home\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_home_hero_images\`("_order", "_parent_id", "id", "image_id") SELECT "_order", "_parent_id", "id", "image_id" FROM \`home_hero_images\`;`)
  await db.run(sql`DROP TABLE \`home_hero_images\`;`)
  await db.run(sql`ALTER TABLE \`__new_home_hero_images\` RENAME TO \`home_hero_images\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`home_hero_images_order_idx\` ON \`home_hero_images\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`home_hero_images_parent_id_idx\` ON \`home_hero_images\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`home_hero_images_image_idx\` ON \`home_hero_images\` (\`image_id\`);`)
  await db.run(sql`ALTER TABLE \`home\` DROP COLUMN \`cadrages\`;`)
}
