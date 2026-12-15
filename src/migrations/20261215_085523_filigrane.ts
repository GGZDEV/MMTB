import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`settings\` ADD \`filigrane_texte\` text;`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`filigrane_force\` text DEFAULT 'normal';`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`filigrane_nom_client\` integer DEFAULT true;`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`filigrane_logo\` integer DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`filigrane_texte\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`filigrane_force\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`filigrane_nom_client\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`filigrane_logo\`;`)
}
