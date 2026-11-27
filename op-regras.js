/* Tau Volantis · Ordem Paranormal: regras da mesa (dados puros, sem DOM).
   Carrega no navegador como window.TVOPRegras e no Node (testes) via require.
   Fonte: Sobrevivendo ao Horror, cap. 2. "pagina" é a página do livro onde a regra começa; os resumos são descrições
   próprias e curtas. Regras "fixas" valem sempre nesta mesa; as "opcionais" o mestre liga em Ajustes. */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory();
  else root.TVOPRegras = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';

  const REGRAS = [
    { id: 'jsd', titulo: 'Jogando Sem Sanidade', pagina: 104, tipo: 'fixa', padrao: true,
      resumo: 'Os pontos de determinação (PD) reúnem esforço e saúde mental em um só recurso. Aqui só existem PV e PD: cada classe ganha PD por nível (mais a Presença), e custos de habilidades e dano mental gastam PD.' },
    { id: 'nivel-nex', titulo: 'Nível e NEX', pagina: 99, tipo: 'fixa', padrao: true,
      resumo: 'O nível (de 1 a 20) mede a experiência e dá poderes, PV e PD. O NEX mede só a exposição ao Outro Lado: começa em 0% e sobe com contato paranormal, trazendo alterações e a chance de transcender.' },
    { id: 'ferimentos-debilitantes', titulo: 'Ferimentos Debilitantes', pagina: 105, tipo: 'opcional', padrao: false,
      resumo: 'Ao falhar na Fortitude contra dano massivo, em vez de cair a 0 PV o personagem sofre um ferimento debilitante: um atributo sorteado (1d6) fica com -1d20 nos testes e, se for Vigor, os PV máximos diminuem. Os ferimentos se acumulam e exigem tratamento médico.' },
    { id: 'medo', titulo: 'Medo', pagina: 87, tipo: 'opcional', padrao: false,
      resumo: 'Regras de medo do livro: efeitos de medo, visões e ações contra ele, com o dano mental reduzido por causa dos PD. Fica como referência de mesa; o mestre aplica na cena.' }
  ];

  /* Quais regras valem, dada a configuração da campanha ({ id: true/false } ou nada). */
  function ativas(config){
    const c = config && typeof config === 'object' ? config : {};
    const r = {};
    REGRAS.forEach(g => { r[g.id] = g.tipo === 'fixa' ? true : (c[g.id] === undefined ? g.padrao : c[g.id] === true); });
    return r;
  }

  function congelar(o){
    if(o && typeof o === 'object' && !Object.isFrozen(o)){ Object.freeze(o); Object.keys(o).forEach(k => congelar(o[k])); }
    return o;
  }

  return congelar({ REGRAS, ativas });
});
