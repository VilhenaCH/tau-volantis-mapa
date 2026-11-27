/* Tau Volantis · Ordem Paranormal: motor de regras da ficha automática (lógica pura, sem DOM nem Firebase).
   Carrega no navegador como window.TVOP e no Node (testes) via require.
   Só existem PV, PD, nível e NEX. Nível n equivale ao NEX 5n%; PV/PD recalculam sempre a partir dos atributos atuais,
   então um aumento de Vigor ou Presença vale retroativamente. */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory(require('./op-classes.js'), require('./op-origens.js'));
  else root.TVOP = factory(root.TVOPClasses, root.TVOPOrigens);
})(typeof self !== 'undefined' ? self : this, function(TVOPClasses, TVOPOrigens){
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
      treino: {}, escolhas: [],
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
    return {
      v: 1,
      classe: typeof o.classe === 'string' && Object.prototype.hasOwnProperty.call(TVOPClasses.CLASSES, o.classe) ? o.classe : '',
      origem: typeof o.origem === 'string' && TVOPOrigens.porId(o.origem) ? o.origem : '',
      nivel: inteiro(o.nivel, 1, NIVEL_MAX, 1),
      nex: inteiro(o.nex, 0, 99, 0),
      base, treino, escolhas,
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
    return r;
  }
  const atributosAtuais = auto => atributosDe(normalizar(auto));

  function marcosDoNivel(classe, nivel){
    const c = classeDe(classe);
    return c.marcos[checarNivel(nivel)].slice();
  }

  /* Escolhas que o personagem ainda deve fazer (só avisam, nunca travam a ficha). */
  function pendencias(auto){
    auto = normalizar(auto);
    if(!auto.classe) return [];
    const feitos = new Set(auto.escolhas.map(e => e.marco));
    const c = classeDe(auto.classe), r = [];
    for(let n = 1; n <= Math.min(auto.nivel, NIVEL_MAX); n++){
      c.marcos[n].forEach(m => { if(m.tipo !== 'habilidade-classe' && !feitos.has(m.id)) r.push(m); });
    }
    return r;
  }

  /* O que o próximo nível traz; "depois" lista o que exige escolha nos dois níveis seguintes. null no nível 20. */
  function proximoNivel(auto){
    auto = normalizar(auto);
    if(!auto.classe || auto.nivel >= NIVEL_MAX) return null;
    const c = classeDe(auto.classe), n = auto.nivel + 1, at = atributosDe(auto), depois = [];
    for(let k = n + 1; k <= Math.min(n + 2, NIVEL_MAX); k++){
      c.marcos[k].forEach(m => { if(m.tipo !== 'habilidade-classe') depois.push(m); });
    }
    return { nivel: n, pvGanho: c.pv.porNivel + at.vig, pdGanho: c.pd.porNivel + at.pre, limitePD: limitePD(n), marcos: c.marcos[n].slice(), depois };
  }

  /* Sobe um nível. O NEX não muda: ele mede a exposição e só o mestre mexe nele. */
  function subirNivel(auto){
    const r = normalizar(auto);
    if(!r.classe) throw new Error('Escolha a classe antes de subir de nível');
    if(r.nivel >= NIVEL_MAX) throw new Error('Nível máximo');
    r.nivel += 1;
    return r;
  }

  const nomeDaPericia = id => { const p = TVOPClasses.PERICIAS.find(x => x.id === id); return p ? p.nome : String(id); };

  /* Resolve uma pendência. Atributo e grau de treinamento são validados pelo livro; poder, trilha,
     habilidade de trilha e versatilidade aceitam texto livre até os catálogos chegarem (fases 2 e 3). */
  function resolver(auto, marcoId, valor){
    auto = normalizar(auto);
    if(!auto.classe) throw new Error('Escolha a classe antes de resolver pendências');
    const marco = acharMarco(auto.classe, marcoId);
    if(!marco) throw new Error('Marco desconhecido: ' + marcoId);
    if(marco.tipo === 'habilidade-classe') throw new Error('Esta habilidade é automática, não tem escolha');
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
    } else {
      const t = typeof valor === 'string' ? valor.trim() : '';
      if(!t) throw new Error('Escolha um valor antes de confirmar');
      guardado = t;
    }
    r.escolhas.push({ marco: marcoId, valor: guardado });
    return r;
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
    card.resources2 = card.resources2 || {};
    if(c){
      ajustarRecurso(card.resources2, 'pv', pvMax(a.classe, a.nivel, at.vig));
      ajustarRecurso(card.resources2, 'pd', pdMax(a.classe, a.nivel, at.pre));
    }
    card.skillsV2 = card.skillsV2 || {};
    TVOPClasses.PERICIAS.forEach(p => {
      card.skillsV2[p.id] = Object.assign({ bonus: 0 }, card.skillsV2[p.id], { training: a.treino[p.id] || 'none' });
    });
    return card;
  }

  return {
    NIVEL_MAX, PASSOS, pvMax, pdMax, limitePD, novoAuto, normalizar, atributosAtuais, marcosDoNivel, pendencias, proximoNivel, subirNivel, resolver,
    pontosAtributo, validarAtributos, periciasDeCriacao, particionar, validarCriacao, irParaPasso, ajustarAtributo, escolherClasse, escolherOrigem,
    alternarPericia, finalizarCriacao, novoCard, aplicarNaFicha
  };
});
