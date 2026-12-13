import type { Payload } from 'payload'

import type { SeancesClient } from '@/payload-types'

import type { Recapitulatif } from './montant'

// Les e-mails sont écrits à l'étape « e-mails ».
export async function notifierSelectionValidee(_payload: Payload, _seance: SeancesClient, _recap: Recapitulatif): Promise<void> {}
