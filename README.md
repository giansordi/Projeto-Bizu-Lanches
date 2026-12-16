# 🍔 InsanoBurguer (Projeto Bizu Lanches)

Site de pedidos para uma hamburgueria, com cardápio, sacola de compras e tela de pagamento via Pix.

> 🚧 **Projeto em desenvolvimento.** Hoje o site é só front-end: os pedidos ficam salvos no navegador de quem compra. O servidor, o login e o painel do restaurante são as próximas etapas.

## Link do Site
[InsanoBurguer](https://projeto-bizu-lanches.vercel.app/)

## 📋 Índice

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como rodar o projeto](#como-rodar-o-projeto)
- [Como configurar o Pix](#como-configurar-o-pix)
- [Próximas etapas](#próximas-etapas)
- [Planejamento do back-end](#planejamento-do-back-end)
- [Ideias futuras](#ideias-futuras)

## Funcionalidades

- **Página inicial** com banner animado
- **Cardápio** carregado de uma API, com busca, ordenação por preço e avaliação e rolagem infinita
- **Sacola** em painel lateral, com controle de quantidade e total, salva no navegador
- **Pagamento** com QR Code Pix e opção de copia e cola (demonstração: o site não confirma se o pagamento foi feito)
- **Código único** para cada pedido, no formato `IB-7K3Q9P`
- **Meus Pedidos**, página para o cliente consultar os pedidos feitos
- **Sobre nós**, página de apresentação da hamburgueria
- **Menu para celular**

## Tecnologias

| Uso | Tecnologia |
| --- | --- |
| Estrutura e estilo | HTML5 e CSS3 |
| Interatividade | JavaScript puro, sem framework |
| Armazenamento | `localStorage` do navegador |
| Dados do cardápio | [Free Food Menus API](https://free-food-menus-api-two.vercel.app/burgers) |
| QR Code | [qrcode-generator](https://www.npmjs.com/package/qrcode-generator) |
| Fontes | Google Fonts (Anton, Space Grotesk e Inter) |

## Estrutura de pastas

```text
Projeto-Bizu-Lanches/
├── assets/
│   └── imagens/            # Quadros do banner animado (frame1 a frame6)
├── css/
│   ├── style.css           # Estilos gerais, cabeçalho e rodapé
│   ├── bannerheroart.css   # Banner da página inicial
│   ├── cardapio.css
│   ├── meus-pedidos.css
│   ├── sacola.css
│   └── sobrenos.css
├── js/
│   ├── script.js           # Menu do celular e ano do rodapé
│   ├── bannerheroart.js    # Animação do banner
│   ├── cardapio.js         # Busca, ordenação e lista de produtos
│   ├── meus-pedidos.js
│   ├── pedidos.js
|   ├── firebase-config.js
│   └── sacola.js           # Sacola, Pix e finalização do pedido
├── index.html              # Página inicial
├── admin.html
├── cardapio.html
├── meus-pedidos.html
├── sobrenos.html
├── rastreiopedido.html
├── .gitignore
├── database.rules.json
├── package.json
├── package-lock.json
└── README.md
```

## Como rodar o projeto

Não é preciso instalar dependências.

1. Clone o repositório:

    ```bash
    git clone https://github.com/giansordi/Projeto-Bizu-Lanches.git
    cd Projeto-Bizu-Lanches
    ```

2. Abra a pasta no VS Code e inicie o `index.html` com a extensão **Live Server**.

É preciso ter internet para carregar o cardápio, as fontes e o QR Code.

## Como configurar o Pix

Os dados do recebedor ficam no início do arquivo `js/sacola.js`:

```js
const PIX = {
    chave: '',              // sua chave Pix
    nome: 'InsanoBurguer',  // até 25 letras, sem acento
    cidade: 'SUA CIDADE',   // até 15 letras, sem acento
};
```

Sem a chave preenchida, o QR Code aparece, mas não recebe pagamentos. A chave fica visível para quem acessar o código do site, então evite usar seu CPF ou telefone pessoal.

## Próximas etapas

- [ ] Cadastro e login de clientes
- [ ] Pedidos salvos em banco de dados
- [ ] Checkout com endereço e forma de pagamento
- [ ] Adicionais e observações por item
- [ ] Categorias no cardápio (hambúrgueres, acompanhamentos, bebidas e combos)
- [ ] Painel do restaurante para receber pedidos e atualizar o status
- [ ] Acompanhamento do pedido por etapas
- [ ] Gerenciamento do cardápio e resumo de vendas do dia

## Planejamento do back-end

> Esta parte ainda não foi implementada e pode mudar.

**Tecnologias previstas:** Node.js com Express, SQLite no desenvolvimento, PostgreSQL em produção e senhas protegidas com bcrypt. Firebase e Supabase são alternativas em estudo.

### Status do pedido

| Status | O que o cliente vê |
| --- | --- |
| Recebido | "Recebemos seu pedido!" |
| Em preparo | "Seu hambúrguer está sendo preparado" |
| Saiu do estabelecimento | "Seu pedido saiu da hamburgueria" |
| Em rota de entrega | "O entregador está a caminho" |
| Entregue | "Bom apetite!" |
| Cancelado | "Pedido cancelado" |

Regras:

- O status avança uma etapa por vez, na ordem da tabela.
- O cancelamento só é possível antes da entrega.
- Cada mudança é registrada com data e hora.
- Só administradores alteram o status, com validação no servidor.
- O cliente só vê os próprios pedidos.

### Banco de dados

| Tabela | Campos principais |
| --- | --- |
| `usuarios` | id, nome, email, senha (hash), telefone, papel (cliente ou admin) |
| `produtos` | id, nome, descrição, preço, imagem, categoria, ativo |
| `pedidos` | id, usuario_id, status, total, endereço, forma_pagamento, criado_em |
| `itens_pedido` | pedido_id, produto_id, quantidade, observação, preço_unitário |
| `historico_status` | pedido_id, status, data_hora |

### Rotas da API

| Método | Rota | Descrição | Acesso |
| --- | --- | --- | --- |
| POST | `/api/auth/cadastro` | Criar conta | Público |
| POST | `/api/auth/login` | Entrar | Público |
| GET | `/api/produtos` | Listar cardápio | Público |
| POST | `/api/pedidos` | Criar pedido | Cliente |
| GET | `/api/pedidos/:id` | Ver status e detalhes | Dono do pedido ou admin |
| GET | `/api/pedidos` | Listar todos os pedidos | Admin |
| PATCH | `/api/pedidos/:id/status` | Atualizar status | Admin |
| POST, PUT, DELETE | `/api/produtos` | Gerenciar cardápio | Admin |

## Ideias futuras

- Montador de hambúrguer personalizado
- Confirmação automática do Pix
- Cálculo de frete por CEP
- Estimativa de tempo de entrega
- Notificação a cada mudança de status, no navegador ou WhatsApp
- Aviso sonoro no painel quando chegar um pedido
- Cupons de desconto e programa de fidelidade
- Avaliação do pedido após a entrega
- Modo escuro

## Autor

Feito por [giansordi](https://github.com/giansordi) e [echavescms-eng](https://github.com/echavescms-eng).
