import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

/**
 * Annule « textes_sans_tirets » (design MMTB-12 abandonné) : remet les textes d'origine.
 * Un texte réécrit entre-temps dans le back-office est conservé.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`UPDATE \`home\` SET \`hero_text\` = 'Des portraits doux et sincères, du ventre rond au premier gâteau écrasé — pour garder la trace des petites mains, des grands sourires et de toutes les bouilles qui comptent.' WHERE \`hero_text\` = 'Des portraits doux et sincères, du ventre rond au premier gâteau écrasé, pour garder la trace des petites mains, des grands sourires et de toutes les bouilles qui comptent.';`)
  await db.run(sql`UPDATE \`settings\` SET \`site_title\` = 'Montre moi ta bouille ! — Photographe grossesse, naissance, bébé et enfant' WHERE \`site_title\` = 'Montre moi ta bouille ! Photographe grossesse, naissance, bébé et enfant';`)
  await db.run(sql`UPDATE \`home_steps\` SET \`text\` = 'Au studio chauffé, chez vous ou en extérieur. On prend le temps des câlins et des pauses — c’est l’enfant qui donne le tempo.' WHERE \`text\` = 'Au studio chauffé, chez vous ou en extérieur. On prend le temps des câlins et des pauses : c’est l’enfant qui donne le tempo.';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`UPDATE \`home\` SET \`hero_text\` = 'Des portraits doux et sincères, du ventre rond au premier gâteau écrasé, pour garder la trace des petites mains, des grands sourires et de toutes les bouilles qui comptent.' WHERE \`hero_text\` = 'Des portraits doux et sincères, du ventre rond au premier gâteau écrasé — pour garder la trace des petites mains, des grands sourires et de toutes les bouilles qui comptent.';`)
  await db.run(sql`UPDATE \`settings\` SET \`site_title\` = 'Montre moi ta bouille ! Photographe grossesse, naissance, bébé et enfant' WHERE \`site_title\` = 'Montre moi ta bouille ! — Photographe grossesse, naissance, bébé et enfant';`)
  await db.run(sql`UPDATE \`home_steps\` SET \`text\` = 'Au studio chauffé, chez vous ou en extérieur. On prend le temps des câlins et des pauses : c’est l’enfant qui donne le tempo.' WHERE \`text\` = 'Au studio chauffé, chez vous ou en extérieur. On prend le temps des câlins et des pauses — c’est l’enfant qui donne le tempo.';`)
}
