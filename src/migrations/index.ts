import * as migration_20261021_214737_initial from './20261021_214737_initial';
import * as migration_20261022_080257_cal_integre from './20261022_080257_cal_integre';
import * as migration_20261022_110706_logo from './20261022_110706_logo';
import * as migration_20261213_212106_galeries_clients from './20261213_212106_galeries_clients';
import * as migration_20261214_132449_mode_avance from './20261214_132449_mode_avance';
import * as migration_20261214_151455_tarif_degressif from './20261214_151455_tarif_degressif';
import * as migration_20261214_222527_photos_edition from './20261214_222527_photos_edition';
import * as migration_20261214_230000_cal_mmtb from './20261214_230000_cal_mmtb';
import * as migration_20261215_085523_filigrane from './20261215_085523_filigrane';
import * as migration_20261215_130000_cal_mmtb_instance from './20261215_130000_cal_mmtb_instance';
import * as migration_20261215_130031_cal_choix_seance from './20261215_130031_cal_choix_seance';
import * as migration_20261227_090000_textes_sans_tirets from './20261227_090000_textes_sans_tirets';
import * as migration_20261229_090000_retour_textes from './20261229_090000_retour_textes';

export const migrations = [
  {
    up: migration_20261021_214737_initial.up,
    down: migration_20261021_214737_initial.down,
    name: '20261021_214737_initial',
  },
  {
    up: migration_20261022_080257_cal_integre.up,
    down: migration_20261022_080257_cal_integre.down,
    name: '20261022_080257_cal_integre',
  },
  {
    up: migration_20261022_110706_logo.up,
    down: migration_20261022_110706_logo.down,
    name: '20261022_110706_logo',
  },
  {
    up: migration_20261213_212106_galeries_clients.up,
    down: migration_20261213_212106_galeries_clients.down,
    name: '20261213_212106_galeries_clients',
  },
  {
    up: migration_20261214_132449_mode_avance.up,
    down: migration_20261214_132449_mode_avance.down,
    name: '20261214_132449_mode_avance',
  },
  {
    up: migration_20261214_151455_tarif_degressif.up,
    down: migration_20261214_151455_tarif_degressif.down,
    name: '20261214_151455_tarif_degressif',
  },
  {
    up: migration_20261214_222527_photos_edition.up,
    down: migration_20261214_222527_photos_edition.down,
    name: '20261214_222527_photos_edition',
  },
  {
    up: migration_20261214_230000_cal_mmtb.up,
    down: migration_20261214_230000_cal_mmtb.down,
    name: '20261214_230000_cal_mmtb',
  },
  {
    up: migration_20261215_085523_filigrane.up,
    down: migration_20261215_085523_filigrane.down,
    name: '20261215_085523_filigrane',
  },
  {
    up: migration_20261215_130000_cal_mmtb_instance.up,
    down: migration_20261215_130000_cal_mmtb_instance.down,
    name: '20261215_130000_cal_mmtb_instance',
  },
  {
    up: migration_20261215_130031_cal_choix_seance.up,
    down: migration_20261215_130031_cal_choix_seance.down,
    name: '20261215_130031_cal_choix_seance',
  },
  {
    up: migration_20261227_090000_textes_sans_tirets.up,
    down: migration_20261227_090000_textes_sans_tirets.down,
    name: '20261227_090000_textes_sans_tirets',
  },
  {
    up: migration_20261229_090000_retour_textes.up,
    down: migration_20261229_090000_retour_textes.down,
    name: '20261229_090000_retour_textes',
  },
];
