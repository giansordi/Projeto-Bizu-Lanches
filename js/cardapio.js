/* ==========================================================
   Cardápio – InsanoBurguer
   Busca os hambúrgueres na Free Food Menus API e mostra na página.

   A API publicada na Vercel entrega arquivos JSON estáticos e
   ignora parâmetros como _sort, _page e _limit. Por isso a lista
   inteira é baixada UMA vez (60 itens) e a busca, a ordenação e a
   paginação são feitas aqui no navegador.
   ========================================================== */

(() => {
  const API_URL = 'https://free-food-menus-api-two.vercel.app/burgers';
  const ITENS_POR_PAGINA = 12;
  const IMAGEM_RESERVA =
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%232C2420"/><text x="50" y="58" font-size="30" text-anchor="middle">🍔</text></svg>';

  const lista = document.getElementById('cardapio-lista');
  const status = document.getElementById('cardapio-status');
  const contagem = document.getElementById('cardapio-contagem');
  const botaoMais = document.getElementById('carregar-mais');
  const campoBusca = document.getElementById('busca');
  const pilulas = document.querySelectorAll('.pilula');

  // Se a página não tiver a seção do cardápio, não faz nada
  if (!lista) return;

  let todos = [];        // todos os hambúrgueres vindos da API
  let filtrados = [];    // resultado depois da busca + ordenação
  let exibidos = 0;      // quantos cards estão na tela
  let ordemAtual = '';   // '', 'price-asc', 'price-desc', 'rate-desc'
  let termoBusca = '';

  // Os preços da API são números simples; aqui exibimos no formato brasileiro
  const formatarPreco = (valor) =>
    Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // Remove acentos e deixa minúsculo, para "hamburguer" achar "Hambúrguer"
  const normalizar = (texto) =>
    String(texto || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();

  // Cria o card com elementos do DOM (mais seguro que innerHTML com dados externos)
  function criarCard(burger) {
    const card = document.createElement('article');
    card.className = 'produto';

    const img = document.createElement('img');
    img.className = 'produto-img';
    img.src = burger.img;
    img.alt = burger.name;
    img.loading = 'lazy';
    img.onerror = () => {
      img.onerror = null;
      img.src = IMAGEM_RESERVA;
    };

    const info = document.createElement('div');
    info.className = 'produto-info';

    const nome = document.createElement('h2');
    nome.className = 'produto-nome';
    nome.textContent = burger.name;

    const desc = document.createElement('p');
    desc.className = 'produto-desc';
    desc.textContent = burger.dsc;

    const local = document.createElement('span');
    local.className = 'produto-local';
    local.textContent = burger.country;

    const rodape = document.createElement('div');
    rodape.className = 'produto-rodape';

    const preco = document.createElement('span');
    preco.className = 'produto-preco';
    preco.textContent = formatarPreco(burger.price);

    const nota = document.createElement('span');
    nota.className = 'produto-nota';
    const estrelas = Math.max(0, Math.min(5, Math.round(burger.rate || 0)));
    nota.textContent = '★'.repeat(estrelas) + '☆'.repeat(5 - estrelas);
    nota.setAttribute('aria-label', `Avaliação ${estrelas} de 5`);

<<<<<<< HEAD
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'produto-adicionar';
    botao.dataset.id = burger.id;
    botao.innerHTML =
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>' +
      '<span>Adicionar pedido</span>';
    botao.setAttribute('aria-label', `Adicionar ${burger.name} ao pedido`);
    botao.addEventListener('click', () => adicionarPedido(burger, botao));

    rodape.append(preco, nota);
    info.append(nome, desc, local, rodape, botao);
=======
    rodape.append(preco, nota);
    info.append(nome, desc, local, rodape);
>>>>>>> feature/adm
    card.append(img, info);
    return card;
  }

<<<<<<< HEAD
  // Chamado quando clicam em "Adicionar pedido".
  // Dispara o evento "cardapio:adicionar" com os dados do hambúrguer,
  // que será usado pela sacola no próximo passo.
  function adicionarPedido(burger, botao) {
    document.dispatchEvent(
      new CustomEvent('cardapio:adicionar', {
        detail: {
          id: burger.id,
          nome: burger.name,
          preco: Number(burger.price),
          img: burger.img,
        },
      })
    );

    // Retorno visual rápido no botão
    const texto = botao.querySelector('span');
    botao.classList.add('adicionado');
    texto.textContent = 'Adicionado ✓';
    clearTimeout(botao._timer);
    botao._timer = setTimeout(() => {
      botao.classList.remove('adicionado');
      texto.textContent = 'Adicionar pedido';
    }, 1500);
  }

=======
>>>>>>> feature/adm
  // Aplica busca + ordenação e redesenha a lista do zero
  function aplicarFiltros() {
    const termo = normalizar(termoBusca.trim());

    filtrados = todos.filter((b) => {
      if (!termo) return true;
      const texto = normalizar(`${b.name} ${b.dsc} ${b.country}`);
      return texto.includes(termo);
    });

    if (ordemAtual) {
      const [campo, direcao] = ordemAtual.split('-');
      const sinal = direcao === 'desc' ? -1 : 1;
      // slice() para não alterar a ordem original de "Destaques"
      filtrados = filtrados.slice().sort((a, b) => (a[campo] - b[campo]) * sinal);
    }

    lista.replaceChildren();
    exibidos = 0;
    mostrarMais();
  }

  // Coloca a próxima "página" de cards na tela
  function mostrarMais() {
    const proximos = filtrados.slice(exibidos, exibidos + ITENS_POR_PAGINA);
    proximos.forEach((b) => lista.append(criarCard(b)));
    exibidos += proximos.length;

    if (filtrados.length === 0) {
      status.textContent = termoBusca
        ? `Nenhum hambúrguer encontrado para "${termoBusca.trim()}".`
        : 'Nenhum hambúrguer disponível no momento.';
      contagem.textContent = '';
    } else {
      status.textContent = '';
      contagem.textContent = `Mostrando ${exibidos} de ${filtrados.length} hambúrgueres`;
    }

<<<<<<< HEAD
    if (botaoMais) botaoMais.hidden = exibidos >= filtrados.length;
=======
    botaoMais.hidden = exibidos >= filtrados.length;
>>>>>>> feature/adm
  }

  async function carregar() {
    status.textContent = 'Carregando cardápio...';
<<<<<<< HEAD
    if (botaoMais) botaoMais.hidden = true;
=======
    botaoMais.hidden = true;
>>>>>>> feature/adm

    try {
      const resposta = await fetch(API_URL);
      if (!resposta.ok) throw new Error(`Erro HTTP ${resposta.status}`);

      const dados = await resposta.json();
      todos = Array.isArray(dados) ? dados : [];
      aplicarFiltros();
    } catch (erro) {
      console.error('Falha ao carregar o cardápio:', erro);
      status.textContent =
        'Não foi possível carregar o cardápio agora. Tente novamente em instantes.';
    }
  }

  // ---------- Eventos ----------

  // Pílulas: só uma fica ativa por vez
  pilulas.forEach((pilula) => {
    pilula.addEventListener('click', () => {
      pilulas.forEach((p) => {
        p.classList.remove('ativa');
        p.setAttribute('aria-pressed', 'false');
      });
      pilula.classList.add('ativa');
      pilula.setAttribute('aria-pressed', 'true');

      ordemAtual = pilula.dataset.ordem || '';
      aplicarFiltros();
    });
  });

  // Busca: espera o usuário parar de digitar por 250 ms
  let espera;
  if (campoBusca) {
    campoBusca.addEventListener('input', () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        termoBusca = campoBusca.value;
        aplicarFiltros();
      }, 250);
    });
  }

<<<<<<< HEAD
  if (botaoMais) {
    botaoMais.addEventListener('click', mostrarMais);
  }

  // Rolagem infinita: quando o fim da lista aparece na tela, mostra mais itens
  const sentinela = document.getElementById('cardapio-sentinela');
  if (sentinela && 'IntersectionObserver' in window) {
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas[0].isIntersecting && exibidos > 0 && exibidos < filtrados.length) {
          mostrarMais();
        }
      },
      { rootMargin: '300px 0px' } // começa a carregar um pouco antes de chegar no fim
    );
    observador.observe(sentinela);
  }
=======
  botaoMais.addEventListener('click', mostrarMais);
>>>>>>> feature/adm

  carregar();
})();