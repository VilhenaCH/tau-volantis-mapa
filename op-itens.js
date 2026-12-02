/* Tau Volantis · Ordem Paranormal: itens da ficha (dados e regras puras, sem DOM).
   Carrega no navegador como window.TVOPItens e no Node (testes) via require.
   Fontes: Livro de Regras cap. 3 (Equipamento, p. 53-67) e Sobrevivendo ao Horror cap. 1 (novas armas e equipamentos, p. 37-45).
   Os resumos são da mesa, não o texto do livro; "pag" é a página do livro impresso. Nesta mesa só existem PV e PD,
   então todo custo de esforço do livro entra em PD. Munição é abstrata (pacotes), como no livro.
   Os itens ficam na própria ficha (card.opi), não na Mochila do mapa. Formato guardado:
     opi = { itens: [{ uid, ref, qtd, mods:[ids], origem:'ordem'|'avulso', equip:''|'maos'|'vestido', maos:1|2, municao:uid, elemento, nota, livre:{nome,cat,esp,nota} }],
             pp, ferim:[{attr}], fav:uid }
   "livre" é para o que não está no catálogo (item amaldiçoado, achado, caseiro): vale nome, categoria e espaço. */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory();
  else root.TVOPItens = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';

  const ELEM = ['sangue', 'morte', 'conhecimento', 'energia', 'medo'];
  const ELEM_SEM_MEDO = ELEM.slice(0, 4);

  /* ---------- catálogo ---------- */
  const CATALOGO = [];
  const add = (tipo, id, nome, cat, esp, pag, resumo, extra, fonte) => CATALOGO.push(Object.assign({ id, nome, tipo, cat, esp, pag, resumo: resumo || '', fonte: fonte || 'livro' }, extra || {}));
  const crit = s => { const m = /^(?:(\d+))?(?:\/?x(\d+))?$/.exec(s); return [m && m[1] ? Number(m[1]) : 20, m && m[2] ? Number(m[2]) : 2]; };
  /* arma(id, nome, prof, modo, mao, cat, dano, crítico, alcance, tipo de dano, espaço, munição, [marcas], resumo, opções) */
  const arma = (id, nome, prof, modo, mao, cat, dano, c, alc, dt, esp, mun, marcas, resumo, o, fonte) => {
    o = o || {}; marcas = marcas || [];
    add('arma', id, nome, cat, esp, fonte === 'sah' ? 37 : 56, resumo, Object.assign({
      prof, modo, mao, dano, danoDuas: o.duas || '', crit: crit(c), alc: alc || '', dtipo: dt, municao: mun || '',
      agil: marcas.includes('agil'), auto: marcas.includes('auto'), arremessavel: marcas.includes('arremesso'), forcaDano: marcas.includes('forca'),
      pen: marcas.includes('pen1') ? 1 : 0, penDuasMaos: marcas.includes('pen2m')
    }), fonte);
  };

  /* Armas simples */
  arma('coronhada', 'Coronhada', 'simples', 'cac', 'leve', 0, '1d4', 'x2', '', 'I', 0, '', [], 'Golpe com o cabo de uma arma de fogo: 1d4 com arma leve ou de uma mão, 1d6 com arma de duas mãos.', { duas: '1d6' });
  arma('faca', 'Faca', 'simples', 'cac', 'leve', 0, '1d4', '19', 'curto', 'C', 1, '', ['agil', 'arremesso'], 'Arma ágil que também pode ser arremessada.');
  arma('martelo', 'Martelo', 'simples', 'cac', 'leve', 0, '1d6', 'x2', '', 'I', 1, '', [], 'Ferramenta comum usada como arma.');
  arma('punhal', 'Punhal', 'simples', 'cac', 'leve', 0, '1d4', 'x3', '', 'P', 1, '', ['agil'], 'Lâmina longa e pontiaguda, usada por cultistas. Arma ágil.');
  arma('bastao', 'Bastão', 'simples', 'cac', 'uma', 0, '1d6', 'x2', '', 'I', 1, '', [], 'Taco, cassetete ou clava: 1d6 com uma mão, 1d8 com as duas.', { duas: '1d8' });
  arma('machete', 'Machete', 'simples', 'cac', 'uma', 0, '1d6', '19', '', 'C', 1, '', [], 'Lâmina larga usada para abrir trilha.');
  arma('lanca', 'Lança', 'simples', 'cac', 'uma', 0, '1d6', 'x2', 'curto', 'P', 1, '', ['arremesso'], 'Haste com ponta metálica. Pode ser arremessada.');
  arma('cajado', 'Cajado', 'simples', 'cac', 'duas', 0, '1d6', 'x2', '', 'I', 2, '', ['agil'], 'Bastão longo, dano 1d6 em cada ponta. Arma ágil.');
  arma('arco', 'Arco', 'simples', 'disparo', 'duas', 0, '1d6', 'x3', 'medio', 'P', 2, 'flechas', [], 'Arco e flecha comum. Um pacote de flechas dura a missão toda.');
  arma('besta', 'Besta', 'simples', 'disparo', 'duas', 0, '1d8', '19', 'medio', 'P', 2, 'flechas', [], 'Besta de disparo simples.');
  arma('pistola', 'Pistola', 'simples', 'fogo', 'leve', 1, '1d12', '18', 'curto', 'B', 1, 'balas-curtas', [], 'Arma de mão comum entre policiais e militares.');
  arma('revolver', 'Revólver', 'simples', 'fogo', 'leve', 1, '2d6', '19/x3', 'curto', 'B', 1, 'balas-curtas', [], 'A arma de fogo mais comum e confiável.');
  arma('fuzil-de-caca', 'Fuzil de caça', 'simples', 'fogo', 'duas', 1, '2d8', '19/x3', 'medio', 'B', 2, 'balas-longas', [], 'Popular entre caçadores e atiradores esportistas.');
  /* Armas táticas */
  arma('machadinha', 'Machadinha', 'tatica', 'cac', 'leve', 0, '1d6', 'x3', 'curto', 'C', 1, '', ['arremesso'], 'Ferramenta de corte que pode ser arremessada.');
  arma('nunchaku', 'Nunchaku', 'tatica', 'cac', 'leve', 0, '1d8', 'x2', '', 'I', 1, '', ['agil'], 'Dois bastões ligados por corrente. Arma ágil.');
  arma('corrente', 'Corrente', 'tatica', 'cac', 'uma', 0, '1d8', 'x2', '', 'I', 1, '', [], 'Dá +2 em testes para desarmar e derrubar.');
  arma('espada', 'Espada', 'tatica', 'cac', 'uma', 1, '1d8', '19', '', 'C', 1, '', [], 'Espada longa ou cimitarra: 1d8 com uma mão, 1d10 com as duas.', { duas: '1d10' });
  arma('florete', 'Florete', 'tatica', 'cac', 'uma', 1, '1d6', '18', '', 'C', 1, '', ['agil'], 'Espada fina de esgrima. Arma ágil.');
  arma('machado', 'Machado', 'tatica', 'cac', 'uma', 1, '1d8', 'x3', '', 'C', 1, '', [], 'Ferramenta de lenhadores e bombeiros.');
  arma('maca', 'Maça', 'tatica', 'cac', 'uma', 1, '2d4', 'x2', '', 'I', 1, '', [], 'Bastão com cabeça metálica cheia de protuberâncias.');
  arma('acha', 'Acha', 'tatica', 'cac', 'duas', 1, '1d12', 'x3', '', 'C', 2, '', [], 'Machado grande e pesado.');
  arma('gadanho', 'Gadanho', 'tatica', 'cac', 'duas', 1, '2d4', 'x4', '', 'C', 2, '', [], 'Versão grande da foice, para duas mãos.');
  arma('katana', 'Katana', 'tatica', 'cac', 'duas', 1, '1d10', '19', '', 'C', 2, '', ['agil'], 'Arma ágil. Com treino veterano em Luta, pode ser usada com uma mão.');
  arma('marreta', 'Marreta', 'tatica', 'cac', 'duas', 1, '3d4', 'x2', '', 'I', 2, '', [], 'Também vale para outras ferramentas de construção, como picaretas grandes.');
  arma('montante', 'Montante', 'tatica', 'cac', 'duas', 1, '2d6', '19', '', 'C', 2, '', [], 'Espada enorme, de 1,5 m.');
  arma('motosserra', 'Motosserra', 'tatica', 'cac', 'duas', 1, '3d6', 'x2', '', 'C', 2, '', ['pen1'], 'Tira 1d20 do ataque. Cada 6 no dano rola um dado de dano a mais. Ligar é uma ação de movimento.');
  arma('arco-composto', 'Arco composto', 'tatica', 'disparo', 'duas', 1, '1d10', 'x3', 'medio', 'P', 2, 'flechas', ['forca'], 'Arco moderno que soma a Força ao dano.');
  arma('balestra', 'Balestra', 'tatica', 'disparo', 'duas', 1, '1d12', '19', 'medio', 'P', 2, 'flechas', [], 'Besta pesada. Recarregar é uma ação de movimento a cada disparo.');
  arma('submetralhadora', 'Submetralhadora', 'tatica', 'fogo', 'uma', 1, '2d6', '19/x3', 'curto', 'B', 1, 'balas-curtas', ['auto'], 'Automática, cabe em uma mão.');
  arma('espingarda', 'Espingarda', 'tatica', 'fogo', 'duas', 1, '4d6', 'x3', 'curto', 'B', 2, 'cartuchos', [], 'Em alcance médio ou maior causa só metade do dano.');
  arma('fuzil-de-assalto', 'Fuzil de assalto', 'tatica', 'fogo', 'duas', 2, '2d10', '19/x3', 'medio', 'B', 2, 'balas-longas', ['auto'], 'Arma padrão dos exércitos. Automática.');
  arma('fuzil-de-precisao', 'Fuzil de precisão', 'tatica', 'fogo', 'duas', 3, '2d10', '19/x3', 'longo', 'B', 2, 'balas-longas', [], 'Com treino veterano em Pontaria e mirando, soma +5 à margem de ameaça.');
  /* Armas pesadas */
  arma('bazuca', 'Bazuca', 'pesada', 'fogo', 'duas', 3, '10d8', 'x2', 'medio', 'I', 2, 'foguete', [], 'Também fere quem está a 3 m do alvo (Reflexos reduz à metade). Pode mirar num ponto.');
  arma('lanca-chamas', 'Lança-chamas', 'pesada', 'fogo', 'duas', 3, '6d6', 'x2', 'curto', 'Fogo', 2, 'combustivel', [], 'Um ataque contra todos numa linha de 1,5 m; quem é atingido fica em chamas.');
  arma('metralhadora', 'Metralhadora', 'pesada', 'fogo', 'duas', 2, '2d12', '19/x3', 'medio', 'B', 2, 'balas-longas', ['auto'], 'Automática. Exige Força 4 ou apoio no tripé; sem isso, −5 nos ataques.');
  /* Sobrevivendo ao Horror, p. 37-38 */
  arma('pregador-pneumatico', 'Pregador pneumático', 'simples', 'disparo', 'uma', 0, '1d4', 'x4', 'curto', 'P', 1, '', [], 'Conta como arma de fogo para poderes. 300 pregos duram uma missão.', {}, 'sah');
  arma('estilingue', 'Estilingue', 'simples', 'disparo', 'duas', 0, '1d4', 'x2', 'curto', 'I', 1, '', ['forca'], 'Soma a Força ao dano. Bolinhas duram a missão e não ocupam espaço extra.', {}, 'sah');
  arma('revolver-compacto', 'Revólver compacto', 'simples', 'fogo', 'leve', 1, '2d4', '19/x3', 'curto', 'P', 1, 'balas-curtas', [], 'Com treino em Crime, pode ser carregado sem ocupar espaço.', {}, 'sah');
  arma('baioneta', 'Baioneta', 'tatica', 'cac', 'leve', 0, '1d4', '19', '', 'P', 1, '', [], 'Presa a uma arma de fogo de duas mãos vira arma ágil de duas mãos (1d6), com −1d20 nos tiros.', {}, 'sah');
  arma('faca-tatica', 'Faca tática', 'tatica', 'cac', 'leve', 1, '1d6', '19', 'curto', 'C', 1, '', ['agil', 'arremesso'], 'Ágil e arremessável. +2 no ataque de contra-ataque; no bloqueio pode ser sacrificada por +20 de RD (2 PD).', {}, 'sah');
  arma('gancho-de-carne', 'Gancho de carne', 'tatica', 'cac', 'leve', 0, '1d4', 'x4', '', 'P', 1, '', [], 'Com corda ou corrente chega a 4,5 m e vira item de espaço 2.', {}, 'sah');
  arma('bastao-policial', 'Bastão policial', 'tatica', 'cac', 'uma', 1, '1d6', 'x2', 'curto', 'I', 1, '', ['agil'], 'Arma ágil; na esquiva com ele o bônus de Defesa sobe +1. Alcance "curto" da tabela a conferir.', {}, 'sah');
  arma('picareta', 'Picareta', 'tatica', 'cac', 'uma', 0, '1d6', 'x4', '', 'P', 1, '', [], 'Ferramenta de mineração usada como arma.', {}, 'sah');
  arma('shuriken', 'Shuriken', 'tatica', 'arremesso', 'leve', 1, '1d4', 'x2', 'curto', 'P', 0.5, '', [], 'Com treino veterano em Pontaria, 1 PD dá um ataque extra por rodada.', {}, 'sah');
  arma('pistola-pesada', 'Pistola pesada', 'tatica', 'fogo', 'uma', 1, '2d8', '18', 'curto', 'B', 1, 'balas-curtas', ['pen1', 'pen2m'], 'Tira 1d20 do ataque; com as duas mãos a penalidade some.', {}, 'sah');
  arma('espingarda-de-cano-duplo', 'Espingarda de cano duplo', 'tatica', 'fogo', 'duas', 2, '4d6', 'x3', 'curto', 'B', 2, 'cartuchos', [], 'Os dois canos no mesmo alvo: −1d20 no ataque e dano 6d6. Recarregar é ação de movimento.', {}, 'sah');

  /* Munição (Tabela 3.4): cada pacote dura certo número de cenas; a mesa não conta tiro a tiro */
  [['balas-curtas', 'Balas curtas', 0, 'Pistolas, revólveres e submetralhadoras. Um pacote dura duas cenas.'],
   ['balas-longas', 'Balas longas', 1, 'Fuzis e metralhadoras. Um pacote dura uma cena.'],
   ['cartuchos', 'Cartuchos', 1, 'Espingardas. Um pacote dura uma cena.'],
   ['combustivel', 'Combustível', 1, 'Tanque do lança-chamas. Dura uma cena.'],
   ['flechas', 'Flechas', 0, 'Arcos e bestas. Reaproveitáveis: um pacote dura a missão toda.'],
   ['foguete', 'Foguete', 1, 'Bazuca. Cada foguete vale um único disparo.']].forEach(m => add('municao', m[0], m[1], m[2], 1, 56, m[3]));

  /* Proteções (Tabela 3.6) */
  add('protecao', 'protecao-leve', 'Proteção leve', 1, 2, 62, 'Jaqueta pesada ou colete de kevlar. +5 na Defesa.', { def: 5, rd: 0, peso: 'leve' });
  add('protecao', 'protecao-pesada', 'Proteção pesada', 2, 5, 62, '+10 na Defesa e resistência 2 a balístico, corte, impacto e perfuração. −5 em perícias afetadas por carga.', { def: 10, rd: 2, peso: 'pesada' });
  add('protecao', 'escudo', 'Escudo', 1, 2, 62, 'Empunhado em uma mão, +2 na Defesa e acumula com a proteção. Conta como proteção pesada para proficiência.', { def: 2, rd: 0, peso: 'pesada', escudo: true });

  /* Acessórios (Tabela 3.7 e SaH Tabela 1.5) */
  add('acessorio', 'kit-de-pericia', 'Kit de perícia', 0, 1, 63, 'Dá +2 na perícia do kit; sem ele, certas perícias não dá para usar.');
  add('acessorio', 'utensilio', 'Utensílio', 1, 1, 63, 'Item de apoio que dá +2 em uma perícia (lupa, lanterna, câmera, ferramenta etc.).');
  add('acessorio', 'vestimenta', 'Vestimenta', 1, 1, 63, 'Roupa especial que dá +2 em uma perícia (traje social, roupa de frio etc.).');
  add('acessorio', 'amuleto-sagrado', 'Amuleto sagrado', 0, 1, 39, 'Ocupa o lugar de uma vestimenta. +2 em Religião e Vontade.', {}, 'sah');
  add('acessorio', 'celular', 'Celular', 0, 1, 39, 'Com internet, +2 em testes para obter informação. Tem lanterna fraca (cone de 4,5 m).', {}, 'sah');
  add('acessorio', 'chave-de-fenda-universal', 'Chave de fenda universal', 0, 1, 39, '+2 para criar ou consertar objetos, também como apoio.', {}, 'sah');
  add('acessorio', 'chaves', 'Chaves', 0, 1, 39, 'Molho de chaves: jogá-lo para distrair dá +2 em Furtividade na rodada.', {}, 'sah');
  add('acessorio', 'documentos-falsos', 'Documentos falsos', 1, 1, 39, '+2 em Diplomacia, Enganação e Intimidação para se passar pela identidade falsa.', {}, 'sah');
  add('acessorio', 'manual-operacional', 'Manual operacional', 1, 1, 39, 'Uma ação de interlúdio lendo deixa usar uma perícia como treinado até o próximo interlúdio. Um por vez.', {}, 'sah');
  add('acessorio', 'notebook', 'Notebook', 0, 2, 39, 'Como o celular: com internet, +2 em testes para obter informação. Tablets entram aqui.', {}, 'sah');

  /* Explosivos (Tabela 3.8 e SaH) */
  add('explosivo', 'granada-de-atordoamento', 'Granada de atordoamento', 0, 1, 64, 'Raio de 6 m: atordoa por 1 rodada (Fortitude reduz para ofuscado e surdo).');
  add('explosivo', 'granada-de-fragmentacao', 'Granada de fragmentação', 1, 1, 64, 'Raio de 6 m: 8d6 de perfuração (Reflexos reduz à metade).');
  add('explosivo', 'granada-de-fumaca', 'Granada de fumaça', 0, 1, 64, 'Raio de 6 m: cega e dá camuflagem total por 2 rodadas.');
  add('explosivo', 'granada-incendiaria', 'Granada incendiária', 1, 1, 64, 'Raio de 6 m: 6d6 de fogo e em chamas (Reflexos reduz o dano e evita as chamas).');
  add('explosivo', 'mina-antipessoal', 'Mina antipessoal', 1, 1, 64, 'Detonação remota até alcance longo; atinge um cone de 6 m com 12d6 de dano.');
  add('explosivo', 'dinamite', 'Dinamite', 1, 1, 41, 'Arremessada em alcance médio; raio de 6 m com 4d6 de impacto e 4d6 de fogo.', {}, 'sah');
  add('explosivo', 'explosivo-plastico', 'Explosivo plástico', 1, 1, 41, 'Leva duas rodadas para armar numa superfície; detona por controle remoto até alcance longo.', {}, 'sah');
  add('explosivo', 'galao-vermelho', 'Galão vermelho', 0, 2, 41, 'Inflamável: se sofrer dano de fogo ou balístico, explode num raio de 6 m (12d6 de fogo e em chamas).', {}, 'sah');
  add('explosivo', 'granada-de-gas-sonifero', 'Granada de gás sonífero', 1, 1, 41, 'Raio de 6 m por 2 rodadas: deixa inconsciente ou exausto (Fortitude reduz para fatigado).', {}, 'sah');
  add('explosivo', 'granada-de-pem', 'Granada de PEM', 1, 1, 41, 'Pulso eletromagnético de 18 m que desliga equipamentos elétricos até o fim da cena; fere criaturas de Energia.', {}, 'sah');

  /* Itens operacionais (Tabela 3.9 e SaH) */
  const op = (id, nome, cat, esp, pag, resumo, extra, fonte) => add('operacional', id, nome, cat, esp, pag, resumo, extra, fonte);
  op('algemas', 'Algemas', 0, 1, 65, 'Para prender quem não está indefeso é preciso agarrar e vencer um novo teste de agarrar.');
  op('arpeu', 'Arpéu', 0, 1, 65, 'Gancho para corda; prender exige Pontaria DT 15. Subir com corda dá +5 em Atletismo.');
  op('bandoleira', 'Bandoleira', 1, 1, 65, 'Uma vez por rodada, saca ou guarda um item do inventário como ação livre.');
  op('binoculos', 'Binóculos', 0, 1, 65, '+5 em Percepção para ver coisas distantes.');
  op('bloqueador-de-sinal', 'Bloqueador de sinal', 1, 1, 65, 'Impede celulares em alcance médio de se conectarem.');
  op('cicatrizante', 'Cicatrizante', 1, 1, 65, 'Spray com remédio cicatrizante.');
  op('corda', 'Corda', 0, 1, 65, '10 m de corda resistente; +5 em Atletismo para descer e serve para amarrar.');
  op('equipamento-de-sobrevivencia', 'Equipamento de sobrevivência', 0, 2, 65, '+5 em Sobrevivência para acampar e se orientar, mesmo sem treino.');
  op('lanterna-tatica', 'Lanterna tática', 1, 1, 65, 'Ilumina um cone de 9 m.');
  op('mascara-de-gas', 'Máscara de gás', 0, 1, 66, '+10 em Fortitude contra efeitos que dependem de respiração.');
  op('mochila-militar', 'Mochila militar', 1, 0, 66, 'Não ocupa espaço e aumenta em +2 a capacidade de carga.', { carga: 2 });
  op('oculos-de-visao-termica', 'Óculos de visão térmica', 1, 1, 66, 'Elimina a penalidade por camuflagem.');
  op('pe-de-cabra', 'Pé de cabra', 0, 1, 66, '+5 em Força para arrombar portas. Serve como bastão.');
  op('pistola-de-dardos', 'Pistola de dardos', 1, 1, 66, 'Dardo sonífero em alcance curto: inconsciente até o fim da cena (Fortitude reduz).');
  op('pistola-sinalizadora', 'Pistola sinalizadora', 0, 1, 66, 'Chama gente com luz; como arma leve de disparo curto causa 2d6 de fogo.');
  op('soqueira', 'Soqueira', 0, 1, 66, '+1 no dano desarmado e torna os socos letais. Aceita modificações de arma corpo a corpo.');
  op('spray-de-pimenta', 'Spray de pimenta', 1, 1, 66, 'Ação padrão contra alvo adjacente: cego por 1d4 rodadas (Fortitude evita). Dois usos.');
  op('taser', 'Taser', 1, 1, 66, 'Alvo adjacente sofre 1d6 de eletricidade e fica atordoado por uma rodada (Fortitude reduz).');
  op('traje-hazmat', 'Traje hazmat', 1, 2, 66, '+5 contra efeitos ambientais e resistência 10 a químico.');
  op('alarme-de-movimento', 'Alarme de movimento', 0, 1, 42, 'Posicionado, avisa o dispositivo de controle sobre movimento num cone de 30 m.', {}, 'sah');
  op('alimento-energetico', 'Alimento energético', 2, 1, 42, 'Ação padrão: recupera 1d4 PD.', {}, 'sah');
  op('aplicador-de-medicamentos', 'Aplicador de medicamentos', 1, 1, 42, 'Guarda três doses e aplica com ação de movimento. Carregar uma dose é ação padrão.', {}, 'sah');
  op('bracadeira-reforcada', 'Braçadeira reforçada', 1, 1, 42, '+2 na RD que você ganha ao bloquear.', {}, 'sah');
  op('cao-adestrado', 'Cão adestrado', 1, 0, 42, 'Aliado para quem tem Adestramento: +2 em Investigação e Percepção; 1 PD dá +2 na Defesa por uma rodada.', {}, 'sah');
  op('coldre-saque-rapido', 'Coldre saque rápido', 1, 1, 42, 'Uma vez por rodada, saca ou guarda uma arma de fogo leve como ação livre.', {}, 'sah');
  op('equipamento-de-escuta', 'Equipamento de escuta', 1, 1, 42, 'Receptor de 90 m e três transmissores de 9 m. Instalar exige Crime DT 20.', {}, 'sah');
  op('estrepes', 'Estrepes', 0, 1, 42, 'Cobre um quadrado de 1,5 m: quem pisa sofre 1d4 e fica lento por um dia.', {}, 'sah');
  op('faixa-de-pregos', 'Faixa de pregos', 1, 2, 43, 'Como estrepes numa linha de 9 m; fura os pneus de veículos.', {}, 'sah');
  op('isqueiro', 'Isqueiro', 0, 0.5, 43, 'Ação de movimento para fazer uma chama; ilumina 3 m e acende o que é inflamável.', {}, 'sah');
  op('oculos-de-visao-noturna', 'Óculos de visão noturna', 1, 1, 43, 'Visão no escuro, mas −1d20 contra ofuscado e efeitos de luz.', {}, 'sah');
  op('oculos-escuros', 'Óculos escuros', 0, 1, 43, 'Quem usa não pode ser ofuscado.', {}, 'sah');
  op('pa', 'Pá', 0, 2, 43, '+5 em Força para cavar e mover detritos. Serve como bastão.', {}, 'sah');
  op('paraquedas', 'Paraquedas', 1, 2, 43, 'Anula o dano de queda (Reflexos DT 20 se não for veterano). Categoria e espaço a conferir: a tabela do PDF vem embaralhada.', { aConferir: true }, 'sah');
  op('traje-de-mergulho', 'Traje de mergulho', 1, 2, 44, 'Ocupa o lugar de uma vestimenta. 1 h de oxigênio, +5 contra efeitos ambientais e resistência 5 a químico. Categoria e espaço a conferir.', { aConferir: true }, 'sah');
  op('traje-espacial', 'Traje espacial', 2, 5, 44, 'Ocupa o lugar de uma vestimenta. 8 h de oxigênio, +10 contra efeitos ambientais e resistência 20 a químico. Categoria e espaço a conferir.', { aConferir: true }, 'sah');

  /* Medicamentos (SaH, p. 43): uma ação padrão em você ou em quem está adjacente */
  [['antibiotico', 'Antibiótico', '+5 no próximo Fortitude contra doença até o fim do dia.'],
   ['antidoto', 'Antídoto', '+5 no próximo Fortitude contra veneno até o fim do dia; o específico remove o veneno.'],
   ['antiemetico', 'Antiemético', 'Remove enjoado e dá +5 para evitá-lo até o fim da cena.'],
   ['antihistaminico', 'Antihistamínico', '+5 no próximo teste contra alergia até o fim do dia.'],
   ['anti-inflamatorio', 'Anti-inflamatório', '1d8+2 PV temporários.'],
   ['antitermico', 'Antitérmico', 'Novo teste contra condição mental, uma vez por cena.'],
   ['broncodilatador', 'Broncodilatador', '+5 para evitar asfixiado ou fatigado até o fim do dia.'],
   ['coagulante', 'Coagulante', '+5 para se estabilizar do sangramento e no teste de Medicina contra morrendo, até o fim do dia.']]
    .forEach(m => add('medicamento', m[0], m[1], 1, 0.5, 43, m[2], {}, 'sah'));

  /* Itens paranormais (Tabela 3.10 e SaH): os de elemento pedem a escolha na hora de adicionar */
  const par = (id, nome, cat, esp, pag, resumo, extra, fonte) => add('paranormal', id, nome, cat, esp, pag, resumo, extra, fonte);
  par('amarras', 'Amarras de (elemento)', 2, 1, 67, 'Armadilha (ação completa e 2 PD) ou laçar (ação padrão e 1 PD) contra criaturas vulneráveis ao elemento.', { elementos: ELEM });
  par('camera-de-aura', 'Câmera de aura paranormal', 2, 1, 67, 'Foto instantânea (ação padrão e 1 PD) que revela auras paranormais.');
  par('componentes-ritualisticos', 'Componentes ritualísticos de (elemento)', 0, 1, 67, 'Necessários para conjurar rituais do elemento; não existem de Medo.', { elementos: ELEM_SEM_MEDO });
  par('emissor-de-pulsos', 'Emissor de pulsos paranormais', 2, 1, 67, 'Isca de criaturas paranormais: ação completa e 1 PD para emitir pulso de um elemento.');
  par('escuta-de-ruidos', 'Escuta de ruídos paranormais', 2, 1, 67, 'Ação completa e 2 PD para gravar ruídos paranormais por até 24 horas.');
  par('medidor-de-estabilidade', 'Medidor de estabilidade da membrana', 2, 1, 67, 'Quem tem treino em Ocultismo avalia o estado da Membrana no local.');
  par('scanner-de-manifestacao', 'Scanner de manifestação paranormal de (elemento)', 2, 1, 68, 'Ação padrão para detectar manifestações de uma entidade específica.', { elementos: ELEM });
  par('catalisador-ampliador', 'Catalisador: ampliador', 1, 0.5, 44, 'Consumido no ritual: sobe o alcance um passo ou dobra a área. Um por ritual, empunhado.', { elementos: ELEM_SEM_MEDO }, 'sah');
  par('catalisador-perturbador', 'Catalisador: perturbador', 1, 0.5, 44, 'Consumido no ritual: +2 na DT para resistir. Um por ritual, empunhado.', { elementos: ELEM_SEM_MEDO }, 'sah');
  par('catalisador-potencializador', 'Catalisador: potencializador', 1, 0.5, 44, 'Consumido no ritual: +1 dado do mesmo tipo no dano. Um por ritual, empunhado.', { elementos: ELEM_SEM_MEDO }, 'sah');
  par('catalisador-prolongador', 'Catalisador: prolongador', 1, 0.5, 44, 'Consumido no ritual: dobra a duração (não vale para instantâneo nem sustentado).', { elementos: ELEM_SEM_MEDO }, 'sah');
  par('ligacao-direta-infernal', 'Ligação direta infernal', 2, 1, 44, 'Liga um veículo de forma paranormal: RD 20 e imunidade a Sangue para ele; +5 em Pilotagem para você.', {}, 'sah');
  par('medidor-de-condicao-vertebral', 'Medidor de condição vertebral', 2, 1, 44, 'Vestimenta que dá +2 em Fortitude e +5 em Medicina feita para ajudar quem o usa. Conectar dói (atordoado 1 rodada).', {}, 'sah');
  par('pe-de-morto', 'Pé de Morto', 2, 1, 45, 'Botas silenciosas: +5 em Furtividade e correr ou saltar em cena de furtividade sobe só +1 de visibilidade.', {}, 'sah');
  par('pendrive-selado', 'Pen drive selado', 2, 0.5, 45, 'Imune a rituais, seres e efeitos de Energia; serve para invadir dispositivos sem contaminação.', {}, 'sah');
  par('valete-da-salvacao', 'Valete da Salvação', 1, 0.5, 45, 'Ação padrão: a carta aponta a melhor rota de fuga em alcance médio e some. Numa perseguição vale como cortar caminho.', {}, 'sah');

  const POR_ID = Object.create(null);
  CATALOGO.forEach(x => { POR_ID[x.id] = x; });
  const porId = id => (typeof id === 'string' && POR_ID[id]) || null;

  const TIPOS = [['arma', 'Armas'], ['municao', 'Munição'], ['protecao', 'Proteções'], ['acessorio', 'Acessórios'], ['explosivo', 'Explosivos'], ['operacional', 'Operacionais'], ['medicamento', 'Medicamentos'], ['paranormal', 'Paranormais']];

  /* ---------- modificações (Tabelas 3.5 e 3.6, p. 60-64, e SaH) ---------- */
  const ARM_ALL = ['cac', 'disparo', 'arremesso', 'fogo'], ARM_CD = ['cac', 'disparo', 'arremesso'];
  const deArma = modos => ref => ref.tipo === 'arma' && modos.includes(ref.modo);
  const dePeso = pesos => ref => ref.tipo === 'protecao' && pesos.includes(ref.peso);
  const deIds = ids => ref => ids.includes(ref.id);
  const MODS = {
    certeira: { nome: 'Certeira', aplica: deArma(ARM_CD), resumo: '+2 nos testes de ataque.', pag: 60 },
    cruel: { nome: 'Cruel', aplica: deArma(ARM_CD), resumo: '+2 nas rolagens de dano.', pag: 60 },
    perigosa: { nome: 'Perigosa', aplica: deArma(ARM_CD), resumo: '+2 na margem de ameaça.', pag: 60 },
    alongada: { nome: 'Alongada', aplica: deArma(['fogo']), resumo: 'Cano longo: +2 nos testes de ataque.', pag: 60 },
    'calibre-grosso': { nome: 'Calibre grosso', aplica: deArma(['fogo']), resumo: '+1 dado de dano do mesmo tipo. Pede munição de calibre grosso.', pag: 60 },
    compensador: { nome: 'Compensador', aplica: ref => ref.tipo === 'arma' && ref.modo === 'fogo' && ref.auto, resumo: 'Só para automáticas: anula a penalidade da rajada.', pag: 60 },
    'ferrolho-automatico': { nome: 'Ferrolho automático', aplica: deArma(['fogo']), resumo: 'A arma passa a ser automática.', pag: 60 },
    'mira-laser': { nome: 'Mira laser', aplica: deArma(['fogo']), resumo: '+2 na margem de ameaça.', pag: 60 },
    'mira-telescopica': { nome: 'Mira telescópica', aplica: deArma(['fogo']), resumo: 'Alcance sobe uma categoria; Ataque Furtivo vale em qualquer alcance.', pag: 60 },
    silenciador: { nome: 'Silenciador', aplica: deArma(['fogo']), resumo: 'Reduz em −2d20 a penalidade de Furtividade ao se esconder depois de atirar.', pag: 60 },
    'visao-de-calor': { nome: 'Visão de calor', aplica: deArma(['fogo']), resumo: 'Ignora a camuflagem do alvo ao disparar.', pag: 60 },
    tatica: { nome: 'Tática', aplica: deArma(ARM_ALL), resumo: 'Pode ser sacada como ação livre.', pag: 60 },
    discreta: { nome: 'Discreta', aplica: ref => deArma(ARM_ALL)(ref) || dePeso(['leve'])(ref), esp: -1, resumo: 'Ocupa 1 espaço a menos e dá +5 em Crime para ocultar. Em proteção, só a leve.', pag: 60 },
    'dum-dum': { nome: 'Dum dum', aplica: deIds(['balas-curtas', 'balas-longas']), resumo: '+1 no multiplicador de crítico. Só para balas curtas e longas.', pag: 60 },
    explosiva: { nome: 'Explosiva', aplica: deIds(['balas-curtas', 'balas-longas']), resumo: '+2d6 de dano. Só para balas curtas e longas.', pag: 60 },
    antibombas: { nome: 'Antibombas', aplica: dePeso(['pesada']), resumo: '+5 em testes de resistência contra efeitos de área. Só em proteção pesada.', pag: 62 },
    blindada: { nome: 'Blindada', aplica: dePeso(['pesada']), esp: 1, resumo: 'Resistência a dano 5 e +1 espaço. Só em proteção pesada.', pag: 62 },
    reforcada: { nome: 'Reforçada', aplica: dePeso(['leve', 'pesada']), esp: 1, resumo: '+2 na Defesa e +1 espaço. Não combina com discreta.', pag: 62 },
    aprimorado: { nome: 'Aprimorado', aplica: ref => ref.tipo === 'acessorio', resumo: 'O bônus em perícia do acessório sobe para +5.', pag: 64 },
    discreto: { nome: 'Discreto', aplica: ref => ref.tipo === 'acessorio', esp: -1, resumo: '1 espaço a menos e +5 em Crime para ocultar.', pag: 64 },
    'funcao-adicional': { nome: 'Função adicional', aplica: ref => ref.tipo === 'acessorio', resumo: '+2 em mais uma perícia, com aprovação do mestre.', pag: 64 },
    instrumental: { nome: 'Instrumental', aplica: ref => ref.tipo === 'acessorio', resumo: 'Serve como kit de uma perícia à escolha.', pag: 64 },
    'bateria-potente': { nome: 'Bateria potente', aplica: ref => ref.tipo === 'acessorio' || deIds(['lanterna-tatica', 'taser'])(ref), resumo: 'Dobra a duração da bateria; no taser, dobra usos, dano 1d8 e +5 na DT.', pag: 40 }
  };
  const modsDe = ref => ref ? Object.keys(MODS).filter(id => MODS[id].aplica(ref)) : [];
  const modValido = (ref, id) => {
    if(!ref || !Object.prototype.hasOwnProperty.call(MODS, id)) return false;
    if(id === 'compensador' && ref.tipo === 'arma' && !ref.auto) return false;
    return modsDe(ref).includes(id);
  };
  /* Tira repetidas e inválidas; "reforçada" e "discreta" de proteção não ficam juntas; compensador vale com ferrolho automático */
  const limparMods = (ref, mods) => {
    const lista = Array.isArray(mods) ? mods : [];
    const out = [];
    lista.forEach(id => {
      if(typeof id !== 'string' || out.includes(id)) return;
      const ok = id === 'compensador' && ref && ref.tipo === 'arma' && lista.includes('ferrolho-automatico') ? ref.modo === 'fogo' : modValido(ref, id);
      if(!ok) return;
      if((id === 'reforcada' && out.includes('discreta') && ref.tipo === 'protecao') || (id === 'discreta' && out.includes('reforcada') && ref.tipo === 'protecao')) return;
      out.push(id);
    });
    return out;
  };

  /* ---------- itens da ficha ---------- */
  const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const romano = n => ROMANOS[Math.max(0, Math.min(ROMANOS.length - 1, Math.trunc(Number(n) || 0)))];
  const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : (d || 0); };
  const int = (v, lo, hi, d) => Math.max(lo, Math.min(hi, Math.trunc(num(v, d))));
  const refDe = inst => (inst && inst.ref ? porId(inst.ref) : null);
  const nomeDe = inst => inst && inst.livre ? inst.livre.nome : (refDe(inst) ? refDe(inst).nome : '');
  const modsDeInst = inst => (Array.isArray(inst && inst.mods) ? inst.mods : []);
  const categoriaBase = inst => inst && inst.livre ? int(inst.livre.cat, 0, 10, 0) : (refDe(inst) ? refDe(inst).cat : 0);
  const categoriaDe = (inst, reducao) => Math.max(0, categoriaBase(inst) + modsDeInst(inst).length - int(reducao, 0, 3, 0));
  const espacoUnit = inst => {
    if(!inst) return 0;
    let e = inst.livre ? num(inst.livre.esp, 0) : (refDe(inst) ? refDe(inst).esp : 0);
    modsDeInst(inst).forEach(id => { if(MODS[id] && MODS[id].esp) e += MODS[id].esp; });
    return Math.max(0, e);
  };
  const espacoDe = inst => espacoUnit(inst) * Math.max(1, int(inst && inst.qtd, 1, 99, 1));

  let seq = 0;
  const novoUid = () => 'i' + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
  const novoItem = (refId, o) => {
    const ref = porId(refId); if(!ref) return null;
    o = o || {};
    const x = { uid: novoUid(), ref: ref.id, qtd: Math.max(1, int(o.qtd, 1, 99, 1)), mods: [], origem: o.origem === 'avulso' ? 'avulso' : 'ordem', equip: '' };
    if(ref.elementos) x.elemento = ref.elementos.includes(o.elemento) ? o.elemento : '';
    return x;
  };

  /* Item fora do catálogo (achado, feito em casa, amaldiçoado): só nome, categoria, espaços e nota */
  const novoLivre = o => {
    o = o || {};
    const nome = typeof o.nome === 'string' ? o.nome.trim().slice(0, 60) : ''; if(!nome) return null;
    return { uid: novoUid(), ref: '', qtd: 1, mods: [], origem: 'avulso', equip: '',
      livre: { nome, cat: int(o.cat, 0, 10, 0), esp: Math.max(0, Math.min(99, num(o.esp, 0))), nota: typeof o.nota === 'string' ? o.nota.slice(0, 300) : '' } };
  };

  const lista = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.keys(v).sort((a, b) => Number(a) - Number(b)).map(k => v[k]) : []);
  const texto = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const ATRS = ['agi', 'for', 'int', 'pre', 'vig'];
  const normalizarItem = x => {
    if(!x || typeof x !== 'object') return null;
    const uid = texto(x.uid, 40); if(!uid) return null;
    const o = { uid, qtd: Math.max(1, int(x.qtd, 1, 99, 1)), mods: [], origem: x.origem === 'avulso' ? 'avulso' : 'ordem', equip: x.equip === 'maos' || x.equip === 'vestido' ? x.equip : '' };
    if(x.livre && typeof x.livre === 'object'){
      const nome = texto(x.livre.nome, 60).trim(); if(!nome) return null;
      o.ref = ''; o.livre = { nome, cat: int(x.livre.cat, 0, 10, 0), esp: Math.max(0, Math.min(99, num(x.livre.esp, 0))), nota: texto(x.livre.nota, 300) };
    } else {
      const ref = porId(x.ref); if(!ref) return null;
      o.ref = ref.id;
      o.mods = limparMods(ref, lista(x.mods));
      if(ref.elementos) o.elemento = ref.elementos.includes(x.elemento) ? x.elemento : '';
    }
    if(x.maos === 2) o.maos = 2;
    if(typeof x.municao === 'string' && x.municao) o.municao = x.municao.slice(0, 40);
    if(typeof x.nota === 'string' && x.nota) o.nota = x.nota.slice(0, 300);
    return o;
  };
  /* O Firebase não guarda [] nem {} e devolve listas como objeto: aqui tudo volta ao formato certo */
  const normalizar = opi => {
    const o = opi && typeof opi === 'object' ? opi : {};
    const vistos = new Set();
    const itens = lista(o.itens).map(normalizarItem).filter(x => x && !vistos.has(x.uid) && vistos.add(x.uid));
    itens.forEach(x => { if(x.municao && !itens.some(m => m.uid === x.municao)) delete x.municao; });
    const ferim = lista(o.ferim).filter(f => f && typeof f === 'object' && ATRS.includes(f.attr)).slice(0, 30).map(f => ({ attr: f.attr }));
    const fav = typeof o.fav === 'string' && itens.some(x => x.uid === o.fav && refDe(x) && refDe(x).tipo === 'arma') ? o.fav : '';
    return { itens, pp: int(o.pp, -999, 99999, 0), ferim, fav };
  };

  /* ---------- carga (p. 53) ---------- */
  const capacidade = (forca, itens) => {
    const f = Math.max(0, Math.trunc(num(forca, 0)));
    let cap = f === 0 ? 2 : f * 5;
    lista(itens).forEach(i => { const r = refDe(i); if(r && r.carga) cap += r.carga * Math.max(1, int(i.qtd, 1, 99, 1)); });
    return cap;
  };
  /* Passou da capacidade: sobrecarregado (−5 na Defesa e em perícias de carga, −3 m). Nunca pode passar do dobro. */
  const carga = (forca, itens) => {
    const l = lista(itens), cap = capacidade(forca, l), usado = l.reduce((s, i) => s + espacoDe(i), 0);
    return { usado, cap, maximo: cap * 2, sobrecarregado: usado > cap, penDef: usado > cap ? -5 : 0, passouDoMaximo: usado > cap * 2 };
  };

  /* ---------- patentes (Tabela 3.1) e prestígio (Tabela 3.2) ---------- */
  const PATENTES = [
    { pp: 0, nome: 'Recruta', credito: 'Baixo', limites: [2, 0, 0, 0] },
    { pp: 20, nome: 'Operador', credito: 'Médio', limites: [3, 1, 0, 0] },
    { pp: 50, nome: 'Agente especial', credito: 'Médio', limites: [3, 2, 1, 0] },
    { pp: 100, nome: 'Oficial de operações', credito: 'Alto', limites: [3, 3, 2, 1] },
    { pp: 200, nome: 'Agente de elite', credito: 'Ilimitado', limites: [3, 3, 3, 2] }
  ];
  const PP_EVENTOS = [['Solução do caso', 10], ['Pista adicional encontrada', 2], ['Morte de inocente', -2], ['Morte de membro do grupo', -5]];
  const patenteDe = pp => {
    const n = num(pp, 0); let r = PATENTES[0];
    PATENTES.forEach(p => { if(n >= p.pp) r = p; });
    return r;
  };
  /* Só item da Ordem de categoria I a IV conta nos limites; categoria 0 não tem limite e item avulso não vem da Ordem */
  const contagemPorCategoria = (itens, reducao, favUid) => {
    const usado = [0, 0, 0, 0];
    lista(itens).forEach(i => {
      if(!i || i.origem === 'avulso') return;
      const c = categoriaDe(i, i.uid === favUid ? reducao : 0);
      if(c >= 1) usado[Math.min(c, 4) - 1] += Math.max(1, int(i.qtd, 1, 99, 1));
    });
    return { usado };
  };
  const avisosPatente = (itens, pp, reducao, favUid) => {
    const p = patenteDe(pp), u = contagemPorCategoria(itens, reducao, favUid).usado, out = [];
    u.forEach((n, i) => { if(n > p.limites[i]) out.push({ cat: i + 1, usado: n, limite: p.limites[i] }); });
    return out;
  };
  /* Arma favorita: A Favorita (NEX 10), Técnica Secreta (40) e Máquina de Matar (99) do Aniquilador baixam a categoria em I, II e III */
  const reducaoFavorita = poderes => {
    const l = lista(poderes);
    return l.includes('aniquilador.99') ? 3 : l.includes('aniquilador.40') ? 2 : l.includes('aniquilador.10') ? 1 : 0;
  };

  /* ---------- armas: o que a ficha precisa para rolar ---------- */
  const ALCANCES = ['curto', 'medio', 'longo', 'extremo'];
  const maisUmDado = d => String(d).replace(/(\d+)d(\d+)/, (m, n, l) => (Number(n) + 1) + 'd' + l);
  const temProfArma = (ref, prof) => {
    if(ref.prof === 'simples') return true;
    if(ref.prof === 'pesada') return !!prof['arma-pesada'];
    return !!(prof.tatica || (ref.modo === 'fogo' && prof['tatica-fogo']) || (ref.modo !== 'fogo' && prof['tatica-cac-disparo']));
  };
  const montarAtaque = (inst, ref, c, arremesso) => {
    const mods = modsDeInst(inst), ef = c.efeitos || {}, prof = c.prof || {};
    const forca = num(c.forca), agi = num(c.agi);
    const agil = ref.agil;
    const corpo = ref.modo === 'cac' && !arremesso;
    const luta = corpo;
    const atributo = luta ? (agil ? 'agi' : 'for') : 'agi';
    const danoAttr = (ref.modo === 'cac' || ref.modo === 'arremesso') ? (agil ? 'agi' : 'for') : (ref.forcaDano ? 'for' : '');
    let dano = inst.maos === 2 && ref.danoDuas ? ref.danoDuas : ref.dano;
    if(corpo && ef.golpePesado) dano = maisUmDado(dano);
    if(mods.includes('calibre-grosso')) dano = maisUmDado(dano);
    let mult = ref.crit[1], margem = ref.crit[0], bonusAtaque = 0;
    const bonusDano = [];
    const val = danoAttr === 'agi' ? agi : danoAttr === 'for' ? forca : 0;
    if(danoAttr && val > 0) bonusDano.push({ label: danoAttr.toUpperCase(), value: val });
    if(mods.includes('certeira')) bonusAtaque += 2;
    if(mods.includes('alongada')) bonusAtaque += 2;
    if(mods.includes('cruel')) bonusDano.push({ label: 'Cruel', value: 2 });
    if(mods.includes('perigosa')) margem -= 2;
    if(mods.includes('mira-laser')) margem -= 2;
    margem = Math.max(2, margem);
    const mun = c.municao && ref.municao && c.municao.ref === ref.municao ? c.municao : null;
    if(mun){
      const mm = modsDeInst(mun);
      if(mm.includes('dum-dum')) mult += 1;
      if(mm.includes('explosiva')) dano += '+2d6';
    }
    if(ref.modo === 'fogo' && ef.dano && ef.dano.fogo) bonusDano.push({ label: 'Poder', value: ef.dano.fogo });
    if(ref.modo === 'cac' && ef.dano && ef.dano.cac) bonusDano.push({ label: 'Poder', value: ef.dano.cac });
    let dadosAtaque = 0;
    const semProf = !temProfArma(ref, prof);
    if(semProf) dadosAtaque -= 2;
    if(ref.pen && !(ref.penDuasMaos && inst.maos === 2)) dadosAtaque -= ref.pen;
    let alcance = ref.alc;
    if(mods.includes('mira-telescopica') && alcance){ const i = ALCANCES.indexOf(alcance); if(i >= 0) alcance = ALCANCES[Math.min(i + 1, 3)]; }
    if(arremesso) alcance = ref.alc || 'curto';
    const notas = [];
    if(semProf) notas.push('Sem proficiência: −2d20 no ataque.');
    if(ref.id === 'motosserra') notas.push('Cada 6 no dano rola um dado de dano a mais.');
    if(ref.id === 'metralhadora') notas.push('Força 4 ou apoio no tripé; sem isso, −5 no ataque.');
    if(ref.id === 'espingarda' || ref.id === 'espingarda-de-cano-duplo') notas.push('Alcance médio ou maior: metade do dano.');
    if(mods.includes('tatica')) notas.push('Saque como ação livre.');
    return {
      uid: inst.uid, ref: ref.id, nome: ref.nome + (arremesso ? ' (arremesso)' : ''), pericia: luta ? 'luta' : 'pontaria', atributo, danoAttr,
      dano, bonusDano, margem, mult, bonusAtaque, dadosAtaque, alcance, dtipo: ref.dtipo, automatica: ref.auto || mods.includes('ferrolho-automatico'),
      compensador: mods.includes('compensador'), semProf, mao: ref.mao, naoLetal: false, notas
    };
  };
  const ataqueDe = (inst, c) => { const ref = refDe(inst); return ref && ref.tipo === 'arma' ? montarAtaque(inst, ref, c || {}, ref.modo === 'arremesso') : null; };
  const ataquesDe = (inst, c) => {
    const a = ataqueDe(inst, c); if(!a) return [];
    const ref = refDe(inst);
    return ref.arremessavel ? [a, montarAtaque(inst, ref, c || {}, true)] : [a];
  };
  const aplicarRajada = a => {
    if(!a || !a.automatica) return a;
    return Object.assign({}, a, { dano: maisUmDado(a.dano), dadosAtaque: a.dadosAtaque - (a.compensador ? 0 : 1), rajada: true });
  };
  /* Soco, chute: arma leve de 1d3 não letal. Artista Marcial o torna ágil e letal: 1d6, 1d8 no NEX 35% e 1d10 no 70% */
  const desarmado = c => {
    c = c || {}; const ef = c.efeitos || {}, nex = num(c.nex);
    const am = !!ef.artistaMarcial, atributo = am ? 'agi' : 'for', v = num(atributo === 'agi' ? c.agi : c.forca);
    return {
      uid: 'desarmado', ref: '', nome: 'Ataque desarmado', pericia: 'luta', atributo, danoAttr: atributo,
      dano: am ? (nex >= 70 ? '1d10' : nex >= 35 ? '1d8' : '1d6') : '1d3', bonusDano: v > 0 ? [{ label: atributo.toUpperCase(), value: v }] : [],
      margem: 20, mult: 2, bonusAtaque: 0, dadosAtaque: 0, alcance: '', dtipo: 'I', automatica: false, compensador: false, semProf: false, mao: 'leve', naoLetal: !am, notas: []
    };
  };

  /* ---------- proteções ---------- */
  const profProt = (ref, prof) => ref.peso === 'pesada' ? !!prof['prot-pesada'] : !!prof['prot-leve'];
  const defesaDeItens = (itens, c) => {
    c = c || {}; const prof = c.prof || {}, ef = c.efeitos || {};
    const vestidas = lista(itens).filter(i => i && i.equip && refDe(i) && refDe(i).tipo === 'protecao');
    const corpo = vestidas.filter(i => i.equip === 'vestido' && !refDe(i).escudo);
    const escudos = vestidas.filter(i => i.equip === 'maos' && refDe(i).escudo);
    const valor = i => { const r = refDe(i), m = modsDeInst(i); return r.def + (m.includes('reforcada') ? 2 : 0) + (ef.tanque && r.peso === 'pesada' && !r.escudo ? 2 : 0); };
    const rdDe = i => { const r = refDe(i), m = modsDeInst(i); return Math.max(m.includes('blindada') ? 5 : r.rd, 0) + (ef.tanque && r.peso === 'pesada' && !r.escudo ? 2 : 0); };
    let melhor = null;
    corpo.forEach(i => { if(!melhor || valor(i) > valor(melhor)) melhor = i; });
    let def = melhor ? valor(melhor) : 0, rd = melhor ? rdDe(melhor) : 0, penCarga = melhor && refDe(melhor).peso === 'pesada' ? -5 : 0;
    const escudo = escudos[0];
    if(escudo) def += valor(escudo);
    const usadas = [melhor, escudo].filter(Boolean);
    const semProf = usadas.some(i => !profProt(refDe(i), prof));
    return { def, rd, penCarga, dadosForAgi: semProf ? -2 : 0, semProf, corpo: melhor ? melhor.uid : '', escudo: escudo ? escudo.uid : '' };
  };

  /* ---------- Ferimentos Debilitantes (regra opcional, SaH): 1d6 sorteia o atributo; 6 é só superficial ---------- */
  const atributoDoFerimento = d6 => ['agi', 'for', 'int', 'pre', 'vig', ''][int(d6, 1, 6, 1) - 1];
  const dadosPorFerimentos = (ferim, attr) => { const n = lista(ferim).filter(f => f && f.attr === attr).length; return n ? -n : 0; };
  const pvPerdidoPorFerimentos = (ferim, nivel) => lista(ferim).filter(f => f && f.attr === 'vig').length * Math.max(0, Math.trunc(num(nivel, 0)));

  /* Empunhadas: cada mão segura um item; arma de duas mãos usa as duas (com uma mão só se a regra da arma deixar) */
  const maosUsadas = itens => lista(itens).filter(i => i && i.equip === 'maos').reduce((s, i) => {
    const r = refDe(i); if(!r) return s + 1;
    return s + (r.tipo === 'arma' && (r.mao === 'duas' || i.maos === 2) ? 2 : 1);
  }, 0);

  /* ---------- ficha: tudo o que o app precisa, já calculado a partir de card (sem DOM) ---------- */
  const contextoDe = card => {
    const c = card && typeof card === 'object' ? card : {}, at = c.attributes || {}, au = c.auto || {}, ef = c.efeitos || {};
    return {
      forca: num(at.for), agi: num(at.agi), nivel: num(au.nivel != null ? au.nivel : c.level, 1), nex: num(au.nex != null ? au.nex : c.nex),
      prof: ef.prof && typeof ef.prof === 'object' ? ef.prof : { simples: true },
      efeitos: { dano: ef.dano || {}, golpePesado: !!ef.golpePesado, tanque: !!ef.tanque, artistaMarcial: !!ef.artistaMarcial }
    };
  };
  /* Armas empunhadas viram ataques (id "o:<uid>", arremesso "o:<uid>:t") e o desarmado vem sempre por último.
     opcoes.rajada = { <id>: true } liga a rajada nas armas automáticas. */
  const ataquesDaFicha = (card, opcoes) => {
    const opi = normalizar(card && card.opi), c = contextoDe(card), raj = (opcoes && opcoes.rajada) || {}, r = [];
    opi.itens.filter(i => i.equip === 'maos' && refDe(i) && refDe(i).tipo === 'arma').forEach(i => {
      const ctxArma = Object.assign({}, c, { municao: i.municao ? opi.itens.find(m => m.uid === i.municao) || null : null });
      ataquesDe(i, ctxArma).forEach((a, n) => {
        const id = 'o:' + i.uid + (n ? ':t' : '');
        r.push(Object.assign(raj[id] ? aplicarRajada(a) : a, { id }));
      });
    });
    r.push(Object.assign(desarmado(c), { id: 'o:desarmado' }));
    return r;
  };
  const defesaDaFicha = card => {
    const opi = normalizar(card && card.opi), c = contextoDe(card), d = defesaDeItens(opi.itens, c), cg = carga(c.forca, opi.itens);
    return Object.assign({}, d, { penSobrecarga: cg.penDef, penPericias: d.penCarga + cg.penDef });
  };
  /* Dados que o atributo ganha ou perde: Ferimentos Debilitantes do próprio atributo e proteção sem proficiência (Força e Agilidade) */
  const dadosDoTeste = (card, attr) => {
    if(!attr) return 0;
    const opi = normalizar(card && card.opi);
    return dadosPorFerimentos(opi.ferim, attr) + (attr === 'for' || attr === 'agi' ? defesaDaFicha(card).dadosForAgi : 0);
  };
  const periciaDeCarga = key => key === 'acrobacia' || key === 'crime' || key === 'furtividade';

  return {
    CATALOGO, TIPOS, MODS, PATENTES, PP_EVENTOS, ELEM, novoLivre,
    contextoDe, ataquesDaFicha, defesaDaFicha, dadosDoTeste, periciaDeCarga,
    porId, modsDe, modValido, limparMods, romano, nomeDe, refDe, categoriaDe, espacoDe, espacoUnit, novoItem, normalizar,
    capacidade, carga, patenteDe, contagemPorCategoria, avisosPatente, reducaoFavorita,
    ataqueDe, ataquesDe, aplicarRajada, desarmado, defesaDeItens, maosUsadas,
    atributoDoFerimento, dadosPorFerimentos, pvPerdidoPorFerimentos
  };
});
