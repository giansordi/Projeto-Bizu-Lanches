🍔 Hamburgueria Online

Site de pedidos para uma hamburgueria, com cardápio, carrinho e acompanhamento do pedido em tempo quase real. O restaurante (admin) atualiza o status de cada pedido e o cliente acompanha cada etapa pela página dele.

Projeto em desenvolvimento. Este README será atualizado conforme as funcionalidades forem sendo concluídas.

📋 Índice
Funcionalidades
Fluxo de status do pedido
Tecnologias
Estrutura de pastas
Banco de dados
Como rodar o projeto
Roteiro de desenvolvimento
Ideias futuras
Boas práticas adotadas
✨ Funcionalidades
Cliente
[ ] Home com destaques e promoções
[ ] Cardápio com categorias (hambúrgueres, acompanhamentos, bebidas, combos)
[ ] Escolha de adicionais e observações por item
[ ] Carrinho de compras (salvo no navegador)
[ ] Cadastro e login
[ ] Checkout com endereço e forma de pagamento
[ ] Acompanhamento do pedido por etapas
[ ] Histórico de pedidos
Administrador (restaurante)
[ ] Login com acesso restrito
[ ] Painel com os pedidos recebidos
[ ] Botão para avançar o status de cada pedido
[ ] Cadastro, edição e pausa de produtos do cardápio
[ ] Resumo de vendas do dia
🔄 Fluxo de status do pedido
RECEBIDO → EM PREPARO → SAIU DO ESTABELECIMENTO → EM ROTA DE ENTREGA → ENTREGUE
                  ↘️ CANCELADO (possível antes da entrega)
Status	O que o cliente vê
Recebido	"Recebemos seu pedido!"
Em preparo	"Seu hambúrguer está sendo preparado"
Saiu do estabelecimento	"Seu pedido saiu da hamburgueria"
Em rota de entrega	"O entregador está a caminho"
Entregue	"Bom apetite!"
Cancelado	"Pedido cancelado"

Regras:

O status só pode avançar para a próxima etapa (não é possível pular de "Recebido" para "Entregue").
Cada mudança é registrada com data e hora no histórico.
Apenas usuários admin podem alterar o status (validado no servidor).
O cliente só enxerga os próprios pedidos.
🛠️ Tecnologias
Camada	Tecnologia
Front-end	HTML5, CSS3, JavaScript, Bootstrap 5
Back-end	Node.js + Express
Banco de dados	SQLite (desenvolvimento) / PostgreSQL (produção)
Autenticação	Sessão ou JWT, senhas com bcrypt
Atualização de status	Polling (consulta a cada poucos segundos), com evolução prevista para WebSockets

As tecnologias de back-end e banco ainda podem mudar (por exemplo, trocar por Firebase/Supabase). Ajuste esta seção conforme sua decisão final.

📁 Estrutura de pastas
hamburgueria/
├── public/
│   ├── index.html            # Home
│   ├── cardapio.html         # Cardápio
│   ├── carrinho.html         # Carrinho
│   ├── checkout.html         # Finalização do pedido
│   ├── acompanhar.html       # Cliente acompanha o status
│   ├── login.html            # Login e cadastro
│   ├── admin/
│   │   ├── pedidos.html      # Painel de pedidos do restaurante
│   │   └── cardapio.html     # Gerenciamento do cardápio
│   ├── css/
│   │   └── custom.css        # Personalização por cima do Bootstrap
│   ├── js/
│   │   ├── carrinho.js
│   │   ├── acompanhar.js
│   │   └── admin.js
│   └── img/
├── server/
│   ├── index.js              # Servidor Express
│   ├── routes/               # Rotas da API
│   ├── middleware/           # Autenticação e permissões
│   └── db/                   # Conexão e scripts do banco
├── package.json
└── README.md
🗄️ Banco de dados
Tabela	Campos principais
usuarios	id, nome, email, senha (hash), telefone, papel (cliente ou admin)
produtos	id, nome, descrição, preço, imagem, categoria, ativo
pedidos	id, usuario_id, status, total, endereço, forma_pagamento, criado_em
itens_pedido	pedido_id, produto_id, quantidade, observação, preço_unitário
historico_status	pedido_id, status, data_hora
🌐 Rotas da API (planejadas)
Método	Rota	Descrição	Acesso
POST	/api/auth/cadastro	Criar conta	Público
POST	/api/auth/login	Entrar	Público
GET	/api/produtos	Listar cardápio	Público
POST	/api/pedidos	Criar pedido	Cliente
GET	/api/pedidos/:id	Ver status e detalhes do pedido	Dono do pedido / Admin
GET	/api/pedidos	Listar todos os pedidos	Admin
PATCH	/api/pedidos/:id/status	Atualizar status	Admin
POST/PUT/DELETE	/api/produtos	Gerenciar cardápio	Admin
🚀 Como rodar o projeto

Pré-requisito: Node.js instalado.

bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/hamburgueria.git
cd hamburgueria

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# edite o .env com sua chave secreta e dados do banco

# 4. Inicie o servidor
npm start

Acesse em http://localhost:3000.

Variáveis de ambiente (.env)
PORT=3000
JWT_SECRET=troque_por_uma_chave_segura
DATABASE_URL=./server/db/hamburgueria.sqlite
🗺️ Roteiro de desenvolvimento
Fase 1 – Layout: navbar, rodapé, cores, fontes, cardápio estático e carrinho
Fase 2 – Contas e pedidos: cadastro, login e criação de pedidos no banco
Fase 3 – Painel admin: listar pedidos e alterar status
Fase 4 – Acompanhamento: tela do cliente ligada ao status real
Fase 5 – Refinamentos: pagamento, frete, notificações e ajustes visuais
💡 Ideias futuras
Montador de hambúrguer personalizado
Pagamento via Pix com confirmação automática
Cálculo de frete por CEP (API ViaCEP)
Notificação no navegador ou WhatsApp a cada mudança de status
Estimativa de tempo de entrega
Aviso sonoro no painel admin quando chegar pedido novo
Cupons de desconto e programa de fidelidade
Avaliação do pedido após a entrega
Modo escuro
✅ Boas práticas adotadas
Layout mobile-first e responsivo com Bootstrap
Personalização em custom.css, sem editar arquivos do Bootstrap
Validação de dados no navegador e no servidor
Rotas de admin protegidas no servidor
Senhas armazenadas com hash (bcrypt)
Imagens otimizadas (WebP) com carregamento lazy
Cuidado com dados pessoais (LGPD)
