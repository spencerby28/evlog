import { error } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals }) => {
  locals.log.set({ page: 'error', action: 'testing-error-handling' })

  error(500, 'This is a test error')
}
