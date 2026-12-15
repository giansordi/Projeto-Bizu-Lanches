/* ==========================================================
   Meus Pedidos – InsanoBurguer
   Busca um pedido pelo código e mostra o status em tempo real.
   Depende de js/pedidos.js (carregado antes).

   Também abre direto pelo endereço:
     meus-pedidos.html?codigo=IB-7K3Q9P
   ========================================================== */

(() => {
  if (!window.Pedidos) {
    console.error('[Meus Pedidos] Inclua js/pedidos.js antes de js/meus-pedidos.js');
    return;
  }

  const { STATUS, FLUXO } = window.Pedidos;

  const form = document.getElementById('mp-busca');
  const campo = document.getElementById('mp-codigo');
  const resultado = document.getElementById('mp-resultado');
  const recentes = document.getElementById('mp-recentes');
  if (!form || !resultado) return;

  let codigoAtual = null;   // pedido sendo acompanhado
  let statusAnterior = null;

  const formatarPreco = (valor) =>
    Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const formatarData = (iso) =>
    new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });

  const formatarHora = (iso) =>
    new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  // Atalho para criar elementos: el('p', 'classe', 'texto')
  function el(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  // ---------- Linha do tempo ----------
  function criarLinhaDoTempo(pedido) {
    const lista = el('ol', 'mp-timeline');
    const cancelado = pedido.status === 'cancelado';

    // Horário em que cada status aconteceu
    const horarios = {};
    pedido.historico.forEach((h) => { horarios[h.status] = h.data; });

    // Até onde o pedido chegou no fluxo normal
    const alcancados = FLUXO.filter((s) => horarios[s]);
    const ultimoAlcancado = alcancados[alcancados.length - 1];
    const indiceAtual = FLUXO.indexOf(cancelado ? ultimoAlcancado : pedido.status);

    FLUXO.forEach((chave, i) => {
      let estado = 'pendente';
      if (i < indiceAtual) estado = 'concluida';
      if (i === indiceAtual) estado = cancelado ? 'concluida' : 'atual';
      if (pedido.status === 'entregue' && i === indiceAtual) estado = 'concluida';
      // Cancelado: etapas que não chegaram a acontecer saem da linha do tempo
      if (cancelado && i > indiceAtual) return;

      const item = el('li', `mp-etapa mp-etapa-${estado}`);
      if (estado === 'atual') item.setAttribute('aria-current', 'step');

      const marcador = el('span', 'mp-etapa-marcador');
      marcador.setAttribute('aria-hidden', 'true');
      if (estado === 'concluida') marcador.textContent = '✓';

      const textos = el('div', 'mp-etapa-textos');
      textos.append(el('span', 'mp-etapa-nome', STATUS[chave].rotulo));
      if (horarios[chave]) textos.append(el('span', 'mp-etapa-hora', formatarHora(horarios[chave])));

      item.append(marcador, textos);
      lista.append(item);
    });

    // Etapa extra de cancelamento
    if (cancelado) {
      const item = el('li', 'mp-etapa mp-etapa-cancelada');
      item.setAttribute('aria-current', 'step');
      const marcador = el('span', 'mp-etapa-marcador', '✕');
      marcador.setAttribute('aria-hidden', 'true');
      const textos = el('div', 'mp-etapa-textos');
      textos.append(el('span', 'mp-etapa-nome', STATUS.cancelado.rotulo));
      if (horarios.cancelado) textos.append(el('span', 'mp-etapa-hora', formatarHora(horarios.cancelado)));
      item.append(marcador, textos);
      lista.append(item);
    }

    return lista;
  }

  // ---------- Card do pedido ----------
  function mostrarPedido(pedido, { animar = false } = {}) {
    const info = STATUS[pedido.status];
    const card = el('article', `mp-pedido mp-status-${pedido.status}`);

    // Cabeçalho
    const cabecalho = el('header', 'mp-pedido-cabecalho');
    const identificacao = el('div');
    identificacao.append(
      el('h2', 'mp-pedido-numero', `Pedido ${pedido.numero}`),
      el('p', 'mp-pedido-meta', `${pedido.codigo} · ${formatarData(pedido.data)}`)
    );
    const aoVivo = el('span', 'mp-ao-vivo', 'Atualizando em tempo real');
    cabecalho.append(identificacao, aoVivo);

    // Status atual em destaque
    const destaque = el('div', 'mp-destaque');
    if (animar) destaque.classList.add('mp-destaque-mudou');
    const icone = el('span', 'mp-destaque-icone', info.icone);
    icone.setAttribute('aria-hidden', 'true');
    const textos = el('div');
    textos.append(
      el('span', 'mp-badge', info.rotulo),
      el('p', 'mp-destaque-mensagem', info.mensagem)
    );
    destaque.append(icone, textos);

    // Itens
    const itens = el('div', 'mp-itens');
    itens.append(el('h3', 'mp-itens-titulo', 'Itens do pedido'));
    const listaItens = el('ul', 'mp-itens-lista');
    pedido.itens.forEach((i) => {
      const li = el('li');
      li.append(
        el('span', '', `${i.qtd}x ${i.nome}`),
        el('span', '', formatarPreco(i.preco * i.qtd))
      );
      listaItens.append(li);
    });
    const total = el('p', 'mp-itens-total');
    total.append(el('span', '', 'Total'), el('strong', '', formatarPreco(pedido.total)));
    itens.append(listaItens, total);

    card.append(cabecalho, destaque, criarLinhaDoTempo(pedido), itens);
    resultado.replaceChildren(card);
  }

  function mostrarNaoEncontrado(codigo) {
    const aviso = el('div', 'mp-aviso');
    aviso.append(
      el('span', 'mp-aviso-icone', '🔍'),
      el('p', 'mp-aviso-titulo', codigo ? `Não encontramos o pedido ${codigo}.` : 'Digite o código do pedido.'),
      el('p', 'mp-aviso-texto', 'Confira se o código está certo. Ele aparece na tela de pagamento, no formato IB-XXXXXX.')
    );
    resultado.replaceChildren(aviso);
  }

  // ---------- Busca ----------
  function acompanhar(texto, { atualizarEndereco = true } = {}) {
    const codigo = window.Pedidos.formatarCodigo(texto);
    const pedido = codigo && window.Pedidos.buscar(codigo);

    if (!pedido) {
      codigoAtual = null;
      statusAnterior = null;
      mostrarNaoEncontrado(codigo);
      return;
    }

    codigoAtual = pedido.codigo;
    statusAnterior = pedido.status;
    campo.value = pedido.codigo;
    mostrarPedido(pedido);

    // Coloca o código no endereço (meus-pedidos.html#IB-XXXXXX)
    // para a página poder ser recarregada ou compartilhada
    if (atualizarEndereco) {
      try {
        history.replaceState(null, '', `#${pedido.codigo}`);
      } catch {
        /* alguns navegadores bloqueiam isso em arquivos locais; não é essencial */
      }
    }
  }

  function mostrarRecentes() {
    const pedidos = window.Pedidos.listar().slice(0, 5);
    recentes.hidden = pedidos.length === 0;
    const lista = recentes.querySelector('.mp-recentes-lista');
    lista.replaceChildren(
      ...pedidos.map((p) => {
        const botao = el('button', `mp-chip mp-status-${p.status}`, p.codigo);
        botao.type = 'button';
        botao.title = `Pedido ${p.numero} · ${STATUS[p.status].rotulo}`;
        botao.addEventListener('click', () => acompanhar(p.codigo));
        return botao;
      })
    );
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    acompanhar(campo.value);
  });

  // ---------- Tempo real ----------
  window.Pedidos.aoMudar(() => {
    mostrarRecentes();
    if (!codigoAtual) return;
    const pedido = window.Pedidos.buscar(codigoAtual);
    if (!pedido) return;
    const mudou = pedido.status !== statusAnterior;
    statusAnterior = pedido.status;
    mostrarPedido(pedido, { animar: mudou });
  });

  // ---------- Início ----------
  mostrarRecentes();
  // Aceita os dois formatos: meus-pedidos.html#IB-XXXXXX e meus-pedidos.html?codigo=IB-XXXXXX
  function codigoDoEndereco() {
    const doHash = decodeURIComponent(location.hash.slice(1));
    return doHash || new URLSearchParams(location.search).get('codigo');
  }

  const codigoNoEndereco = codigoDoEndereco();
  if (codigoNoEndereco) {
    acompanhar(codigoNoEndereco, { atualizarEndereco: false });
  } else {
    campo.focus();
  }

  // Se o "#código" mudar com a página aberta, busca o novo pedido
  window.addEventListener('hashchange', () => {
    const codigo = codigoDoEndereco();
    if (codigo) acompanhar(codigo, { atualizarEndereco: false });
  });
})();