import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`seances_clients\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`statut\` text DEFAULT 'brouillon' NOT NULL,
  	\`nom_client\` text NOT NULL,
  	\`email\` text NOT NULL,
  	\`photos_offertes\` numeric DEFAULT 5 NOT NULL,
  	\`prix_unitaire\` numeric DEFAULT 15 NOT NULL,
  	\`expire_le\` text NOT NULL,
  	\`pin_actif\` integer DEFAULT true,
  	\`notes\` text,
  	\`paiement_statut\` text DEFAULT 'aucun',
  	\`paiement_mode\` text DEFAULT 'manuel',
  	\`paiement_reference\` text,
  	\`paiement_nb_supplements\` numeric,
  	\`paiement_montant_attendu_centimes\` numeric,
  	\`paiement_montant_recu_centimes\` numeric,
  	\`paiement_recu_le\` text,
  	\`envoyee_le\` text,
  	\`selection_validee_le\` text,
  	\`debloquee_le\` text,
  	\`fichiers_purges_le\` text,
  	\`token_empreinte\` text,
  	\`token_chiffre\` text,
  	\`pin_chiffre\` text,
  	\`pin_version\` numeric DEFAULT 1,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`seances_clients_token_empreinte_idx\` ON \`seances_clients\` (\`token_empreinte\`);`)
  await db.run(sql`CREATE INDEX \`seances_clients_updated_at_idx\` ON \`seances_clients\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`seances_clients_created_at_idx\` ON \`seances_clients\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`photos_clients\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`seance_id\` integer NOT NULL,
  	\`nom_original\` text NOT NULL,
  	\`ordre\` numeric DEFAULT 0,
  	\`offerte\` integer DEFAULT false,
  	\`selectionnee\` integer DEFAULT false,
  	\`selectionnee_le\` text,
  	\`sha256\` text,
  	\`taille\` numeric,
  	\`largeur\` numeric,
  	\`hauteur\` numeric,
  	\`traitement\` text DEFAULT 'en_attente',
  	\`erreur_traitement\` text,
  	\`chemin_original\` text,
  	\`chemin_apercu\` text,
  	\`chemin_miniature\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`seance_id\`) REFERENCES \`seances_clients\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`photos_clients_seance_idx\` ON \`photos_clients\` (\`seance_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_clients_ordre_idx\` ON \`photos_clients\` (\`ordre\`);`)
  await db.run(sql`CREATE INDEX \`photos_clients_updated_at_idx\` ON \`photos_clients\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`photos_clients_created_at_idx\` ON \`photos_clients\` (\`created_at\`);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`seances_clients_id\` integer REFERENCES seances_clients(id);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`photos_clients_id\` integer REFERENCES photos_clients(id);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_seances_clients_id_idx\` ON \`payload_locked_documents_rels\` (\`seances_clients_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_photos_clients_id_idx\` ON \`payload_locked_documents_rels\` (\`photos_clients_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`seances_clients\`;`)
  await db.run(sql`DROP TABLE \`photos_clients\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`prestations_id\` integer,
  	\`themes_id\` integer,
  	\`photos_id\` integer,
  	\`testimonials_id\` integer,
  	\`pages_id\` integer,
  	\`media_id\` integer,
  	\`requests_id\` integer,
  	\`users_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`prestations_id\`) REFERENCES \`prestations\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`themes_id\`) REFERENCES \`themes\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`testimonials_id\`) REFERENCES \`testimonials\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`pages_id\`) REFERENCES \`pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`requests_id\`) REFERENCES \`requests\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "prestations_id", "themes_id", "photos_id", "testimonials_id", "pages_id", "media_id", "requests_id", "users_id") SELECT "id", "order", "parent_id", "path", "prestations_id", "themes_id", "photos_id", "testimonials_id", "pages_id", "media_id", "requests_id", "users_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_prestations_id_idx\` ON \`payload_locked_documents_rels\` (\`prestations_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_themes_id_idx\` ON \`payload_locked_documents_rels\` (\`themes_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_photos_id_idx\` ON \`payload_locked_documents_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_testimonials_id_idx\` ON \`payload_locked_documents_rels\` (\`testimonials_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`pages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_media_id_idx\` ON \`payload_locked_documents_rels\` (\`media_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_requests_id_idx\` ON \`payload_locked_documents_rels\` (\`requests_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
}
