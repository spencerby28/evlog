import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals }) => {
  const start = Date.now()

  // Simulate some work
  await new Promise(resolve => setTimeout(resolve, 100))

  locals.log.set({
    page: 'test',
    metrics: {
      simulatedWork: true,
      workDuration: Date.now() - start,
    },
  })

  return {
    responseTime: `${Date.now() - start}ms`,
  }
}
