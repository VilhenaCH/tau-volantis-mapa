/* Tau Volantis · Ordem Paranormal: tabelas das classes (dados puros, sem DOM).
   Carrega no navegador como window.TVOPClasses e no Node (testes) via require.
   Fonte: Livro de Regras, cap. 1 (Tabelas 1.2 a 1.5) e Sobrevivendo ao Horror, "Jogando Sem Sanidade" (p. 104):
   nesta mesa só existem PV e PD, então todo custo que o livro escreve em esforço entra aqui como custoPD.
   Nível n equivale ao NEX 5n% (nível 20 = 99%). Ajuste números só nestas tabelas. */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory();
  else root.TVOPClasses = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';

  const ATRIBUTOS = ['agi', 'for', 'int', 'pre', 'vig'];

  /* Mesmos ids e atributos de OP_SKILLS no app.js (28 perícias). */
  const PERICIAS = [
    ['acrobacia','Acrobacia','agi'], ['adestramento','Adestramento','pre'], ['artes','Artes','pre'], ['atletismo','Atletismo','for'],
    ['atualidades','Atualidades','int'], ['ciencias','Ciências','int'], ['crime','Crime','agi'], ['diplomacia','Diplomacia','pre'],
    ['enganacao','Enganação','pre'], ['fortitude','Fortitude','vig'], ['furtividade','Furtividade','agi'], ['iniciativa','Iniciativa','agi'],
    ['intimidacao','Intimidação','pre'], ['intuicao','Intuição','pre'], ['investigacao','Investigação','int'], ['luta','Luta','for'],
    ['medicina','Medicina','int'], ['ocultismo','Ocultismo','int'], ['percepcao','Percepção','pre'], ['pilotagem','Pilotagem','agi'],
    ['pontaria','Pontaria','agi'], ['profissao','Profissão','int'], ['reflexos','Reflexos','agi'], ['religiao','Religião','pre'],
    ['sobrevivencia','Sobrevivência','int'], ['tatica','Tática','int'], ['tecnologia','Tecnologia','int'], ['vontade','Vontade','pre']
  ].map(p => ({ id: p[0], nome: p[1], attr: p[2] }));

  /* Tabela 1.2: limite de PD gasto por turno = nível (índice nivel - 1). */
  const LIMITE_PD = Array.from({ length: 20 }, (_, i) => i + 1);

  function marco(nivel, slug, tipo, rotulo, extra){
    return Object.assign({ id: 'n' + nivel + '-' + slug, nivel, tipo, rotulo }, extra || {});
  }

  /* Ritmo igual nas três classes (Tabelas 1.3 a 1.5); o que é próprio de cada uma entra em "proprios". */
  function montarMarcos(poder, proprios){
    const m = {};
    for(let n = 1; n <= 20; n++) m[n] = [];
    m[2].push(marco(2, 'trilha', 'trilha', 'Escolher trilha e receber a primeira habilidade'));
    [3, 6, 9, 12, 15, 18].forEach(n => m[n].push(marco(n, 'poder', 'poder', 'Poder de ' + poder)));
    [4, 10, 16, 19].forEach(n => m[n].push(marco(n, 'atributo', 'atributo', 'Aumento de atributo')));
    [7, 14].forEach(n => m[n].push(marco(n, 'grau', 'grau', 'Grau de treinamento')));
    [8, 13, 20].forEach(n => m[n].push(marco(n, 'habilidade-trilha', 'habilidade-trilha', 'Habilidade de trilha')));
    m[10].push(marco(10, 'versatilidade', 'versatilidade', 'Versatilidade'));
    proprios.forEach(p => m[p.nivel].push(p));
    return m;
  }

  const combatente = {
    id: 'combatente', nome: 'Combatente',
    pv: { base: 20, porNivel: 4 }, pd: { base: 6, porNivel: 3 },
    grauTreino: 2,
    periciasFixas: [], periciasUmDe: [['luta', 'pontaria'], ['fortitude', 'reflexos']], periciasLivres: 1,
    marcos: montarMarcos('combatente', [[1, 2, 5], [5, 3, 10], [11, 4, 15], [17, 5, 20]].map(a =>
      marco(a[0], 'ataque-especial', 'habilidade-classe', 'Ataque especial (' + a[1] + ' PD, +' + a[2] + ')', { custoPD: a[1] })))
  };

  const especialista = {
    id: 'especialista', nome: 'Especialista',
    pv: { base: 16, porNivel: 3 }, pd: { base: 8, porNivel: 4 },
    grauTreino: 5,
    periciasFixas: [], periciasUmDe: [], periciasLivres: 7,
    marcos: montarMarcos('especialista', [
      marco(1, 'ecletico', 'habilidade-classe', 'Eclético'),
      marco(8, 'engenhosidade', 'habilidade-classe', 'Engenhosidade (veterano)'),
      marco(15, 'engenhosidade', 'habilidade-classe', 'Engenhosidade (expert)')
    ].concat([[1, 2, '1d6'], [5, 3, '1d8'], [11, 4, '1d10'], [17, 5, '1d12']].map(a =>
      marco(a[0], 'perito', 'habilidade-classe', 'Perito (' + a[1] + ' PD, +' + a[2] + ')', { custoPD: a[1] }))))
  };

  /* Escolhido pelo Outro Lado: começa com três rituais de 1º círculo e aprende mais um a cada nível, de qualquer círculo que já alcança
     (1º no nível 1, 2º no 5, 3º no 11, 4º no 17). Esses rituais não contam no limite de rituais aprendidos por poder paranormal. */
  const CIRCULO_NO_NIVEL = n => (n >= 17 ? 4 : n >= 11 ? 3 : n >= 5 ? 2 : 1);
  function rituaisDoOcultista(){
    const r = ['a', 'b', 'c'].map(k => marco(1, 'ritual-' + k, 'ritual', 'Ritual inicial (até 1º círculo)', { circulo: 1 }));
    for(let n = 2; n <= 20; n++) r.push(marco(n, 'ritual', 'ritual', 'Novo ritual (até ' + CIRCULO_NO_NIVEL(n) + 'º círculo)', { circulo: CIRCULO_NO_NIVEL(n) }));
    return r;
  }

  const ocultista = {
    id: 'ocultista', nome: 'Ocultista',
    pv: { base: 12, porNivel: 2 }, pd: { base: 10, porNivel: 5 },
    grauTreino: 3,
    periciasFixas: ['ocultismo', 'vontade'], periciasUmDe: [], periciasLivres: 3,
    marcos: montarMarcos('ocultista', [[1, 1], [5, 2], [11, 3], [17, 4]].map(a =>
      marco(a[0], 'escolhido-outro-lado', 'habilidade-classe', 'Escolhido pelo Outro Lado (' + a[1] + 'º círculo)', { circulo: a[1] })).concat(rituaisDoOcultista()))
  };

  function congelar(o){
    if(o && typeof o === 'object' && !Object.isFrozen(o)){ Object.freeze(o); Object.keys(o).forEach(k => congelar(o[k])); }
    return o;
  }

  return congelar({
    ATRIBUTOS, PERICIAS, LIMITE_PD,
    CLASSES: { combatente, especialista, ocultista }
  });
});
