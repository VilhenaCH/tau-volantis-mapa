/* Tau Volantis · Ordem Paranormal: tela de itens da ficha (só gera HTML em texto; não mexe no DOM nem no Firebase).
   Carrega no navegador como window.TVOPUiItens e no Node (testes) via require.
   Uso: const ui = TVOPUiItens.criar({ esc, ic }); ui.renderItens(card, estado, dis, { ferimentos, poderes }).
   Os botões usam data-act="opi-*"; quem trata o clique é o app (hubAction). Todo texto que vem da ficha passa por esc(). */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory(require('./op-itens.js'));
  else root.TVOPUiItens = factory(root.TVOPItens);
})(typeof self !== 'undefined' ? self : this, function(I){
  'use strict';

  const NOME_ELEM = { sangue: 'Sangue', morte: 'Morte', conhecimento: 'Conhecimento', energia: 'Energia', medo: 'Medo' };
  const NOME_ATR = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' };
  const NOME_ALC = { curto: 'curto', medio: 'médio', longo: 'longo', extremo: 'extremo' };
  const NOME_PROF = { simples: 'simples', tatica: 'tática', pesada: 'pesada' };
  const NOME_MAO = { leve: 'leve', uma: 'uma mão', duas: 'duas mãos' };
  const semAcento = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const LIVRO = { livro: 'Livro de Regras', sah: 'Sobrevivendo ao Horror' };
  const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const esp = n => String(n).replace('.', ',');
  const mult = c => (c[0] < 20 ? c[0] + '/' : '') + '×' + c[1];

  function criar(deps){
    const esc = deps.esc, ic = deps.ic;

    const catChip = (c, favorita) => `<span class="opi-cat c${Math.min(c, 4)}" title="Categoria ${I.romano(c)}${favorita ? ' (arma favorita: categoria reduzida)' : ''}">${I.romano(c)}</span>`;

    /* linha de dados da arma: dano, crítico, alcance, proficiência */
    function statsArma(r, inst){
      const dano = inst && inst.maos === 2 && r.danoDuas ? r.danoDuas : r.dano;
      return [dano + (r.danoDuas && !(inst && inst.maos === 2) ? ' (' + r.danoDuas + ' a duas mãos)' : ''), mult(r.crit), r.alc ? 'alcance ' + NOME_ALC[r.alc] : '', r.dtipo, NOME_PROF[r.prof], NOME_MAO[r.mao]].filter(Boolean).join(' · ');
    }
    const fonteTxt = r => LIVRO[r.fonte] + ', p. ' + r.pag;

    function resumoPatente(card, opi, o){
      const pat = I.patenteDe(opi.pp), red = I.reducaoFavorita(o.poderes), uso = I.contagemPorCategoria(opi.itens, red, opi.fav).usado;
      const avisos = I.avisosPatente(opi.itens, opi.pp, red, opi.fav);
      const forca = num(card.attributes && card.attributes.for);
      const carga = I.carga(forca, opi.itens), maos = I.maosUsadas(opi.itens);
      const pct = Math.min(100, Math.round(carga.usado / Math.max(1, carga.cap) * 100));
      const prox = I.PATENTES.find(p => p.pp > opi.pp);
      return `<div class="opi-sum">
        <div class="opi-pat"><div><b>${esc(pat.nome)}</b><small>Crédito ${esc(pat.credito)}${prox ? ' · próxima patente com ' + prox.pp + ' PP' : ''}</small></div>
          <div class="opi-pp"><small>Prestígio</small><b>${esc(String(opi.pp))}</b></div></div>
        <div class="opi-ppbtn" role="group" aria-label="Pontos de prestígio">${I.PP_EVENTOS.map(e => `<button type="button" class="inv-mini-btn" data-act="opi-pp" data-d="${e[1]}" ${o.disM}>${esc(e[0])} ${e[1] > 0 ? '+' : '−'}${Math.abs(e[1])}</button>`).join('')}
          <button type="button" class="inv-mini-btn" data-act="opi-pp" data-d="-1" ${o.disM} aria-label="Tirar 1 ponto de prestígio">−1</button><button type="button" class="inv-mini-btn" data-act="opi-pp" data-d="1" ${o.disM} aria-label="Dar 1 ponto de prestígio">+1</button></div>
        <div class="opi-lim" role="group" aria-label="Itens da Ordem por categoria">${[0, 1, 2, 3].map(i => `<span class="opi-lim-c${uso[i] > pat.limites[i] ? ' warn' : ''}"><small>Cat. ${I.romano(i + 1)}</small><b>${uso[i]}/${pat.limites[i]}</b></span>`).join('')}</div>
        ${avisos.length ? `<p class="opi-warn" role="status">${avisos.map(a => 'Categoria ' + I.romano(a.cat) + ': ' + a.usado + ' ' + (a.usado === 1 ? 'item' : 'itens') + ', a patente permite ' + a.limite + '.').join(' ')} A Ordem decide; a ficha só avisa.</p>` : ''}
        <div class="opi-carga"><div class="opi-carga-t"><span>Carga</span><b>${esp(carga.usado)} / ${carga.cap} espaços</b></div>
          <div class="opi-bar${carga.sobrecarregado ? ' warn' : ''}" aria-hidden="true"><i style="width:${pct}%"></i></div>
          ${carga.sobrecarregado ? `<p class="opi-warn" role="status">Sobrecarregado: −5 na Defesa e em Acrobacia, Crime e Furtividade, −3 m de deslocamento.${carga.passouDoMaximo ? ' Passou do máximo de ' + carga.maximo + ' espaços.' : ''}</p>` : ''}
          ${maos > 2 ? `<p class="opi-warn" role="status">Mãos ocupadas: ${maos} de 2. Guarde algum item.</p>` : ''}</div>
      </div>`;
    }

    function linhaItem(inst, opi, o){
      const r = I.refDe(inst), uid = esc(inst.uid), aberto = o.estado.open === inst.uid;
      const fav = opi.fav === inst.uid, cat = I.categoriaDe(inst, fav ? o.reducao : 0);
      const nome = I.nomeDe(inst) + (inst.elemento ? ' · ' + (NOME_ELEM[inst.elemento] || '') : '');
      const meta = [r && r.tipo === 'arma' ? statsArma(r, inst) : '', esp(I.espacoDe(inst)) + (I.espacoDe(inst) === 1 ? ' espaço' : ' espaços'), inst.qtd > 1 ? '×' + inst.qtd : '', inst.origem === 'avulso' ? 'avulso' : ''].filter(Boolean).join(' · ');
      const equipavel = r && (r.tipo === 'arma' || r.escudo), vestivel = r && r.tipo === 'protecao' && !r.escudo;
      const eq = inst.equip === 'maos' ? 'empunhado' : inst.equip === 'vestido' ? 'vestido' : '';
      const mods = (inst.mods || []).map(m => `<span class="opi-mod">${esc(I.MODS[m] ? I.MODS[m].nome : m)}</span>`).join('');
      let html = `<div class="opi-it${eq ? ' on' : ''}" data-id="${uid}"><div class="op-atk-top"><div><b>${esc(nome)}</b> ${catChip(cat, fav)}${fav ? '<span class="opi-fav" title="Arma favorita">★</span>' : ''}
        <small>${esc(meta)}</small>${r && r.resumo && r.tipo !== 'arma' ? `<small>${esc(r.resumo)}</small>` : ''}${inst.livre && inst.livre.nota ? `<small>${esc(inst.livre.nota)}</small>` : ''}</div>
        ${eq ? `<span class="opi-state">${eq}</span>` : ''}</div>${mods ? `<div class="opi-mods">${mods}</div>` : ''}
        <div class="inv-item-actions">${equipavel ? `<button type="button" class="inv-mini-btn ${eq ? '' : 'primary'}" data-act="opi-equip" data-id="${uid}" data-v="${eq ? '' : 'maos'}" ${o.dis}>${eq ? 'Guardar' : 'Empunhar'}</button>` : ''}
          ${vestivel ? `<button type="button" class="inv-mini-btn ${eq ? '' : 'primary'}" data-act="opi-equip" data-id="${uid}" data-v="${eq ? '' : 'vestido'}" ${o.dis}>${eq ? 'Tirar' : 'Vestir'}</button>` : ''}
          <button type="button" class="inv-mini-btn" data-act="opi-more" data-id="${uid}" aria-expanded="${aberto}">${aberto ? 'Fechar' : 'Detalhes'}</button></div>`;
      if(aberto) html += detalhes(inst, r, opi, o);
      return html + '</div>';
    }

    function detalhes(inst, r, opi, o){
      const uid = esc(inst.uid);
      let h = `<div class="opi-det">`;
      if(r){
        h += `<p class="hub-hint">${esc(r.resumo || '')}${r.aConferir ? ' (a conferir no livro)' : ''} <em>${esc(fonteTxt(r))}</em></p>`;
        const lista = I.modsDe(r).filter(m => m !== 'compensador' || r.auto || (inst.mods || []).includes('ferrolho-automatico'));
        if(lista.length) h += `<div class="hub-label">Modificações (+1 categoria cada)</div><div class="opi-modlist">${lista.map(m => `<button type="button" class="ox-chip" data-act="opi-mod" data-id="${uid}" data-m="${esc(m)}" aria-pressed="${(inst.mods || []).includes(m)}" title="${esc(I.MODS[m].resumo)}" ${o.dis}>${esc(I.MODS[m].nome)}</button>`).join('')}</div>`
          + (inst.mods || []).map(m => `<p class="ox-fx"><b>${esc(I.MODS[m].nome)}</b> ${esc(I.MODS[m].resumo)}</p>`).join('');
      }
      if(r && r.tipo === 'arma'){
        if(r.danoDuas || r.penDuasMaos) h += `<label class="check-row"><input type="checkbox" data-act="opi-maos" data-id="${uid}" ${inst.maos === 2 ? 'checked' : ''} ${o.dis}> Empunhar com as duas mãos${r.penDuasMaos ? ' (anula o −1d20)' : ''}</label>`;
        h += `<button type="button" class="inv-mini-btn${opi.fav === inst.uid ? ' primary' : ''}" data-act="opi-fav" data-id="${uid}" aria-pressed="${opi.fav === inst.uid}" ${o.dis}>${opi.fav === inst.uid ? '★ Arma favorita' : '☆ Marcar como arma favorita'}</button>`
          + (o.reducao ? '' : '<p class="hub-hint">A favorita só baixa a categoria com os poderes do Aniquilador (A Favorita, Técnica Secreta, Máquina de Matar).</p>');
        if(r.municao){
          const muns = opi.itens.filter(x => x.ref === r.municao);
          h += `<div class="hub-label">Munição carregada</div>` + (muns.length ? `<div class="opi-modlist"><button type="button" class="ox-chip" data-act="opi-municao" data-id="${uid}" data-m="" aria-pressed="${!inst.municao}" ${o.dis}>Comum</button>${muns.map(m => `<button type="button" class="ox-chip" data-act="opi-municao" data-id="${uid}" data-m="${esc(m.uid)}" aria-pressed="${inst.municao === m.uid}" ${o.dis}>${esc(I.nomeDe(m))}${(m.mods || []).length ? ' · ' + esc(m.mods.map(x => I.MODS[x].nome).join(', ')) : ''}</button>`).join('')}</div>` : `<p class="hub-hint">Adicione ${esc(I.porId(r.municao).nome.toLowerCase())} na aba Itens para escolher uma munição modificada.</p>`);
        }
      }
      h += `<div class="ox-two"><div class="ox-lb"><span>Quantidade</span><span class="opi-qtd"><button type="button" class="die-btn" data-act="opi-qtd" data-id="${uid}" data-d="-1" ${o.dis} aria-label="Diminuir quantidade">−</button><b>${inst.qtd}</b><button type="button" class="die-btn" data-act="opi-qtd" data-id="${uid}" data-d="1" ${o.dis} aria-label="Aumentar quantidade">+</button></span></div>
        <label class="ox-lb"><span>Veio de</span><button type="button" class="inv-mini-btn" data-act="opi-origem" data-id="${uid}" ${o.dis}>${inst.origem === 'avulso' ? 'Fora da Ordem (não conta na patente)' : 'Ordem (conta na patente)'}</button></label></div>`;
      h += `<textarea data-bind="card.opi.itens.${opi.itens.indexOf(inst)}.nota" data-sheet rows="2" placeholder="Anotação do item" aria-label="Anotação do item" ${o.dis}>${esc(inst.nota || '')}</textarea>
        <button type="button" class="inv-mini-btn danger" data-act="opi-del" data-id="${uid}" ${o.dis}>${ic('close', 16)} Remover item</button></div>`;
      return h;
    }

    function seletor(card, opi, o){
      const st = o.estado, q = semAcento(st.q), tipo = st.tipo || 'arma';
      const itens = I.CATALOGO.filter(x => x.tipo === tipo && (!q || semAcento(x.nome).indexOf(q) >= 0));
      const chips = I.TIPOS.map(t => `<button type="button" class="ox-chip" data-act="opi-tipo" data-t="${t[0]}" aria-pressed="${t[0] === tipo}">${t[1]}</button>`).join('');
      const linha = x => {
        const botao = x.elementos
          ? `<div class="opi-els" role="group" aria-label="Elemento">${x.elementos.map(e => `<button type="button" class="inv-mini-btn" data-act="opi-add" data-ref="${esc(x.id)}" data-el="${e}" ${o.dis}>${esc(NOME_ELEM[e])}</button>`).join('')}</div>`
          : `<button type="button" class="inv-mini-btn primary" data-act="opi-add" data-ref="${esc(x.id)}" ${o.dis}>${ic('plus', 16)} Adicionar</button>`;
        return `<div class="opi-cat-row"><div><b>${esc(x.nome)}</b> ${catChip(x.cat)}<small>${esc([x.tipo === 'arma' ? statsArma(x) : '', esp(x.esp) + (x.esp === 1 ? ' espaço' : ' espaços'), fonteTxt(x)].filter(Boolean).join(' · '))}</small>${x.resumo ? `<small>${esc(x.resumo)}</small>` : ''}</div>${botao}</div>`;
      };
      return `<div class="opi-pick"><input type="text" inputmode="search" data-bind="hub.opiQ" data-rerender value="${esc(st.q || '')}" placeholder="Buscar item" aria-label="Buscar item" enterkeyhint="search">
        <div class="ox-filters" role="group" aria-label="Tipo de item">${chips}</div>
        ${itens.map(linha).join('') || '<p class="hub-hint">Nenhum item com esse nome neste tipo.</p>'}
        <div class="hub-label">Item livre</div><p class="hub-hint">Para o que não está no catálogo: item amaldiçoado, achado, feito em casa.</p>
        <input type="text" data-bind="hub.opiLn" value="${esc(st.ln || '')}" placeholder="Nome do item" aria-label="Nome do item livre" maxlength="60" ${o.dis}>
        <div class="ox-two"><label class="ox-lb">Categoria<select data-bind="hub.opiLc" data-num ${o.dis}>${[0, 1, 2, 3, 4].map(c => `<option value="${c}"${Number(st.lc || 0) === c ? ' selected' : ''}>${I.romano(c)}</option>`).join('')}</select></label>
          <label class="ox-lb">Espaços<input type="number" min="0" max="99" step="0.5" inputmode="decimal" data-bind="hub.opiLe" data-num value="${esc(String(st.le == null ? 1 : st.le))}" ${o.dis}></label></div>
        <button type="button" class="inv-mini-btn" data-act="opi-livre" ${o.dis}>${ic('plus', 16)} Adicionar item livre</button></div>`;
    }

    function ferimentos(opi, o){
      const lista = opi.ferim.map((f, i) => `<div class="opi-fer"><span><b>${esc(NOME_ATR[f.attr])}</b>: −1d20 nos testes${f.attr === 'vig' ? ' e −1 PV máximo por nível' : ''}</span>
        <button type="button" class="inv-mini-btn" data-act="opi-fer-del" data-i="${i}" ${o.dis} aria-label="Curar ferimento de ${esc(NOME_ATR[f.attr])}">Curar</button></div>`).join('');
      return `<div class="ox-hd"><h3>Ferimentos debilitantes</h3></div>
        <p class="hub-hint">Regra opcional (Sobrevivendo ao Horror, p. 105): ao falhar na Fortitude contra dano massivo, em vez de cair a 0 PV sorteia-se um atributo. 6 é só um ferimento superficial.</p>
        ${lista || '<p class="hub-hint">Nenhum ferimento.</p>'}
        <div class="inv-item-actions"><button type="button" class="inv-mini-btn primary" data-act="opi-fer-roll" ${o.dis}>${ic('dice', 16)} Sofrer ferimento (1d6)</button></div>
        <div class="ox-filters" role="group" aria-label="Ferimento em um atributo escolhido pelo mestre">${['agi', 'for', 'int', 'pre', 'vig'].map(a => `<button type="button" class="ox-chip" data-act="opi-fer-add" data-a="${a}" ${o.disM}>+ ${esc(NOME_ATR[a])}</button>`).join('')}</div>`;
    }

    /* card: a ficha; estado: { open, pick, tipo, q, ln, lc, le }; dis: 'disabled' ou ''; regras: { ferimentos: bool, poderes: [ids], mestre: bool (false desliga prestígio e ferimento escolhido) } */
    function renderItens(card, estado, dis, regras){
      const opi = I.normalizar(card && card.opi), r = regras || {};
      const o = { estado: estado || {}, dis: dis || '', disM: (dis || r.mestre === false) ? 'disabled' : '', reducao: I.reducaoFavorita(r.poderes) };
      o.poderes = r.poderes;
      let html = resumoPatente(card, opi, o);
      html += `<div class="ox-hd"><h3>Itens</h3><small>${opi.itens.length}</small></div>`;
      html += opi.itens.map(i => linhaItem(i, opi, o)).join('') || '<p class="hub-hint">Nenhum item ainda. Adicione abaixo o que a Ordem forneceu.</p>';
      html += `<div class="ox-more"><button type="button" class="ox-more-btn" data-act="opi-pick" aria-expanded="${!!o.estado.pick}">${ic(o.estado.pick ? 'minus' : 'plus', 16)} ${o.estado.pick ? 'Fechar catálogo' : 'Adicionar item'}</button>${o.estado.pick ? seletor(card, opi, o) : ''}</div>`;
      if(r.ferimentos || opi.ferim.length) html += ferimentos(opi, o);
      return html;
    }

    return { renderItens };
  }

  return { criar };
});
