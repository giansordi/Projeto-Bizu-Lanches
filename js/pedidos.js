/* ==========================================================
   Pedidos – InsanoBurguer
   Base compartilhada dos pedidos: status, regras e dados.
   Usada pela página "Meus Pedidos" e, depois, pelo painel do
   administrador.

   Os pedidos ficam no localStorage do navegador (site de
   apresentação). Qualquer aba/janela do mesmo navegador enxerga
   os mesmos pedidos, e as mudanças aparecem em tempo real.

   Para testar mudanças de status pelo console do navegador (F12):
     Pedidos.avancar('IB-XXXXXX')   → vai para o próximo status
     Pedidos.cancelar('IB-XXXXXX')  → cancela (se ainda não foi entregue)
   ========================================================== */

window.Pedidos = (() => {
  const CHAVE = 'insanoburguer:pedidos';

  // ---------- Status ----------
  const STATUS = {
    recebido:   { rotulo: 'Recebido',                mensagem: 'Recebemos seu pedido!',               icone: '📋' },
    em_preparo: { rotulo: 'Em preparo',              mensagem: 'Seu hambúrguer está sendo preparado', icone: '🔥' },
    saiu:       { rotulo: 'Saiu do estabelecimento', mensagem: 'Seu pedido saiu da hamburgueria',     icone: '🛍️' },
    em_rota:    { rotulo: 'Em rota de entrega',      mensagem: 'O entregador está a caminho',         icone: '🛵' },
    entregue:   { rotulo: 'Entregue',                mensagem: 'Bom apetite!',                        icone: '🍔' },
    cancelado:  { rotulo: 'Cancelado',               mensagem: 'Pedido cancelado',                    icone: '✖️' },
  };

  // Ordem normal do pedido (cancelado fica de fora: é um desvio)
  const FLUXO = ['recebido', 'em_preparo', 'saiu', 'em_rota', 'entregue'];

  // ---------- Leitura / gravação ----------
  function lerBruto() {
    try {
      const dados = JSON.parse(localStorage.getItem(CHAVE));
      return Array.isArray(dados) ? dados : [];
    } catch {
      return [];
    }
  }

  function gravar(pedidos) {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(pedidos));
    } catch {
      /* sem storage */
    }
    // Avisa esta mesma aba (o evento "storage" só chega nas OUTRAS abas)
    document.dispatchEvent(new CustomEvent('pedidos:mudou'));
  }

  // Garante que pedidos antigos sigam o formato atual
  function normalizar(pedidos) {
    let mudou = false;

    // Numeração "Pedido 1, 2, 3..." pela ordem de criação
    const porData = pedidos.slice().sort((a, b) => new Date(a.data) - new Date(b.data));
    let maior = Math.max(0, ...pedidos.map((p) => p.numero || 0));
    porData.forEach((p) => {
      if (!p.numero) {
        p.numero = ++maior;
        mudou = true;
      }
    });

    pedidos.forEach((p) => {
      if (!STATUS[p.status]) {
        p.status = 'recebido';
        mudou = true;
      }
      if (!Array.isArray(p.historico) || p.historico.length === 0) {
        p.historico = [{ status: p.status, data: p.data || new Date().toISOString() }];
        mudou = true;
      }
    });

    return { pedidos, mudou };
  }

  function listar() {
    const { pedidos, mudou } = normalizar(lerBruto());
    if (mudou) gravar(pedidos);
    // mais recentes primeiro
    return pedidos.sort((a, b) => new Date(b.data) - new Date(a.data));
  }

  // Aceita "ib-yumwch", "YUMWCH", " IB YUMWCH " etc.
  function formatarCodigo(texto) {
    const limpo = String(texto || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const semPrefixo = limpo.startsWith('IB') && limpo.length > 6 ? limpo.slice(2) : limpo;
    return semPrefixo ? `IB-${semPrefixo}` : '';
  }

  function buscar(codigo) {
    const alvo = formatarCodigo(codigo);
    return listar().find((p) => p.codigo === alvo) || null;
  }

  // ---------- Regras de status ----------
  function proximoStatus(pedido) {
    const i = FLUXO.indexOf(pedido.status);
    return i >= 0 && i < FLUXO.length - 1 ? FLUXO[i + 1] : null;
  }

  // Cancelar é possível antes da entrega
  const podeCancelar = (pedido) => !['entregue', 'cancelado'].includes(pedido.status);

  function mudarStatus(codigo, novoStatus) {
    const pedidos = listar();
    const pedido = pedidos.find((p) => p.codigo === formatarCodigo(codigo));
    if (!pedido || !STATUS[novoStatus]) return null;

    pedido.status = novoStatus;
    pedido.historico.push({ status: novoStatus, data: new Date().toISOString() });
    gravar(pedidos);
    return pedido;
  }

  function avancar(codigo) {
    const pedido = buscar(codigo);
    const proximo = pedido && proximoStatus(pedido);
    return proximo ? mudarStatus(codigo, proximo) : null;
  }

  function cancelar(codigo) {
    const pedido = buscar(codigo);
    return pedido && podeCancelar(pedido) ? mudarStatus(codigo, 'cancelado') : null;
  }

  // ---------- Tempo real ----------
  // Chama o callback quando qualquer pedido mudar (nesta aba ou em outra)
  function aoMudar(callback) {
    document.addEventListener('pedidos:mudou', callback);
    window.addEventListener('storage', (e) => {
      if (e.key === CHAVE) callback();
    });
  }

  return {
    STATUS,
    FLUXO,
    listar,
    buscar,
    formatarCodigo,
    proximoStatus,
    podeCancelar,
    mudarStatus,
    avancar,
    cancelar,
    aoMudar,
  };
})();