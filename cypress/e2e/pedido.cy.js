const burgers = [
  { id: 'a', name: 'X-Teste', dsc: 'Teste', country: 'Brasil', price: 20, rate: 5, img: 'assets/imagens/frame1.jpeg' },
]

// Substitui o Firebase só dentro do teste: guarda os dados em vez de enviar
const firebaseFalso = `
  export const ref = () => ({})
  export const update = async (_ref, dados) => {
    if (window.__falharFirebase) throw new Error('Falha simulada')
    window.__gravacoes = [...(window.__gravacoes || []), dados]
  }
`
const js = (body) => ({
  headers: { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' },
  body,
})

describe('Finalizar pedido', () => {
  beforeEach(() => {
    // Limpa o cache para o navegador não usar o Firebase real já baixado
    cy.wrap(null).then(() =>
      Cypress.automation('remote:debugger:protocol', {
        command: 'Network.clearBrowserCache',
      })
    )
    cy.intercept('GET', '**/burgers', burgers)
    cy.intercept('GET', '**/js/firebase-config.js', js('export const db = {}; export const auth = {}')).as('config')
    cy.intercept('GET', '**/firebase-database.js', js(firebaseFalso)).as('banco')

    cy.visit('/cardapio.html')
    cy.wait(['@config', '@banco'])
    cy.get('.btn-bag').should('have.attr', 'aria-controls', 'sacola-painel')

    cy.get('[aria-label="Adicionar X-Teste ao pedido"]').click()
    cy.get('.btn-bag').click()
    cy.get('.sacola-finalizar').click()
    cy.get('.pagamento-total-valor').should('contain.text', '20,00')
  })

  it('registra o pedido e esvazia a sacola', () => {
    cy.get('.pagamento-confirmar').click()
    cy.get('.sucesso-titulo').should('be.visible')
    cy.get('.btn-bag').should('contain.text', 'Sacola (0)')

    cy.get('.sucesso-codigo').invoke('text').then((codigo) => {
      expect(codigo).to.match(/^IB-[A-Z2-9]{6}$/)
      cy.window().its('__gravacoes').should('have.length', 1).then(([dados]) => {
        expect(dados[`orders/${codigo}`]).to.include({
          product: '1x X-Teste',
          total: 20,
          status: 'recebido',
        })
        expect(dados[`tracking/${codigo}`].status).to.equal('recebido')
      })
    })
  })

  it('avisa e mantém a sacola se o Firebase falhar', () => {
    const alerta = cy.stub()
    cy.on('window:alert', alerta)
    cy.window().then((win) => { win.__falharFirebase = true })

    cy.get('.pagamento-confirmar').click()
    cy.wrap(alerta).should('have.been.calledOnce')
    cy.get('.sucesso-titulo').should('not.be.visible')
    cy.get('.btn-bag').should('contain.text', 'Sacola (1)')
  })
})
