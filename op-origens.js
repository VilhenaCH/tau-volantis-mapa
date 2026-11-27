/* Tau Volantis · Ordem Paranormal: origens (dados puros, sem DOM).
   Carrega no navegador como window.TVOPOrigens e no Node (testes) via require.
   Fontes: Livro de Regras, Tabela 1.1 (p. 19) e Sobrevivendo ao Horror, "Novas Origens" (Tabela 1.1, p. 12).
   "pagina" é a página do livro onde a origem começa. Os resumos são descrições próprias e curtas; o texto
   completo está no livro. Nesta mesa só existem PV e PD, então todo custo em esforço entra como custoPD
   (null quando o poder não tem custo). */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory();
  else root.TVOPOrigens = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';

  /* [id, nome, pagina, perícias fixas, perícias livres, poder, custoPD, resumo] */
  const BASE = [
    ['academico', 'Acadêmico', 16, ['ciencias', 'investigacao'], 0, 'Saber é Poder', 2, 'Gasta 2 PD para somar +5 em um teste que use Intelecto.'],
    ['agente-de-saude', 'Agente de Saúde', 16, ['intuicao', 'medicina'], 0, 'Técnica Medicinal', null, 'Ao curar alguém, soma seu Intelecto aos PV recuperados.'],
    ['amnesico', 'Amnésico', 16, [], 2, 'Vislumbres do Passado', null, 'Duas perícias à escolha do mestre. Uma vez por sessão, um teste de Intelecto (DT 10) para reconhecer algo de antes da amnésia; passando, ganha 1d4 PD temporários e, a critério do mestre, uma informação.'],
    ['artista', 'Artista', 17, ['artes', 'enganacao'], 0, 'Magnum Opus', null, 'Uma vez por missão, uma pessoa em cena de interação o reconhece: você ganha +5 em Presença e em perícias de Presença contra ela.'],
    ['atleta', 'Atleta', 17, ['acrobacia', 'atletismo'], 0, '110%', 2, 'Gasta 2 PD para +5 em teste de perícia baseado em Força ou Agilidade (menos Luta e Pontaria).'],
    ['chef', 'Chef', 17, ['fortitude', 'profissao'], 0, 'Ingrediente Secreto', null, 'No interlúdio, ao cozinhar, você e quem se alimentou com você recebem o benefício de dois pratos.'],
    ['criminoso', 'Criminoso', 17, ['crime', 'furtividade'], 0, 'O Crime Compensa', null, 'Depois de uma missão, leva um item encontrado para a seguinte sem que ele conte no limite de itens da patente.'],
    ['cultista-arrependido', 'Cultista Arrependido', 18, ['ocultismo', 'religiao'], 0, 'Traços do Outro Lado', null, 'Escolhe um poder paranormal. A penalidade inicial que o livro base impõe não vale nesta mesa, que usa PD.'],
    ['desgarrado', 'Desgarrado', 18, ['fortitude', 'sobrevivencia'], 0, 'Calejado', null, 'Ganha +1 PV para cada 5% de NEX.'],
    ['engenheiro', 'Engenheiro', 18, ['profissao', 'tecnologia'], 0, 'Ferramenta Favorita', null, 'Um item escolhido (menos armas) conta como uma categoria abaixo para você.'],
    ['executivo', 'Executivo', 18, ['diplomacia', 'profissao'], 0, 'Processo Otimizado', 2, 'Gasta 2 PD para +5 em teste durante um teste estendido ou ao revisar documentos.'],
    ['investigador', 'Investigador', 19, ['investigacao', 'percepcao'], 0, 'Faro para Pistas', 1, 'Uma vez por cena, gasta 1 PD para +5 em um teste para procurar pistas.'],
    ['lutador', 'Lutador', 19, ['luta', 'reflexos'], 0, 'Mão Pesada', null, '+2 nas rolagens de dano corpo a corpo.'],
    ['magnata', 'Magnata', 20, ['diplomacia', 'pilotagem'], 0, 'Patrocinador da Ordem', null, 'Seu limite de crédito conta como um nível acima do atual.'],
    ['mercenario', 'Mercenário', 20, ['iniciativa', 'intimidacao'], 0, 'Posição de Combate', 2, 'No primeiro turno de cada cena de ação, gasta 2 PD para ganhar uma ação de movimento extra.'],
    ['militar', 'Militar', 20, ['pontaria', 'tatica'], 0, 'Para Bellum', null, '+2 nas rolagens de dano com armas de fogo.'],
    ['operario', 'Operário', 20, ['fortitude', 'profissao'], 0, 'Ferramenta de Trabalho', null, 'Escolhe uma arma simples ou tática que sirva de ferramenta da sua profissão: sabe usá-la e ganha +1 em ataque, dano e margem de ameaça com ela.'],
    ['policial', 'Policial', 20, ['percepcao', 'pontaria'], 0, 'Patrulha', null, '+2 na Defesa.'],
    ['religioso', 'Religioso', 20, ['religiao', 'vontade'], 0, 'Acalentar', null, '+5 em Religião para acalmar; quem você acalma recupera 1d6 + sua Presença em PD.'],
    ['servidor-publico', 'Servidor Público', 20, ['intuicao', 'vontade'], 0, 'Espírito Cívico', 1, 'Ao ajudar em um teste, gasta 1 PD para aumentar o bônus dado em +2.'],
    ['teorico-da-conspiracao', 'Teórico da Conspiração', 21, ['investigacao', 'ocultismo'], 0, 'Eu Já Sabia', null, 'Resistência a dano mental igual ao seu Intelecto.'],
    ['ti', 'T.I.', 21, ['investigacao', 'tecnologia'], 0, 'Motor de Busca', 2, 'Com acesso à internet, gasta 2 PD para trocar um teste de perícia qualquer por um teste de Tecnologia.'],
    ['trabalhador-rural', 'Trabalhador Rural', 21, ['adestramento', 'sobrevivencia'], 0, 'Desbravador', 2, 'Gasta 2 PD para +5 em Adestramento ou Sobrevivência; terreno difícil não reduz seu deslocamento.'],
    ['trambiqueiro', 'Trambiqueiro', 21, ['crime', 'enganacao'], 0, 'Impostor', 2, 'Uma vez por cena, gasta 2 PD para trocar um teste de perícia qualquer por um teste de Enganação.'],
    ['universitario', 'Universitário', 21, ['atualidades', 'investigacao'], 0, 'Dedicação', null, '+1 PD, e mais 1 a cada NEX ímpar (15%, 25%…); o limite de PD por turno sobe em 1.'],
    ['vitima', 'Vítima', 21, ['reflexos', 'vontade'], 0, 'Cicatrizes Psicológicas', null, 'Com a regra de PD: +1d20 em testes de Vontade contra efeitos de medo (Sobrevivendo ao Horror, p. 104).']
  ];

  const SAH = [
    ['amigo-dos-animais', 'Amigo dos Animais', 7, ['adestramento', 'percepcao'], 0, 'Companheiro Animal', null, 'Entende animais e muda a atitude deles com Adestramento; um animal companheiro age como aliado (+2 em uma perícia, e evolui aos 35% e 70% de NEX).'],
    ['astronauta', 'Astronauta', 8, ['ciencias', 'fortitude'], 0, 'Acostumado ao Extremo', 1, 'Gasta 1 PD para reduzir em 5 o dano de fogo, frio ou mental; cada nova vez na mesma cena custa +1 PD.'],
    ['chef-do-outro-lado', 'Chef do Outro Lado', 8, ['ocultismo', 'profissao'], 0, 'Fome do Outro Lado', null, 'Cozinha partes de criaturas do Outro Lado em pratos que dão RD 10 (ou vulnerabilidade, se o teste falhar) ao tipo de dano da criatura; ingerir aumenta o NEX em 3% por parte diferente.'],
    ['colegial', 'Colegial', 9, ['atualidades', 'tecnologia'], 0, 'Poder da Amizade', null, '+2 em todos os testes de perícia perto do melhor amigo; se ele morrer, seus PD totais caem 1 para cada 5% de NEX até o fim da missão.'],
    ['cosplayer', 'Cosplayer', 9, ['artes', 'vontade'], 0, 'Não É Fantasia, É Cosplay!', null, 'Faz disfarces com Artes no lugar de Enganação e ganha +2 em testes ligados à fantasia que veste.'],
    ['diplomata', 'Diplomata', 9, ['atualidades', 'diplomacia'], 0, 'Conexões', 2, '+2 em Diplomacia; gasta 10 minutos e 2 PD para trocar um teste de perícia ligada ao conhecimento de um NPC que possa ajudar por um teste de Diplomacia.'],
    ['explorador', 'Explorador', 9, ['fortitude', 'sobrevivencia'], 0, 'Manual do Sobrevivente', 2, 'Gasta 2 PD para +5 contra armadilhas, clima, doenças, fome, sede, fumaça, sono, sufocamento e veneno; no interlúdio, sono precário conta como normal.'],
    ['experimento', 'Experimento', 9, ['atletismo', 'fortitude'], 0, 'Mutação', null, 'Resistência a dano 2 e +2 em uma perícia de Força, Agilidade ou Vigor; em troca, -1d20 em Diplomacia.'],
    ['fanatico-por-criaturas', 'Fanático por Criaturas', 10, ['investigacao', 'ocultismo'], 0, 'Conhecimento Oculto', null, 'Identifica criaturas por pistas com Ocultismo e, passando, ganha +2 em testes contra ela até o fim da missão.'],
    ['fotografo', 'Fotógrafo', 10, ['artes', 'percepcao'], 0, 'Através da Lente', 2, 'Gasta 2 PD para +5 em Investigação ou Percepção olhando por uma câmera ou fotos (andando assim, desloca-se à metade).'],
    ['inventor-paranormal', 'Inventor Paranormal', 10, ['profissao', 'vontade'], 0, 'Invenção Paranormal', null, 'Um item de categoria 0 que executa um ritual de 1º círculo à escolha, sem custo, com teste de Profissão (engenheiro) para ativar; pode enguiçar e é consertado no interlúdio.'],
    ['jovem-mistico', 'Jovem Místico', 11, ['ocultismo', 'religiao'], 0, 'A Culpa é das Estrelas', 1, 'Escolhe um número da sorte; no início da cena gasta 1 PD e rola 1d6 para ganhar +2 nos testes de perícia se acertar.'],
    ['legista-do-turno-da-noite', 'Legista do Turno da Noite', 11, ['ciencias', 'medicina'], 0, 'Luto Habitual', 2, 'Sofre metade do dano mental em cenas ligadas à rotina de um legista; gasta 2 PD para +5 em Medicina (primeiros socorros ou necropsia).'],
    ['mateiro', 'Mateiro', 12, ['percepcao', 'sobrevivencia'], 0, 'Mapa Celeste', 2, 'Com o céu visível sabe sempre os pontos cardeais; gasta 2 PD para rolar Sobrevivência duas vezes e ficar com o melhor; sono precário conta como normal.'],
    ['mergulhador', 'Mergulhador', 12, ['atletismo', 'fortitude'], 0, 'Fôlego de Nadador', null, '+5 PV, prende a respiração por o dobro do Vigor em rodadas e nada em deslocamento normal.'],
    ['motorista', 'Motorista', 13, ['pilotagem', 'reflexos'], 0, 'Mãos no Volante', 2, 'Sem penalidade de ataque em veículo em movimento; gasta 2 PD para +5 em Pilotagem ou em resistência enquanto pilota.'],
    ['nerd-entusiasta', 'Nerd Entusiasta', 13, ['ciencias', 'tecnologia'], 0, 'O Inteligentão', null, 'O bônus da ação de interlúdio ler sobe de +1d6 para +2d6.'],
    ['profetizado', 'Profetizado', 13, ['vontade'], 1, 'Luta ou Fuga', null, 'Mais uma perícia ligada à sua premonição. +2 em Vontade; diante de algo ligado à premonição, ganha +2 PD temporários até o fim da cena.'],
    ['psicologo', 'Psicólogo', 13, ['intuicao', 'profissao'], 0, 'Terapia', 2, 'Usa Profissão (psicólogo) como Diplomacia; gasta 2 PD para trocar a resistência falha, sua ou de um aliado, contra dano mental por um teste de Profissão.'],
    ['reporter-investigativo', 'Repórter Investigativo', 13, ['atualidades', 'investigacao'], 0, 'Encontrar a Verdade', 2, 'Usa Investigação no lugar de Diplomacia para persuadir; gasta 2 PD para +5 em Investigação.']
  ];

  const montar = (fonte, linhas) => linhas.map(l => ({
    id: l[0], nome: l[1], fonte, pagina: l[2], pericias: l[3], periciasLivres: l[4],
    poder: { nome: l[5], custoPD: l[6], resumo: l[7] }
  }));

  const ORIGENS = montar('base', BASE).concat(montar('sah', SAH));

  function congelar(o){
    if(o && typeof o === 'object' && !Object.isFrozen(o)){ Object.freeze(o); Object.keys(o).forEach(k => congelar(o[k])); }
    return o;
  }

  function porId(id){ return ORIGENS.find(o => o.id === id); }

  return congelar({ ORIGENS, porId });
});
