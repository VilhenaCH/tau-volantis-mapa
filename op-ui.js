/* Tau Volantis · Ordem Paranormal: telas da ficha automática (só gera HTML em texto; não mexe no DOM nem no Firebase).
   Carrega no navegador como window.TVOPUi e no Node (testes) via require.
   Uso: const ui = TVOPUi.criar({ esc, ic }); ui.renderCriacao(card, dis); ui.renderProximoNivel(card, mestre, dis); ui.renderRegras(regrasMesa, mestre).
   Os botões usam data-act="opa-*"; quem trata o clique é o app (hubAction). Todo texto que vem da ficha passa por esc(). */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory(require('./op-motor.js'), require('./op-classes.js'), require('./op-origens.js'), require('./op-regras.js'));
  else root.TVOPUi = factory(root.TVOP, root.TVOPClasses, root.TVOPOrigens, root.TVOPRegras);
})(typeof self !== 'undefined' ? self : this, function(TVOP, Classes, Origens, Regras){
  'use strict';

  const ATRIBUTOS = Classes.ATRIBUTOS;
  const NOME_ATRIBUTO = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' };
  const SIGLA_ATRIBUTO = { agi: 'AGI', for: 'FOR', int: 'INT', pre: 'PRE', vig: 'VIG' };
  const ROTULO_PASSO = { conceito: 'Conceito', atributos: 'Atributos', origem: 'Origem', classe: 'Classe', pericias: 'Perícias', revisao: 'Revisão' };
  const LIVRO = { base: 'Livro de Regras', sah: 'Sobrevivendo ao Horror' };
  const DICA_TEXTO = {
    trilha: ['Nome da trilha', 'Trilha escolhida'],
    poder: ['Nome do poder', 'Poder escolhido'],
    'habilidade-trilha': ['Nome da habilidade da trilha', 'Habilidade da trilha'],
    versatilidade: ['Nome do poder ou da habilidade', 'Escolha da versatilidade']
  };

  const periciaDe = id => Classes.PERICIAS.find(p => p.id === id);
  const nomePericia = id => { const p = periciaDe(id); return p ? p.nome : String(id); };
  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);

  /* Procura um marco pelo id ("n4-atributo") dentro da classe; null se não existir. */
  function marcoPorId(classe, id){
    const m = /^n(\d+)-/.exec(String(id)), n = m ? Number(m[1]) : 0;
    const c = Classes.CLASSES[classe], lista = c && c.marcos[n] ? c.marcos[n] : [];
    return lista.find(x => x.id === id) || null;
  }

  function criar(dep){
    if(!dep || typeof dep.esc !== 'function') throw new Error('TVOPUi.criar precisa de { esc, ic }: falta esc');
    const esc = dep.esc, ic = typeof dep.ic === 'function' ? dep.ic : () => '';

    /* ---------- criação guiada ---------- */

    /* O que ainda impede de sair de cada passo (vazio = pode continuar). */
    function errosDoPasso(a, passo){
      if(passo === 'atributos') return TVOP.validarAtributos(a.base);
      if(passo === 'origem') return a.origem ? [] : ['Escolha a origem'];
      if(passo === 'classe') return a.classe ? [] : ['Escolha a classe'];
      if(passo === 'pericias' || passo === 'revisao') return TVOP.validarCriacao(a);
      return [];
    }

    const listaErros = erros => erros.length
      ? `<ul class="opa-erros" role="alert">${erros.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : '';

    function barraDePassos(a, atual, off){
      return `<nav aria-label="Passos da criação"><ol class="opa-passos">${TVOP.PASSOS.map((p, i) => {
        const feito = p !== atual && p !== 'conceito' && p !== 'revisao' && errosDoPasso(a, p).length === 0 && (p !== 'pericias' || (a.classe && a.origem));
        return `<li><button type="button" class="opa-passo${p === atual ? ' on' : ''}${feito ? ' ok' : ''}" data-act="opa-passo" data-p="${p}"${p === atual ? ' aria-current="step"' : ''}${off}>`
          + `<span class="opa-n">${i + 1}</span><span class="opa-pl">${ROTULO_PASSO[p]}</span></button></li>`;
      }).join('')}</ol></nav>`;
    }

    function passoConceito(card, a, off){
      return `<h3 class="opa-h">Quem é o seu agente?</h3>
        <p class="hub-hint">Dê um nome e uma ideia do personagem. Dá para mudar depois.</p>
        <label class="ox-lb">Nome<input type="text" data-bind="card.name" data-sheet value="${esc(card.name || '')}" placeholder="Nome do personagem" maxlength="80"${off}></label>
        <label class="ox-lb">Conceito<textarea data-bind="card.auto.criacao.conceito" data-sheet rows="3" maxlength="400" placeholder="Quem é, de onde vem, o que quer"${off}>${esc(a.criacao.conceito || '')}</textarea></label>`;
    }

    function passoAtributos(a, off){
      const p = TVOP.pontosAtributo(a.base), resta = p.disponiveis - p.gastos;
      const texto = resta > 0 ? plural(resta, 'ponto', 'pontos') + ' para distribuir'
        : resta === 0 ? 'Todos os pontos foram distribuídos' : plural(-resta, 'ponto', 'pontos') + ' a mais do que você tem';
      return `<h3 class="opa-h">Atributos</h3>
        <p class="hub-hint">Todos começam em 1. Você distribui 4 pontos, com no máximo 3 em cada atributo. Reduzir um único atributo a 0 dá 1 ponto a mais.</p>
        <p class="opa-pontos${resta < 0 ? ' bad' : ''}" role="status">${esc(texto)}</p>
        <ul class="opa-attrs">${ATRIBUTOS.map(k => {
          const v = a.base[k];
          return `<li class="opa-attr"><span class="opa-attr-n">${NOME_ATRIBUTO[k]}<small>${SIGLA_ATRIBUTO[k]}</small></span>
            <span class="opa-mais"><button type="button" class="opa-pm" data-act="opa-attr" data-a="${k}" data-d="-1" aria-label="Diminuir ${NOME_ATRIBUTO[k]}"${v <= 0 ? ' disabled' : off}>${ic('minus', 16)}</button>
            <b aria-live="polite">${v}</b>
            <button type="button" class="opa-pm" data-act="opa-attr" data-a="${k}" data-d="1" aria-label="Aumentar ${NOME_ATRIBUTO[k]}"${v >= 3 ? ' disabled' : off}>${ic('plus', 16)}</button></span></li>`;
        }).join('')}</ul>
        <p class="hub-hint">Vigor aumenta os PV que você ganha por nível e Presença aumenta os PD. Intelecto dá mais perícias treinadas.</p>`;
    }

    function textoPericiasOrigem(o){
      const nomes = o.pericias.map(nomePericia).join(' e ');
      if(!o.periciasLivres) return nomes;
      return (nomes ? nomes + ' + ' : '') + o.periciasLivres + ' à sua escolha';
    }

    function passoOrigem(a, off){
      const botao = o => {
        const on = a.origem === o.id;
        return `<button type="button" class="opa-opt${on ? ' on' : ''}" data-act="opa-origem" data-id="${esc(o.id)}" aria-pressed="${on}"${off}><b>${esc(o.nome)}</b><small>${esc(textoPericiasOrigem(o))}</small></button>`;
      };
      const grupo = fonte => {
        const lista = Origens.ORIGENS.filter(o => o.fonte === fonte);
        return `<div class="hub-label">${LIVRO[fonte]} (${lista.length})</div><div class="opa-grid">${lista.map(botao).join('')}</div>`;
      };
      const o = a.origem ? Origens.porId(a.origem) : null;
      const detalhe = o ? `<div class="opa-det"><b>${esc(o.poder.nome)}</b>${o.poder.custoPD != null ? `<span class="opa-tag">${o.poder.custoPD} PD</span>` : ''}
          <p>${esc(o.poder.resumo)}</p><small>${esc(o.nome)} · ${LIVRO[o.fonte]}, p. ${o.pagina}</small></div>` : '';
      return `<h3 class="opa-h">Origem</h3>
        <p class="hub-hint">A origem dá duas perícias treinadas e um poder. Toque para escolher.</p>${detalhe}${grupo('base')}${grupo('sah')}`;
    }

    function passoClasse(a, off){
      const botao = c => {
        const on = a.classe === c.id;
        return `<button type="button" class="opa-opt opa-cls${on ? ' on' : ''}" data-act="opa-classe" data-id="${esc(c.id)}" aria-pressed="${on}"${off}><b>${esc(c.nome)}</b><small>PV ${c.pv.base} + Vigor · PD ${c.pd.base} + Presença</small></button>`;
      };
      const c = a.classe ? Classes.CLASSES[a.classe] : null;
      let detalhe = '';
      if(c){
        const grupos = c.periciasUmDe.map(g => g.map(nomePericia).join(' ou '));
        const fixas = c.periciasFixas.map(nomePericia);
        const marcos = n => `<ul class="opa-marcos">${c.marcos[n].map(m => `<li>${esc(m.rotulo)}</li>`).join('')}</ul>`;
        detalhe = `<div class="opa-det"><b>${esc(c.nome)}</b>
          <p>PV iniciais: ${c.pv.base} + Vigor; a cada nível, +${c.pv.porNivel} + Vigor.<br>PD iniciais: ${c.pd.base} + Presença; a cada nível, +${c.pd.porNivel} + Presença.</p>
          <p>Perícias treinadas: ${esc(fixas.concat(grupos.map(g => 'uma entre ' + g)).concat([c.periciasLivres + ' + Intelecto à sua escolha']).join('; '))}.</p>
          <div class="hub-label">No nível 1</div>${marcos(1)}<div class="hub-label">No nível 2</div>${marcos(2)}</div>`;
      }
      return `<h3 class="opa-h">Classe</h3><p class="hub-hint">Escolha entre as três classes de agente.</p>
        <div class="opa-grid">${Object.keys(Classes.CLASSES).map(id => botao(Classes.CLASSES[id])).join('')}</div>${detalhe}`;
    }

    function passoPericias(a, off){
      if(!a.classe || !a.origem){
        const faltam = [!a.origem ? 'a origem' : '', !a.classe ? 'a classe' : ''].filter(Boolean).join(' e ');
        return `<h3 class="opa-h">Perícias</h3><p class="hub-hint">Antes das perícias, escolha ${faltam}.</p>
          <div class="opa-nav">${!a.origem ? `<button type="button" class="inv-mini-btn" data-act="opa-passo" data-p="origem"${off}>Escolher origem</button>` : ''}${!a.classe ? `<button type="button" class="inv-mini-btn" data-act="opa-passo" data-p="classe"${off}>Escolher classe</button>` : ''}</div>`;
      }
      const c = a.criacao, cls = Classes.CLASSES[a.classe], pc = TVOP.periciasDeCriacao(a.classe, a.origem, TVOP.atributosAtuais(a).int), part = TVOP.particionar(pc, c.periciasClasse);
      const chip = (id, fonte, on, desligado) => {
        const p = periciaDe(id);
        return `<button type="button" class="opa-chip${on ? ' on' : ''}" data-act="opa-pericia" data-id="${esc(id)}" data-src="${fonte}" aria-pressed="${on}"${desligado || off ? ' disabled' : ''}>${esc(p.nome)}<small>${SIGLA_ATRIBUTO[p.attr] || ''}</small></button>`;
      };
      const opcoesDeGrupo = new Set([].concat.apply([], pc.umDe));
      const jaTem = new Set(pc.origem.concat(cls.periciasFixas));
      const grupos = pc.umDe.map(g => `<fieldset class="opa-grupo"><legend>Escolha uma: ${esc(g.map(nomePericia).join(' ou '))}</legend><div class="opa-chips">${g.map(id => chip(id, 'classe', c.periciasClasse.includes(id), c.periciasOrigem.includes(id))).join('')}</div></fieldset>`).join('');
      const faltam = pc.livres - part.livres.length;
      const statusLivres = faltam > 0 ? (faltam === 1 ? 'Falta 1 perícia livre' : 'Faltam ' + faltam + ' perícias livres') : 'Perícias livres completas';
      const livres = Classes.PERICIAS.filter(p => !jaTem.has(p.id) && !opcoesDeGrupo.has(p.id) && !c.periciasOrigem.includes(p.id));
      const blocoLivres = pc.livres > 0 ? `<fieldset class="opa-grupo"><legend>Perícias livres da classe: ${esc(statusLivres)}</legend><div class="opa-chips">${livres.map(p => chip(p.id, 'classe', c.periciasClasse.includes(p.id), false)).join('')}</div></fieldset>` : '';
      let blocoOrigem = '';
      if(pc.livresOrigem > 0){
        const lista = Classes.PERICIAS.filter(p => !jaTem.has(p.id) && !c.periciasClasse.includes(p.id));
        const resta = pc.livresOrigem - c.periciasOrigem.length;
        blocoOrigem = `<fieldset class="opa-grupo"><legend>Perícias livres da origem: ${esc(resta > 0 ? 'escolha mais ' + resta : 'completo')}</legend><div class="opa-chips">${lista.map(p => chip(p.id, 'origem', c.periciasOrigem.includes(p.id), false)).join('')}</div></fieldset>`;
      }
      const treinadas = pc.origem.concat(pc.fixas);
      return `<h3 class="opa-h">Perícias</h3>
        <p class="hub-hint">${treinadas.length ? 'Já treinadas pela origem e pela classe: ' + esc(treinadas.map(nomePericia).join(', ')) + '. ' : ''}Se marcar as duas opções de um grupo, a segunda conta como perícia livre.</p>
        ${grupos}${blocoLivres}${blocoOrigem}`;
    }

    function passoRevisao(card, a){
      const at = TVOP.atributosAtuais(a), cls = a.classe ? Classes.CLASSES[a.classe] : null, ori = a.origem ? Origens.porId(a.origem) : null;
      const linha = (rotulo, valor) => `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>`;
      let treinadas = '—';
      if(cls && ori){
        const pc = TVOP.periciasDeCriacao(a.classe, a.origem, at.int);
        treinadas = esc(pc.origem.concat(pc.fixas, a.criacao.periciasClasse, a.criacao.periciasOrigem).map(nomePericia).join(', ')) || '—';
      }
      return `<h3 class="opa-h">Revisão</h3>
        <p class="hub-hint">Confira antes de concluir. Depois de concluída, a criação não volta atrás.</p>
        <dl class="opa-resumo">
          ${linha('Nome', esc(card.name || '—'))}
          ${a.criacao.conceito ? linha('Conceito', esc(a.criacao.conceito)) : ''}
          ${linha('Classe', cls ? esc(cls.nome) : '—')}
          ${linha('Origem', ori ? esc(ori.nome) + ' · ' + esc(ori.poder.nome) : '—')}
          ${linha('Atributos', ATRIBUTOS.map(k => SIGLA_ATRIBUTO[k] + ' ' + at[k]).join(' · '))}
          ${linha('PV iniciais', cls ? String(TVOP.pvMax(a.classe, 1, at.vig)) : '—')}
          ${linha('PD iniciais', cls ? String(TVOP.pdMax(a.classe, 1, at.pre)) : '—')}
          ${linha('Limite de PD por turno', String(TVOP.limitePD(1)))}
          ${linha('Perícias treinadas', treinadas)}
        </dl>`;
    }

    function renderCriacao(card, dis){
      if(!card || !card.auto) return '';
      const a = TVOP.normalizar(card.auto);      // completa o que o Firebase apagou e conserta números e ids danificados
      if(a.criacao.concluida) return '';
      const off = dis ? ' disabled' : '';
      const passo = TVOP.PASSOS.includes(a.criacao.passo) ? a.criacao.passo : 'conceito';
      const corpo = passo === 'conceito' ? passoConceito(card, a, off)
        : passo === 'atributos' ? passoAtributos(a, off)
        : passo === 'origem' ? passoOrigem(a, off)
        : passo === 'classe' ? passoClasse(a, off)
        : passo === 'pericias' ? passoPericias(a, off)
        : passoRevisao(card, a);
      const erros = errosDoPasso(a, passo), i = TVOP.PASSOS.indexOf(passo);
      const anterior = TVOP.PASSOS[i - 1], proximo = TVOP.PASSOS[i + 1];
      const voltar = anterior ? `<button type="button" class="inv-mini-btn" data-act="opa-passo" data-p="${anterior}"${off}>Voltar</button>` : '';
      const avancar = proximo
        ? `<button type="button" class="inv-mini-btn primary" data-act="opa-passo" data-p="${proximo}"${erros.length || dis ? ' disabled' : ''}>Continuar</button>`
        : `<button type="button" class="inv-mini-btn primary" data-act="opa-concluir"${erros.length || dis ? ' disabled' : ''}>Concluir criação</button>`;
      const mostrarErros = passo === 'atributos' || passo === 'pericias' || passo === 'revisao';
      return `<section class="opa-criacao" aria-label="Criação do personagem">${barraDePassos(a, passo, off)}<div class="opa-corpo">${corpo}</div>${mostrarErros ? listaErros(erros) : ''}<div class="opa-nav">${voltar}${avancar}</div></section>`;
    }

    /* ---------- evolução (próximo nível e pendências) ---------- */

    function campoDaPendencia(a, m, off){
      const at = TVOP.atributosAtuais(a);
      if(m.tipo === 'atributo'){
        return `<select data-opa-val aria-label="Atributo que aumenta"${off}>${ATRIBUTOS.map(k => `<option value="${k}"${at[k] >= 5 ? ' disabled' : ''}>${NOME_ATRIBUTO[k]} (${at[k]})</option>`).join('')}</select>`;
      }
      if(m.tipo === 'grau'){
        const max = Classes.CLASSES[a.classe].grauTreino + at.int;
        const elegiveis = Classes.PERICIAS.filter(p => { const g = a.treino[p.id]; return g === 'trained' || (g === 'veteran' && m.nivel >= 14); });
        if(!elegiveis.length) return '<p class="hub-hint">Nenhuma perícia pode subir de grau agora.</p>';
        return `<fieldset class="opa-grau"><legend>Marque até ${max} perícias</legend>${elegiveis.map(p =>
          `<label class="opa-ck"><input type="checkbox" data-opa-val value="${esc(p.id)}"${off}> ${esc(p.nome)} <small>${a.treino[p.id] === 'veteran' ? 'veterano → expert' : 'treinado → veterano'}</small></label>`).join('')}</fieldset>`;
      }
      const d = DICA_TEXTO[m.tipo] || ['Escreva a escolha', 'Escolha'];
      return `<input type="text" data-opa-val maxlength="120" placeholder="${esc(d[0])}" aria-label="${esc(d[1])}"${off}>`;
    }

    function linhaDaPendencia(a, m, off){
      const id = esc(m.id);
      return `<li class="opa-pend" data-opa-row="${id}"><div class="opa-pend-h"><b>${esc(m.rotulo)}</b><small>Nível ${m.nivel}</small><span class="opa-tag">pendente</span></div>`
        + `${campoDaPendencia(a, m, off)}<button type="button" class="inv-mini-btn primary" data-act="opa-resolver" data-id="${id}"${off}>Confirmar</button></li>`;
    }

    function valorEscolhido(m, valor){
      if(Array.isArray(valor)) return valor.map(nomePericia).join(', ');
      if(m && m.tipo === 'atributo') return NOME_ATRIBUTO[valor] || String(valor);
      return String(valor);
    }

    function renderProximoNivel(card, mestre, dis){
      if(!card || !card.auto) return '';
      const a = TVOP.normalizar(card.auto);
      if(!a.classe || !a.criacao.concluida) return '';
      const off = dis ? ' disabled' : '', cls = Classes.CLASSES[a.classe], pend = TVOP.pendencias(a), prox = TVOP.proximoNivel(a);
      const marcoTrilha = cls.marcos[2].find(m => m.tipo === 'trilha');
      const trilha = marcoTrilha && a.escolhas.find(e => e.marco === marcoTrilha.id);
      const linhaTrilha = trilha ? 'Trilha: ' + esc(String(trilha.valor)) : a.nivel >= 2 ? 'Trilha: ainda não escolhida' : 'Trilha: você escolhe no nível 2';
      const cabeca = `<header class="opa-prox-h"><b>Nível ${a.nivel}</b><small>${esc(cls.nome)} · limite de PD por turno: ${TVOP.limitePD(a.nivel)}</small><small>${linhaTrilha}</small></header>`;
      const pendentes = pend.length
        ? `<div class="opa-pend-box"><div class="hub-label">Escolhas pendentes (${pend.length})</div><p class="hub-hint">Elas não travam a ficha: resolva quando puder.</p><ul class="opa-pends">${pend.map(m => linhaDaPendencia(a, m, off)).join('')}</ul></div>` : '';
      let ganho;
      if(prox){
        const exige = prox.marcos.some(m => m.tipo !== 'habilidade-classe');
        ganho = `<div class="opa-ganho"><div class="hub-label">Ao subir para o nível ${prox.nivel}</div>
          <p class="opa-nums"><span>+${prox.pvGanho} PV</span><span>+${prox.pdGanho} PD</span><span>limite de PD por turno: ${prox.limitePD}</span></p>
          <ul class="opa-marcos">${prox.marcos.map(m => `<li>${esc(m.rotulo)}${m.tipo === 'habilidade-classe' ? '' : ' <small>(você escolhe)</small>'}</li>`).join('')}</ul>
          ${prox.depois.length ? `<p class="hub-hint">Depois: ${prox.depois.map(m => 'nível ' + m.nivel + ', ' + esc(m.rotulo)).join('; ')}.</p>` : ''}
          ${mestre ? `<button type="button" class="inv-mini-btn primary" data-act="opa-subir"${off}>${ic('plus', 16)} Subir de nível</button>${exige ? '<p class="hub-hint">As escolhas desse nível aparecem como pendentes; você pode resolver depois.</p>' : ''}` : '<p class="hub-hint">Quem sobe o nível é o mestre.</p>'}</div>`;
      } else ganho = '<p class="opa-max"><b>Nível máximo</b>: não há mais nada para subir.</p>';
      const feitas = a.escolhas.map(e => { const m = marcoPorId(a.classe, e.marco); return `<li><span>${esc(m ? m.rotulo : e.marco)}</span><b>${esc(valorEscolhido(m, e.valor))}</b></li>`; });
      const historico = feitas.length ? `<details class="opa-feitas"><summary>Escolhas já feitas (${feitas.length})</summary><ul>${feitas.join('')}</ul></details>` : '';
      return `<section class="opa-prox" aria-label="Evolução do personagem">${cabeca}${pendentes}${ganho}${historico}</section>`;
    }

    /* ---------- regras da mesa ---------- */

    function renderRegras(regrasMesa, mestre){
      const ativa = Regras.ativas(regrasMesa);
      return `<div class="opa-regras">${Regras.REGRAS.map(r => {
        const opcional = r.tipo === 'opcional', on = !!ativa[r.id];
        const chave = opcional
          ? `<button type="button" role="switch" class="opa-sw${on ? ' on' : ''}" data-act="opa-regra" data-id="${esc(r.id)}" aria-checked="${on}"${mestre ? '' : ' disabled'}>${on ? 'Ligada' : 'Desligada'}</button>`
          : '<span class="opa-tag">sempre vale</span>';
        return `<div class="opa-regra"><div class="opa-regra-t"><b>${esc(r.titulo)}</b><small>Sobrevivendo ao Horror, p. ${r.pagina} · ${opcional ? 'opcional' : 'fixa nesta mesa'}</small></div><p class="hub-hint">${esc(r.resumo)}</p>${chave}</div>`;
      }).join('')}</div>`;
    }

    return { renderCriacao, renderProximoNivel, renderRegras };
  }

  return { criar };
});
