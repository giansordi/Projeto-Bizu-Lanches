const burgers = [
  { id: 'a', name: 'X-Teste', dsc: 'Teste', country: 'Brasil', price: 20, rate: 5, img: 'assets/imagens/frame1.jpeg' },
  { id: 'b', name: 'X-Bacon Teste', dsc: 'Teste', country: 'Brasil', price: 35.5, rate: 4, img: 'assets/imagens/frame2.jpeg' },
]

const adicionar = (nome) =>
  cy.get(`[aria-label="Adicionar ${nome} ao pedido"]`).click()

describe('Sacola', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/burgers', burgers).as('cardapio')
    cy.visit('/cardapio.html')
    cy.wait('@cardapio')
    // O sacola.js cria este atributo quando termina de carregar
    cy.get('.btn-bag').should('have.attr', 'aria-controls', 'sacola-painel')
  })

  it('mostra os produtos do cardápio', () => {
    cy.get('.produto').should('have.length', 2)
    cy.contains('.produto', 'X-Teste').should('contain.text', '20,00')
  })

  it('adiciona itens e calcula o total', () => {
    adicionar('X-Teste')
    adicionar('X-Bacon Teste')
    cy.get('.btn-bag').should('contain.text', 'Sacola (2)').click()
    cy.get('.sacola-item').should('have.length', 2)
    cy.get('.sacola-total-valor').should('contain.text', '55,50')

    cy.get('[aria-label="Aumentar quantidade de X-Teste"]').click()
    cy.get('.sacola-total-valor').should('contain.text', '75,50')
  })

  it('remove o item e esvazia a sacola', () => {
    adicionar('X-Teste')
    cy.get('.btn-bag').click()
    cy.get('[aria-label="Remover X-Teste da sacola"]').click()
    cy.get('.sacola-vazia').should('be.visible')
    cy.get('.btn-bag').should('contain.text', 'Sacola (0)')
  })

  it('mantém a sacola ao recarregar a página', () => {
    adicionar('X-Teste')
    cy.get('.btn-bag').should('contain.text', 'Sacola (1)')
    cy.reload()
    cy.get('.btn-bag').should('contain.text', 'Sacola (1)')
  })
})
