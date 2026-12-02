import { login } from '../support/login'

describe('Clicking an alert with the app already open', () => {
  it('the page routes itself and answers the worker, so it is never reloaded under a sounding alert', () => {
    const listeners = []
    cy.on('window:before:load', (win) => {
      const registration = { pushManager: { getSubscription: async () => null }, update: async () => undefined }
      Object.defineProperty(win.navigator, 'serviceWorker', {
        configurable: true,
        value: { ready: Promise.resolve(registration), getRegistration: async () => registration, register: async () => registration, addEventListener: (type, fn) => { if (type === 'message') listeners.push(fn) }, removeEventListener: () => {}, controller: null }
      })
    })
    login()
    cy.get('.birds-list .card', { timeout: 15000 })
    const answers = []
    cy.window().then((win) => {
      // Marks this page load: a reload would lose it.
      win.sameLoad = true
      const port = { postMessage: (message) => answers.push(message) }
      listeners.forEach((fn) => fn({ data: { type: 'open', url: `${win.location.origin}/sighting/cangoo/S155544243` }, ports: [port] }))
    })
    cy.location('pathname').should('eq', '/sighting/cangoo/S155544243')
    cy.wrap(answers).should('deep.equal', ['routed'])
    cy.window().its('sameLoad').should('eq', true)
  })
})
