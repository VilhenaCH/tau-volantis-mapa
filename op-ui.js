/* Tau Volantis · Ordem Paranormal: telas da ficha automática (só gera HTML em texto; não mexe no DOM nem no Firebase).
   Carrega no navegador como window.TVOPUi e no Node (testes) via require.
   Uso: const ui = TVOPUi.criar({ esc, ic }); ui.renderCriacao(card, dis); ui.renderProximoNivel(card, mestre, dis); ui.renderRegras(regrasMesa, mestre); ui.renderPoderes(card, dis); ui.renderEscolhaSistema(dis).
   Os botões usam data-act="opa-*"; quem trata o clique é o app (hubAction). Todo texto que vem da ficha passa por esc(). */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory(require('./op-motor.js'), require('./op-classes.js'), require('./op-origens.js'), require('./op-regras.js'), require('./op-poderes.js'), require('./op-trilhas.js'), require('./op-rituais.js'), require('./op-paranormal.js'));
  else root.TVOPUi = factory(root.TVOP, root.TVOPClasses, root.TVOPOrigens, root.TVOPRegras, root.TVOPPoderes, root.TVOPTrilhas, root.TVOPRituais, root.TVOPParanormal);
})(typeof self !== 'undefined' ? self : this, function(TVOP, Classes, Origens, Regras, Poderes, Trilhas, Rituais, Paranormal){
  'use strict';

  const ATRIBUTOS = Classes.ATRIBUTOS;
  const NOME_ATRIBUTO = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' };
  const SIGLA_ATRIBUTO = { agi: 'AGI', for: 'FOR', int: 'INT', pre: 'PRE', vig: 'VIG' };
  const ROTULO_PASSO = { conceito: 'Conceito', atributos: 'Atributos', origem: 'Origem', classe: 'Classe', pericias: 'Perícias', revisao: 'Revisão' };
  const LIVRO = { base: 'Livro de Regras', sah: 'Sobrevivendo ao Horror' };
  const semAcento = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const nomeFonte = f => f === 'sah' ? LIVRO.sah : LIVRO.base;
  const citacao = o => nomeFonte(o.fonte) + ', p. ' + o.pag;
  const nomeClasse = id => id === 'geral' ? 'geral' : ((Classes.CLASSES[id] || {}).nome || String(id));
  const nomeElemento = id => { const e = Poderes.ELEMENTOS.find(x => x[0] === id); return e ? e[1] : ''; };
  const NOME_DUAS = { 1: 'uma', 2: 'duas' };
  const TEXTO_LIVRE = { ritual: 'Nome do ritual', paranormal: 'Nome do poder paranormal', texto: 'Escreva a escolha' };

  const periciaDe = id => Classes.PERICIAS.find(p => p.id === id);
  const nomePericia = id => { const p = periciaDe(id); return p ? p.nome : String(id); };
  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);

  /* Procura um marco pelo id ("n4-atributo") dentro da classe; null se não existir. */
  function marcoPorId(classe, id){
    const m = /^n(\d+)-/.exec(String(id)), n = m ? Number(m[1]) : 0;
    const c = Classes.CLASSES[classe], lista = c && c.marcos[n] ? c.marcos[n] : [];
    return lista.find(x => x.id === id) || null;
  }

  const RE_EXTRA = /^extra-ritual-\d+$/, RE_TRANSCENDER = /^nex(\d+)-transcender$/;
  const elementosTxt = els => els.length >= 4 ? 'Qualquer elemento' : els.map(Rituais.nomeElemento).join(' / ');
  /* Nome legível de um valor guardado numa escolha: ritual, poder paranormal, elemento, atributo ou perícia. */
  function nomeDoValor(v){
    const s = String(v), r = Rituais.porId(s), p = Paranormal.porId(s);
    return r ? r.nome : p ? p.nome : (nomeElemento(s) || NOME_ATRIBUTO[s] || nomePericia(s));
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

    /* Uma opção do catálogo (poder ou trilha): nome, resumo, requisito e, se ainda não dá, o que falta. */
    function opcaoCatalogo(grupo, valor, o, off, extra, linhas){
      const bloq = !o.ok;
      return `<label class="opa-opc${bloq ? ' bloq' : ''}" data-opa-txt="${esc(semAcento(o.nome + ' ' + (o.resumo || '')))}"><input type="radio" name="${esc(grupo)}" data-opa-val value="${esc(valor)}"${bloq || off ? ' disabled' : ''}>
        <span class="opa-opc-c"><b>${esc(o.nome)}</b><small>${esc(extra)}</small><span class="opa-opc-r">${esc(o.resumo || '')}</span>
        ${(linhas || []).filter(Boolean).map(l => `<small>${esc(l)}</small>`).join('')}
        ${bloq && o.motivo ? `<small class="opa-opc-m">${esc(o.motivo)}</small>` : ''}
        ${o.aConferir ? `<small class="opa-opc-a">A conferir no livro: ${esc(o.aConferir)}</small>` : ''}</span></label>`;
    }

    function campoCatalogo(a, m, off){
      const op = TVOP.opcoesDoMarco(a, m.id), g = 'opa-' + m.id, vers = op.tipo === 'versatilidade';
      const filtro = `<input type="search" class="opa-filtro" data-opa-filtro placeholder="Buscar pelo nome ou pelo efeito" aria-label="Buscar na lista"${off}>`;
      const poder = o => opcaoCatalogo(g, vers ? 'poder:' + o.id : o.id, o, off,
        (o.classe === 'geral' ? 'Poder geral' : 'Poder de ' + nomeClasse(o.classe)) + (o.custoPD ? ' · ' + o.custoPD + ' PD' : '') + ' · ' + citacao(o),
        [o.preTxt && 'Requisito: ' + o.preTxt, o.repetivel && 'Pode ser escolhido mais de uma vez']);
      const trilha = t => opcaoCatalogo(g, vers ? 'trilha:' + t.id : t.id, t, off, 'Trilha · ' + citacao(t),
        vers ? ['Você recebe só a primeira habilidade (NEX 10%): ' + t.habilidades[0].nome] : t.habilidades.map(h => 'NEX ' + h.nex + '%: ' + h.nome));
      if(op.tipo === 'ritual'){
        const lista = op.itens.slice().sort((x, y) => x.circulo - y.circulo || x.nome.localeCompare(y.nome, 'pt'));
        const rit = o => opcaoCatalogo(g, o.id, o, off, elementosTxt(o.elementos) + ' · ' + o.circulo + 'º círculo · ' + citacao(o), []);
        return `<div class="opa-cat"><p class="hub-hint">Rituais até o ${op.teto}º círculo. Aprender um ritual soma o círculo dele ao NEX.</p>${filtro}<div class="opa-cat-l">${lista.map(rit).join('')}</div></div>`;
      }
      if(op.tipo === 'paranormal'){
        const par = o => opcaoCatalogo(g, o.id, o, off, (o.elemento ? nomeElemento(o.elemento) : 'Qualquer elemento') + ' · ' + citacao(o) + (o.segunda ? ' · segunda escolha (afinidade)' : ''),
          [o.preTxt && 'Requisito: ' + o.preTxt, o.afinidade && !/^Sem benef/.test(o.afinidade) && 'Com afinidade: ' + o.afinidade]);
        return `<div class="opa-cat"><p class="hub-hint">Transcender é opcional e não dá para desfazer: o poder paranormal fica na ficha para sempre.</p>${filtro}<div class="opa-cat-l">${op.itens.map(par).join('')}</div></div>`;
      }
      if(op.tipo === 'poder') return `<div class="opa-cat">${filtro}<div class="opa-cat-l">${op.itens.map(poder).join('')}</div></div>`;
      if(op.tipo === 'trilha') return `<div class="opa-cat">${filtro}<div class="opa-cat-l">${op.itens.map(trilha).join('')}</div></div>`;
      return `<div class="opa-cat">${filtro}<div class="opa-cat-l"><fieldset class="opa-grupo"><legend>Um poder</legend>${op.poderes.map(poder).join('')}</fieldset>
        <fieldset class="opa-grupo"><legend>A primeira habilidade de outra trilha</legend>${op.trilhas.map(trilha).join('')}</fieldset></div></div>`;
    }

    /* A escolha que o poder ou a habilidade pediu depois de escolhido. */
    function campoSub(a, m, off){
      const e = m.escolha;
      if(e.tipo === 'pericias'){
        return `<fieldset class="opa-grau"><legend>Marque ${NOME_DUAS[e.n] || e.n} perícias</legend>${Classes.PERICIAS.map(p => {
          const g = a.treino[p.id];
          const nota = !g ? 'passa a treinada' : g === 'trained' ? (a.nivel >= 7 ? 'treinada → veterana' : 'veterana só no NEX 35%') : g === 'veteran' ? (a.nivel >= 14 ? 'veterana → expert' : 'expert só no NEX 70%') : 'já é expert';
          const livre = !g || (g === 'trained' && a.nivel >= 7) || (g === 'veteran' && a.nivel >= 14);
          return `<label class="opa-ck"><input type="checkbox" data-opa-val value="${esc(p.id)}"${livre && !off ? '' : ' disabled'}> ${esc(p.nome)} <small>${nota}</small></label>`;
        }).join('')}</fieldset>`;
      }
      if(e.tipo === 'pericia'){
        return `<select data-opa-val aria-label="Perícia"${off}>${Classes.PERICIAS.map(p => {
          const bloq = (e.exceto || []).includes(p.id) || (e.treinada && !a.treino[p.id]);
          return `<option value="${esc(p.id)}"${bloq ? ' disabled' : ''}>${esc(p.nome)}${bloq ? ' (indisponível)' : ''}</option>`;
        }).join('')}</select>`;
      }
      if(e.tipo === 'elemento') return `<select data-opa-val aria-label="Elemento"${off}>${Poderes.ELEMENTOS.map(x => `<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('')}</select>`;
      if(e.tipo === 'opcao') return `<select data-opa-val aria-label="Opção"${off}>${(e.opcoes || []).map(o => `<option value="${esc(o)}">${esc(nomePericia(o))}</option>`).join('')}</select>`;
      return `<input type="text" data-opa-val maxlength="120" placeholder="${esc(e.tipo === 'texto' && e.rotulo ? e.rotulo : (TEXTO_LIVRE[e.tipo] || 'Escreva a escolha'))}" aria-label="${esc(m.rotulo)}"${off}>`;
    }

    /* Escolhas das alterações de NEX: elemento de afinidade, atributo somado ao PD e perícias com -5. */
    function campoNex(m, off){
      const e = m.escolha || {}, rot = x => e.tipo === 'elemento' ? (nomeElemento(x) || x) : (NOME_ATRIBUTO[x] || nomePericia(x));
      return `<select data-opa-val aria-label="${esc(m.rotulo)}"${off}>${(e.opcoes || []).map(o => `<option value="${esc(o)}">${esc(rot(o))}</option>`).join('')}</select>`;
    }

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
      if(m.tipo === 'poder' || m.tipo === 'trilha' || m.tipo === 'versatilidade') return campoCatalogo(a, m, off);
      if(m.tipo === 'ritual' || m.tipo === 'transcender' || (m.tipo === 'sub' && m.escolha && m.escolha.tipo === 'ritual')) return campoCatalogo(a, m, off);
      if(m.tipo === 'nex') return campoNex(m, off);
      if(m.tipo === 'sub') return campoSub(a, m, off);
      return `<input type="text" data-opa-val maxlength="120" placeholder="Escreva a escolha" aria-label="Escolha"${off}>`;
    }

    function linhaDaPendencia(a, m, off){
      const id = esc(m.id);
      return `<li class="opa-pend" data-opa-row="${id}"><div class="opa-pend-h"><b>${esc(m.rotulo)}</b><small>Nível ${m.nivel}</small><span class="opa-tag">${m.opcional ? 'opcional' : 'pendente'}</span></div>`
        + `${campoDaPendencia(a, m, off)}<button type="button" class="inv-mini-btn primary" data-act="opa-resolver" data-id="${id}"${off}>Confirmar</button></li>`;
    }

    function valorEscolhido(m, valor){
      if(Array.isArray(valor)) return valor.map(nomePericia).join(', ');
      if(m && m.tipo === 'atributo') return NOME_ATRIBUTO[valor] || String(valor);
      if(m && m.tipo === 'ritual'){ const r = Rituais.porId(valor); return r ? r.nome : String(valor); }
      if(m && m.tipo === 'poder'){ const p = Poderes.porId(valor); return p ? p.nome : String(valor); }
      if(m && m.tipo === 'trilha'){ const t = Trilhas.porId(valor); return t ? t.nome : String(valor); }
      if(m && m.tipo === 'habilidade-trilha'){ const h = Trilhas.habilidade(valor); return h ? h.nome : String(valor); }
      if(m && m.tipo === 'versatilidade'){
        const i = String(valor).indexOf(':'), k = String(valor).slice(0, i), id = String(valor).slice(i + 1);
        const o = k === 'poder' ? Poderes.porId(id) : k === 'trilha' ? Trilhas.porId(id) : null;
        return o ? (k === 'trilha' ? 'Trilha ' : '') + o.nome : String(valor);
      }
      return String(valor);
    }

    /* [rótulo, valor] de uma escolha já feita; null para as anotações internas que a tela não mostra. */
    function descreverEscolha(a, e){
      if(e.marco.endsWith('/treino')) return null;
      if(e.marco.endsWith('/sub')){
        const base = e.marco.slice(0, -4), it = TVOP.itensDe(a).find(i => i.marco === base);
        const v = Array.isArray(e.valor) ? e.valor.map(nomePericia).join(', ') : nomeDoValor(e.valor);
        return [it ? it.item.nome + ': escolha' : e.marco, v];
      }
      if(RE_EXTRA.test(e.marco)) return ['Ritual concedido', nomeDoValor(e.valor)];
      const tr = RE_TRANSCENDER.exec(e.marco);
      if(tr) return ['NEX ' + tr[1] + '%: transcender', nomeDoValor(e.valor)];
      const alt = Paranormal.ALTERACOES.find(x => (x.escolhas || []).some(c => c.id === e.marco));
      if(alt) return ['NEX ' + alt.nex + '%: ' + alt.escolhas.find(c => c.id === e.marco).rotulo.toLowerCase(), nomeDoValor(e.valor)];
      const m = marcoPorId(a.classe, e.marco);
      return [m ? m.rotulo : e.marco, valorEscolhido(m, e.valor)];
    }

    function renderProximoNivel(card, mestre, dis){
      if(!card || !card.auto) return '';
      const a = TVOP.normalizar(card.auto);
      if(!a.classe || !a.criacao.concluida) return '';
      const off = dis ? ' disabled' : '', cls = Classes.CLASSES[a.classe], pend = TVOP.pendencias(a), prox = TVOP.proximoNivel(a);
      const marcoTrilha = cls.marcos[2].find(m => m.tipo === 'trilha');
      const trilha = marcoTrilha && a.escolhas.find(e => e.marco === marcoTrilha.id);
      const linhaTrilha = trilha ? 'Trilha: ' + esc(valorEscolhido(marcoTrilha, trilha.valor)) : a.nivel >= 2 ? 'Trilha: ainda não escolhida' : 'Trilha: você escolhe no nível 2';
      const cabeca = `<header class="opa-prox-h"><b>Nível ${a.nivel}</b><small>${esc(cls.nome)} · limite de PD por turno: ${TVOP.limitePD(a.nivel)}</small><small>${linhaTrilha}</small></header>`;
      const pendentes = pend.length
        ? `<div class="opa-pend-box"><div class="hub-label">Escolhas pendentes (${pend.filter(m => !m.opcional).length})${pend.some(m => m.opcional) ? ' e ' + pend.filter(m => m.opcional).length + (pend.filter(m => m.opcional).length === 1 ? ' opcional' : ' opcionais') : ''}</div><p class="hub-hint">Elas não travam a ficha: resolva quando puder.</p><ul class="opa-pends">${pend.map(m => linhaDaPendencia(a, m, off)).join('')}</ul></div>` : '';
      let ganho;
      if(prox){
        const exige = prox.marcos.some(m => m.tipo !== 'habilidade-classe' && m.tipo !== 'habilidade-trilha');
        ganho = `<div class="opa-ganho"><div class="hub-label">Ao subir para o nível ${prox.nivel}</div>
          <p class="opa-nums"><span>+${prox.pvGanho} PV</span><span>+${prox.pdGanho} PD</span><span>limite de PD por turno: ${prox.limitePD}</span></p>
          <ul class="opa-marcos">${prox.marcos.map(m => `<li>${esc(m.rotulo)}${m.tipo === 'habilidade-classe' ? '' : m.tipo === 'habilidade-trilha' ? ' <small>(chega sozinha, se você já tem trilha)</small>' : ' <small>(você escolhe)</small>'}</li>`).join('')}</ul>
          ${prox.depois.length ? `<p class="hub-hint">Depois: ${prox.depois.map(m => 'nível ' + m.nivel + ', ' + esc(m.rotulo)).join('; ')}.</p>` : ''}
          ${mestre ? `<button type="button" class="inv-mini-btn primary" data-act="opa-subir"${off}>${ic('plus', 16)} Subir de nível</button>${exige ? '<p class="hub-hint">As escolhas desse nível aparecem como pendentes; você pode resolver depois.</p>' : ''}` : '<p class="hub-hint">Quem sobe o nível é o mestre.</p>'}</div>`;
      } else ganho = '<p class="opa-max"><b>Nível máximo</b>: não há mais nada para subir.</p>';
      const feitas = a.escolhas.map(e => descreverEscolha(a, e)).filter(Boolean).map(d => `<li><span>${esc(d[0])}</span><b>${esc(d[1])}</b></li>`);
      const historico = feitas.length ? `<details class="opa-feitas"><summary>Escolhas já feitas (${feitas.length})</summary><ul>${feitas.join('')}</ul></details>` : '';
      return `<section class="opa-prox" aria-label="Evolução do personagem">${cabeca}${pendentes}${ganho}${historico}</section>`;
    }

    /* ---------- poderes e habilidades da ficha (aba Poderes) ---------- */

    const EFEITO_TXT = {
      defesa: ef => '+' + ef.v + ' na Defesa',
      pericia: ef => ef.ids.map(nomePericia).join(', ') + ' +' + ef.v,
      pv: (ef, un) => '+' + ef.nivel + ' PV' + (ef.cada > 1 ? ' a cada ' + ef.cada + ' ' + un.p : ' por ' + un.s),
      pd: (ef, un) => '+' + [ef.fixo ? ef.fixo : '', ef.nivel ? ef.nivel + ' por ' + (ef.cada > 1 ? ef.cada + ' ' + un.p : un.s) : ''].filter(Boolean).join(' e ') + ' PD',
      atributo: ef => '+' + ef.v + ' ' + (NOME_ATRIBUTO[ef.a] || ef.a)
    };

    function renderPoderes(card, dis){
      if(!card || !card.auto) return '';
      const a = TVOP.normalizar(card.auto);
      if(!a.classe || !a.criacao.concluida) return '';
      const off = dis ? ' disabled' : '';
      const cartoes = TVOP.itensDe(a).map(i => {
        const it = i.item, sub = a.escolhas.find(e => e.marco === i.marco + '/sub');
        const par = i.tipo === 'paranormal', nexDoMarco = par ? (RE_TRANSCENDER.exec(i.marco) || [])[1] : '';
        const origem = i.tipo === 'poder' ? (it.classe === 'geral' ? 'Poder geral' : 'Poder de ' + nomeClasse(it.classe))
          : par ? 'Poder paranormal' + (it.elemento ? ' de ' + nomeElemento(it.elemento) : '') + ' · NEX ' + nexDoMarco + '%' : 'Trilha ' + i.trilha.nome + ' · NEX ' + it.nex + '%';
        const via = /-versatilidade$/.test(i.marco) ? ' · versatilidade' : (par && i.segunda ? ' · segunda escolha (afinidade)' : '');
        const fonte = i.tipo === 'habilidade' ? { fonte: i.trilha.fonte, pag: it.pag } : it;
        const un = par ? { s: '5% de NEX', p: 'passos de 5% de NEX' } : { s: 'nível', p: 'níveis' };
        const fx = (it.efeitos || []).map(ef => EFEITO_TXT[ef.t] ? EFEITO_TXT[ef.t](ef, un) : '').filter(Boolean);
        const subTxt = sub ? (Array.isArray(sub.valor) ? sub.valor.map(nomePericia).join(', ') : nomeDoValor(sub.valor)) : '';
        return `<div class="ox-pw opa-pw"><div class="ox-pw-top"><div class="ox-pw-id"><b>${esc(it.nome)}</b><small>${esc(origem + via)} · ${esc(citacao(fonte))}</small></div></div>
          <p class="ox-note">${esc(it.resumo || '')}</p>
          ${par && i.segunda && it.afinidade ? `<p class="ox-note"><b>Afinidade:</b> ${esc(it.afinidade)}</p>` : ''}
          ${subTxt ? `<p class="ox-note"><b>Sua escolha:</b> ${esc(subTxt)}</p>` : ''}
          ${fx.length ? `<p class="ox-note"><b>Já aplicado na ficha:</b> ${esc(fx.join(' · '))}</p>` : ''}
          ${it.aConferir ? `<p class="ox-note opa-opc-a">A conferir no livro: ${esc(it.aConferir)}</p>` : ''}
          ${it.custoPD ? `<div class="inv-item-actions"><button type="button" class="inv-mini-btn primary" data-act="opa-usar" data-id="${esc(i.marco)}"${off}>${ic('bolt', 16)} Usar · −${it.custoPD} PD</button></div>` : ''}</div>`;
      });
      return `<div class="ox-hd"><h3>Poderes e trilha</h3></div>${cartoes.join('') || '<p class="hub-hint">Nenhum poder ainda. Eles aparecem aqui quando você os escolhe em Evolução, na aba Agente.</p>'}`;
    }


    /* ---------- rituais da ficha (aba Poderes) ---------- */

    /* O que uma forma do ritual exige, em texto. */
    function exigenciaDaForma(r, f){
      const x = f === 'd' ? r.discente : f === 'v' ? r.verdadeiro : null;
      if(!x) return '';
      return [x.circulo ? 'Requer ' + x.circulo + 'º círculo' : '', x.afinidade ? 'afinidade com o elemento' : ''].filter(Boolean).join(' e ');
    }

    /* Rituais que a ficha sabe, com o custo em PD de cada forma. estado = { formas: {id: 'n'|'d'|'v'}, el, c } (formas e filtros vivem no app). */
    function renderRituais(card, dis, estado){
      if(!card || !card.auto) return '';
      const a = TVOP.normalizar(card.auto);
      if(!a.classe || !a.criacao.concluida) return '';
      const st = estado || {}, off = dis ? ' disabled' : '', pre = TVOP.atributosAtuais(a).pre, todos = TVOP.rituaisDaFicha(a);
      const VIA = { classe: 'Aprendido pela classe', paranormal: 'Aprender Ritual (poder paranormal)', extra: 'Concedido por habilidade de trilha ou pelo mestre' };
      const lista = todos.filter(x => (!st.el || x.ritual.elementos.includes(st.el)) && (!st.c || x.ritual.circulo === st.c));
      const cartao = x => {
        const r = x.ritual, id = esc(r.id), f = x.formas.find(y => y.f === (st.formas || {})[r.id]) || x.formas[0];
        const botoes = x.formas.length > 1 ? `<div class="ox-forms" role="group" aria-label="Forma do ritual">${x.formas.map(y =>
          `<button type="button" data-act="op-p-form" data-id="${id}" data-f="${y.f}" aria-pressed="${y.f === f.f}">${y.nome}</button>`).join('')}</div>` : '';
        const via = x.via === 'nex' ? 'Alteração de NEX: ' + x.de : VIA[x.via];
        const exige = exigenciaDaForma(r, f.f), descontos = f.descontos.map(d => d[0] + ' −' + d[1] + ' PD');
        return `<div class="ox-pw opa-rit${r.elementos.length === 1 ? ' ox-e-' + r.elementos[0] : ''}"><div class="ox-pw-top"><div class="ox-pw-id"><b>${esc(r.nome)}</b>`
          + `<small>${esc(elementosTxt(r.elementos) + ' · ' + r.circulo + 'º círculo · ' + citacao(r))}</small></div></div>`
          + `<p class="ox-note">${esc(r.resumo)}</p>${botoes}`
          + `<div class="ox-meta"><span><small>CUSTO</small>${f.custo} PD</span><span><small>DT</small>${10 + pre}</span>${r.execucao ? `<span><small>EXECUÇÃO</small>${esc(r.execucao)}</span>` : ''}${r.alcance ? `<span><small>ALCANCE</small>${esc(r.alcance)}</span>` : ''}${r.duracao ? `<span><small>DURAÇÃO</small>${esc(r.duracao)}</span>` : ''}</div>`
          + `${descontos.length ? `<small class="opa-opc-r">Desconto: ${esc(descontos.join(' · '))}</small>` : ''}`
          + `${exige ? `<small class="${f.liberada ? 'opa-opc-r' : 'opa-opc-m'}">${esc(exige)}${f.liberada ? '' : ': você ainda não cumpre'}</small>` : ''}`
          + `${r.aConferir ? `<small class="opa-opc-a">A conferir no livro: execução, alcance ou duração</small>` : ''}`
          + `<small class="opa-opc-r">${esc(via)}</small>`
          + `<div class="inv-item-actions"><button type="button" class="inv-mini-btn primary" data-act="opa-conjurar" data-id="${id}" data-f="${f.f}"${f.liberada ? off : ' disabled'}>${ic('bolt', 16)} Conjurar · −${f.custo} PD</button></div></div>`;
      };
      const sabe = new Set(todos.map(x => x.id));
      const extras = Rituais.RITUAIS.filter(r => !sabe.has(r.id)).sort((x, y) => x.nome.localeCompare(y.nome, 'pt'));
      const adder = `<details class="opa-extra"><summary>Adicionar ritual concedido</summary>
        <p class="hub-hint">Só para ritual que uma habilidade de trilha ou o mestre concede (inclusive de Medo). Ele soma o círculo ao NEX, como qualquer ritual aprendido.</p>
        <div class="opa-extra-f"><select data-opa-extra aria-label="Ritual concedido"${off}>${extras.map(r => `<option value="${esc(r.id)}">${esc(r.nome + ' (' + r.circulo + 'º · ' + elementosTxt(r.elementos) + ')')}</option>`).join('')}</select>
        <button type="button" class="inv-mini-btn" data-act="opa-extra-ritual"${off}>${ic('plus', 16)} Adicionar</button></div></details>`;
      const vazio = todos.length ? 'Nenhum ritual com esse filtro.' : 'Nenhum ritual ainda. Eles entram quando você os escolhe em Evolução (aba Agente) ou abaixo.';
      return `${lista.map(cartao).join('') || `<p class="hub-hint">${vazio}</p>`}${adder}`;
    }

    /* ---------- NEX (aba Agente) ---------- */

    const ROTULO_EXPOSICAO = { branda: 'Exposição branda', moderada: 'Exposição moderada', profunda: 'Exposição profunda', total: 'Exposição total', ritual: 'Ritual aprendido', ajuste: 'Ajuste do mestre' };

    function renderNex(card, mestre, dis){
      if(!card || !card.auto) return '';
      const a = TVOP.normalizar(card.auto);
      if(!a.classe || !a.criacao.concluida) return '';
      const off = dis ? ' disabled' : '', af = TVOP.afinidadeDe(a), alt = TVOP.alteracoesAtivas(a);
      const afTxt = af.elemento ? 'Afinidade: ' + nomeElemento(af.elemento) + (af.ativa ? ' (ativa)' : ' (passa a valer quando transcender)')
        : a.nex >= 50 ? 'Afinidade: escolha o elemento nas escolhas pendentes' : 'Afinidade: surge no NEX 50%';
      const seguinte = Paranormal.NEX_MARCOS.find(n => n > a.nex);
      const botoes = mestre ? `<div class="opa-expo" role="group" aria-label="Exposição ao Outro Lado">${Object.keys(TVOP.EXPOSICOES).map(k =>
        `<button type="button" class="inv-mini-btn" data-act="opa-exposicao" data-g="${k}"${off}>${ROTULO_EXPOSICAO[k]}${TVOP.EXPOSICOES[k] ? ' · +' + TVOP.EXPOSICOES[k] + '%' : ''}</button>`).join('')}</div>
        <label class="ox-lb">Anotação da exposição (opcional)<input type="text" data-opa-nota maxlength="120" placeholder="O que expôs o personagem"${off}></label>` : '<p class="hub-hint">Só o mestre registra exposição ao Outro Lado.</p>';
      const lista = alt.map(x => `<li><b>${esc(x.nome)}</b><small>NEX ${x.nex}%${x.elemento ? ' · ' + esc(nomeElemento(x.elemento)) : ''} · ${esc(LIVRO.sah)}, p. ${x.pag}</small><p>${esc(x.resumo)}</p></li>`).join('');
      const hist = a.historico.slice(-30).reverse().map(h => `<li><span>${esc(ROTULO_EXPOSICAO[h.tipo] || h.tipo)}${h.nota ? ': ' + esc(h.nota) : ''}</span><b>${h.delta >= 0 ? '+' : ''}${h.delta}% → ${h.nex}%</b></li>`).join('');
      return `<section class="opa-nex" aria-label="NEX e Outro Lado"><header class="opa-prox-h"><b>NEX ${a.nex}%</b><small>${esc(afTxt)}</small>`
        + `<small>${seguinte ? 'Próximo marco de NEX: ' + seguinte + '%' : 'Todos os marcos de NEX alcançados'}</small></header>`
        + `<p class="hub-hint">O nível manda nos poderes e pré-requisitos; o NEX mede o quanto o Outro Lado já mudou o personagem. Aprender ritual soma o círculo dele ao NEX.</p>${botoes}`
        + `${lista ? `<div class="hub-label">Alterações em vigor</div><ul class="opa-alts">${lista}</ul>` : ''}`
        + `${hist ? `<details class="opa-feitas"><summary>Histórico de NEX (${a.historico.length})</summary><ul>${hist}</ul></details>` : ''}</section>`;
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

    /* Ficha ainda sem sistema: o jogador escolhe. Por enquanto só existe Ordem Paranormal. */
    function renderEscolhaSistema(dis){
      return `<div class="opa-sistemas" role="group" aria-label="Escolha o sistema da ficha">
        <h3 class="opa-sis-t">Escolha o sistema da ficha</h3>
        <button type="button" class="opa-sis" data-act="opa-iniciar" ${dis || ''}><img class="opa-sis-logo" src="op-logo.png" alt=""><span><b>Ordem Paranormal</b><small>Ficha automática: criação guiada e níveis 1 a 20</small></span></button>
        <p class="opa-sis-breve">Novos sistemas em breve.</p></div>`;
    }

    return { renderCriacao, renderProximoNivel, renderRegras, renderEscolhaSistema, renderPoderes, renderRituais, renderNex };
  }

  return { criar };
});
