import { log } from 'virtual:evlog/log'

log.info('app', 'Vite playground started')

document.getElementById('info')?.addEventListener('click', () => {
  log.info('button', 'Info button clicked')
})

document.getElementById('warn')?.addEventListener('click', () => {
  log.warn('button', 'Warning button clicked')
})

document.getElementById('error')?.addEventListener('click', () => {
  log.error('button', 'Error button clicked')
})

document.getElementById('debug')?.addEventListener('click', () => {
  log.debug('button', 'Debug button clicked')
})

document.getElementById('wide')?.addEventListener('click', () => {
  log.info({
    action: 'wide-event',
    component: 'playground',
    userId: 'demo-123',
    metadata: { source: 'button-click' },
  })
})
