import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

/**
 * Bascule l'agenda du site vers l'instance Cal dédiée MMTB : https://cal-mmtb.ggz.ovh
 * (API v2 : https://api-cal-mmtb.ggz.ovh). L'ancienne instance https://cal.ggz.ovh reste en service
 * pour les réservations déjà prises. Ne remplace que l'ancienne adresse : une autre valeur saisie
 * dans le back-office est conservée.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`UPDATE \`settings\` SET \`cal_origin\` = 'https://cal-mmtb.ggz.ovh' WHERE \`cal_origin\` = 'https://cal.ggz.ovh' OR \`cal_origin\` IS NULL OR trim(\`cal_origin\`) = '';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`UPDATE \`settings\` SET \`cal_origin\` = 'https://cal.ggz.ovh' WHERE \`cal_origin\` = 'https://cal-mmtb.ggz.ovh';`)
}
