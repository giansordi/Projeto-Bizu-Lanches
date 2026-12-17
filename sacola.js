/* ==========================================================
   Sacola – InsanoBurguer
   - Recebe os itens do cardápio (evento "cardapio:adicionar")
   - Guarda a sacola no navegador (localStorage)
   - Atualiza o botão "Sacola (0)" do cabeçalho
   - Painel lateral com 3 telas:
       1. Sacola     → itens, quantidades e total
       2. Pagamento  → QR Code Pix + código do pedido
       3. Finalizado → confirmação e link para "Meus Pedidos"
   - Ao finalizar, o pedido é gravado no Firebase e também no
     navegador ("insanoburguer:pedidos"), para o Meus Pedidos.

   Inclua este arquivo em TODAS as páginas que têm o cabeçalho.
   O painel é criado aqui pelo JS, não precisa mexer no HTML.
   ========================================================== */
import { db } from '../js/firebase-config.js';
import { ref, update } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';

(() => {
  // ---------- Configuração ----------
  const PIX = {
    chave: '', // sua chave Pix (CPF, CNPJ, e-mail, telefone +55... ou aleatória)
    nome: 'InsanoBurguer', // nome do recebedor (até 25 letras, sem acento)
    cidade: 'SUA CIDADE', // cidade do recebedor (até 15 letras, sem acento)
  };
  const PAGINA_MEUS_PEDIDOS = 'meus-pedidos.html';
  const CHAVE_SACOLA = 'insanoburguer:sacola';
  const CHAVE_PEDIDOS = 'insanoburguer:pedidos';
  const QR_LIB_URL = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';

  const botaoSacola = document.querySelector('.btn-bag');
  if (!botaoSacola) return;
  const textoSacola = botaoSacola.querySelector('span');

  const formatarPreco = (valor) =>
    Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // ---------- Armazenamento ----------
  function ler(chave) {
    try {
      const dados = JSON.parse(localStorage.getItem(chave));
      return Array.isArray(dados) ? dados : [];
    } catch {
      return [];
    }
  }

  function gravar(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* navegador sem storage: funciona só enquanto a página estiver aberta */
    }
  }

  let itens = ler(CHAVE_SACOLA);
  let pedidoAtual = null; // pedido em pagamento (ainda não finalizado)

  // ---------- Itens da sacola ----------
  const totalItens = () => itens.reduce((soma, i) => soma + i.qtd, 0);
  const totalPreco = () => itens.reduce((soma, i) => soma + i.preco * i.qtd, 0);

  // Soma 1 se o item já estiver na sacola; senão, adiciona
  function adicionar(produto) {
    const existente = itens.find((i) => i.id === produto.id);
    if (existente) {
      existente.qtd += 1;
    } else {
      itens.push({ ...produto, qtd: 1 });
    }
    atualizar();
    animarBotao();
  }

  // Aumenta ou diminui a quantidade; ao chegar a zero, remove o item
  function alterarQuantidade(id, diferenca) {
    const item = itens.find((i) => i.id === id);
    if (!item) return;
    item.qtd += diferenca;
    if (item.qtd <= 0) itens = itens.filter((i) => i.id !== id);
    atualizar();
  }

  function remover(id) {
    itens = itens.filter((i) => i.id !== id);
    atualizar();
  }

  function limpar() {
    itens = [];
    atualizar();
  }

  // ---------- Código do pedido ----------
  // Formato: IB-7K3Q9P (sem letras/números que confundem, como 0/O e 1/I)
  function gerarCodigo() {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const existentes = new Set(ler(CHAVE_PEDIDOS).map((p) => p.codigo));
    let codigo;
    do {
      const aleatorio = new Uint32Array(6);
      crypto.getRandomValues(aleatorio);
      codigo = 'IB-' + Array.from(aleatorio, (n) => letras[n % letras.length]).join('');
    } while (existentes.has(codigo));
    return codigo;
  }

  // ---------- Pix "copia e cola" (padrão BR Code do Banco Central) ----------
  const semAcento = (texto) => String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

  const campo = (id, valor) => id + String(valor.length).padStart(2, '0') + valor;

  // Código verificador exigido no fim do Pix
  function crc16(texto) {
    let crc = 0xffff;
    for (let i = 0; i < texto.length; i++) {
      crc ^= texto.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
        crc &= 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function gerarPix(valor, codigoPedido) {
    const txid = codigoPedido.replace(/[^A-Za-z0-9]/g, '').slice(0, 25);
    const payload =
      campo('00', '01') +
      campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', PIX.chave)) +
      campo('52', '0000') +
      campo('53', '986') +
      campo('54', valor.toFixed(2)) +
      campo('58', 'BR') +
      campo('59', semAcento(PIX.nome).slice(0, 25)) +
      campo('60', semAcento(PIX.cidade).slice(0, 15)) +
      campo('62', campo('05', txid)) +
      '6304';
    return payload + crc16(payload);
  }

  // ---------- Biblioteca de QR Code (carregada só quando precisa) ----------
  let carregandoQr;
  function carregarBibliotecaQr() {
    if (window.qrcode) return Promise.resolve();
    if (!carregandoQr) {
      carregandoQr = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = QR_LIB_URL;
        script.onload = resolve;
        script.onerror = () => {
          carregandoQr = null;
          reject(new Error('Não foi possível carregar o gerador de QR Code'));
        };
        document.head.append(script);
      });
    }
    return carregandoQr;
  }

  // ---------- Painel lateral ----------
  const ICONE_COPIAR =
    '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

  const overlay = document.createElement('div');
  overlay.className = 'sacola-overlay';
  overlay.hidden = true;

  const painel = document.createElement('aside');
  painel.className = 'sacola-painel';
  painel.id = 'sacola-painel';
  painel.setAttribute('role', 'dialog');
  painel.setAttribute('aria-modal', 'true');
  painel.setAttribute('aria-labelledby', 'sacola-titulo');
  painel.hidden = true;
  painel.innerHTML = `
    <header class="sacola-cabecalho">
      <button type="button" class="sacola-voltar" aria-label="Voltar para a sacola" hidden>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>
      </button>
      <h2 id="sacola-titulo">Sua sacola</h2>
      <button type="button" class="sacola-fechar" aria-label="Fechar sacola">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </header>

    <!-- TELA 1: Sacola -->
    <section class="sacola-tela" data-tela="sacola">
      <div class="sacola-vazia">
        <span class="sacola-vazia-icone" aria-hidden="true">🍔</span>
        <p>Sua sacola está vazia.</p>
        <a href="cardapio.html" class="sacola-btn-secundario">Ver cardápio</a>
      </div>

      <ul class="sacola-lista"></ul>

      <footer class="sacola-rodape">
        <div class="sacola-total">
          <span>Total</span>
          <strong class="sacola-total-valor">R$ 0,00</strong>
        </div>
        <button type="button" class="sacola-btn-principal sacola-finalizar">Finalizar pedido</button>
        <button type="button" class="sacola-limpar">Esvaziar sacola</button>
      </footer>
    </section>

    <!-- TELA 2: Pagamento -->
    <section class="sacola-tela" data-tela="pagamento" hidden>
      <div class="pagamento-conteudo">
        <div class="pagamento-codigo-box">
          <span class="pagamento-rotulo">Código do pedido</span>
          <div class="pagamento-codigo-linha">
            <strong class="pagamento-codigo">IB-XXXXXX</strong>
            <button type="button" class="pagamento-copiar" data-copiar="codigo" aria-label="Copiar código do pedido">${ICONE_COPIAR}</button>
          </div>
          <p class="pagamento-aviso">Guarde este código para acompanhar o seu pedido após o pagamento.</p>
        </div>

        <div class="pagamento-qr-area">
          <p class="pagamento-qr-titulo">QR Code para finalizar o pedido</p>
          <div class="pagamento-qr" role="img" aria-label="QR Code Pix para pagamento"></div>
          <p class="pagamento-qr-instrucao">Abra o app do seu banco, escolha <strong>Pagar com Pix</strong> e escaneie o código.</p>
          <p class="pagamento-total">Total: <strong class="pagamento-total-valor">R$ 0,00</strong></p>
        </div>

        <div class="pagamento-copia-cola">
          <span class="pagamento-rotulo">Ou use o Pix copia e cola</span>
          <div class="pagamento-copia-cola-linha">
            <input type="text" class="pagamento-pix" readonly aria-label="Código Pix copia e cola">
            <button type="button" class="pagamento-copiar" data-copiar="pix" aria-label="Copiar código Pix">${ICONE_COPIAR}</button>
          </div>
        </div>

        <details class="pagamento-resumo">
          <summary>Resumo do pedido</summary>
          <ul class="pagamento-resumo-lista"></ul>
        </details>
      </div>

      <footer class="sacola-rodape">
        <button type="button" class="sacola-btn-principal pagamento-confirmar">Pedido finalizado</button>
        <button type="button" class="sacola-limpar pagamento-voltar">Voltar para a sacola</button>
      </footer>
    </section>

    <!-- TELA 3: Pedido finalizado -->
    <section class="sacola-tela" data-tela="sucesso" hidden>
      <div class="sucesso-conteudo">
        <div class="sucesso-icone" aria-hidden="true">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L19 7"/></svg>
        </div>
        <h3 class="sucesso-titulo" tabindex="-1">Pedido Finalizado</h3>
        <p class="sucesso-texto">Para acompanhar, acesse <strong>Meus Pedidos</strong>.</p>
        <div class="sucesso-codigo-box">
          <span class="pagamento-rotulo">Seu código</span>
          <strong class="sucesso-codigo">IB-XXXXXX</strong>
        </div>
      </div>

      <footer class="sacola-rodape">
        <a href="${PAGINA_MEUS_PEDIDOS}" class="sacola-btn-principal sucesso-link-pedidos">Ir para Meus Pedidos</a>
        <button type="button" class="sacola-limpar sucesso-continuar">Continuar comprando</button>
      </footer>
    </section>
  `;

  document.body.append(overlay, painel);

  const $ = (seletor) => painel.querySelector(seletor);
  const titulo = $('#sacola-titulo');
  const botaoFechar = $('.sacola-fechar');
  const botaoVoltarTopo = $('.sacola-voltar');
  const telas = painel.querySelectorAll('.sacola-tela');

  const lista = $('.sacola-lista');
  const vazia = $('.sacola-vazia');
  const rodapeSacola = $('[data-tela="sacola"] .sacola-rodape');
  const totalValor = $('.sacola-total-valor');

  botaoSacola.setAttribute('aria-controls', 'sacola-painel');
  botaoSacola.setAttribute('aria-expanded', 'false');

  const TITULOS = {
    sacola: 'Sua sacola',
    pagamento: 'Pagamento',
    sucesso: 'Tudo certo!',
  };

  let telaAtual = 'sacola';

  // Mostra uma das 3 telas do painel e esconde as outras
  function mostrarTela(nome) {
    telaAtual = nome;
    telas.forEach((t) => {
      t.hidden = t.dataset.tela !== nome;
    });
    titulo.textContent = TITULOS[nome];
    botaoVoltarTopo.hidden = nome !== 'pagamento';
  }

  // ---------- Tela 1: Sacola ----------
  // Monta a linha de um item na lista
  function criarItem(item) {
    const li = document.createElement('li');
    li.className = 'sacola-item';

    const img = document.createElement('img');
    img.className = 'sacola-item-img';
    img.src = item.img;
    img.alt = '';
    img.onerror = () => {
      img.onerror = null;
      img.style.visibility = 'hidden';
    };

    const info = document.createElement('div');
    info.className = 'sacola-item-info';

    const nome = document.createElement('p');
    nome.className = 'sacola-item-nome';
    nome.textContent = item.nome;

    const preco = document.createElement('p');
    preco.className = 'sacola-item-preco';
    preco.textContent = formatarPreco(item.preco * item.qtd);

    const controles = document.createElement('div');
    controles.className = 'sacola-qtd';

    const menos = document.createElement('button');
    menos.type = 'button';
    menos.textContent = '−';
    menos.setAttribute('aria-label', `Diminuir quantidade de ${item.nome}`);
    menos.addEventListener('click', () => alterarQuantidade(item.id, -1));

    const qtd = document.createElement('span');
    qtd.textContent = item.qtd;
    qtd.setAttribute('aria-label', `Quantidade: ${item.qtd}`);

    const mais = document.createElement('button');
    mais.type = 'button';
    mais.textContent = '+';
    mais.setAttribute('aria-label', `Aumentar quantidade de ${item.nome}`);
    mais.addEventListener('click', () => alterarQuantidade(item.id, 1));

    controles.append(menos, qtd, mais);

    const excluir = document.createElement('button');
    excluir.type = 'button';
    excluir.className = 'sacola-item-remover';
    excluir.textContent = 'Remover';
    excluir.setAttribute('aria-label', `Remover ${item.nome} da sacola`);
    excluir.addEventListener('click', () => remover(item.id));

    info.append(nome, preco, controles);
    li.append(img, info, excluir);
    return li;
  }

  // Salva a sacola e redesenha o botão, a lista e o total
  function atualizar({ salvar = true } = {}) {
    if (salvar) gravar(CHAVE_SACOLA, itens);

    const qtd = totalItens();
    if (textoSacola) textoSacola.textContent = `Sacola (${qtd})`;
    botaoSacola.setAttribute('aria-label', `Sacola, ${qtd} ${qtd === 1 ? 'item' : 'itens'}`);

    lista.replaceChildren(...itens.map(criarItem));
    const estaVazia = itens.length === 0;
    vazia.hidden = !estaVazia;
    lista.hidden = estaVazia;
    rodapeSacola.hidden = estaVazia;
    totalValor.textContent = formatarPreco(totalPreco());
  }

  function animarBotao() {
    botaoSacola.classList.remove('sacola-pulo');
    void botaoSacola.offsetWidth; // reinicia a animação
    botaoSacola.classList.add('sacola-pulo');
  }

  // ---------- Tela 2: Pagamento ----------
  // Cria o pedido, gera o código e mostra o QR Code
  async function irParaPagamento() {
    if (itens.length === 0) return;

    const total = totalPreco();
    pedidoAtual = {
      codigo: gerarCodigo(),
      itens: itens.map(({ id, nome, preco, qtd, img }) => ({ id, nome, preco, qtd, img })),
      total,
    };

    $('.pagamento-codigo').textContent = pedidoAtual.codigo;
    $('.pagamento-total-valor').textContent = formatarPreco(total);

    const resumo = $('.pagamento-resumo-lista');
    resumo.replaceChildren(
      ...pedidoAtual.itens.map((i) => {
        const li = document.createElement('li');
        const nome = document.createElement('span');
        nome.textContent = `${i.qtd}x ${i.nome}`;
        const valor = document.createElement('span');
        valor.textContent = formatarPreco(i.preco * i.qtd);
        li.append(nome, valor);
        return li;
      }),
    );

    const pix = gerarPix(total, pedidoAtual.codigo);
    $('.pagamento-pix').value = pix;
    if (!PIX.chave) {
      console.warn(
        '[Sacola] Configure PIX.chave no sacola.js para o QR Code receber pagamentos de verdade.',
      );
    }

    const areaQr = $('.pagamento-qr');
    areaQr.innerHTML = '<span class="pagamento-qr-carregando">Gerando QR Code...</span>';

    mostrarTela('pagamento');
    $('.pagamento-confirmar').focus();

    try {
      await carregarBibliotecaQr();
      const qr = window.qrcode(0, 'M');
      qr.addData(pix);
      qr.make();
      areaQr.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } catch (erro) {
      console.error(erro);
      areaQr.innerHTML =
        '<span class="pagamento-qr-carregando">Não foi possível gerar o QR Code. Use o Pix copia e cola abaixo.</span>';
    }
  }

  // Copia o texto e mostra o retorno visual no botão
  async function copiar(texto, botao) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // alternativa para navegadores sem permissão de área de transferência
      const temp = document.createElement('textarea');
      temp.value = texto;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.append(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
    }
    botao.classList.add('copiado');
    clearTimeout(botao._timer);
    botao._timer = setTimeout(() => botao.classList.remove('copiado'), 1500);
  }

  // ---------- Tela 3: Pedido finalizado ----------

  // Registra o pedido no Firebase e mostra a confirmação
  async function confirmarPedido() {
    if (!pedidoAtual) return;

    const botao = $('.pagamento-confirmar');
    botao.disabled = true;
    botao.textContent = 'Registrando pedido...';

    try {
      const codigo = pedidoAtual.codigo;
      const agora = Date.now();

      const pedidos = ler(CHAVE_PEDIDOS);
      const numero = Math.max(0, ...pedidos.map((p) => p.numero || 0)) + 1;

      // Descrição dos produtos para o painel administrativo
      const produto = pedidoAtual.itens.map((item) => `${item.qtd}x ${item.nome}`).join(' + ');

      // Dados completos do pedido
      const pedidoFirebase = {
        code: codigo,
        customer: 'Cliente',
        product: produto,
        items: pedidoAtual.itens.map(({ id, nome, preco, qtd }) => ({
          id,
          nome,
          preco,
          qtd,
        })),
        total: pedidoAtual.total,
        status: 'recebido',
        createdAt: agora,
        updatedAt: agora,
      };

      // Dados públicos para acompanhamento
      const trackingFirebase = {
        code: codigo,
        product: produto,
        status: 'recebido',
        etaMinutes: 40,
        estimatedDeliveryAt: agora + 40 * 60000,
        updatedAt: agora,
      };

      // Grava os dois registros no Firebase
      await update(ref(db), {
        [`orders/${codigo}`]: pedidoFirebase,
        [`tracking/${codigo}`]: trackingFirebase,
      });

      // Mantém também o histórico local do cliente
      pedidos.unshift({
        ...pedidoAtual,
        numero,
        data: new Date(agora).toISOString(),
        status: 'recebido',
        historico: [
          {
            status: 'recebido',
            data: new Date(agora).toISOString(),
          },
        ],
      });

      gravar(CHAVE_PEDIDOS, pedidos);
      document.dispatchEvent(new CustomEvent('pedidos:mudou'));

      $('.sucesso-link-pedidos').href = `${PAGINA_MEUS_PEDIDOS}#${codigo}`;

      document.dispatchEvent(
        new CustomEvent('sacola:pedido-finalizado', {
          detail: pedidoAtual,
        }),
      );

      $('.sucesso-codigo').textContent = codigo;

      pedidoAtual = null;
      limpar();
      mostrarTela('sucesso');
      $('.sucesso-titulo').focus();
    } catch (erro) {
      console.error('[Sacola] Erro ao registrar pedido:', erro);

      alert('Não foi possível registrar seu pedido. ' + 'Verifique sua conexão e tente novamente.');
    } finally {
      botao.disabled = false;
      botao.textContent = 'Pedido finalizado';
    }
  }

  // ---------- Abrir / fechar ----------
  function abrir() {
    mostrarTela('sacola');
    overlay.hidden = false;
    painel.hidden = false;
    requestAnimationFrame(() => {
      overlay.classList.add('aberta');
      painel.classList.add('aberta');
    });
    document.body.classList.add('sacola-sem-rolagem');
    botaoSacola.setAttribute('aria-expanded', 'true');
    botaoFechar.focus();
  }

  function fechar() {
    overlay.classList.remove('aberta');
    painel.classList.remove('aberta');
    document.body.classList.remove('sacola-sem-rolagem');
    botaoSacola.setAttribute('aria-expanded', 'false');
    pedidoAtual = null; // pagamento não confirmado é descartado
    setTimeout(() => {
      overlay.hidden = true;
      painel.hidden = true;
    }, 250);
    botaoSacola.focus();
  }

  const estaAberta = () => painel.classList.contains('aberta');

  // ---------- Eventos ----------
  botaoSacola.addEventListener('click', (e) => {
    e.preventDefault();
    estaAberta() ? fechar() : abrir();
  });

  botaoFechar.addEventListener('click', fechar);
  overlay.addEventListener('click', fechar);

  $('.sacola-finalizar').addEventListener('click', irParaPagamento);
  $('[data-tela="sacola"] .sacola-limpar').addEventListener('click', limpar);

  const voltarParaSacola = () => {
    pedidoAtual = null;
    mostrarTela('sacola');
  };
  botaoVoltarTopo.addEventListener('click', voltarParaSacola);
  $('.pagamento-voltar').addEventListener('click', voltarParaSacola);
  $('.pagamento-confirmar').addEventListener('click', confirmarPedido);
  $('.sucesso-continuar').addEventListener('click', fechar);

  painel.querySelectorAll('.pagamento-copiar').forEach((botao) => {
    botao.addEventListener('click', () => {
      const texto =
        botao.dataset.copiar === 'codigo'
          ? $('.pagamento-codigo').textContent
          : $('.pagamento-pix').value;
      copiar(texto, botao);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && estaAberta()) fechar();
  });

  // Itens vindos do cardápio
  document.addEventListener('cardapio:adicionar', (e) => adicionar(e.detail));

  // Se a sacola mudar em outra aba, atualiza esta também
  window.addEventListener('storage', (e) => {
    if (e.key === CHAVE_SACOLA) {
      itens = ler(CHAVE_SACOLA);
      atualizar({ salvar: false });
    }
  });

  atualizar({ salvar: false });
})();
