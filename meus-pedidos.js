/* ==========================================================
   Meus Pedidos – InsanoBurguer
   Busca um pedido pelo código e mostra o andamento em tempo
   real, com os dados do Firebase.
   Precisa do pedidos.js carregado antes.
   ========================================================== */
import { db } from './firebase-config.js';
import { ref, onValue } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';

(() => {
  if (!window.Pedidos) {
    console.error('[Meus Pedidos] O arquivo pedidos.js precisa ser carregado antes.');
    return;
  }

  const { STATUS, FLUXO } = window.Pedidos;

  const form = document.getElementById('mp-busca');
  const campo = document.getElementById('mp-codigo');
  const resultado = document.getElementById('mp-resultado');
  const recentes = document.getElementById('mp-recentes');

  if (!form || !resultado) return;

  // ---------- Estado da página ----------
  let codigoAtual = null;
  let statusAnterior = null;
  let pararAcompanhamento = null;
  let pedidoLocalAtual = null;

  // ---------- Formatação ----------
  const formatarPreco = (valor) =>
    Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  // Aceita data em número (Firebase) ou em texto (navegador)
  function converterData(valor) {
    if (!valor) return new Date().toISOString();
    if (typeof valor === 'number') {
      return new Date(valor).toISOString();
    }
    return valor;
  }

  const formatarData = (valor) =>
    new Date(converterData(valor)).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const formatarHora = (valor) =>
    new Date(converterData(valor)).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

  function formatarPrevisao(timestamp) {
    if (!timestamp) return 'A definir';

    const data = new Date(timestamp);

    if (Number.isNaN(data.getTime())) return 'A definir';

    return data.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  // Atalho para criar um elemento com classe e texto
  function el(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  // Converte os status do painel para os status do cliente.
  function converterStatus(status) {
    const mapa = {
      recebido: 'recebido',
      preparacao: 'em_preparo',
      em_preparo: 'em_preparo',
      entrega: 'saiu',
      saiu: 'saiu',
      em_rota: 'em_rota',
      entregue: 'entregue',
      cancelado: 'cancelado',
    };

    return mapa[status] || 'recebido';
  }

  // ---------- Montagem da tela ----------
  function criarLinhaDoTempo(pedido) {
    const lista = el('ol', 'mp-timeline');
    const cancelado = pedido.status === 'cancelado';

    const horarios = {};

    (pedido.historico || []).forEach((h) => {
      horarios[h.status] = h.data;
    });

    const alcancados = FLUXO.filter((s) => horarios[s]);
    const ultimoAlcancado = alcancados[alcancados.length - 1];

    const indiceAtual = FLUXO.indexOf(cancelado ? ultimoAlcancado : pedido.status);

    FLUXO.forEach((chave, i) => {
      let estado = 'pendente';

      if (i < indiceAtual) estado = 'concluida';
      if (i === indiceAtual) {
        estado = cancelado ? 'concluida' : 'atual';
      }

      if (pedido.status === 'entregue' && i === indiceAtual) {
        estado = 'concluida';
      }

      if (cancelado && i > indiceAtual) return;

      const item = el('li', `mp-etapa mp-etapa-${estado}`);

      if (estado === 'atual') {
        item.setAttribute('aria-current', 'step');
      }

      const marcador = el('span', 'mp-etapa-marcador');
      marcador.setAttribute('aria-hidden', 'true');

      if (estado === 'concluida') marcador.textContent = '✓';

      const textos = el('div', 'mp-etapa-textos');
      textos.append(el('span', 'mp-etapa-nome', STATUS[chave].rotulo));

      if (horarios[chave]) {
        textos.append(el('span', 'mp-etapa-hora', formatarHora(horarios[chave])));
      }

      item.append(marcador, textos);
      lista.append(item);
    });

    if (cancelado) {
      const item = el('li', 'mp-etapa mp-etapa-cancelada');
      item.setAttribute('aria-current', 'step');

      const marcador = el('span', 'mp-etapa-marcador', '✕');
      marcador.setAttribute('aria-hidden', 'true');

      const textos = el('div', 'mp-etapa-textos');
      textos.append(el('span', 'mp-etapa-nome', STATUS.cancelado.rotulo));

      if (horarios.cancelado) {
        textos.append(el('span', 'mp-etapa-hora', formatarHora(horarios.cancelado)));
      }

      item.append(marcador, textos);
      lista.append(item);
    }

    return lista;
  }

  // Monta o card completo do pedido
  function mostrarPedido(pedido, { animar = false } = {}) {
    const info = STATUS[pedido.status] || STATUS.recebido;

    const card = el('article', `mp-pedido mp-status-${pedido.status}`);

    const cabecalho = el('header', 'mp-pedido-cabecalho');
    const identificacao = el('div');

    identificacao.append(
      el('h2', 'mp-pedido-numero', `Pedido ${pedido.numero || pedido.codigo}`),
      el('p', 'mp-pedido-meta', `${pedido.codigo} · ${formatarData(pedido.data)}`),
    );

    const aoVivo = el('span', 'mp-ao-vivo', 'Atualizando em tempo real');
    cabecalho.append(identificacao, aoVivo);

    const destaque = el('div', 'mp-destaque');

    if (animar) destaque.classList.add('mp-destaque-mudou');

    const icone = el('span', 'mp-destaque-icone', info.icone);
    icone.setAttribute('aria-hidden', 'true');

    const textos = el('div');
    textos.append(
      el('span', 'mp-badge', info.rotulo),
      el('p', 'mp-destaque-mensagem', info.mensagem),
    );

    destaque.append(icone, textos);

    // Previsão de entrega
    const previsao = el('div', 'mp-previsao-entrega');

    const previsaoTitulo = el('span', 'mp-previsao-titulo', 'Previsão de entrega');

    const previsaoValor = el(
      'strong',
      'mp-previsao-valor',
      pedido.status === 'entregue'
        ? 'Pedido entregue'
        : formatarPrevisao(pedido.estimatedDeliveryAt),
    );

    previsao.append(previsaoTitulo, previsaoValor);

    const itens = el('div', 'mp-itens');
    itens.append(el('h3', 'mp-itens-titulo', 'Itens do pedido'));

    const listaItens = el('ul', 'mp-itens-lista');

    if (pedido.itens && pedido.itens.length) {
      pedido.itens.forEach((i) => {
        const li = el('li');

        li.append(
          el('span', '', `${i.qtd}x ${i.nome}`),
          el('span', '', formatarPreco(i.preco * i.qtd)),
        );

        listaItens.append(li);
      });
    } else {
      listaItens.append(el('li', '', 'Detalhes dos produtos não disponíveis neste dispositivo.'));
    }

    const total = el('p', 'mp-itens-total');
    total.append(el('span', '', 'Total'), el('strong', '', formatarPreco(pedido.total)));

    itens.append(listaItens, total);

    card.append(cabecalho, destaque, previsao, criarLinhaDoTempo(pedido), itens);

    resultado.replaceChildren(card);
  }

  function mostrarNaoEncontrado(codigo) {
    const aviso = el('div', 'mp-aviso');

    aviso.append(
      el('span', 'mp-aviso-icone', '🔍'),
      el(
        'p',
        'mp-aviso-titulo',
        codigo ? `Não encontramos o pedido ${codigo}.` : 'Digite o código do pedido.',
      ),
      el(
        'p',
        'mp-aviso-texto',
        'Confira se o código está certo. Ele aparece na tela de pagamento, no formato IB-XXXXXX.',
      ),
    );

    resultado.replaceChildren(aviso);
  }

  function mostrarErroConexao() {
    const aviso = el('div', 'mp-aviso');

    aviso.append(
      el('span', 'mp-aviso-icone', '⚠️'),
      el('p', 'mp-aviso-titulo', 'Não foi possível consultar o pedido.'),
      el('p', 'mp-aviso-texto', 'Verifique sua conexão e tente novamente.'),
    );

    resultado.replaceChildren(aviso);
  }

  // ---------- Busca e acompanhamento no Firebase ----------
  function acompanhar(texto, { atualizarEndereco = true } = {}) {
    const codigo = window.Pedidos.formatarCodigo(texto);

    if (pararAcompanhamento) {
      pararAcompanhamento();
      pararAcompanhamento = null;
    }

    if (!codigo) {
      codigoAtual = null;
      statusAnterior = null;
      pedidoLocalAtual = null;
      mostrarNaoEncontrado('');
      return;
    }

    codigoAtual = codigo;
    statusAnterior = null;

    pedidoLocalAtual = window.Pedidos.buscar(codigo);

    campo.value = codigo;

    if (atualizarEndereco) {
      try {
        history.replaceState(null, '', `#${codigo}`);
      } catch {
        // Endereço não essencial para o acompanhamento.
      }
    }

    // Mostra imediatamente os dados locais, se existirem.
    if (pedidoLocalAtual) {
      mostrarPedido(pedidoLocalAtual);
    } else {
      resultado.replaceChildren(el('div', 'mp-aviso', 'Consultando pedido...'));
    }

    // Escuta as mudanças do Firebase em tempo real.
    const acompanhamentoRef = ref(db, `tracking/${codigo}`);

    pararAcompanhamento = onValue(
      acompanhamentoRef,
      (snapshot) => {
        const remoto = snapshot.val();

        if (!remoto) {
          if (pedidoLocalAtual) {
            mostrarPedido(pedidoLocalAtual);
          } else {
            mostrarNaoEncontrado(codigo);
          }
          return;
        }

        const status = converterStatus(remoto.status);
        const mudou = statusAnterior !== null && statusAnterior !== status;

        statusAnterior = status;

        const historico = [...(pedidoLocalAtual?.historico || [])];

        // Mantém os horários locais e acrescenta a etapa recebida.
        if (!historico.some((h) => h.status === status)) {
          historico.push({
            status,
            data: converterData(remoto.updatedAt || Date.now()),
          });
        }

        const pedido = {
          ...(pedidoLocalAtual || {}),
          codigo,
          numero: pedidoLocalAtual?.numero || codigo,
          data: pedidoLocalAtual?.data || converterData(remoto.createdAt || remoto.updatedAt),
          itens: pedidoLocalAtual?.itens || remoto.items || [],
          total: pedidoLocalAtual?.total ?? remoto.total ?? 0,
          status,
          estimatedDeliveryAt: remoto.estimatedDeliveryAt || null,
          etaMinutes: remoto.etaMinutes ?? null,
          historico,
        };

        mostrarPedido(pedido, { animar: mudou });
      },
      (erro) => {
        console.error('[Meus Pedidos] Erro no Firebase:', erro);
        mostrarErroConexao();
      },
    );
  }

  // Botões com os últimos 5 pedidos feitos neste navegador
  function mostrarRecentes() {
    if (!recentes) return;

    const pedidos = window.Pedidos.listar().slice(0, 5);

    recentes.hidden = pedidos.length === 0;

    const lista = recentes.querySelector('.mp-recentes-lista');
    if (!lista) return;

    lista.replaceChildren(
      ...pedidos.map((p) => {
        const status = STATUS[p.status] ? p.status : 'recebido';

        const botao = el('button', `mp-chip mp-status-${status}`, p.codigo);

        botao.type = 'button';
        botao.title = `Pedido ${p.numero} · ${STATUS[status].rotulo}`;

        botao.addEventListener('click', () => acompanhar(p.codigo));

        return botao;
      }),
    );
  }

  // ---------- Eventos ----------
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    acompanhar(campo.value);
  });

  // Atualizações locais dos pedidos recentes.
  window.Pedidos.aoMudar(() => {
    mostrarRecentes();

    if (!codigoAtual) return;

    pedidoLocalAtual = window.Pedidos.buscar(codigoAtual) || pedidoLocalAtual;
  });

  // ---------- Início ----------
  mostrarRecentes();

  // Lê o código no endereço: #IB-XXXXXX ou ?codigo=IB-XXXXXX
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

  window.addEventListener('hashchange', () => {
    const codigo = codigoDoEndereco();

    if (codigo) {
      acompanhar(codigo, { atualizarEndereco: false });
    }
  });
})();
