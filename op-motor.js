/* Tau Volantis · Ordem Paranormal: motor de regras da ficha automática (lógica pura, sem DOM nem Firebase).
   Carrega no navegador como window.TVOP e no Node (testes) via require.
   Só existem PV, PD, nível e NEX. Nível n equivale ao NEX 5n%; PV/PD recalculam sempre a partir dos atributos atuais,
   então um aumento de Vigor ou Presença vale retroativamente. */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory(require('./op-classes.js'), require('./op-origens.js'), require('./op-poderes.js'), require('./op-trilhas.js'), require('./op-rituais.js'), require('./op-paranormal.js'));
  else root.TVOP = factory(root.TVOPClasses, root.TVOPOrigens, root.TVOPPoderes, root.TVOPTrilhas, root.TVOPRituais, root.TVOPParanormal);
})(typeof self !== 'undefined' ? self : this, function(TVOPClasses, TVOPOrigens, TVOPPoderes, TVOPTrilhas, TVOPRituais, TVOPParanormal){
  'use strict';

  const NIVEL_MAX = 20;

  function classeDe(id){
    const c = TVOPClasses.CLASSES[id];
    if(!c) throw new Error('Classe desconhecida: ' + id);
    return c;
  }

  function checarNivel(n){
    if(!Number.isInteger(n) || n < 1 || n > NIVEL_MAX) throw new Error('Nível inválido: ' + n + ' (use de 1 a ' + NIVEL_MAX + ')');
    return n;
  }

  /* PV = base + VIG + (nível - 1) x (porNível + VIG) */
  function pvMax(classe, nivel, vig){
    const c = classeDe(classe); checarNivel(nivel);
    return c.pv.base + vig + (nivel - 1) * (c.pv.porNivel + vig);
  }

  /* PD = base + PRE + (nível - 1) x (porNível + PRE) */
  function pdMax(classe, nivel, pre){
    const c = classeDe(classe); checarNivel(nivel);
    return c.pd.base + pre + (nivel - 1) * (c.pd.porNivel + pre);
  }

  /* Tabela 1.2: o limite de PD gasto por turno é o nível. */
  function limitePD(nivel){
    return TVOPClasses.LIMITE_PD[checarNivel(nivel) - 1];
  }

  /* ---------- estado do personagem (card.auto) ----------
     Todas as funções abaixo são puras: recebem um Auto e devolvem outro, nunca mudam o que receberam. */

  const clone = o => JSON.parse(JSON.stringify(o));

  function novoAuto(){
    return {
      v: 1, classe: '', origem: '', nivel: 1, nex: 0,
      base: { agi: 1, for: 1, int: 1, pre: 1, vig: 1 },
      treino: {}, escolhas: [], historico: [],
      criacao: { passo: 'conceito', concluida: false, conceito: '', periciasClasse: [], periciasOrigem: [] }
    };
  }

  /* ---------- normalizar: o auto que volta do Firebase ou de uma ficha danificada ----------
     O Realtime Database não guarda [] nem {}, então treino, escolhas e as listas de perícias da criação somem ao recarregar;
     e uma ficha editada à mão pode trazer número em texto, classe inexistente ou lixo. normalizar devolve sempre um Auto
     completo e válido (cópia nova, idempotente, nunca lança); um auto saudável sai igual ao que entrou. Toda função do motor
     que recebe um Auto passa por aqui primeiro. */

  const GRAUS = ['trained', 'veteran', 'expert'];
  const lista = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
  const textos = v => lista(v).filter(x => typeof x === 'string');
  const idsDePericia = v => textos(v).filter(p => TVOPClasses.PERICIAS.some(x => x.id === p));

  function inteiro(v, min, max, padrao){
    if(v == null || (typeof v === 'string' && !v.trim())) return padrao;
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.trunc(n))) : padrao;
  }

  function normalizar(auto){
    const o = auto && typeof auto === 'object' && !Array.isArray(auto) ? auto : {};
    const b = o.base && typeof o.base === 'object' ? o.base : {};
    const t = o.treino && typeof o.treino === 'object' ? o.treino : {};
    const c = o.criacao && typeof o.criacao === 'object' ? o.criacao : {};
    const base = {}, treino = {};
    TVOPClasses.ATRIBUTOS.forEach(a => { base[a] = inteiro(b[a], 0, 5, 1); });
    TVOPClasses.PERICIAS.forEach(p => { if(GRAUS.includes(t[p.id])) treino[p.id] = t[p.id]; });
    const escolhas = lista(o.escolhas).filter(e => e && typeof e === 'object' && typeof e.marco === 'string' && e.marco).map(e => ({
      marco: e.marco,
      valor: e.valor && typeof e.valor === 'object' ? textos(e.valor) : (typeof e.valor === 'string' ? e.valor : String(e.valor == null ? '' : e.valor))
    }));
    const historico = lista(o.historico).filter(h => h && typeof h === 'object' && typeof h.tipo === 'string').slice(-300).map(h => {
      const x = { tipo: h.tipo.slice(0, 20), delta: inteiro(h.delta, -99, 99, 0), nex: inteiro(h.nex, 0, 99, 0), nota: typeof h.nota === 'string' ? h.nota.slice(0, 120) : '' };
      if(typeof h.ritual === 'string') x.ritual = h.ritual.slice(0, 60);
      return x;
    });
    return {
      v: 1,
      classe: typeof o.classe === 'string' && Object.prototype.hasOwnProperty.call(TVOPClasses.CLASSES, o.classe) ? o.classe : '',
      origem: typeof o.origem === 'string' && TVOPOrigens.porId(o.origem) ? o.origem : '',
      nivel: inteiro(o.nivel, 1, NIVEL_MAX, 1),
      nex: inteiro(o.nex, 0, 99, 0),
      base, treino, escolhas, historico,
      criacao: {
        passo: PASSOS.includes(c.passo) ? c.passo : 'conceito',
        concluida: !!c.concluida,
        conceito: typeof c.conceito === 'string' ? c.conceito : '',
        periciasClasse: idsDePericia(c.periciasClasse),
        periciasOrigem: idsDePericia(c.periciasOrigem)
      }
    };
  }

  /* Procura um marco pelo id ("n4-atributo") na classe; null se não existir. */
  function acharMarco(classe, id){
    const m = /^n(\d+)-/.exec(String(id));
    const n = m ? Number(m[1]) : 0;
    const lista = n >= 1 && n <= NIVEL_MAX ? classeDe(classe).marcos[n] : [];
    return lista.find(x => x.id === id) || null;
  }

  /* Atributos de hoje: base mais cada aumento de nível já escolhido (recebe um Auto já normalizado). */
  function atributosDe(auto){
    const r = Object.assign({}, auto.base);
    auto.escolhas.forEach(e => {
      const m = auto.classe ? acharMarco(auto.classe, e.marco) : null;
      if(m && m.tipo === 'atributo' && TVOPClasses.ATRIBUTOS.includes(e.valor)) r[e.valor] += 1;
    });
    itens(auto).forEach(i => i.item.efeitos.forEach(ef => { if(ef.t === 'atributo') r[ef.a] += ef.v; }));
    return r;
  }
  const atributosAtuais = auto => atributosDe(normalizar(auto));

  function marcosDoNivel(classe, nivel){
    const c = classeDe(classe);
    return c.marcos[checarNivel(nivel)].slice();
  }

  /* ---------- poderes, trilhas e efeitos (fase 2) ----------
     Cada escolha de poder, trilha ou versatilidade concede um "item": um poder do catálogo ou uma habilidade de trilha.
     escolhas guarda, além de {marco, valor}, duas anotações que ficam coladas ao marco do item:
       "<marco>/sub"    a escolha que o item pede depois (perícias, elemento, opção...);
       "<marco>/treino" o que "treino ou +2" fez na hora: "acrobacia:novo" (treinou) ou "acrobacia:ja" (já era treinada, vira +2). */

  const SUB = '/sub', REG = '/treino';
  const BONUS_TREINO = 2;
  const NUMERO = { 1: 'uma', 2: 'duas' };
  const norm = v => (typeof v === 'string' ? v.trim() : '');
  const nomeDaClasse = id => (TVOPClasses.CLASSES[id] || {}).nome || id;

  function itemDe(marco, valor){
    if(marco.tipo === 'poder'){ const p = TVOPPoderes.porId(valor); return p ? { tipo: 'poder', item: p } : null; }
    if(marco.tipo === 'trilha'){ const t = TVOPTrilhas.porId(valor); return t ? { tipo: 'habilidade', trilha: t, item: t.habilidades[0] } : null; }
    if(marco.tipo === 'habilidade-trilha'){
      const h = TVOPTrilhas.habilidade(valor);
      return h ? { tipo: 'habilidade', trilha: TVOPTrilhas.porId(valor.split('.')[0]), item: h } : null;
    }
    if(marco.tipo === 'versatilidade'){
      const i = valor.indexOf(':'), k = valor.slice(0, i), id = valor.slice(i + 1);
      if(k === 'poder') return itemDe({ tipo: 'poder' }, id);
      if(k === 'trilha') return itemDe({ tipo: 'trilha' }, id);
    }
    return null;
  }

  /* Itens concedidos pelas escolhas de um Auto já normalizado, na ordem em que foram escolhidos. Texto livre antigo é ignorado. */
  function itens(auto){
    const r = [];
    if(!auto.classe) return r;
    auto.escolhas.forEach(e => {
      if(e.marco.includes('/') || typeof e.valor !== 'string') return;
      const tr = RE_TRANSCENDER.exec(e.marco), par = tr ? TVOPParanormal.porId(e.valor) : null;
      if(par){
        const segunda = !par.repetivel && r.some(i => i.tipo === 'paranormal' && i.item.id === par.id);
        r.push({ tipo: 'paranormal', marco: e.marco, nivel: nivelDoNex(Number(tr[1])), segunda, item: Object.assign({}, par, { efeitos: par.efeitos.concat(segunda ? par.efeitosAfinidade : []) }) });
        return;
      }
      const m = acharMarco(auto.classe, e.marco);
      const it = m ? itemDe(m, e.valor) : null;
      if(it) r.push(Object.assign({ marco: e.marco, nivel: m.nivel }, it));
    });
    return r;
  }
  const itensDe = auto => itens(normalizar(auto));

  const trilhaEscolhida = auto => { const i = itens(auto).find(x => x.tipo === 'habilidade' && (acharMarco(auto.classe, x.marco) || {}).tipo === 'trilha'); return i ? i.trilha : null; };

  function registrarTreino(r, id){
    if(r.treino[id]) return id + ':ja';
    r.treino[id] = 'trained';
    return id + ':novo';
  }
  function anotar(r, marco, registro){
    const e = r.escolhas.find(x => x.marco === marco + REG);
    if(e) e.valor = e.valor.concat(registro); else r.escolhas.push({ marco: marco + REG, valor: [registro] });
  }
  /* Efeitos que acontecem uma vez, na hora de ganhar o item (hoje: treino ou +2). */
  function conceder(r, marco, item){
    (item.efeitos || []).forEach(ef => { if(ef.t === 'treinoOuBonus') anotar(r, marco, registrarTreino(r, ef.id)); });
  }

  /* As habilidades de trilha dos níveis 8, 13 e 20 chegam sozinhas, desde que a trilha esteja escolhida. */
  function concederHabilidades(r){
    const t = trilhaEscolhida(r);
    if(!t) return;
    const c = classeDe(r.classe);
    for(let n = 1; n <= r.nivel; n++){
      c.marcos[n].forEach(m => {
        if(m.tipo !== 'habilidade-trilha' || r.escolhas.some(e => e.marco === m.id)) return;
        const h = t.habilidades.find(x => x.nivel === m.nivel);
        if(!h) return;
        r.escolhas.push({ marco: m.id, valor: h.id });
        conceder(r, m.id, h);
      });
    }
  }

  const ROTULO_ESCOLHA = {
    pericias: e => 'escolha ' + (NUMERO[e.n] || e.n) + ' perícias', pericia: () => 'escolha a perícia', elemento: () => 'escolha o elemento',
    ritual: () => 'escolha o ritual', paranormal: () => 'escolha o poder paranormal', texto: e => 'informe ' + String(e.rotulo || 'a escolha').toLowerCase(),
    opcao: () => 'escolha uma opção'
  };

  /* Escolhas que o personagem ainda deve fazer (só avisam, nunca travam a ficha). A habilidade de trilha é automática e não aparece;
     o que o poder ou a habilidade pede depois (perícias, elemento...) aparece como "<marco>/sub". */
  function pendencias(auto){
    auto = normalizar(auto);
    if(!auto.classe) return [];
    const feitos = new Set(auto.escolhas.map(e => e.marco));
    const c = classeDe(auto.classe), r = [];
    for(let n = 1; n <= Math.min(auto.nivel, NIVEL_MAX); n++){
      c.marcos[n].forEach(m => { if(m.tipo !== 'habilidade-classe' && m.tipo !== 'habilidade-trilha' && !feitos.has(m.id)) r.push(m); });
    }
    itens(auto).forEach(i => {
      const esc = i.item.escolha;
      if(!esc || feitos.has(i.marco + SUB)) return;
      r.push({ id: i.marco + SUB, nivel: i.nivel, tipo: 'sub', de: i.marco, itemId: i.item.id, escolha: esc, rotulo: i.item.nome + ': ' + (ROTULO_ESCOLHA[esc.tipo] || (() => 'escolha'))(esc) });
    });
    pendenciasNex(auto).forEach(m => r.push(m));
    return r.map((m, k) => ({ m, k })).sort((a, b) => a.m.nivel - b.m.nivel || a.k - b.k).map(x => x.m);
  }

  /* O que o próximo nível traz; "depois" lista o que exige escolha nos dois níveis seguintes. null no nível 20. */
  function proximoNivel(auto){
    auto = normalizar(auto);
    if(!auto.classe || auto.nivel >= NIVEL_MAX) return null;
    const c = classeDe(auto.classe), n = auto.nivel + 1, at = atributosDe(auto), depois = [];
    for(let k = n + 1; k <= Math.min(n + 2, NIVEL_MAX); k++){
      c.marcos[k].forEach(m => { if(m.tipo !== 'habilidade-classe' && m.tipo !== 'habilidade-trilha') depois.push(m); });
    }
    return { nivel: n, pvGanho: c.pv.porNivel + at.vig, pdGanho: c.pd.porNivel + at.pre, limitePD: limitePD(n), marcos: c.marcos[n].slice(), depois };
  }

  /* Sobe um nível. O NEX não muda: ele mede a exposição e só o mestre mexe nele. */
  function subirNivel(auto){
    const r = normalizar(auto);
    if(!r.classe) throw new Error('Escolha a classe antes de subir de nível');
    if(r.nivel >= NIVEL_MAX) throw new Error('Nível máximo');
    r.nivel += 1;
    concederHabilidades(r);
    return r;
  }

  const nomeDaPericia = id => { const p = TVOPClasses.PERICIAS.find(x => x.id === id); return p ? p.nome : String(id); };

  function contextoDe(auto){
    return { atr: atributosDe(auto), treino: auto.treino, nivel: auto.nivel, poderes: itens(auto).filter(i => i.tipo === 'poder').map(i => i.item.id), nomePericia: nomeDaPericia };
  }

  function escolherPoder(auto, id){
    const t = norm(id);
    if(!t) throw new Error('Escolha um poder antes de confirmar');
    const p = TVOPPoderes.porId(t);
    if(!p) throw new Error('Poder desconhecido: ' + t);
    if(p.classe !== 'geral' && p.classe !== auto.classe) throw new Error(p.nome + ' não é poder de ' + nomeDaClasse(auto.classe));
    const ctx = contextoDe(auto);
    if(ctx.poderes.includes(p.id) && !p.repetivel) throw new Error('Você já tem ' + p.nome);
    const f = TVOPPoderes.faltas(p.pre, ctx);
    if(f.length) throw new Error(p.nome + ': falta ' + f.join(', '));
    return p;
  }

  function escolherTrilha(auto, id){
    const t = norm(id);
    if(!t) throw new Error('Escolha uma trilha antes de confirmar');
    const tr = TVOPTrilhas.porId(t);
    if(!tr) throw new Error('Trilha desconhecida: ' + t);
    if(tr.classe !== auto.classe) throw new Error(tr.nome + ' não é trilha de ' + nomeDaClasse(auto.classe));
    return tr;
  }

  function escolherVersatilidade(auto, valor){
    const t = norm(valor), i = t.indexOf(':'), k = t.slice(0, i), id = t.slice(i + 1);
    if(i < 0 || (k !== 'poder' && k !== 'trilha')) throw new Error('Escolha um poder ou uma trilha antes de confirmar');
    if(k === 'poder'){ escolherPoder(auto, id); return t; }
    const tr = escolherTrilha(auto, id);
    const propria = trilhaEscolhida(auto);
    if(propria && propria.id === tr.id) throw new Error('Essa é a sua própria trilha: escolha outra');
    return t;
  }

  /* Escolha secundária de um item ("<marco>/sub"). */
  function resolverSub(auto, marcoId, valor){
    const base = marcoId.slice(0, -SUB.length);
    const it = itens(auto).find(i => i.marco === base);
    if(!it) throw new Error('Escolha o poder ou a trilha antes: ainda não há nada para completar aqui');
    const esc = it.item.escolha;
    if(!esc) throw new Error(it.item.nome + ' não pede nenhuma escolha extra');
    if(auto.escolhas.some(e => e.marco === marcoId)) throw new Error('Escolha já feita');
    const r = clone(auto);
    let guardado, aprendeu = false;
    if(esc.tipo === 'pericias'){
      const lista = Array.isArray(valor) ? valor : [];
      if(lista.length !== esc.n) throw new Error('Escolha exatamente ' + (NUMERO[esc.n] || esc.n) + ' perícias');
      if(new Set(lista).size !== lista.length) throw new Error('Perícia repetida na escolha');
      lista.forEach(p => {
        if(!TVOPClasses.PERICIAS.some(x => x.id === p)) throw new Error('Perícia inválida: ' + p);
        const g = r.treino[p];
        if(!g) r.treino[p] = 'trained';
        else if(g === 'trained'){ if(auto.nivel < 7) throw new Error('Veterano só a partir do NEX 35% (nível 7)'); r.treino[p] = 'veteran'; }
        else if(g === 'veteran'){ if(auto.nivel < 14) throw new Error('Expert só a partir do NEX 70% (nível 14)'); r.treino[p] = 'expert'; }
        else throw new Error(nomeDaPericia(p) + ' já é expert e não sobe mais');
      });
      guardado = lista.slice();
    } else if(esc.tipo === 'pericia'){
      const p = norm(valor);
      if(!TVOPClasses.PERICIAS.some(x => x.id === p)) throw new Error('Escolha uma perícia');
      if((esc.exceto || []).includes(p)) throw new Error(it.item.nome + ' não vale para Luta e Pontaria');
      if(esc.treinada && !auto.treino[p]) throw new Error(nomeDaPericia(p) + ' precisa ser uma perícia treinada');
      const igual = itens(auto).some(i => i.item.id === it.item.id && i.marco !== base && auto.escolhas.some(e => e.marco === i.marco + SUB && e.valor === p));
      if(igual) throw new Error('Você já tem ' + it.item.nome + ' em ' + nomeDaPericia(p));
      guardado = p;
    } else if(esc.tipo === 'elemento'){
      const e = norm(valor);
      if(!TVOPPoderes.ELEMENTOS.some(x => x[0] === e)) throw new Error('Elemento inválido: ' + (e || 'vazio'));
      guardado = e;
    } else if(esc.tipo === 'ritual'){
      const id = norm(valor);
      if(it.item.id === 'ocu.ritual-predileto'){
        if(!rituaisDe(auto).some(x => x.id === id)) throw new Error('Escolha um ritual que você já conhece');
        guardado = id;
      } else {
        const int = atributosDe(auto).int;
        if(rituaisDe(auto).filter(x => x.via === 'paranormal').length >= int) throw new Error('Aprender Ritual: o limite é o seu Intelecto (' + int + (int === 1 ? ' ritual aprendido' : ' rituais aprendidos') + ' assim)');
        guardado = escolherRitual(auto, id, circuloDoPoder(auto.nex)).id;
        aprendeu = true;
      }
    } else if(esc.tipo === 'opcao'){
      const o = norm(valor);
      if(!(esc.opcoes || []).includes(o)) throw new Error('Opção inválida (use ' + (esc.opcoes || []).map(nomeDaPericia).join(' ou ') + ')');
      if(esc.efeito === 'treinoOuBonus') anotar(r, base, registrarTreino(r, o));
      guardado = o;
    } else {
      const t = norm(valor);
      if(!t) throw new Error('Escolha um valor antes de confirmar');
      guardado = t;
    }
    r.escolhas.push({ marco: marcoId, valor: guardado });
    if(aprendeu) aprenderRitual(r, TVOPRituais.porId(guardado));
    return r;
  }

  /* Resolve uma pendência. Atributo, grau de treinamento, poder, trilha e versatilidade são validados pelo livro
     (poder e trilha só do catálogo, com pré-requisitos); "<marco>/sub" resolve o que o item pediu depois. */
  function resolver(auto, marcoId, valor){
    auto = normalizar(auto);
    if(!auto.classe) throw new Error('Escolha a classe antes de resolver pendências');
    if(String(marcoId).endsWith(SUB)) return resolverSub(auto, String(marcoId), valor);
    if(/^nex\d+-/.test(String(marcoId))) return resolverNex(auto, String(marcoId), valor);
    const marco = acharMarco(auto.classe, marcoId);
    if(!marco) throw new Error('Marco desconhecido: ' + marcoId);
    if(marco.tipo === 'habilidade-classe') throw new Error('Esta habilidade é automática, não tem escolha');
    if(marco.tipo === 'habilidade-trilha') throw new Error('A habilidade de trilha é automática: ela chega com o nível, depois de escolher a trilha');
    if(marco.nivel > auto.nivel) throw new Error('Esse marco ainda não foi liberado (nível ' + marco.nivel + ')');
    if(auto.escolhas.some(e => e.marco === marcoId)) throw new Error('Escolha já feita');
    const r = clone(auto);
    let guardado;
    if(marco.tipo === 'atributo'){
      if(!TVOPClasses.ATRIBUTOS.includes(valor)) throw new Error('Atributo inválido: ' + valor);
      if(atributosDe(auto)[valor] >= 5) throw new Error('Atributo já está no máximo (5)');
      guardado = valor;
    } else if(marco.tipo === 'grau'){
      const lista = Array.isArray(valor) ? valor : [];
      if(!lista.length) throw new Error('Escolha pelo menos uma perícia');
      const max = classeDe(auto.classe).grauTreino + atributosDe(auto).int;
      if(lista.length > max) throw new Error('Escolha no máximo ' + max + ' perícias');
      if(new Set(lista).size !== lista.length) throw new Error('Perícia repetida na escolha');
      lista.forEach(p => {
        if(!TVOPClasses.PERICIAS.some(x => x.id === p)) throw new Error('Perícia inválida: ' + p);
        const g = auto.treino[p];
        if(g === 'expert') throw new Error(nomeDaPericia(p) + ' já é expert e não sobe mais');
        if(g !== 'trained' && g !== 'veteran') throw new Error(nomeDaPericia(p) + ' precisa ser uma perícia treinada');
        if(g === 'veteran' && marco.nivel < 14) throw new Error('Veterano só vira expert a partir do nível 14');
        r.treino[p] = g === 'trained' ? 'veteran' : 'expert';
      });
      guardado = lista.slice();
    } else if(marco.tipo === 'poder'){
      guardado = escolherPoder(auto, valor).id;
    } else if(marco.tipo === 'trilha'){
      guardado = escolherTrilha(auto, valor).id;
    } else if(marco.tipo === 'versatilidade'){
      guardado = escolherVersatilidade(auto, valor);
    } else if(marco.tipo === 'ritual'){
      guardado = escolherRitual(auto, valor, TVOPRituais.circuloMaxDoNivel(auto.nivel)).id;
    } else {
      const t = norm(valor);
      if(!t) throw new Error('Escolha um valor antes de confirmar');
      guardado = t;
    }
    r.escolhas.push({ marco: marcoId, valor: guardado });
    if(marco.tipo === 'ritual') aprenderRitual(r, TVOPRituais.porId(guardado));
    const novo = itemDe(marco, guardado);
    if(novo) conceder(r, marcoId, novo.item);
    if(marco.tipo === 'trilha') concederHabilidades(r);
    return r;
  }

  /* Somas dos itens: defesa, PV e PD extras, bônus de perícia. Depende do nível de hoje. */
  function efeitosDe(auto){
    auto = normalizar(auto);
    const e = { defesa: 0, pv: 0, pd: 0, pericias: {}, prof: {}, tanque: false, dano: { fogo: 0, cac: 0 }, golpePesado: false, artistaMarcial: false };
    const soma = (id, v) => { e.pericias[id] = (e.pericias[id] || 0) + v; };
    itens(auto).forEach(i => {
      const base = i.tipo === 'paranormal' ? Math.floor(auto.nex / 5) : auto.nivel;     // poder paranormal cresce com o NEX (de 5 em 5%), o resto com o nível
      i.item.efeitos.forEach(ef => {
        if(ef.t === 'defesa') e.defesa += ef.v;
        else if(ef.t === 'pericia') ef.ids.forEach(id => soma(id, ef.v));
        else if(ef.t === 'pv') e.pv += ef.nivel * Math.floor(base / (ef.cada || 1));
        else if(ef.t === 'pd') e.pd += (ef.fixo || 0) + (ef.nivel || 0) * Math.floor(base / (ef.cada || 1));
        else if(ef.t === 'prof') e.prof[ef.id] = true;
        else if(ef.t === 'tanque') e.tanque = true;
        else if(ef.t === 'dano') e.dano[ef.onde] = (e.dano[ef.onde] || 0) + ef.v;
        else if(ef.t === 'golpePesado') e.golpePesado = true;
        else if(ef.t === 'artistaMarcial') e.artistaMarcial = true;
      });
    });
    const nx = efeitosNex(auto);
    e.pd += nx.pd;
    Object.keys(nx.pericias).forEach(id => soma(id, nx.pericias[id]));
    auto.escolhas.forEach(x => {
      if(!x.marco.endsWith(REG) || !Array.isArray(x.valor)) return;
      x.valor.forEach(reg => { const [id, como] = String(reg).split(':'); if(como === 'ja') soma(id, BONUS_TREINO); });
    });
    return e;
  }

  /* Proficiências: armas simples todos têm; combatente começa com armas táticas e proteção leve, especialista com proteção leve (cap. 1).
     O resto vem de poderes (Armamento Pesado, Proteção Pesada, Ninja Urbano, Balística Avançada). */
  function proficienciasDe(auto){
    auto = normalizar(auto);
    const p = { simples: true };
    if(auto.classe === 'combatente'){ p.tatica = true; p['prot-leve'] = true; }
    else if(auto.classe === 'especialista') p['prot-leve'] = true;
    Object.assign(p, efeitosDe(auto).prof);
    return p;
  }
  /* Ids de poderes de classe, gerais e habilidades de trilha que a ficha tem (a arma favorita olha as do Aniquilador) */
  const idsDePoderes = auto => itens(normalizar(auto)).filter(i => i.tipo !== 'paranormal').map(i => i.item.id);

  /* Ferimentos Debilitantes (regra opcional): cada um de Vigor tira 1 PV máximo por nível. Aceita o formato que o Firebase devolve. */
  function ferimentosDeVigor(opi){
    const f = opi && opi.ferim;
    const l = Array.isArray(f) ? f : (f && typeof f === 'object' ? Object.keys(f).map(k => f[k]) : []);
    return l.filter(x => x && x.attr === 'vig').length;
  }

  /* O que a tela mostra ao escolher um marco: cada opção com "ok" e, se não cumpre, o motivo. */
  function opcoesDoMarco(auto, marcoId){
    auto = normalizar(auto);
    if(RE_TRANSCENDER.test(String(marcoId))) return { tipo: 'paranormal', itens: listaDeParanormais(auto, marcoId) };
    if(String(marcoId).endsWith(SUB)){
      const it = itens(auto).find(i => i.marco === String(marcoId).slice(0, -SUB.length));
      if(it && it.item.escolha && it.item.escolha.tipo === 'ritual'){
        if(it.item.id === 'ocu.ritual-predileto') return { tipo: 'ritual', teto: 4, itens: listaDeRituais(auto, 4, rituaisDe(auto).map(x => x.id)) };
        return { tipo: 'ritual', teto: circuloDoPoder(auto.nex), itens: listaDeRituais(auto, circuloDoPoder(auto.nex)) };
      }
      return null;
    }
    const marco = auto.classe ? acharMarco(auto.classe, marcoId) : null;
    if(!marco) return null;
    const ctx = contextoDe(auto), propria = trilhaEscolhida(auto);
    const poder = p => {
      const f = TVOPPoderes.faltas(p.pre, ctx), tem = ctx.poderes.includes(p.id) && !p.repetivel;
      return { id: p.id, nome: p.nome, classe: p.classe, fonte: p.fonte, pag: p.pag, resumo: p.resumo, preTxt: p.preTxt, custoPD: p.custoPD, aConferir: p.aConferir,
        repetivel: p.repetivel, ok: !f.length && !tem, motivo: tem ? 'Você já tem' : (f.length ? 'Falta ' + f.join(', ') : '') };
    };
    const trilha = t => ({ id: t.id, nome: t.nome, fonte: t.fonte, pag: t.pag, resumo: t.habilidades[0].resumo, habilidades: t.habilidades.map(h => ({ nome: h.nome, nex: h.nex, resumo: h.resumo })),
      ok: !(propria && propria.id === t.id) || marco.tipo !== 'versatilidade', motivo: propria && propria.id === t.id && marco.tipo === 'versatilidade' ? 'É a sua própria trilha' : '' });
    if(marco.tipo === 'ritual'){ const teto = TVOPRituais.circuloMaxDoNivel(auto.nivel); return { tipo: 'ritual', teto, itens: listaDeRituais(auto, teto) }; }
    if(marco.tipo === 'poder') return { tipo: 'poder', itens: TVOPPoderes.daClasse(auto.classe).map(poder) };
    if(marco.tipo === 'trilha') return { tipo: 'trilha', itens: TVOPTrilhas.daClasse(auto.classe).map(trilha) };
    if(marco.tipo === 'versatilidade') return { tipo: 'versatilidade', poderes: TVOPPoderes.daClasse(auto.classe).map(poder), trilhas: TVOPTrilhas.daClasse(auto.classe).map(trilha) };
    return { tipo: marco.tipo };
  }

  /* ---------- rituais, poderes paranormais e NEX (fase 3) ----------
     Nível (1 a 20) manda nos benefícios e pré-requisitos; o NEX (0 a 99%) só mede a exposição ao Outro Lado (Sobrevivendo ao Horror, p. 98-103).
     Marcadores novos em escolhas: "n<nível>-ritual..." (marco da classe), "extra-ritual-<n>" (ritual concedido por habilidade),
     "nex25-pericia", "nex35-atributo", "nex35-pericia", "nex50-elemento" e "nex<NEX>-transcender" (poder paranormal).
     O histórico guarda cada exposição: { tipo, delta, nex, nota }. */

  const EXPOSICOES = { branda: 0, moderada: 1, profunda: 2, total: 5 };
  const NEX_LIMITE = 99, HIST_MAX = 300;
  const RE_TRANSCENDER = /^nex(\d+)-transcender$/, RE_EXTRA = /^extra-ritual-\d+$/;
  const nivelDoNex = n => Math.ceil(n / 5);
  const idsDeNex = a => a.escolhas.reduce((m, e) => { m[e.marco] = e.valor; return m; }, {});
  const circuloDoPoder = nex => (nex >= 75 ? 3 : nex >= 45 ? 2 : 1);   // Aprender Ritual (poder paranormal, vale pelo NEX): até 2º círculo no NEX 45%, até 3º no 75%
  const ordinal = c => c + 'º círculo';

  function marcoRitual(auto, id){
    const m = auto.classe ? acharMarco(auto.classe, id) : null;
    return m && m.tipo === 'ritual' ? m : null;
  }

  /* Rituais que a ficha aprendeu: pelos marcos da classe, por Aprender Ritual e pelos extras. Ordem de aprendizado. */
  function rituaisDe(auto){
    auto = normalizar(auto);
    const r = [];
    auto.escolhas.forEach(e => {
      if(typeof e.valor !== 'string') return;
      const rit = TVOPRituais.porId(e.valor);
      if(!rit) return;
      if(marcoRitual(auto, e.marco)) r.push({ id: rit.id, ritual: rit, marco: e.marco, via: 'classe' });
      else if(RE_EXTRA.test(e.marco)) r.push({ id: rit.id, ritual: rit, marco: e.marco, via: 'extra' });
      else if(e.marco.endsWith(SUB)){
        const it = itens(auto).find(i => i.marco === e.marco.slice(0, -SUB.length));
        if(it && it.item.id === 'par.aprender-ritual') r.push({ id: rit.id, ritual: rit, marco: e.marco, via: 'paranormal' });
      }
    });
    return r;
  }

  /* Poderes paranormais escolhidos ao transcender, na ordem. "segunda" = o mesmo poder pela segunda vez (benefício de afinidade). */
  function paranormaisDe(auto){
    auto = normalizar(auto);
    const vistos = {}, r = [];
    auto.escolhas.forEach(e => {
      const m = RE_TRANSCENDER.exec(e.marco);
      const p = m && typeof e.valor === 'string' ? TVOPParanormal.porId(e.valor) : null;
      if(!p) return;
      vistos[p.id] = (vistos[p.id] || 0) + 1;
      r.push({ marco: e.marco, nex: Number(m[1]), poder: p, segunda: vistos[p.id] > 1 && !p.repetivel });
    });
    return r;
  }

  /* Afinidade: o elemento escolhido no NEX 50% passa a valer na primeira vez que a pessoa transcende depois disso. */
  function afinidadeDe(auto){
    auto = normalizar(auto);
    const e = auto.escolhas.find(x => x.marco === 'nex50-elemento');
    const elemento = e && TVOPParanormal.ELEMENTOS.some(x => x[0] === e.valor) ? e.valor : '';
    const ativa = !!elemento && paranormaisDe(auto).some(p => p.nex >= 50);
    return { elemento, ativa };
  }

  /* Quantos poderes paranormais DIFERENTES de cada elemento a ficha tem (Aprender Ritual vale pelo elemento do ritual). */
  function contagemElementos(auto){
    const vistos = new Set(), c = {};
    paranormaisDe(auto).forEach(p => {
      const chave = p.poder.repetivel ? p.marco : p.poder.id;
      if(vistos.has(chave)) return;
      vistos.add(chave);
      let el = p.poder.elemento;
      if(!el && p.poder.id === 'par.aprender-ritual'){
        const sub = auto.escolhas.find(x => x.marco === p.marco + SUB), r = sub ? TVOPRituais.porId(sub.valor) : null;
        if(r && r.elementos.length === 1 && r.elementos[0] !== 'medo') el = r.elementos[0];
      }
      if(el) c[el] = (c[el] || 0) + 1;
    });
    return c;
  }

  /* Alterações de NEX que valem hoje: as gerais e, depois da afinidade, as do elemento. */
  function alteracoesAtivas(auto){
    auto = normalizar(auto);
    return TVOPParanormal.alteracoesDe(auto.nex, afinidadeDe(auto).elemento);
  }

  function ritualPorId(id){
    const r = TVOPRituais.porId(norm(id));
    if(!r) throw new Error('Ritual desconhecido: ' + (norm(id) || 'vazio'));
    return r;
  }

  /* Valida um ritual a aprender. teto = círculo mais alto permitido; medo só entra por habilidade de trilha (ritual extra). */
  function escolherRitual(auto, id, teto, permitirMedo){
    const r = ritualPorId(id);
    if(r.medo && !permitirMedo) throw new Error(r.nome + ' é ritual de Medo: só se aprende por poder de trilha (use "ritual concedido")');
    if(r.circulo > teto) throw new Error(r.nome + ' é de ' + ordinal(r.circulo) + ' e você só alcança até o ' + ordinal(teto));
    if(rituaisDe(auto).some(x => x.id === r.id)) throw new Error('Você já conhece ' + r.nome);
    return r;
  }

  function somarNex(r, delta, tipo, nota, extra){
    const antes = r.nex;
    r.nex = Math.min(NEX_LIMITE, Math.max(0, antes + delta));
    r.historico.push(Object.assign({ tipo, delta: r.nex - antes, nex: r.nex, nota: String(nota || '').slice(0, 120) }, extra || {}));
    if(r.historico.length > HIST_MAX) r.historico.splice(0, r.historico.length - HIST_MAX);
  }

  /* Aprender um ritual expõe a pessoa ao Outro Lado: o NEX sobe o círculo do ritual (inclusive nos rituais iniciais). */
  const aprenderRitual = (r, rit) => somarNex(r, rit.circulo, 'ritual', rit.nome, { ritual: rit.id });

  function registrarExposicao(auto, tipo, nota){
    if(!Object.prototype.hasOwnProperty.call(EXPOSICOES, tipo)) throw new Error('Grau de exposição desconhecido: ' + tipo);
    const r = normalizar(auto);
    somarNex(r, EXPOSICOES[tipo], tipo, nota);
    return r;
  }

  /* O mestre acerta o NEX de uma vez (ex.: exposições repetidas, desconjuração). */
  function ajustarNex(auto, valor, nota){
    const n = valor == null || (typeof valor === 'string' && !valor.trim()) ? NaN : Number(valor);
    if(!Number.isFinite(n) || n < 0 || n > NEX_LIMITE) throw new Error('NEX inválido: use de 0 a ' + NEX_LIMITE);
    const v = Math.trunc(n);
    const r = normalizar(auto);
    if(v !== r.nex) somarNex(r, v - r.nex, 'ajuste', nota || 'ajuste do mestre');      // mesmo valor: nada a registrar
    return r;
  }

  /* Ritual concedido por uma habilidade de trilha (Saber Ampliado, Lâmina Maldita...) ou pelo mestre: sem teto de círculo. */
  function aprenderRitualExtra(auto, id){
    auto = normalizar(auto);
    if(!auto.classe) throw new Error('Escolha a classe antes de aprender rituais');
    const rit = escolherRitual(auto, id, 4, true);
    const r = clone(auto);
    let n = 1;
    while(r.escolhas.some(e => e.marco === 'extra-ritual-' + n)) n += 1;
    r.escolhas.push({ marco: 'extra-ritual-' + n, valor: rit.id });
    aprenderRitual(r, rit);
    return r;
  }

  function escolherParanormal(auto, marcoId, id){
    const t = norm(id);
    if(!t) throw new Error('Escolha um poder paranormal antes de confirmar');
    const p = TVOPParanormal.porId(t);
    if(!p) throw new Error('Poder paranormal desconhecido: ' + t);
    const m = RE_TRANSCENDER.exec(marcoId);
    if(!m || !TVOPParanormal.NEX_MARCOS.includes(Number(m[1]))) throw new Error('Marco de NEX desconhecido: ' + marcoId);
    if(auto.nex < Number(m[1])) throw new Error('Esse marco ainda não foi liberado (NEX ' + m[1] + '%)');
    const f = TVOPParanormal.faltas(p.pre, { contagem: contagemElementos(auto) });
    if(f.length) throw new Error(p.nome + ': falta ' + f.join(', '));
    const tem = paranormaisDe(auto).filter(x => x.poder.id === p.id).length;
    if(tem && !p.repetivel){
      const af = afinidadeDe(auto);
      if(!(af.ativa && p.elemento === af.elemento)) throw new Error('Você já tem ' + p.nome + (p.elemento ? ' (só se repete com afinidade com ' + TVOPParanormal.nomeElemento(p.elemento) + ')' : ''));
      if(tem > 1) throw new Error('Você já tem ' + p.nome + ' duas vezes');
    }
    return p;
  }

  /* Escolhas das alterações de NEX (perícia com -5, atributo, elemento) e do Transcender. */
  function resolverNex(auto, marcoId, valor){
    if(auto.escolhas.some(e => e.marco === marcoId)) throw new Error('Escolha já feita');
    const r = clone(auto);
    if(RE_TRANSCENDER.test(marcoId)){
      r.escolhas.push({ marco: marcoId, valor: escolherParanormal(auto, marcoId, valor).id });
      return r;
    }
    const alt = TVOPParanormal.ALTERACOES.find(a => (a.escolhas || []).some(x => x.id === marcoId));
    const esc = alt && alt.escolhas.find(x => x.id === marcoId);
    if(!esc) throw new Error('Marco desconhecido: ' + marcoId);
    if(auto.nex < alt.nex) throw new Error('Esse marco ainda não foi liberado (NEX ' + alt.nex + '%)');
    const v = norm(valor);
    if(!esc.opcoes.includes(v)) throw new Error('Opção inválida: ' + (v || 'vazio'));
    r.escolhas.push({ marco: marcoId, valor: v });
    return r;
  }

  /* O que o NEX de hoje ainda pede (alterações gerais e Transcender). Só avisam, nunca travam. */
  function pendenciasNex(auto){
    const feitos = new Set(auto.escolhas.map(e => e.marco)), r = [];
    TVOPParanormal.ALTERACOES.filter(a => a.elemento === null && a.nex <= auto.nex).forEach(a => {
      a.escolhas.forEach(x => {
        if(!feitos.has(x.id)) r.push({ id: x.id, nivel: nivelDoNex(a.nex), tipo: 'nex', rotulo: 'NEX ' + a.nex + '%: ' + x.rotulo.toLowerCase(), escolha: { opcoes: x.opcoes, tipo: x.id === 'nex50-elemento' ? 'elemento' : 'opcao' } });
      });
    });
    TVOPParanormal.NEX_MARCOS.filter(n => n <= auto.nex).forEach(n => {
      const id = 'nex' + n + '-transcender';
      if(!feitos.has(id)) r.push({ id, nivel: nivelDoNex(n), tipo: 'transcender', opcional: true, rotulo: 'NEX ' + n + '%: transcender (opcional): escolha o poder paranormal' });
    });
    return r;
  }

  /* Soma dos efeitos numéricos das alterações de NEX: perícia com -5, Ocultismo +2 se treinado e o atributo somado ao PD. */
  function efeitosNex(auto){
    const out = { pd: 0, pericias: {} }, e = idsDeNex(auto);
    const soma = (id, v) => { out.pericias[id] = (out.pericias[id] || 0) + v; };
    if(auto.nex >= 25){
      if(auto.treino.ocultismo) soma('ocultismo', 2);
      if(TVOPParanormal.alteracao('nex25').escolhas[0].opcoes.includes(e['nex25-pericia'])) soma(e['nex25-pericia'], -5);
    }
    if(auto.nex >= 35){
      const alt = TVOPParanormal.alteracao('nex35').escolhas;
      if(alt[1].opcoes.includes(e['nex35-pericia'])) soma(e['nex35-pericia'], -5);
      if(alt[0].opcoes.includes(e['nex35-atributo'])) out.pd += atributosDe(auto)[e['nex35-atributo']];
    }
    return out;
  }

  /* Custo em PD de conjurar um ritual numa forma ("n" normal, "d" discente, "v" verdadeiro), com os descontos que a ficha tem. */
  function custoRitual(auto, ritualId, forma){
    auto = normalizar(auto);
    const rit = ritualPorId(ritualId), fm = forma || 'n';
    if(!['n', 'd', 'v'].includes(fm)) throw new Error('Forma desconhecida: ' + fm);
    const f = fm === 'd' ? rit.discente : fm === 'v' ? rit.verdadeiro : { pd: 0 };
    if(!f) throw new Error(rit.nome + ' não tem a forma ' + (fm === 'd' ? 'discente' : 'verdadeira'));
    const af = afinidadeDe(auto);
    const liberada = TVOPRituais.formaLiberada(fm === 'n' ? { pd: 0 } : f, { circuloMax: TVOPRituais.circuloMaxDoNivel(auto.nivel), afinidade: af.ativa && rit.elementos.includes(af.elemento) });
    const conhece = rituaisDe(auto).some(x => x.id === rit.id), descontos = [], tem = id => itens(auto).some(i => i.item.id === id);
    const pred = auto.escolhas.find(x => x.marco.endsWith(SUB) && x.valor === rit.id && itens(auto).some(i => i.marco === x.marco.slice(0, -SUB.length) && i.item.id === 'ocu.ritual-predileto'));
    if(pred) descontos.push(['Ritual Predileto', 1]);
    if(tem('ocu.tatuagem-ritualistica') && rit.alcance === 'pessoal' && /^você/i.test(rit.alvo)) descontos.push(['Tatuagem Ritualística', 1]);
    if(conhece && alteracoesAtivas(auto).some(a => a.ritual === rit.id)) descontos.push(['Alteração de NEX', 1]);
    const base = TVOPRituais.custoBase(rit.circulo) + f.pd, abate = descontos.reduce((s, d) => s + d[1], 0);
    return { custo: Math.max(1, base - abate), base, descontos, liberada };
  }

  /* Rituais da ficha para a tela: os aprendidos e os concedidos só por alterações de NEX, cada um com o custo das formas. */
  function rituaisDaFicha(auto){
    auto = normalizar(auto);
    const lista = rituaisDe(auto), ids = new Set(lista.map(x => x.id));
    alteracoesAtivas(auto).filter(a => a.ritual && !ids.has(a.ritual)).forEach(a => {
      const rit = TVOPRituais.porId(a.ritual);
      if(rit) lista.push({ id: rit.id, ritual: rit, marco: a.id, via: 'nex', de: a.nome });
    });
    return lista.map(x => {
      const formas = [['n', 'Normal']].concat(x.ritual.discente ? [['d', 'Discente']] : [], x.ritual.verdadeiro ? [['v', 'Verdadeiro']] : [])
        .map(f => Object.assign({ f: f[0], nome: f[1] }, custoRitual(auto, x.id, f[0])));
      return Object.assign({}, x, { formas });
    });
  }

  /* Opções de ritual para a tela: ok/motivo por ritual. teto = círculo mais alto; so = só estes ids (Ritual Predileto). */
  function listaDeRituais(auto, teto, so){
    const sabe = new Set(rituaisDe(auto).map(x => x.id));
    return TVOPRituais.RITUAIS.filter(r => !r.medo && (!so || so.includes(r.id))).map(r => ({
      id: r.id, nome: r.nome, elementos: r.elementos, circulo: r.circulo, fonte: r.fonte, pag: r.pag, resumo: r.resumo, aConferir: r.aConferir,
      ok: so ? true : (!sabe.has(r.id) && r.circulo <= teto),
      motivo: so ? '' : sabe.has(r.id) ? 'Você já conhece' : r.circulo > teto ? 'Acima do seu círculo (até o ' + ordinal(teto) + ')' : ''
    }));
  }

  function listaDeParanormais(auto, marcoId){
    const ctx = { contagem: contagemElementos(auto) }, af = afinidadeDe(auto), tem = paranormaisDe(auto);
    return TVOPParanormal.PODERES.map(p => {
      const f = TVOPParanormal.faltas(p.pre, ctx), n = tem.filter(x => x.poder.id === p.id).length;
      const repete = n > 0 && !p.repetivel && af.ativa && p.elemento === af.elemento && n < 2;
      const jatem = n > 0 && !p.repetivel && !repete;
      return { id: p.id, nome: p.nome, elemento: p.elemento, fonte: p.fonte, pag: p.pag, resumo: p.resumo, afinidade: p.afinidade, preTxt: p.preTxt, aConferir: p.aConferir,
        repetivel: p.repetivel, segunda: repete, ok: !f.length && !jatem, motivo: jatem ? 'Você já tem' : (f.length ? 'Falta ' + f.join(', ') : '') };
    });
  }

  /* ---------- criação do personagem ---------- */

  const PASSOS = ['conceito', 'atributos', 'origem', 'classe', 'pericias', 'revisao'];
  const ATRIBUTO_MAX_CRIACAO = 3;
  const NOMES_ATRIBUTO = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' };

  function checarEditavel(auto){
    if(auto.criacao && auto.criacao.concluida) throw new Error('A criação já foi concluída');
  }

  function origemDe(id){
    if(!id) return null;
    const o = TVOPOrigens.porId(id);
    if(!o) throw new Error('Origem desconhecida: ' + id);
    return o;
  }

  /* 4 pontos para distribuir (cada atributo começa em 1); reduzir exatamente um atributo a 0 dá 1 ponto a mais. */
  function pontosAtributo(base){
    const vals = TVOPClasses.ATRIBUTOS.map(a => base[a]);
    const gastos = vals.reduce((soma, v) => soma + Math.max(0, v - 1), 0);
    return { gastos, disponiveis: 4 + (vals.filter(v => v === 0).length === 1 ? 1 : 0) };
  }

  /* Erros da distribuição de atributos; sobra de pontos é permitida (a tela mostra quantos faltam gastar). */
  function validarAtributos(base){
    const erros = [];
    TVOPClasses.ATRIBUTOS.forEach(a => {
      const v = base[a];
      if(!Number.isInteger(v) || v < 0) erros.push(NOMES_ATRIBUTO[a] + ' precisa ser um número inteiro de 0 a ' + ATRIBUTO_MAX_CRIACAO);
      else if(v > ATRIBUTO_MAX_CRIACAO) erros.push(NOMES_ATRIBUTO[a] + ' não pode passar de ' + ATRIBUTO_MAX_CRIACAO + ' na criação');
    });
    if(TVOPClasses.ATRIBUTOS.filter(a => base[a] === 0).length > 1) erros.push('Só um atributo pode ficar em 0');
    const p = pontosAtributo(base);
    if(p.gastos > p.disponiveis) erros.push('Você gastou ' + p.gastos + ' pontos de atributo, mas só tem ' + p.disponiveis);
    return erros;
  }

  /* O que a classe e a origem dão de perícia na criação. Perícia que a classe daria e a origem já deu não conta duas vezes:
     a classe escolhe outra (fixa repetida vira +1 livre; opção de "um de" já dada some; grupo sem opção vira +1 livre). */
  function periciasDeCriacao(classe, origemId, int){
    const c = classeDe(classe), o = origemDe(origemId);
    const origem = o ? o.pericias.slice() : [];
    const fixas = c.periciasFixas.filter(p => !origem.includes(p));
    let livres = c.periciasLivres + int + (c.periciasFixas.length - fixas.length);
    const umDe = [];
    c.periciasUmDe.forEach(g => {
      const resto = g.filter(p => !origem.includes(p));
      if(resto.length) umDe.push(resto); else livres += 1;
    });
    return { origem, fixas, umDe, livres, livresOrigem: o ? o.periciasLivres : 0 };
  }

  /* Separa as escolhas da classe: a primeira perícia da lista que cabe em cada grupo "um de" é a escolha do grupo;
     o que sobra são as perícias livres. */
  function particionar(pc, lista){
    const resto = lista.slice(), grupos = [];
    pc.umDe.forEach(g => {
      const i = resto.findIndex(p => g.includes(p));
      grupos.push(i >= 0 ? resto.splice(i, 1)[0] : null);
    });
    return { grupos, livres: resto };
  }

  /* Tira das escolhas da classe o que não vale mais (já veio da origem ou da classe, repetido, acima do limite). */
  function normalizarPericias(r){
    const c = r.criacao;
    if(!r.classe){ c.periciasClasse = []; return; }
    const pc = periciasDeCriacao(r.classe, r.origem, atributosDe(r).int);
    const proibidas = new Set(pc.origem.concat(classeDe(r.classe).periciasFixas, c.periciasOrigem));
    const vistas = new Set();
    const lista = c.periciasClasse.filter(p => {
      if(proibidas.has(p) || vistas.has(p) || !TVOPClasses.PERICIAS.some(x => x.id === p)) return false;
      vistas.add(p); return true;
    });
    const part = particionar(pc, lista);
    const manter = new Set(part.grupos.filter(Boolean).concat(part.livres.slice(0, pc.livres)));
    c.periciasClasse = lista.filter(p => manter.has(p));
  }

  function irParaPasso(auto, passo){
    auto = normalizar(auto);
    checarEditavel(auto);
    if(!PASSOS.includes(passo)) throw new Error('Passo inválido: ' + passo);
    const r = clone(auto);
    r.criacao.passo = passo;
    return r;
  }

  function ajustarAtributo(auto, attr, delta){
    auto = normalizar(auto);
    checarEditavel(auto);
    if(!TVOPClasses.ATRIBUTOS.includes(attr)) throw new Error('Atributo inválido: ' + attr);
    if(delta !== 1 && delta !== -1) throw new Error('Variação inválida: use +1 ou -1');
    const v = auto.base[attr] + delta;
    if(v > ATRIBUTO_MAX_CRIACAO) throw new Error('Atributo não pode passar de ' + ATRIBUTO_MAX_CRIACAO + ' na criação');
    if(v < 0) throw new Error('Atributo não pode ficar abaixo de 0');
    const r = clone(auto);
    r.base[attr] = v;
    if(attr === 'int') normalizarPericias(r);   // menos Intelecto, menos perícias livres
    return r;
  }

  /* Trocar de classe descarta só as perícias que dependem dela; atributos, origem e conceito ficam. */
  function escolherClasse(auto, classeId){
    auto = normalizar(auto);
    checarEditavel(auto);
    const nova = classeDe(classeId);
    const r = clone(auto);
    r.classe = classeId;
    r.criacao.periciasClasse = [];
    r.criacao.periciasOrigem = r.criacao.periciasOrigem.filter(p => !nova.periciasFixas.includes(p));   // a classe nova já dá essas
    return r;
  }

  /* Trocar de origem zera as perícias livres da origem antiga e tira das escolhas da classe o que a nova origem já dá. */
  function escolherOrigem(auto, origemId){
    auto = normalizar(auto);
    checarEditavel(auto);
    if(!TVOPOrigens.porId(origemId)) throw new Error('Origem desconhecida: ' + origemId);
    const r = clone(auto);
    r.origem = origemId;
    r.criacao.periciasOrigem = [];
    normalizarPericias(r);
    return r;
  }

  /* Liga ou desliga uma perícia escolhida: fonte 'classe' (grupos "um de" e livres da classe) ou 'origem' (livres da origem). */
  function alternarPericia(auto, fonte, periciaId){
    auto = normalizar(auto);
    checarEditavel(auto);
    if(!TVOPClasses.PERICIAS.some(p => p.id === periciaId)) throw new Error('Perícia inválida: ' + periciaId);
    const nome = nomeDaPericia(periciaId), r = clone(auto), c = r.criacao;
    if(fonte === 'classe'){
      if(!r.classe) throw new Error('Escolha a classe primeiro');
      const pc = periciasDeCriacao(r.classe, r.origem, atributosDe(r).int);
      const i = c.periciasClasse.indexOf(periciaId);
      if(i >= 0){ c.periciasClasse.splice(i, 1); return r; }
      if(pc.origem.includes(periciaId)) throw new Error(nome + ' já vem da origem; escolha outra');
      if(classeDe(r.classe).periciasFixas.includes(periciaId)) throw new Error(nome + ' já vem da classe');
      if(c.periciasOrigem.includes(periciaId)) throw new Error(nome + ' já foi escolhida como perícia livre da origem');
      if(c.periciasClasse.length >= pc.umDe.length + pc.livres) throw new Error('Você já escolheu todas as perícias da classe');
      c.periciasClasse.push(periciaId);
    } else if(fonte === 'origem'){
      const o = origemDe(r.origem);
      if(!o || o.periciasLivres < 1) throw new Error('Esta origem não tem perícias livres');
      const i = c.periciasOrigem.indexOf(periciaId);
      if(i >= 0){ c.periciasOrigem.splice(i, 1); return r; }
      if(o.pericias.includes(periciaId)) throw new Error(nome + ' já vem da origem');
      if(c.periciasClasse.includes(periciaId)) throw new Error(nome + ' já foi escolhida na classe');
      if(c.periciasOrigem.length >= o.periciasLivres) throw new Error('Você já escolheu todas as perícias livres da origem');
      c.periciasOrigem.push(periciaId);
    } else throw new Error('Fonte inválida: ' + fonte);
    return r;
  }

  /* Lista o que ainda impede de concluir a criação (vazia quando está tudo certo). */
  function validarCriacao(auto){
    auto = normalizar(auto);
    const erros = validarAtributos(auto.base);
    if(!auto.classe) erros.push('Escolha a classe');
    if(!auto.origem) erros.push('Escolha a origem');
    if(auto.classe && auto.origem){
      const pc = periciasDeCriacao(auto.classe, auto.origem, atributosDe(auto).int);
      const c = auto.criacao, part = particionar(pc, c.periciasClasse);
      part.grupos.forEach((g, i) => {
        if(!g) erros.push('Escolha uma perícia entre ' + pc.umDe[i].map(nomeDaPericia).join(' ou '));
      });
      if(part.livres.length < pc.livres) erros.push('Faltam ' + (pc.livres - part.livres.length) + ' perícia(s) livre(s) da classe');
      if(part.livres.length > pc.livres) erros.push('Há ' + (part.livres.length - pc.livres) + ' perícia(s) livre(s) da classe a mais');
      if(c.periciasOrigem.length < pc.livresOrigem) erros.push('Faltam ' + (pc.livresOrigem - c.periciasOrigem.length) + ' perícia(s) livre(s) da origem');
      if(c.periciasOrigem.length > pc.livresOrigem) erros.push('Há perícia(s) livre(s) da origem a mais');
      const todas = pc.origem.concat(pc.fixas, c.periciasClasse, c.periciasOrigem);
      todas.forEach((p, i) => { if(todas.indexOf(p) !== i) erros.push('Perícia repetida: ' + nomeDaPericia(p)); });
    }
    return erros;
  }

  /* Fecha a criação: tudo o que a origem e a classe deram vira "treinado". */
  function finalizarCriacao(auto){
    auto = normalizar(auto);
    checarEditavel(auto);
    const erros = validarCriacao(auto);
    if(erros.length) throw new Error(erros.join('; '));
    const pc = periciasDeCriacao(auto.classe, auto.origem, atributosDe(auto).int);
    const r = clone(auto);
    pc.origem.concat(pc.fixas, auto.criacao.periciasClasse, auto.criacao.periciasOrigem).forEach(p => { r.treino[p] = 'trained'; });
    r.criacao.concluida = true;
    r.criacao.passo = 'revisao';
    return r;
  }

  /* Ficha nova de Ordem Paranormal: mesmos campos da ficha inicial de hoje, mas com NEX 0 e o estado automático. */
  function novoCard(nome){
    return {
      tokenId: '', name: nome, player: '', notes: '', reminders: [], skills: [], needs: {}, systemId: 'ordem',
      attributes: { agi: 1, for: 1, int: 1, pre: 1, vig: 1 }, meta: { class: '', origin: '' }, nex: 0, level: 1, skillsV2: {},
      resources2: { pv: { cur: 0, max: 0 }, pd: { cur: 0, max: 0 } }, attacks: [], conditions: [],
      auto: novoAuto()
    };
  }

  /* Valor atual do recurso: na primeira vez enche; depois soma só o que o máximo ganhou (ou perdeu) e nunca passa do máximo. */
  function ajustarRecurso(res, chave, novoMax){
    const r = res[chave] = res[chave] || { cur: 0, max: 0 };
    const anterior = Number(r.max) || 0, atual = Number(r.cur) || 0;
    r.cur = anterior === 0 ? novoMax : Math.max(0, Math.min(novoMax, atual + (novoMax - anterior)));
    r.max = novoMax;
  }

  /* Escreve o que o motor calcula nos campos que a ficha já lê. Ficha antiga (sem card.auto) passa sem mudança. */
  function aplicarNaFicha(card){
    if(!card || !card.auto) return card;
    const a = card.auto = normalizar(card.auto);      // grava de volta o auto já consertado
    const at = atributosDe(a), c = a.classe ? classeDe(a.classe) : null, o = a.origem ? TVOPOrigens.porId(a.origem) : null;
    card.attributes = Object.assign({}, at);
    card.level = a.nivel;
    card.nex = a.nex;
    card.meta = card.meta || {};
    card.meta.class = c ? c.nome : '';
    card.meta.origin = o ? o.nome : '';
    const af = afinidadeDe(a);
    if(af.ativa) card.meta.element = af.elemento;
    card.resources2 = card.resources2 || {};
    const ef = efeitosDe(a);
    if(c){
      ajustarRecurso(card.resources2, 'pv', Math.max(1, pvMax(a.classe, a.nivel, at.vig) + ef.pv - ferimentosDeVigor(card.opi) * a.nivel));
      ajustarRecurso(card.resources2, 'pd', pdMax(a.classe, a.nivel, at.pre) + ef.pd);
    }
    card.efeitos = { defesa: ef.defesa, pericias: ef.pericias, prof: proficienciasDe(a), tanque: ef.tanque, dano: ef.dano, golpePesado: ef.golpePesado, artistaMarcial: ef.artistaMarcial };
    card.skillsV2 = card.skillsV2 || {};
    TVOPClasses.PERICIAS.forEach(p => {
      card.skillsV2[p.id] = Object.assign({ bonus: 0 }, card.skillsV2[p.id], { training: a.treino[p.id] || 'none' });
    });
    return card;
  }

  return {
    NIVEL_MAX, PASSOS, pvMax, pdMax, limitePD, novoAuto, normalizar, atributosAtuais, marcosDoNivel, pendencias, proximoNivel, subirNivel, resolver,
    itensDe, efeitosDe, proficienciasDe, idsDePoderes, opcoesDoMarco, pontosAtributo, validarAtributos, periciasDeCriacao, particionar, validarCriacao, irParaPasso, ajustarAtributo, escolherClasse, escolherOrigem,
    alternarPericia, finalizarCriacao, novoCard, aplicarNaFicha,
    EXPOSICOES, rituaisDe, rituaisDaFicha, custoRitual, paranormaisDe, afinidadeDe, alteracoesAtivas, registrarExposicao, ajustarNex, aprenderRitualExtra
  };
});
