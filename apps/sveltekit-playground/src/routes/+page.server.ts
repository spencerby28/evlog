import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals }) => {
  locals.log.set({ page: 'home', user: { id: 'demo-user' } })

  return {
    message: 'Hello from evlog!',
  }
}
