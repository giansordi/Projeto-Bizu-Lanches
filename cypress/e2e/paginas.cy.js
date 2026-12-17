const paginas = [
  '/index.html',
  '/cardapio.html',
  '/meus-pedidos.html',
  '/rastreiopedido.html',
  '/sobrenos.html',
  '/admin.html',
]

describe('Páginas do Bizu Lanches', () => {
  paginas.forEach((pagina) => {
    it(`abre ${pagina}`, () => {
      cy.visit(pagina)
      cy.get('body').should('be.visible').and('not.be.empty')
    })
  })
})
