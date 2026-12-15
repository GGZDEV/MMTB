import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`prestations\` ADD \`cal_event\` text;`)
  await db.run(sql`ALTER TABLE \`themes\` ADD \`cal_event\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`prestations\` DROP COLUMN \`cal_event\`;`)
  await db.run(sql`ALTER TABLE \`themes\` DROP COLUMN \`cal_event\`;`)
}
