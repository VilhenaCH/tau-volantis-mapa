/* Tau Volantis · Ordem Paranormal: poderes paranormais e alterações de NEX (dados puros, sem DOM).
   Carrega no navegador como window.TVOPParanormal e no Node (testes) via require.
   Fontes: Livro de Regras cap. 2 "Poderes Paranormais" (p. 114-116), Sobrevivendo ao Horror p. 46-47 (8 poderes novos)
   e "NEX & Experiência" (p. 98-103). Resumos da mesa, não o texto do livro: o livro continua mandando.
   Nesta mesa só existem PV e PD, então todo custo que o livro escreve em esforço entra aqui em PD.
   Poder paranormal: "pre" é {el, n} = precisa de n OUTROS poderes paranormais do elemento "el" (o livro escreve "Morte 2").
   "afinidade" resume o benefício da segunda escolha (só vale com afinidade com o elemento); "efeitosAfinidade" soma ao efeito base.
   Os efeitos numéricos usam o mesmo vocabulário de op-poderes.js (defesa, pericia, pv, pd). */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory();
  else root.TVOPParanormal = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';

  const ELEMENTOS = [['sangue', 'Sangue'], ['morte', 'Morte'], ['conhecimento', 'Conhecimento'], ['energia', 'Energia']];
  const NEX_MARCOS = [25, 35, 50, 60, 75, 90];
  const NEX_ELEMENTO = [60, 75, 90];

  function p(id, nome, elemento, fonte, pag, pre, resumo, afinidade, extra){
    return Object.assign({ id: 'par.' + id, nome, elemento, fonte, pag, pre: pre || {}, preTxt: pre ? ELEMENTOS.find(e => e[0] === pre.el)[1] + ' ' + pre.n : '',
      resumo, afinidade, efeitos: [], efeitosAfinidade: [] }, extra || {});
  }

  const PODERES = [
    p('aprender-ritual', 'Aprender Ritual', null, 'livro', 114, null,
      'Aprende um ritual de 1º círculo (de até 2º no NEX 45%, de até 3º no NEX 75%) e pode trocar um que já conhece. Vale como poder do elemento do ritual; limite de rituais aprendidos assim: seu Intelecto.',
      'Sem benefício de afinidade.', { escolha: { tipo: 'ritual' }, repetivel: true }),
    p('resistir-sangue', 'Resistir a Sangue', 'sangue', 'livro', 114, null, 'Resistência 10 a dano de Sangue.', 'A resistência sobe para 20.'),
    p('resistir-morte', 'Resistir a Morte', 'morte', 'livro', 114, null, 'Resistência 10 a dano de Morte.', 'A resistência sobe para 20.'),
    p('resistir-conhecimento', 'Resistir a Conhecimento', 'conhecimento', 'livro', 114, null, 'Resistência 10 a dano de Conhecimento.', 'A resistência sobe para 20.'),
    p('resistir-energia', 'Resistir a Energia', 'energia', 'livro', 114, null, 'Resistência 10 a dano de Energia.', 'A resistência sobe para 20.'),

    p('expansao-de-conhecimento', 'Expansão de Conhecimento', 'conhecimento', 'livro', 114, { el: 'conhecimento', n: 1 },
      'Aprende um poder de classe de outra classe (cumprindo os pré-requisitos dele).', 'Aprende um segundo poder de classe de outra classe.',
      { escolha: { tipo: 'texto', rotulo: 'Poder de outra classe' } }),
    p('percepcao-paranormal', 'Percepção Paranormal', 'conhecimento', 'livro', 114, null,
      'Em investigação, ao procurar pistas, pode rolar de novo um dado menor que 10 (vale a segunda rolagem).', 'Pode rolar de novo até dois dados menores que 10.'),
    p('precognicao', 'Precognição', 'conhecimento', 'livro', 114, { el: 'conhecimento', n: 1 },
      'Um sexto sentido avisa do perigo: +2 na Defesa e nos testes de resistência.', 'Fica imune à condição desprevenido.', { efeitos: [{ t: 'defesa', v: 2 }] }),
    p('sensitivo', 'Sensitivo', 'conhecimento', 'livro', 114, null,
      'Sente emoções e intenções alheias: +5 em Diplomacia, Intimidação e Intuição.', 'Em teste oposto com essas perícias, o oponente sofre -1d20.',
      { efeitos: [{ t: 'pericia', ids: ['diplomacia', 'intimidacao', 'intuicao'], v: 5 }] }),
    p('visao-do-oculto', 'Visão do Oculto', 'conhecimento', 'livro', 115, null,
      '+5 em Percepção e enxerga no escuro.', 'Ignora camuflagem.', { efeitos: [{ t: 'pericia', ids: ['percepcao'], v: 5 }] }),
    p('absorver-conhecimento', 'Absorver Conhecimento', 'conhecimento', 'sah', 46, null,
      'Com uma fonte de conhecimento escrito em mãos, gasta 1 PD e uma ação completa para fazer uma pergunta a ela e obter a resposta, se ela a guardar.',
      'Rituais de Conhecimento em uma pessoa (que não seja você) tocada custam 1 PD a menos.'),
    p('apatia-herege', 'Apatia Herege', 'conhecimento', 'sah', 46, { el: 'conhecimento', n: 1 },
      'Em teste contra medo, gasta 2 PD para rolar de novo (vale a segunda rolagem).', 'Pode usar depois de saber se passou e escolhe a melhor das duas rolagens.'),

    p('afortunado', 'Afortunado', 'energia', 'livro', 115, null,
      'Uma vez por rolagem, rerrola um 1 em qualquer dado que não seja 1d20.', 'Uma vez por teste, também rerrola um 1 em 1d20.'),
    p('campo-protetor', 'Campo Protetor', 'energia', 'livro', 115, { el: 'energia', n: 1 },
      'Ao usar a ação esquiva, gasta 1 PD para +5 na Defesa.', 'Também +5 em Reflexos e, se passar em Reflexos que reduziria o dano à metade, não sofre dano até o próximo turno.'),
    p('causalidade-fortuita', 'Causalidade Fortuita', 'energia', 'livro', 115, null,
      'Em investigação, a DT para procurar pistas cai 5 para você até achar uma pista.', 'A DT cai 5 o tempo todo.'),
    p('golpe-de-sorte', 'Golpe de Sorte', 'energia', 'livro', 115, { el: 'energia', n: 1 },
      'Seus ataques recebem +1 na margem de ameaça.', 'Seus ataques recebem +1 no multiplicador de crítico.'),
    p('manipular-entropia', 'Manipular Entropia', 'energia', 'livro', 115, { el: 'energia', n: 1 },
      'Quando outro ser em alcance curto faz um teste, gasta 2 PD para ele rolar de novo um dos dados.', 'O alvo rola de novo todos os dados que você escolher.'),
    p('conexao-empatica', 'Conexão Empática', 'energia', 'sah', 47, { el: 'energia', n: 1 },
      'Ação completa e 2 PD: conversa até o fim da cena com um objeto elétrico ligado, como se ele fosse senciente.', '+5 em perícias de Intelecto ou Presença feitas com o objeto.'),
    p('valer-se-do-caos', 'Valer-se do Caos', 'energia', 'sah', 47, null,
      'Em um teste, pode tentar controlar o caos: +1d20, mas há risco de custo mental se o teste falhar ou o dado extra for 5 ou menos.', 'O risco só existe se o teste falhar ou o dado extra for 1 ou 2.'),

    p('encarar-a-morte', 'Encarar a Morte', 'morte', 'livro', 115, null,
      'Em cenas de ação, seu limite de gasto de PD por turno aumenta em +1 (não muda DT).', 'O aumento é de +2 (total +3).'),
    p('escapar-da-morte', 'Escapar da Morte', 'morte', 'livro', 115, { el: 'morte', n: 1 },
      'Uma vez por cena, dano que o deixaria com 0 PV o deixa com 1 PV (não vale contra dano massivo).', 'Evita o dano por completo; em dano massivo, fica com 1 PV.'),
    p('potencial-aprimorado', 'Potencial Aprimorado', 'morte', 'livro', 115, null,
      '+1 PD por nível (soma de novo a cada nível que subir).', '+1 PD extra por nível (total +2 por nível).',
      { efeitos: [{ t: 'pd', nivel: 1, cada: 1 }], efeitosAfinidade: [{ t: 'pd', nivel: 1, cada: 1 }], aConferir: true }),
    p('potencial-reaproveitado', 'Potencial Reaproveitado', 'morte', 'livro', 115, null,
      'Uma vez por rodada, ao passar em teste de resistência, ganha 2 PD temporários cumulativos até o fim da cena.', 'Ganha 3 PD temporários em vez de 2.'),
    p('surto-temporal', 'Surto Temporal', 'morte', 'livro', 115, { el: 'morte', n: 2 },
      'Uma vez por cena, no seu turno, gasta 3 PD para uma ação padrão adicional.', 'Pode usar uma vez por turno.'),
    p('antecipar-vitalidade', 'Antecipar Vitalidade', 'morte', 'sah', 46, null,
      'Ao fazer um teste, acumula uma carga (até seu Vigor) para +1d20; cargas custam PV no interlúdio de dormir.', 'Limite de cargas +2 e dormir consome 2 cargas.'),
    p('aura-de-pavor', 'Aura de Pavor', 'morte', 'sah', 46, null,
      'Gasta 2 PD e uma ação de movimento para apavorar (Vontade reduz para abalado) uma pessoa ou animal em alcance médio.', 'DT +5 e afeta quaisquer alvos escolhidos no alcance.'),

    p('anatomia-insana', 'Anatomia Insana', 'sangue', 'livro', 116, { el: 'sangue', n: 2 },
      '50% de chance (par em 1d4) de ignorar o dano extra de crítico ou ataque furtivo.', 'Imune aos efeitos de crítico e ataque furtivo.'),
    p('arma-de-sangue', 'Arma de Sangue', 'sangue', 'livro', 116, null,
      'Ação de movimento e 2 PD: garras, chifres ou lâmina de sangue (arma simples, leve, 1d6 de Sangue) até o fim da cena; 1 PD para um ataque extra por turno.',
      'A arma vira parte permanente de você e causa 1d10 de Sangue.'),
    p('sangue-de-ferro', 'Sangue de Ferro', 'sangue', 'livro', 116, null,
      '+2 PV por nível (soma de novo a cada nível que subir).', '+5 em Fortitude e imunidade a venenos e doenças.',
      { efeitos: [{ t: 'pv', nivel: 2, cada: 1 }], efeitosAfinidade: [{ t: 'pericia', ids: ['fortitude'], v: 5 }] }),
    p('sangue-fervente', 'Sangue Fervente', 'sangue', 'livro', 116, { el: 'sangue', n: 2 },
      'Machucado: +1 em Agilidade ou Força (à escolha, a cada ativação).', 'O bônus sobe para +2.'),
    p('sangue-vivo', 'Sangue Vivo', 'sangue', 'livro', 116, { el: 'sangue', n: 1 },
      'Na primeira vez que fica machucado na cena, recebe cura acelerada 2 (nunca acima da metade dos PV).', 'A cura acelerada sobe para 5.'),
    p('espreitar-da-besta', 'Espreitar da Besta', 'sangue', 'sah', 46, null,
      '+5 em Furtividade; em perseguição pode usar Furtividade no lugar de Atletismo e age discreto em cenas de furtividade.', 'O bônus em Furtividade sobe para +10.',
      { efeitos: [{ t: 'pericia', ids: ['furtividade'], v: 5 }], efeitosAfinidade: [{ t: 'pericia', ids: ['furtividade'], v: 5 }] }),
    p('instintos-sanguinarios', 'Instintos Sanguinários', 'sangue', 'sah', 46, null,
      'Visão no escuro e faro.', 'Não pode ser flanqueado nem fica desprevenido, e +5 em resistência contra armadilhas.')
  ];

  /* Alterações de NEX (Sobrevivendo ao Horror, p. 99-103). "escolhas" lista o que o jogador decide; "efeitos" só os números simples. */
  function a(id, nex, elemento, nome, resumo, extra){
    return Object.assign({ id, nex, elemento, nome, resumo, fonte: 'sah', pag: 99 }, extra || {});
  }
  const PERICIAS_PRESENCA = ['diplomacia', 'enganacao', 'intimidacao'], PERICIAS_CORPO = ['atletismo', 'fortitude', 'reflexos'];
  const ALTERACOES = [
    a('nex25', 25, null, 'Arrepios na espinha', 'Faz testes de Ocultismo mesmo sem treino (se treinado, +2). Em troca, sofre -5 em Diplomacia, Enganação ou Intimidação (à escolha).',
      { escolhas: [{ id: 'nex25-pericia', rotulo: 'Perícia com -5', opcoes: PERICIAS_PRESENCA }] }),
    a('nex35', 35, null, 'Escolhido pelo Outro Lado', 'Soma um atributo à sua escolha (menos Presença) ao total de PD. Em troca, sofre -5 em Atletismo, Fortitude ou Reflexos (à escolha).',
      { escolhas: [{ id: 'nex35-atributo', rotulo: 'Atributo somado ao PD', opcoes: ['agi', 'for', 'int', 'vig'] }, { id: 'nex35-pericia', rotulo: 'Perícia com -5', opcoes: PERICIAS_CORPO }] }),
    a('nex50', 50, null, 'Aproximação de um elemento', 'Escolhe Conhecimento, Energia, Morte ou Sangue. Na próxima vez que transcender, desenvolve afinidade com o elemento e passa a receber as alterações dele.',
      { escolhas: [{ id: 'nex50-elemento', rotulo: 'Elemento de afinidade', opcoes: ELEMENTOS.map(e => e[0]) }] }),

    a('sangue60', 60, 'sangue', 'Sangue 60%', '+1d20 em Sobrevivência e imune a calor e frio extremos; não pode mais escolher 10 em testes.', { pag: 100 }),
    a('sangue75', 75, 'sangue', 'Sangue 75%', 'Pode conjurar Aprimorar Físico, só em si (custo -1 PD se já conhece). Sofre -1d20 em Ciências, Medicina e Tecnologia.', { pag: 100, ritual: 'san.aprimorar-fisico' }),
    a('sangue90', 90, 'sangue', 'Sangue 90%', 'A penalidade sobe para -2d20. Pode conjurar Forma Monstruosa (-1 PD se já conhece); +2 PD no ritual elimina as penalidades de Sangue enquanto durar.', { pag: 100, ritual: 'san.forma-monstruosa' }),
    a('morte60', 60, 'morte', 'Morte 60%', '+1d20 em Iniciativa e Reflexos; -1d20 em Diplomacia e Intuição.', { pag: 100 }),
    a('morte75', 75, 'morte', 'Morte 75%', 'Pode conjurar Velocidade Mortal (-1 PD se já conhece). A penalidade sobe para -2d20 e vale também em Enganação e Intimidação.', { pag: 101, ritual: 'mor.velocidade-mortal' }),
    a('morte90', 90, 'morte', 'Morte 90%', 'Não pode mais ser surpreendido e, em cenas em rodadas, espera quem tem Iniciativa menor declarar as ações antes de agir. Perde 3 PD na primeira interação social de cada cena.', { pag: 101 }),
    a('conhecimento60', 60, 'conhecimento', 'Conhecimento 60%', 'Enxerga auras paranormais como se estivesse sempre sob Terceiro Olho (custo -1 PD se já conhece). Fica permanentemente ofuscado.', { pag: 101, ritual: 'con.terceiro-olho' }),
    a('conhecimento75', 75, 'conhecimento', 'Conhecimento 75%', 'Percebe perigos como se estivesse sempre sob Detecção de Ameaças (custo -1 PD se já conhece). A penalidade de ofuscado sobe para -2d20.', { pag: 101, ritual: 'con.deteccao-de-ameacas' }),
    a('conhecimento90', 90, 'conhecimento', 'Conhecimento 90%', 'Fora da escuridão fica cego em vez de ofuscado. Pode conjurar Vidência sem superfície reflexiva (custo -1 PD se já conhece).', { pag: 102, ritual: 'con.videncia' }),
    a('energia60', 60, 'energia', 'Energia 60%', 'Pode conjurar Coincidência Forçada (custo -1 PD se já conhece). No início de cada cena, 1d6 define um efeito caótico até o fim da cena (tabela do livro).', { pag: 102, ritual: 'ene.coincidencia-forcada' }),
    a('energia75', 75, 'energia', 'Energia 75%', 'O caos se amplifica (efeitos da tabela pioram). Pode conjurar Tela de Ruído (custo -1 PD se já conhece).', { pag: 103, ritual: 'ene.tela-de-ruido' }),
    a('energia90', 90, 'energia', 'Energia 90%', 'Pode conjurar Salto Fantasma (custo -1 PD se já conhece), não precisa falar para conjurar rituais e, digitando o ritual num aparelho, a DT sobe +2.', { pag: 103, ritual: 'ene.salto-fantasma' })
  ];

  const POR_ID = {};
  PODERES.forEach(x => { POR_ID[x.id] = x; });
  const porId = id => (Object.prototype.hasOwnProperty.call(POR_ID, id) ? POR_ID[id] : null);
  const doElemento = el => PODERES.filter(x => x.elemento === el);
  const alteracao = id => ALTERACOES.find(x => x.id === id) || null;
  const alteracoesDe = (nex, elemento) => ALTERACOES.filter(x => x.nex <= nex && (x.elemento === null || x.elemento === elemento));
  const nomeElemento = id => { const e = ELEMENTOS.find(x => x[0] === id); return e ? e[1] : String(id); };

  /* O que falta para escolher o poder. ctx.contagem[el] = quantos poderes paranormais DIFERENTES do elemento a pessoa já tem. */
  function faltas(pre, ctx){
    const f = [];
    if(pre && pre.el){
      const tem = (ctx.contagem && ctx.contagem[pre.el]) || 0;
      if(tem < pre.n) f.push(nomeElemento(pre.el) + ' ' + pre.n + ' (tem ' + tem + ')');
    }
    return f;
  }

  return { ELEMENTOS, NEX_MARCOS, NEX_ELEMENTO, PODERES, ALTERACOES, porId, doElemento, alteracao, alteracoesDe, nomeElemento, faltas };
});
