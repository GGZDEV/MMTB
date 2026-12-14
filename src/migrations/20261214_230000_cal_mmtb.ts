import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

/**
 * Branche l'agenda Cal du studio (MMTB-6) : https://cal.ggz.ovh, événement « Mini-séance de Noël ».
 * Ne remplit que les réglages encore vides : une adresse déjà saisie dans le back-office est conservée.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`UPDATE \`settings\` SET \`cal_origin\` = 'https://cal.ggz.ovh' WHERE \`cal_origin\` IS NULL OR trim(\`cal_origin\`) = '';`)
  await db.run(sql`UPDATE \`settings\` SET \`cal_link\` = 'mmtb/seance-photos-noel' WHERE \`cal_link\` IS NULL OR trim(\`cal_link\`) = '';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`UPDATE \`settings\` SET \`cal_origin\` = NULL WHERE \`cal_origin\` = 'https://cal.ggz.ovh';`)
  await db.run(sql`UPDATE \`settings\` SET \`cal_link\` = NULL WHERE \`cal_link\` = 'mmtb/seance-photos-noel';`)
}
