# Tau Volantis — auditoria e mudanças desta rodada

Base: o ZIP `tau-volantis-mapa-main` (HTML + CSS + JS puro, Leaflet, Firebase compat v10 via CDN). Nada de build, npm ou terminal: continua sendo só enviar os arquivos pelo navegador.

## 1. Auditoria (o que o código real faz)

**Funciona de verdade**
- Mapa Leaflet com pins (17 tipos), tokens, áreas (polígono/retângulo/círculo), rotas com tempo estimado, busca, lista de navegação, agrupamento/veículos/abrigos.
- Login Google + perfil de jogador; sincronização em tempo real (Realtime Database); fallback em localStorage sem Firebase.
- Campanhas independentes (a "legacy" mantém os caminhos antigos), sessões, código de convite, papéis mestre/jogador.
- Saque por sorteio ponderado (940 itens, 11 tipos de local), pesca, animação de roleta, escolha de guardar/descartar.
- Inventário por token/NPC (modo espaços, carga por categoria ou livre), troca atômica entre dois donos, registro de transações (CSV) e auditoria no Discord com fila de reenvio.
- Dados completos (kh/kl/dh/dl, explosão, rerrolagem, sucessos, dados físicos), atalhos, ficha leve, necessidades (registro manual), relógio, exploração dos pins, ofício (receitas).
- Clima global com overlay e narração no Discord.

**Parcial / com problemas encontrados**
- Saque **não era persistente**: cada busca sorteava do zero; a "reserva" de um pin era um contador gravado junto com o array inteiro de pins (dois jogadores podiam sobrescrever um ao outro).
- Inventário sem quantidade (cada unidade ocupava um espaço), sem equipamento, sem condição, sem dividir/agrupar, sem contêineres.
- O menu "Sistema" não fechava ao escolher uma opção (deixava o painel aberto por trás da gaveta).
- Clima podia ser alterado por qualquer pessoa, mesmo com mestre definido.
- Permissões: no cliente, `isMaster()` e `canEditHolder()` são aplicadas; nas regras sugeridas, qualquer membro escreve em pins, tokens e inventários de qualquer um (a regra não distingue dono). Num arquivo `SUGESTAO`, **não dá para saber** quais regras estão publicadas de fato no Firebase.
- O link do webhook do Discord está escrito no `app.js`, que é público: quem abrir o site consegue lê-lo e postar no seu canal. **Preservado exatamente como estava** (conferido por hash), como você pediu. Se um dia quiser reduzir o risco, o caminho é rotacionar o webhook no Discord e colar o novo no mesmo lugar; não fiz isso.
- Pins/tokens/áreas/rotas são gravados como arrays inteiros: edições simultâneas em itens diferentes ainda podem se sobrescrever (não alterei, para não arriscar seus dados).

**Ainda não existe**
- Mapa tático (cenas, grade, névoa), encontros, presença de jogadores conectados, recursos compartilhados do grupo, tabelas de saque editáveis pelo mestre (hoje o mestre escolhe a tabela existente por contêiner), regras automáticas de sobrevivência.

## 2. O que mudou

**Inventário v2** (compatível: itens antigos continuam válidos; campos novos são opcionais, `v:2` marca instâncias novas)
- Pilhas com quantidade (comida, bebida, munição, médicos, combustível, plantas, materiais, peixes); usar consome 1; descartar parcial; **Dividir** e **Agrupar iguais**.
- **Equipamento**: 7 espaços (cabeça, tronco, mãos, pernas, botas, mochila, acessório) com capacidade configurável pelo mestre. O nome do item só *sugere* o espaço; nenhum bônus é aplicado.
- **Condição** (Quebrado → Novo) para armas, ferramentas, roupas etc.; ações Reparar/Condição registradas.
- **Inspecionar** (utilidade, origem, histórico daquela unidade), filtro por nome e categoria.
- Troca e ofício agora respeitam quantidades e capacidade por dono.

**Contêineres e saque persistente**
- O mestre marca um pin como contêiner (Mestre → Contêineres): tabela de saque, mínimo/máximo, capacidade, bloqueado/aberto.
- "Vasculhar" sorteia **uma única vez** (transação do Firebase); depois, o conteúdo é o que sobrou. "Pegar" também é transacional: dois jogadores no mesmo item → só um leva. Estados: inexplorado, parcial, esgotado, bloqueado. Reabastecer/esvaziar/bloquear só pelo mestre, sem reposição automática.
- Tudo fica nos caminhos de inventário que já existem (`inventories/{pin}` + `_meta`), então **não exige regras novas** do Firebase.

**Navegação por áreas** (menu "Áreas"): Mundo, Personagem, Inventário, Expedição, Diário, Grupo e Mestre (só aparece para o mestre). Painéis são folhas inferiores no celular.

**Diário**: entradas (resumo, pista, decisão, objetivo, nota), públicas ou privadas do mestre, objetivos com estado, linha do tempo (sessões, saques de contêiner, trocas, fabricações, eventos como mudança de clima, rolagens marcadas como relevantes).

**Grupo**: sessão, participantes, personagens com recursos e equipamento.

**Ficha**: recursos configuráveis (PV/PE/Sanidade ou o que a mesa definir; você escolhe nomes e máximos, sem suposição de regra), equipamento real, clima atual junto às necessidades.

**Mestre**: contêineres, dar item, recursos, espaços de equipamento, ajuste de necessidades em grupo (com confirmação e registro), **backup/restauração** (JSON; valida o arquivo, baixa um backup do estado atual antes de restaurar, exige digitar RESTAURAR).

## 3. Passo a passo pelo celular
1. No GitHub (navegador), abra o repositório → **Add file → Upload files** e envie `app.js`, `index.html` e `style.css` substituindo os atuais. `tv-icons.js` não mudou.
2. **Opcional, para o diário privado do mestre e o mapa tático funcionarem com Firebase**: Firebase Console → Realtime Database → Regras. Compare com `firebase-rules.SUGESTAO-v3.json` (inclui tudo da v2 mais as chaves do mapa tático). Sem isso, diário e tático mostram aviso ao salvar; todo o resto funciona. Eu não publiquei nem alterei nenhuma regra.
3. Na campanha original, quem ainda não é mestre toca em Campanhas → "Assumir como mestre" para liberar a área Mestre só para você (hoje, sem mestre definido, todos são tratados como mestre).

## 4. Como testei
Chromium no celular (360–420 px) com os CDNs servidos localmente: inventário completo (empilhar, equipar, dividir, condição, inspecionar), contêiner (vasculhar/pegar/guardar), navegação das áreas, diário, backup/restauração, ofício, dados e saque clássico, sem erros de console e sem rolagem horizontal. Com um Firebase simulado em memória e dois clientes ao mesmo tempo: um único vasculhador e nenhum item duplicado. **Não testado contra o Firebase real** (login Google e regras publicadas), nem em aparelho físico.

## 5. Decisões que dependem de você
- Quais necessidades e efeitos de sobrevivência devem ser automáticos (hoje: tudo manual, com ajuste em grupo pelo mestre).
- Se mochilas equipadas devem aumentar a capacidade, e quanto.
- Regras de PV/PE/Sanidade da sua adaptação (hoje só guardo os valores).
- Se quer restringir no Firebase quem escreve em tokens/inventários (exige reestruturar os dados).

## 6. Mapa tático (nova rodada)
**Onde fica:** menu **Áreas → Tático** (tela cheia; o botão ← volta ao mapa).

**O que faz**
- **Cenas**: o mestre cria cenas a partir de uma *grade em branco*, de uma *foto do celular* (reduzida para até 1600 px e guardada à parte, para não pesar na sincronização) ou de um *endereço de imagem* (por exemplo `cenas/posto.jpg`, subindo o arquivo numa pasta `cenas` do GitHub). "Ativar" faz o grupo todo ver a cena; "Ver" é só prévia do mestre. Quando o mestre ativa outra cena, os jogadores recebem um aviso.
- **Grade**: tamanho da casa, deslocamento horizontal/vertical, metros por casa e regra de diagonal (1 casa / alterna 1 e 2 / linha reta), ajustáveis com botões −5 −1 +1 +5 e com pré-visualização antes de salvar.
- **Tokens**: personagens do mapa (com o dono), inimigos, aliados e objetos (criar vários de uma vez: "Lobo 1…N"). Arrastar encaixa na casa. O jogador só arrasta o próprio token; o mestre arrasta todos.
- **Deslocamento**: cada token gasta casas por turno; o limite (padrão da cena e exceção por token) pode só **avisar**, **bloquear jogadores** ou ficar desligado. Nada mais é aplicado sozinho.
- **Combate**: iniciativa digitada pelo mestre (role em "Dados"), ordem, rodada, "Próximo" (zera o movimento de quem começa), opção de jogadores só moverem na vez do próprio token.
- **Régua**: toque em dois pontos; mostra casas e metros (só local, não é gravada).
- **Oculto**: o mestre pode ocultar/revelar tokens. Ocultos ficam num caminho separado (`gm-tactical`) que só o mestre assina; o jogador nem recebe o dado.

**Valores provisórios (confirme com a sua mesa):** 1,5 m por casa, 6 casas por turno, diagonal = 1 casa. Estão marcados na tela como padrões editáveis; não afirmo que sejam regra oficial.

**Para funcionar com Firebase:** publique `firebase-rules.SUGESTAO-v3.json` (inclui `tv-map:tactical`, `tv-map:tactical-img` e `tv-map:gm-tactical`, para campanhas novas e para a original). Sem isso, o app mostra aviso ao tentar gravar; o resto continua normal. As regras v3 deixam o jogador gravar só nos próprios tokens e reservam cenas, grade, regras, turnos e ocultos ao mestre. Não publiquei nada.

**Limites conhecidos**
- A imagem da cena **não é secreta**: quem abre a cena a vê inteira. Só os tokens ocultos são realmente privados. Não há névoa de guerra nesta versão.
- O limite de deslocamento é um apoio de mesa: o app o aplica no aparelho, e as regras v3 não conferem a conta de casas (alguém que mexa no banco por fora poderia burlar).
- Tokens do tático são independentes dos tokens do mapa geográfico (guardam só nome, dono e vínculo).
- Testado em Chromium 360–420 px e com dois clientes simulados (mestre e jogador), **não** no Firebase real nem em aparelho físico.

## 7. Revisão de UX e acessibilidade (menu Áreas e mapa tático)
Revisei com critérios de acessibilidade (WCAG 2.1 A/AA), as 10 heurísticas de usabilidade e regras de acabamento visual. O que mudou:
- **Mover sem arrastar**: botões direcionais (8 direções, 1 casa por toque) no painel do token e setas do teclado com o token em foco. Em celular, arrastar com casas pequenas é impreciso; antes só havia arrasto.
- **Desfazer**: restaura a posição e o movimento do último deslocamento.
- **Teclado e leitor de tela**: tokens focáveis, com nome falado (nome, tipo, coluna e linha, se está oculto ou na vez); o foco volta ao token depois de mover; avisos (toasts), barra de turno e régua são anunciados.
- **Alvos de toque** de pelo menos 44 px em todos os botões e campos do tático; foco visível em todos os controles.
- **Texto mínimo de 11 px** (antes havia textos de 9 a 10 px) e números alinhados nos contadores.
- **Sem brilho nem animação em loop**: seleção e vez atual agora usam anel sólido e uma seta ▶ (a vez não depende só de cor).
- **Mais cuidado**: confirmação ao encerrar combate; texto "Carregando a cena…" enquanto a imagem abre; mensagens de erro para jogadores sem jargão ("Avise o mestre"); o mapa se reajusta quando o painel inferior abre ou fecha; ao abrir o tático o foco vai para "Voltar", e ao fechar volta ao menu.
- Contrastes medidos: texto de apoio 5,4:1, texto principal 14:1, bordas de campo 3,4:1, inimigo 4,7:1 (todos acima do mínimo).

Ainda pendente (não mexi): ler as telas antigas (inventário, hub) com o mesmo critério; textos de 10 px existentes nelas continuam.

## 8. Melhorias de interface aplicadas (a partir do design)
- **Aviso de cena ativa** no mapa do mundo: quando o mestre ativa uma cena tática, aparece uma faixa "Cena tática ativa · nome" com o botão **Abrir** e um **×** para dispensar (volta a aparecer quando a cena ativa mudar).
- **Menu Áreas**: o botão Tático mostra o nome da cena ativa e o selo **Ao vivo**; **Dados** agora é um botão do menu (antes era um botão solto na lateral).
- **Barra do tático com 6 botões** (Régua, Centro, Token, Combate, Cena, Dados). "Cenas" e "Grade" viraram um só botão **Cena**; dentro dele há **Ajustar grade** para a cena em exibição.
- **Desfazer movimento** virou uma pílula flutuante no canto do mapa, só aparece depois de um movimento.
- **Painel do token**: contador grande "x/y casas", quadradinhos de movimento, metros usados e as setas de direção ao lado; ícones em vez de emojis.
- Testado em 360, 390 e 420 px: sem rolagem horizontal, alvos de pelo menos 44 px, faixa de aviso acima da barra de abas. Não testado em aparelho físico nem no Firebase real.

## 9. Correção: campanha nova que sumia + código de convite
**O que acontecia.** Ao criar uma campanha, o app gravava a campanha e a sessão dela numa gravação só. As regras do Firebase (`campaign-sessions`) só deixam gravar a sessão depois que a campanha já existe, então o Firebase recusava a gravação inteira. O app mostrava a campanha por um instante (cópia local), depois ela sumia, e o aviso "Abrir agora?" aparecia mesmo assim, porque a falha não era conferida. O mesmo problema impedia a campanha original de ser gravada por completo (ficava sem código de convite e sem a marca "ativa").

**O que mudou (só no `app.js`; as regras não foram alteradas).**
- A campanha é gravada primeiro, depois a sessão, depois os dados copiados. Cada etapa é conferida.
- Se o Firebase recusar, aparece um aviso claro ("A campanha não foi salva. O Firebase recusou a gravação…") e o app não pergunta se quer abrir.
- A campanha original passa a ser gravada em duas etapas, e o registro incompleto que já existe no banco é consertado sozinho (id, data de criação, sessão ativa), quando você é o mestre.
- Novos botões na lista de campanhas, só para o mestre: **Gerar código** (quando não há), **Copiar código** e **Trocar código** (pede confirmação; o código antigo deixa de funcionar para novos jogadores, e quem já entrou continua na campanha).
- Os códigos não se repetem entre campanhas; entrar com o código aceita letras minúsculas.
- Entrar na campanha e assumir como mestre também avisam quando a gravação falha.

**Como testei.** Simulei no teste a regra do Firebase que recusa a gravação (e reproduzi o sumiço antes da correção). Depois da correção, testei criar campanha (vazia e com mapa-modelo), recarregar a página, gerar/trocar/copiar código, um jogador entrando pelo código, o código antigo sendo recusado e o aviso quando o Firebase recusa. Não testei no Firebase real.

## 10. Correção: excluir campanha
Dois problemas, os dois reproduzidos em teste:
- **O botão "Excluir" não aparecia na campanha que está aberta.** Como uma campanha recém-criada normalmente fica aberta, parecia que a exclusão não existia. Agora o botão aparece em qualquer campanha sua, menos a original. Ao excluir a que está aberta, o app volta para a campanha original.
- **Com as regras antigas do Firebase** (`firebase-rules.SUGESTAO.json` e `-v2`), o banco recusa apagar alguns tipos de dado (diário, tático), e a exclusão parava no meio, sem aviso. Agora cada tipo de dado é apagado separadamente, o que o banco recusar é pulado (com aviso), e a campanha e as sessões são removidas no fim. Se a remoção da campanha falhar, aparece um aviso claro. Para apagar tudo de verdade, publique as regras `firebase-rules.SUGESTAO-v3.json`.
- A confirmação (digitar o nome) agora ignora maiúsculas/minúsculas e espaços nas pontas.

---

# Plano em 4 fases (rodada atual)

Tudo é **aditivo**: campos novos são opcionais, nada que já existia foi removido do banco, não há dependência externa nova e os ícones novos são SVG (nenhum emoji). Cada fase foi testada antes de começar a próxima. Arquivos alterados: `app.js`, `index.html`, `style.css` (o `tv-icons.js` e as regras do Firebase não mudaram).

## 11. Fase 1 — tamanhos, token tático com imagem, saque automático por tipo de pin
- **Pins e tokens menores.** Pin comum 26 px; NPC, veículo, abrigo e token 36 px (antes: NPC e token 44 px). A etiqueta com o nome continua só com a primeira palavra.
- **Token do mapa tático com imagem.** Se o token tem foto/GIF, o tático mostra a imagem; sem imagem, continuam as iniciais. A imagem acompanha o token ao trocar.
- **Contêiner de saque automático.** Os pins que são local de saque ganham no popup o botão **Vasculhar**, cada um com a tabela do seu tipo: Saque (casas), Médico (farmácias), Suprimentos (mercados), Combustível (oficinas), Veículo (veículos), Abrigo (acampamentos), Água (rios), Munição, Rádio e Extração (bases) e Radiação (convergência). O primeiro uso sorteia da tabela daquele tipo, grava os itens no inventário do pin e abre o contêiner; depois disso o botão some e nada novo é sorteado (nem ao recarregar). Nota, Perigo, Ameaça, Armadilha, Pino e NPC não viram contêiner. O mestre pode desligar (`container.enabled:false`) ou trocar a tabela (`container.locKey`) por pin.

## 12. Fase 2 — ficha de Ordem Paranormal
- **Atributos** AGI, FOR, INT, PRE e VIG; **perícias** com treino (Destreinado +0, Treinado +5, Veterano +10, Expert +15) e campo "Outros"; total mostrado em cada perícia e botão de rolar.
- **Barras de PV e PD.** Você pediu que DET e PD fossem a mesma coisa: existe só **PD** (azul). Não há PE nem Sanidade.
- **Ataques**: nome, atributo, perícia, dano, margem de crítico e multiplicador. A rolagem de ataque marca CRÍTICO quando o d20 natural cai na margem; o botão de dano rola os dados multiplicados (o bônus fixo não multiplica).
- **Condições** com efeito automático nas rolagens (Abalado, Apavorado, Debilitado, Esmorecido, Fraco, Ofuscado). O texto da rolagem mostra a conta, ex.: `3d20 maior (AGI 3) [(5), 15, (8)] → 15 + Treinado 5 − 2 (Abalado) = 18`. Vulnerável e as outras condições ficam só como marcação.
- **Migração sem perda.** Fichas antigas mostram um aviso: "Migrar" copia os dados para o formato novo mantendo uma cópia (`skillsLegacy`, `resLegacy`) e **não toca** em `skills`, `res`, `notes`, `reminders`, `needs`; "Continuar no formato antigo" não grava nada; dá para voltar ao formato antigo depois.

## 13. Fase 3 — dock, Índice, rolagem rápida e feed vivo
- **Dock de 5 botões** no rodapé: Rolar, Saque, Inventário, Tático, Mais. Um painel por vez; o botão ativo fica marcado; o Tático mostra um ponto quando há cena ativa.
- **Índice (Mais)** com busca (ignora acentos): tudo que saiu do dock (Personagem, Diário, Grupo, Mestre, Mundo/Clima, Sessão, Ofício, Dados, Campanhas, Adicionar ao mapa, Camadas e lista do mapa). A aba "Registro" foi removida; o CSV continua no Índice.
- **Rolagem rápida** (Rolar): d4 a d100, vantagem/desvantagem, expressão livre, e as perícias e ataques do personagem ativo.
- **Feed vivo** unificado (dados, itens e diário em ordem de tempo): chip "Feed da mesa" com contador de novidades no celular, coluna fixa à direita no desktop. Filtros Tudo/Dados/Itens/Diário por campanha; o mestre filtra também "só jogadores / só mestre". Itens privados do mestre nunca aparecem para jogadores.
- **Desktop (≥ 1100 px)**: 3 colunas — mini-ficha | mapa | feed.
- Tocar no mapa fecha as folhas abertas; emojis da interface viraram SVG.

## 14. Fase 4 — clima expandido e filtros do mapa
**Clima (só o mestre muda; o app só aplica modificadores enquanto o clima está ativo):**

| Clima | Efeito mostrado na mesa | O que o app aplica sozinho |
|---|---|---|
| Neblina | −5 Percepção; camuflagem total além de 9 m | −5 na perícia Percepção |
| Vento Forte | −2 ataques à distância; 50% por rodada de apagar chamas/dissipar névoa | −2 em ataques com a perícia Pontaria |
| Vendaval | −5 à distância; apaga chamas e dissipa névoas | −5 em ataques com Pontaria |
| Tempestade | −5 Percepção; efeitos de vendaval; 10% de raio por rodada (8d12) | −5 Percepção e −5 Pontaria; botão do mestre **Testar o raio** (d100 ≤ 10 → rola 8d12; tudo vai para o feed) |
| Nevasca Forte | −5 Percepção; terreno difícil (deslocamento ×2) | −5 Percepção; no mapa tático cada casa custa 2 de deslocamento (aviso e limite usam o custo dobrado) |

Calmo, Nevasca e Nevasca Espectral continuam como eram. Cada clima tem ícone SVG e efeito visual na tela (neblina, rajadas de vento, chuva, neve), que respeita "reduzir movimento". A troca grava um evento no feed ("Clima: A → B (efeitos)") e segue para o Discord como antes. Nas rolagens o modificador aparece na conta, ex.: `… − 5 (Clima: Neblina) = 17`. O que não é número (camuflagem, apagar chamas, dano) fica como lembrete para o mestre decidir.

**Filtros do mapa.** Barra de chips logo abaixo do cabeçalho: **Camadas, Pins, Tokens, Perigos, Rotas, Notas**.
- Cada chip liga/desliga uma categoria. *Tokens* inclui tokens e NPCs; *Perigos* inclui pins de perigo, ameaça, radiação e armadilha **e as áreas marcadas**; *Notas* são os pins de nota; *Pins* é o resto (saque, abrigo, água, veículo…). Nada é apagado: só deixa de aparecer.
- Chip desligado fica tracejado, com texto riscado e a **quantidade escondida**; o chip Camadas ganha um pontinho enquanto houver algo oculto.
- A escolha fica salva **neste aparelho, por campanha** (`tv-mapf:<campanha>`); não vai para o Firebase e não afeta os outros jogadores.
- Usar uma ferramenta de criação (pin, token, área, rota) ou "ir até" um item de uma categoria oculta religa essa categoria sozinho e avisa.
- **Camadas** abre uma folha com o **mapa-base** (Ruas/Relevo/Satélite), um aviso "Ocultos no mapa… / Mostrar tudo", e a **lista de itens para ir até** (a antiga gaveta de navegação, agora dentro da folha, com a mesma busca e os mesmos botões de excluir). O botão **Reiniciar o mapa** mudou para o rodapé dessa folha, com o aviso do que apaga (ainda pede confirmação). O painel flutuante de camadas do menu foi removido.

## 15. Como testei (fases 1–4)
Chromium headless com Firebase simulado (dois clientes, mestre e jogador), em 360, 390 e 420 px e em desktop 1280 px: **cerca de 700 verificações automáticas, todas passando** (clima: 67 + 12 do tático; filtros do mapa: 78; rodada final de larguras: 42; fase 3: 183; fases 1 e 2, tático, inventário, ofício, campanhas e a regressão antiga: o restante). Conferi também capturas de tela dos overlays de clima, dos chips e da folha Camadas. Sem erros de console. Sem rolagem horizontal, alvos de toque ≥ 44 px (chips incluem área de toque estendida).

## 16. O que NÃO foi verificado — leia antes de jogar
- **Nada foi testado em celular de verdade nem no Firebase real**; foi tudo em navegador simulado com banco de mentira. As regras `firebase-rules.SUGESTAO-v3.json` continuam as mesmas (não validam os campos novos, então funcionam publicadas ou não; publicar a v3 é opcional e é você quem publica).
- **Tabelas e condições de Ordem Paranormal escritas de memória** (lista de perícias, treino +5/+10/+15, efeitos de Abalado, Apavorado, Debilitado etc.). Confira com o livro; tudo é editável na ficha.
- **Interpretações minhas:** crítico = d20 natural ≥ margem (o dano multiplica só os dados, não o fixo); condições do mesmo grupo (ex.: Abalado e Apavorado) não se acumulam e vale só a pior; "ataque à distância" para o clima = ataque que usa a perícia **Pontaria**; "−5 em Percepção" vale para a perícia Percepção da ficha.
- **Filtros do mapa e do feed ficam por aparelho e por campanha** (localStorage). Trocar de celular volta tudo a "visível".
- A **v3 das regras não limita quem muda o clima**: a trava "só o mestre" está no app, não no banco (como já era).

## 17. Passo a passo pelo celular (GitHub)
Os três arquivos dependem um do outro (o `index.html` novo tem a barra de filtros e o `app.js` novo procura por ela). **Suba os três juntos, num único commit**, para ninguém abrir o site com versões misturadas:
1. Extraia o ZIP no celular.
2. No repositório: **Add file → Upload files** e selecione de uma vez `app.js`, `index.html` e `style.css` (eles substituem os antigos). Escreva uma mensagem e toque em **Commit changes**.
3. Não mexa em `tv-icons.js` nem nas regras. (Opcional: se ainda não publicou a v3, copie `firebase-rules.SUGESTAO-v3.json` para Firebase Console → Realtime Database → Regras → Publicar.)
4. Espere o GitHub Pages atualizar (1–2 min) e recarregue. O `index.html` agora chama `app.js?v=f4` e `style.css?v=f4`, então o navegador não reaproveita o `app.js` antigo do cache; se ainda assim aparecer a versão antiga, feche e abra o navegador.
5. Se você fizer outra atualização depois, troque `f4` por outro texto (ex.: `f5`) nessas duas linhas do `index.html`.


## 18. Regra de teste de perícia (Ordem Paranormal) — correção
- O **valor do atributo é a quantidade de d20** rolados; vale o **maior**. Atributo 0 → rola **2d20 e vale o menor**. O atributo **não é somado**: somam apenas treinamento, bônus avulso (Outros), condições e clima. Dados descartados aparecem entre parênteses no resultado.
- **Escolher o atributo**: cada perícia da ficha tem um seletor de atributo (campo opcional `skillsV2.<perícia>.attr`; sem ele vale o padrão do sistema, e a linha avisa "padrão XXX" quando foi trocado). Perícias livres também aceitam atributo.
- Na folha **Rolar** há "Atributo desta rolagem": vale só para aquela folha aberta (não altera a ficha) e volta ao padrão ao fechar.
- Condições seguem o atributo escolhido (ex.: Debilitado pesa em AGI/FOR/VIG, não em INT).
- Interpretações: ataques usam o mesmo critério (atributo do ataque define os dados); o crítico vale para o d20 que **ficou**; limite de 20 dados.
- Cache: `app.js?v=f10` / `style.css?v=f10` — nas próximas atualizações troque `f9` por outro texto.

## 19. Painel do personagem recolhível (tela larga)
- A mini-ficha da esquerda ganhou um botão X (recolher). Recolhida, o mapa ocupa a largura toda e aparece uma aba com o ícone de personagem na borda esquerda para reabrir. A escolha é lembrada por campanha neste aparelho. Em telas estreitas o painel não existe (como antes). O feed da direita já era recolhível.

## 20. Lugares reais do OpenStreetMap (hotel, farmácia, posto…) como locais de saque
**Atenção (f10): este módulo vem DESLIGADO por um interruptor geral no `index.html`. Veja a seção 24.**

**O que é.** Com o módulo ligado, hotéis, hospitais, farmácias, mercados, postos, delegacias e locais de fé que existem de verdade na região do mapa aparecem como pontos para explorar. Tocar no ponto abre um cartão (nome, marcação do OpenStreetMap, endereço, estado) com o botão **Vasculhar**.

**Como liga.** Mestre: Mesa de jogo → Campanhas → Configuração desta campanha → módulo **Lugares reais no mapa (OpenStreetMap)**. Aparecem as categorias (Saúde, Comércio, Combustível e oficinas, Hospedagem, Segurança, Locais de fé) e o modo **Quando aparecem**: sempre (a partir do zoom de cidade) ou só perto de um token (250 m). Escolha de módulo, categorias e modo ficam em `campaign-meta/<campanha>/config` (campos novos e opcionais; campanhas antigas não mudam). Chip **Lugares** na barra do mapa mostra/oculta a camada só para quem tocar (fica neste aparelho).

**Como funciona por baixo.**
- A consulta usa a API Overpass, em blocos de mapa no zoom 14, e só desenha com o zoom em 14 ou mais. O resultado fica guardado no aparelho por 14 dias; mexer no mapa dentro da área já carregada não gera consulta. **O jeito de consultar (servidores, tempos, avisos) foi refeito na seção 22**: a primeira versão (descrita aqui) pedia um bloco por vez e era lenta.
- Nada é gravado até alguém tocar em **Vasculhar**. Aí o lugar vira um **pin comum** (`id osm_<tipo><número>`, campos novos opcionais `osm` e `osmTag`), do tipo equivalente (Saúde → Médico, Comércio → Suprimentos, Combustível → Combustível, Hospedagem e Locais de fé → Saque, Segurança → Munição) e o saque usa o sistema de contêineres que já existia: tabela por tipo, sorteio uma única vez, estado compartilhado, histórico e inventário do contêiner. Jogadores e mestre podem vasculhar (as regras do Firebase atuais já permitem, não precisa publicar regras novas).
- O ponto candidato some do mapa quando o pin existe. **Excluir o pin** (mestre) apaga o inventário do lugar e o ponto volta a aparecer como inexplorado.
- Todos os outros recursos de pin valem: o mestre pode trocar a tabela de saque, bloquear, mudar mínimo/máximo, abastecer à mão.

**Limites que valem saber.** Os dados vêm de voluntários do OpenStreetMap: em cidades grandes são bons, em áreas rurais podem faltar lugares; nomes podem estar em branco ("sem nome"). O serviço Overpass público tem limite de uso justo; por isso as consultas são em blocos e guardadas no aparelho. Casas e escolas não entram. Sem internet, só aparecem os blocos já guardados.

**Não testado em aparelho real nem com o Overpass de verdade** (o ambiente de desenvolvimento não alcança a API). Os testes usaram respostas simuladas no mesmo formato.

## 21. Agrupamento de tokens ao afastar o mapa
**O que é.** Com o mapa afastado, tokens, NPCs, veículos e abrigos que ficam muito perto uns dos outros viram **um círculo só com o total** (ex.: 3 tokens + 3 NPCs + 1 carro = **7**). Ao aproximar, cada um volta ao seu lugar. É só visual: nada é salvo no banco e nada muda para os outros jogadores.

**Regras.**
- Vale com o zoom em **15 ou menos** (de rua para mais longe). Do zoom 16 em diante tudo aparece separado.
- Junta o que estiver a menos de **52 pixels** um do outro na tela. Por isso o bando se junta cedo ou tarde conforme você afasta, e quem está longe do bando continua sozinho.
- **Conta:** tokens (uma pilha conta pelos tokens que ela guarda), NPCs, veículos e abrigos. Tokens guardados dentro de um veículo ou abrigo não aparecem no mapa e não entram na conta. Pins comuns (lugares, notas, perigos…) não entram.
- Respeita os filtros da barra do mapa: se **Tokens** ou **Pins** estiver desligado, o que ele esconde não entra no círculo.
- **Tocar no círculo** aproxima o mapa até enquadrar o grupo (no máximo zoom 17). No teclado: Tab até o círculo e Enter ou espaço. O círculo tem rótulo para leitor de tela, por exemplo "Grupo de 7 no mapa: 3 tokens, 3 NPCs, 1 veículo. Toque para aproximar." Acima de 99 aparece "99+".
- **Não agrupa** enquanto você seleciona tokens (modo de seleção) nem enquanto arrasta um token ou pin. Um balão aberto num item que entra num grupo é fechado.
- "Ir até" de pin ou token (Índice e mesa de jogo) aproxima até o zoom 16 no mínimo, então o item procurado aparece sozinho.

**Desligar.** Camadas → botão **Agrupar ao afastar: ligado/desligado**. A escolha vale **só para este aparelho** (`localStorage`, chave `tv-cluster`; padrão: ligado). Não depende de campanha nem do mestre.

**Como foi feito.** Os marcadores de verdade não são removidos: o app só esconde (classe `cl-hide`) os que entraram num círculo e os mostra de volta ao aproximar. Recalcula a cada mudança de zoom e a cada redesenho de tokens/pins. Código em `app.js` (bloco "agrupamento de tokens ao afastar o mapa"), estilo em `style.css` (`.cl-mk`, `.cl-badge`), botão em `index.html` (folha Camadas).

**Limites.** Só o mapa principal agrupa (o mapa tático não). O agrupamento é por distância na tela, de forma simples: dois bandos vizinhos podem se juntar num jeito diferente do que você imaginou, e tocar de novo no círculo resolve. Não medi desempenho com centenas de tokens. **Não testado em celular de verdade** (só em navegador simulado).

## 22. Lugares reais mais rápidos e com aviso do que deu errado
**Por que mudou.** Na primeira versão os lugares demoravam muito ou não apareciam. Causas que encontrei no código: o app pedia **um bloco de mapa por vez** (uma tela de celular em zoom 14 cobre uns 8 a 15 blocos); se um servidor travava, esperava **22 segundos** antes de tentar o próximo; em zoom 14 num celular em pé a tela passava de 9 blocos e o app só avisava "Área grande demais"; e o aviso de falha dizia só "Sem conexão", sem o motivo. Não consigo alcançar o OpenStreetMap daqui, então **não consegui reproduzir o problema com os servidores de verdade**: o conserto foi testado com servidores simulados lentos, quebrados e vazios.

**O que faz agora.**
- **Uma consulta por tela.** Os blocos que faltam (até 8, os mais perto do centro primeiro) vão num único pedido; o resultado é repartido e guardado por bloco. Em celular em pé no zoom 14 cabem até 20 blocos (antes 9). A consulta ficou mais enxuta: só nós e vias (sem relações), prazo de 15 s no servidor, termina em `out center;`.
- **Servidores em paralelo.** Pergunta ao primeiro; se ele falhar, o segundo é consultado **na hora**; se só demorar, o segundo entra após 1,8 s **sem cancelar o primeiro**. Vale a primeira resposta com dados. Cada tentativa tem prazo de 14 s e o conjunto 22 s. Os servidores são `overpass-api.de`, `overpass.private.coffee` e `overpass.kumi.systems`; o que respondeu por último vai primeiro na vez seguinte (guardado em `tv-op-mirror`).
- **Respostas ruins não viram "nenhum lugar".** O Overpass às vezes responde 200 com a mensagem "runtime error: Query timed out" ou com uma página de erro em HTML; isso agora conta como falha e **não é guardado**. Uma resposta vazia só vale se um segundo servidor confirmar; área sem lugares fica guardada 1 dia (com lugares, 14 dias).
- **Busca antecipada.** Em segundo plano o app já pede o entorno (3×3 blocos) de cada token, e do centro do mapa no zoom 13, para o ícone estar pronto quando alguém aproximar. Mexer na tela cancela a busca antecipada e atende a tela na hora.
- **Aviso na tela** (pílula sob os chips): "Carregando lugares… N s" (os segundos aparecem a partir de 3 s); quando falha, diz o motivo ("OpenStreetMap ocupado (HTTP 503)", "Sem conexão com o OpenStreetMap" ou "OpenStreetMap demorou demais") e **vira botão: toque para tentar de novo**. Também tenta sozinho após 8 s, 20 s e 45 s.
- **Testar conexão (mestre).** Configuração da campanha → Lugares reais → botão **Testar conexão com o OpenStreetMap**: mostra, para cada servidor, "ok", "erro HTTP …", "sem rede ou bloqueado" ou "sem resposta em 12 s", com o tempo, e quantos blocos estão guardados no aparelho. Se os lugares continuarem sem aparecer, este teste (e o texto do aviso) dizem onde está o problema.
- **Guardado no aparelho.** Passou de `tv-poi:` para `tv-poi2:` (com validade por bloco). Ao abrir o app o guardado antigo e o vencido são apagados (o antigo podia ter gravado "área vazia" por engano); se faltar espaço, apaga os mais velhos.

**O que continua sem teste de verdade.** O teste de conexão e o aviso foram feitos para você me contar o que aparece no seu celular. Se o OpenStreetMap estiver bloqueado na sua rede ou os três servidores estiverem fora do ar, nada resolve no app: aí o aviso mostra isso. Relações do OpenStreetMap (prédios cadastrados como relação, raros) não entram mais.

## 23. Catálogo ampliado: 1.200 itens com texto próprio e ficha de jogo
**O que mudou.** O catálogo passou de 940 para **1.200 itens** (os 260 novos vêm da sua lista) e **todo item ganhou texto novo e ficha**. Os 940 antigos mantêm **id, nome, categoria, locais, calibre e `fish`** (um teste compara item por item), então inventários, receitas e registros salvos continuam apontando para o mesmo item. Os novos têm ids 941 a 1200, na ordem da sua lista. Categorias novas: **Higiene e Itens Pessoais** e **Lazer e Itens Pessoais**.

**Textos.** Os 1.200 são diferentes entre si (90 a 235 caracteres). Cada um diz o que o item é e em que estado está, para que serve na prática e o limite ou risco (estraga, quebra, esquenta, faz barulho). Itens de lore e anômalos terminam com um gancho para o mestre ("Pista:" ou "Risco:"), sem inventar regra. Nada de frase-modelo ("componente essencial para…"). Os textos antigos não foram aproveitados.

**Ficha de cada item** (tudo opcional e só informativo; **nenhum número é aplicado sozinho**):
- **Volume** 0 a 4 (espaço que ocupa: 0 = bilhete ou comprimido, 1 = mão cheia, 2 = volumoso, 3 = muito volumoso, 4 = enorme).
- **Raridade** comum, incomum ou raro. Agora pesa no sorteio do saque (veja abaixo).
- **Capacidades** (as "tags", 66 no total, no estilo Zomboid/Rust): o que o item faz ou é, como Corta, Acende fogo, Filtra água, Ilumina, Remédio, Isolante, Escambo, Anômalo, Pista; e o material (Metal, Madeira, Tecido…).
- **Efeito sugerido nas necessidades** (só comida, bebida, remédio, higiene, lazer, estimulante, álcool): "Alivia fome 2", "Agrava sede 1"… 263 itens têm.
- **Cura** em dado (1d4, 1d6, 2d6, 2d8): 15 itens (curativos, ataduras, suturas, kits, antibióticos fortes).
- **Estraga em ~N dias** (101 itens perecíveis; conservas e secos não têm).
- **Isolamento** 0 a 4 e **Proteção** 0 a 3 (roupas e proteção).
- **Dano, crítico, alcance e tipo** sugeridos em 96 armas (todas as armas de fogo e brancas, mais ferramentas que viram arma: machado, marreta, pé de cabra, martelo, foice grande, garfo de feno etc.).
- Novos calibres: `.223` e `.45 ACP` (o app já avisa "nenhuma arma catalogada usa esse calibre" para munição sem arma par).

**Onde aparece.** Cartas do saque (e embed do Discord, no campo "Ficha"), pesca, tabela completa, inventário (linha e "Inspecionar"). Na **tabela completa** há um novo filtro **Qualquer capacidade** (Capacidades e Materiais) e a busca agora olha nome, tipo, capacidades e texto ("acende fogo", "congelado", "hipotermia").

**Raridade no sorteio.** Peso por item: comum = 10, incomum = 5,5, raro = 2,2. Armas de fogo, munição e anômalos já eram raros por tipo e local; para eles o campo só reduz mais um pouco (×0,75 incomum, ×0,45 raro). O selo Comum/Incomum/Raro da carta é o mais raro entre o do tipo e o do item. Distribuição do catálogo: 62% comum, 32% incomum, 6% raro.

**O que o mestre pode ligar (tudo desligado por padrão).**
1. **Efeito sugerido ao Usar.** Com o módulo **Necessidades** ligado, em token que você pode editar, o painel Usar mostra "Aplicar à ficha o efeito sugerido: Fome −2". A caixa **começa desmarcada**. Marcada, sobe ou desce as necessidades (0 a 4) e escreve no registro "Necessidades: Fome −2" (dentro da observação, máx. 140 caracteres). NPCs e contêineres não têm ficha, então não mostram a opção.
2. **Carga por volume.** Configuração da campanha → Inventário → **Carga por peso** → caixa **Usar o volume de cada item**. Volume 0 conta 0,25; 1 conta 1; 2 conta 2; 3 conta 3; 4 conta 4. O padrão de 20 de capacidade continua servindo.
3. **Receitas de exemplo.** O botão de exemplos da aba Ofício agora cria **29 receitas** (as 4 antigas + 25 novas, estilo Rust: tala de bambu, tocha de resina, forninho de lata, arapuca, rede de dormir, tijolo de adobe, colete de couro cru…), 7 delas com ferramenta. Apertar de novo **não duplica** (confere pelo nome).

**Ícones.** As 2 categorias novas têm ícone, e 13 regras extras reconhecem nomes novos (guia, manual, aveia, salame, pipoca, colchonete, toldo, megafone, balaclava…). Os outros ~100 itens novos usam o ícone da categoria.

**PDF.** `catalogo-1200-itens-tau-volantis-v2.pdf` (113 páginas) traz os 1.200 itens na **ordem e numeração da sua lista**, com texto, ficha, capacidades e locais de saque. Itens novos têm a marca NOVO.

**Como foi escrito e conferido.** Os textos e fichas saíram em 35 lotes, cada um validado por script (campos, faixas, tags do vocabulário, dados válidos, repetição de começos e de frases, texto parecido, armas completas, calibre dos novos, distribuição de raridade). Depois li uma amostra de cerca de 120 itens de todas as categorias e corrigi o que vi. **Não li os 1.200 um por um**: o script garante forma e variedade, não gosto nem exatidão. Se algum texto ou número não servir, me diga o nome do item.

**O que NÃO foi verificado — leia antes de jogar.**
- Os números de **arma, cura, isolamento e efeito** são palpites coerentes com o modelo, **sem teste de equilíbrio em mesa**. A mesa decide.
- **Capacidade de mochila** (bônus de espaços ao equipar) **não foi feita**: mochilas só têm texto, volume e tags. Fica para uma próxima etapa se você quiser.
- **Fabricação:** a receita só aceita **uma ferramenta** por vez e não "desmonta" itens. As capacidades (tags) já estão no catálogo para uma próxima versão escolher a ferramenta por função.
- Itens que valem como arma mas ficam em Ferramentas só têm números de arma na lista acima; outros (ex.: tesoura, serrote) não.
- O texto de "Necessidades:" no registro vai no campo de observação que já existia; as regras sugeridas (v1 a v3) não validam os campos do registro, então não deve ser barrado, mas com o Firebase de verdade **não testei** a gravação (nos testes o banco é simulado).
- Tradução de gosto: alguns remédios comuns (ex.: antiácido) têm efeito sugerido discutível; é só sugestão.

**Para mexer num item.** Os dados ficam em `index.html`, no bloco `loot-data`, numa linha só. É difícil de editar no celular; peça a mudança pelo nome do item.

## 24. Lugares reais (OpenStreetMap): interruptor geral e preparo para remover
**Por que mudou.** Os pins automáticos de lugares reais não funcionaram bem no seu celular (consulta lenta ou sem resposta). Por isso a geração automática ficou **desligada**, e o módulo foi preparado para ser tirado de vez, sem mexer no resto do app.

**Pergunta: dá para pegar os pontos que já aparecem no mapa do Leaflet?** Não. O Leaflet só mostra **imagens prontas** (blocos de mapa em PNG): o hotel, a farmácia e o nome da rua que você vê são pixels desenhados nessa imagem. Não existe uma lista de lugares dentro do Leaflet para ler. Para ter dados de verdade, só há três caminhos: (1) uma API de consulta, que é o que tínhamos (Overpass, do OpenStreetMap); (2) mapa em vetor (OpenFreeMap + MapLibre), que usa os mesmos dados do OpenStreetMap e precisaria de uma biblioteca nova; (3) uma **lista própria** (pins que o mestre põe, ou um arquivo `lugares.json` que vai junto do app, sem consulta nenhuma e instantâneo). Em qualquer caminho, o que o OpenStreetMap não tem em área rural continua faltando: isso é do dado, não do app.

**O que mudou.**
- **Interruptor geral** no `index.html`: a linha `<script>window.TV_PLACES = false;</script>`. Entregue **desligado**. Para ligar de novo, troque `false` por `true` (e suba o `index.html`).
- **Desligado:** nenhum pedido de rede para o OpenStreetMap/Overpass, nenhum aviso na tela, nenhuma camada de lugares, o chip "Lugares" some, e na configuração da campanha **não aparecem** a opção "Lugares reais no mapa", as categorias nem o botão de testar conexão. O que estava guardado no aparelho (blocos de mapa, servidor lembrado) é apagado para liberar espaço; é só cache.
- **Nada da mesa é perdido.** Pins que já nasceram de um lugar (campo `osm`) continuam pins comuns, com o saque, o estado e o histórico, e o popup ainda diz "Lugar real · OpenStreetMap". A escolha "Lugares reais" que a campanha já tinha salva **não é mexida**: ligando o interruptor de novo, volta como estava.
- **Fonte de dados separada.** Só `plQuery`, `plOrder`, `plRace`, `plParse`, `plFetchTiles`, `plTest` e `PLACE_API` falam com o OpenStreetMap. Guardado, desenho, filtro, aviso e a criação do pin no "Vasculhar" não sabem de onde vêm os lugares. Para trocar de fonte, basta `plFetchTiles` continuar entregando `plPut(bloco, lista)` com itens `{ k, lat, lng, name, cat, tag, addr }`.

**Mapa de remoção (para tirar o módulo de vez).** Está escrito como comentário no `app.js`, logo acima do módulo ("MAPA DE REMOÇÃO"):
1. `app.js`: as constantes (`PLACES_ON`, `PLACE_*`, `placesLayer`); o módulo inteiro (de "lugares reais (OpenStreetMap)" até `placeExplore`); as chamadas soltas (`plDraw`, `plWarmSoon`, `placesRefresh`, `plClear`, `plPurge`/`plDropAll`, `moveend`, `pl-status` no `hudInit`); o filtro `['lugares', 'Lugares']` e `lugares:pl.total`; na configuração, `places` em `DEFAULT_MODULES`, `cfg()`, `saveConfig()` e `hub.cfgDraft`, o texto do módulo, o bloco de categorias e o `case 'pl-test'`.
2. `index.html`: o chip `data-mf="lugares"`, o `<div id="pl-status">` e o `<script>` do `TV_PLACES`.
3. `style.css`: `.pl-*`, `#pl-status`, `.pl-test-out` e `.hf-lugares .mk-lugares`.
4. Fica: o texto "Lugar real · OpenStreetMap" no popup de pins antigos.

**Ensaio da remoção.** Fiz essa remoção completa numa **cópia** por script (a cópia não é a que você sobe). O script confirmou que o trecho tirado só tinha funções do módulo, que o `app.js` continua válido e que não sobra nenhum nome do módulo. Resultado na cópia: as **26 suítes** que não são do módulo (catálogo, inventário, campanhas, tático, clima, filtros do mapa, ofício etc.) passaram **sem nenhuma falha**; as 3 suítes de lugares deixam de existir junto com o módulo. Quando você decidir, é só pedir "remove": o app entregue fica igual a essa cópia.

**O que continua sendo do OpenStreetMap e NÃO foi mexido.** (a) O **mapa-base** "Ruas" (blocos do openstreetmap.org) e o crédito "© OpenStreetMap" no rodapé. (b) A **busca por endereço** na barra de busca do mapa (Nominatim), que é outra coisa: procura um endereço digitado e não gera pins. Se também quiser tirar uma delas, é outro pedido.

**Testes.** Nova suíte `t_f10off` (desligado, como entregue): zero pedidos em todos os zooms, aviso vazio, chip escondido, guardado limpo, outras chaves do aparelho intactas, pin antigo com popup, configuração sem a opção e sem erro no console. As suítes de lugares antigas rodam com o interruptor ligado pelo ambiente de teste.

**Não testado:** em aparelho real; e o app ligado de novo com o Overpass de verdade (o ambiente de desenvolvimento não alcança a API).

## 21. Efeitos sonoros (f11)

**O que é.** Sons nos pontos que já existiam no app, vindos de **um único arquivo**, `tv-sons.mp3` (116 KB, 27 efeitos), montado a partir dos pacotes **CC0 da Kenney** (Casino Audio, RPG Audio, Interface Sounds e Sci-Fi Sounds; a licença CC0 está dentro de cada ZIP). Crédito não é obrigatório; mesmo assim o Menu mostra "Sons: pacotes CC0 de Kenney.nl".

**Onde toca.**
- **Vasculhar e pesca:** um tique por passo do rolo (desacelera junto com ele); trava quando para; som por raridade (Comum, Incomum, Raro com brilho extra); drone grave para item anômalo; nota que cai quando não acha nada. "Pular" corta o som. No modo "reduzir movimento" (sem animação) toca só o som do melhor resultado.
- **Dados:** som de dado (1 a 3 camadas conforme a quantidade); crítico do ataque ganha o som de "raro". Rolagens da ficha e da aba Dados.
- **Avisos de erro** (`toast` com erro): um bip curto. Avisos de sucesso ficam mudos.
- **Guardar, descartar, trocar, fabricar** (sucesso e falha).
- **Clima:** trovão ao virar Tempestade e quando o raio cai; drone ao virar Nevasca Espectral.
- **Tático:** aviso quando chega a vez de um token seu; passos ao mover.
- **Outras pessoas rolando:** um som discreto, no máximo um por segundo.

**Menus e botões são silenciosos** (o som de abrir/fechar painéis e o clique ao começar a busca foram tirados: soavam como chiado e cansavam de repetir). Som só em acontecimentos do jogo.

**Regras.** Só toca depois do primeiro toque na tela (regra dos navegadores de celular); nunca com a aba escondida; eventos de outras pessoas ficam mudos nos 6 primeiros segundos depois de entrar (não toca o histórico antigo); vibração curta só em item raro e crítico (Android). **Padrão: ligado, volume Baixo.** Menu → **Som** liga/desliga e troca o volume (Baixo, Médio, Alto); a escolha fica guardada no aparelho.

**Interruptores.** No `index.html`, `window.TV_SOUND = true` (troque por `false` para desligar de vez e esconder o menu Som). Se o `tv-sons.mp3` não estiver no repositório, o app não quebra: usa bips simples de reserva.

**Arquivos que mudam:** `app.js`, `index.html`, `style.css` e o **novo** `tv-sons.mp3`. Os links `?v=` foram para `f11`.

**Como o arquivo foi feito.** Cada clipe foi cortado (silêncio nas pontas), nivelado pelo volume médio, convertido para **MP3 mono 64 kbps** e colocado num arquivo só, com 0,12 s de silêncio entre eles; o código guarda o início e a duração de cada um. MP3 porque OGG só toca no iPhone a partir do iOS 18.4.

**Testes.** Suíte nova `t_f11sound` (31 verificações, 3 execuções seguidas sem falha): o áudio só nasce no primeiro toque; o MP3 carrega e decodifica; tiques, parada, resultado, dados, erro, trovão, painéis silenciosos; mudo e volume (guardados); "reduzir movimento"; arquivo ausente (bips de reserva, sem erro); `TV_SOUND=false` (nada é criado). A bateria antiga continua igual: f10off 18, f6places 33, f9items 39, f3b 77, regress 11, inv2 25, craft 5, f4t 12, f4w 67, f4m 78, f5mini 11, tac 52, tac2 35, camp 8, race 6, nav 15.

**Não verificado.** Eu **não consigo ouvir**: o teste prova que cada som é disparado na hora certa e que o arquivo decodifica, mas se o timbre combina, se algum som incomoda ou se o volume Baixo está baixo demais só se sabe ao ouvir, de preferência no seu celular e no de um jogador com iPhone. Também não testei em aparelho real nem no Safari. Os ajustes finos (qual som usar em cada evento, volume de cada um) são fáceis de trocar: o mapa de sons está no começo do `app.js`.


## 25. App instalável (f12)

O Tau Volantis agora pode ser instalado no celular ou no computador, com ícone próprio, tela cheia (sem barra do navegador) e abertura mesmo sem sinal.

**Arquivos novos (na raiz, junto do `index.html`):** `manifest.webmanifest` (nome, cores, ícones, modo "standalone"), `sw.js` (o service worker, que guarda cópias para abrir offline), `icon-192.png`, `icon-512.png` (serve também de ícone "maskable" do Android) e `apple-touch-icon.png` (iPhone).

**Arquivos que mudam:** `index.html` (cabeçalho com manifest, cor do tema e ícones; seção **Instalar** no menu; links `?v=f12`), `app.js` (registro do service worker e botão de instalar, no fim do arquivo) e `style.css` (estilo da seção Instalar). O `tv-sons.mp3` não muda.

**Como instalar.**
- **Android (Chrome):** menu ⋮ → "Instalar app" (ou "Adicionar à tela inicial"); ou abra o **Menu** do app e toque em **Instalar o app neste aparelho** (o botão só aparece quando o navegador permite instalar).
- **iPhone (Safari):** botão Compartilhar → "Adicionar à Tela de Início". No iPhone o app mostra esse aviso no Menu, porque o Safari não tem botão automático. Tem que ser o Safari; em outros navegadores do iPhone a opção pode não existir.
- **Computador (Chrome/Edge):** ícone de instalar na barra de endereço, ou o botão do Menu.
- O site precisa estar em **https** (GitHub Pages já está). Abrindo o `index.html` direto do arquivo (file://) o app funciona como antes, mas sem instalar e sem offline.

**Como o service worker funciona.**
- Arquivos do próprio app (`index.html`, `app.js`, `style.css`, sons, ícones): **rede primeiro**. Com internet, sempre pega a versão mais nova, então subir uma atualização no GitHub vale na hora, sem mexer no `sw.js`. Sem internet, abre a última cópia guardada. As cópias de versões antigas (`?v=f11` etc.) são apagadas sozinhas.
- Bibliotecas de CDN (Leaflet, Leaflet Draw, Firebase SDK 10.13.2, fontes do Google): **cache primeiro**, porque o endereço já traz a versão.
- **Não passam pelo service worker:** blocos do mapa-base (OpenStreetMap), Firebase em tempo real, Discord e login do Google. Sem internet o app abre, mas o mapa-base fica vazio e a mesa não sincroniza.
- Só requisições GET são tocadas. Nada que grava dados passa por ali.
- Para forçar todo mundo a baixar tudo de novo (raro), troque `tau-app-v1` por `tau-app-v2` no começo do `sw.js`.

**Cuidado que mantive de propósito:** o `viewport` do `index.html` continua sem `viewport-fit=cover`, para não mexer em nenhum espaçamento do layout atual.

**Testes.** Suíte nova `t_pwa` (38 verificações, 2 execuções seguidas sem falha): manifest válido e ícones com o tamanho certo; o Chrome não aponta nenhum impedimento de instalação (consulta de instalabilidade); o service worker guarda os arquivos e as bibliotecas; **recarregar com os servidores desligados** abre o app (Leaflet, `app.js`, CSS e sons vêm do cache); atualização "rede primeiro" troca a cópia e apaga a antiga; botão Instalar aparece só quando permitido; já instalado, o botão some; aviso do iPhone; `file://` não registra service worker. A bateria antiga continua igual (f10off 18, f6places 33, f9items 39, f3b 77, regress 11, inv2 25, craft 5, f4t 12, tac 52) e `t_f11sound` 31.

**Não verificado (importante).**
- **Login com Google no app instalado.** O login usa janela popup (`signInWithPopup`). No Android costuma funcionar; no **iPhone** o app instalado tem armazenamento separado do Safari e popups podem falhar. Se o login não funcionar no app instalado, o jogador ainda consegue entrar pelo navegador. Se isso acontecer, a correção é trocar para login por redirecionamento (peça que eu faço).
- Nada foi testado em aparelho real nem no Safari; o teste usou o Chrome do ambiente.
- Offline: o app abre e mostra os dados já carregados, mas sem sinal não há mapa-base nem sincronização.
- No iPhone, o app instalado não compartilha dados com o Safari: quem instalar precisa entrar de novo na conta/campanha dentro do app (os dados da mesa continuam no Firebase). No Android o armazenamento costuma ser o mesmo do Chrome.
- A aparência do ícone (floco de neve sobre fundo escuro) só dá para julgar vendo na tela inicial; trocar é só substituir os três PNGs mantendo os nomes e tamanhos.

## 26. Mapa base "Nevado" (f13)

Uma quarta opção em **Camadas → Mapa base**, ao lado de Ruas, Relevo e Satélite: o mapa fica com cara de terreno coberto de neve. Chão claro azulado, água cor de aço, estradas brancas, nomes em preto. Serve para as cenas de nevasca e combina com o clima do Tau.

**Como funciona.** O Nevado usa **os mesmos blocos de rua** do OpenStreetMap, só que com um filtro de cor aplicado pelo CSS (`#map.snow-map .leaflet-tile-pane`). Não baixa nada novo, não gasta mais dados e não mexe em pins, tokens, áreas nem rotas. Duas faixas leves, que **não pegam toques**: uma geada clara na borda da tela e uma sombra escura no topo, para o título do cabeçalho continuar legível sobre o chão claro.

**Arquivos que mudam:** `index.html` (botão Nevado; links `?v=f13`), `app.js` (3 trechos na troca de camada: `setLayer`, `activeLayerBtnId` e o clique do botão) e `style.css` (filtro, geada, sombra do topo e botões de camada em grade 2×2, porque agora são quatro). Nenhum arquivo novo.

**Detalhes.**
- Como as outras camadas, a escolha vale só para este aparelho e **não fica guardada**: ao recarregar, volta para Ruas.
- Não depende do clima. A nevasca animada continua sendo do botão Clima; os dois se somam (Nevado + Nevasca fica bem pesado de neve).
- Para mudar a intensidade: o filtro está numa linha só no `style.css`, em `#map.snow-map .leaflet-tile-pane`. Menos `brightness` (0.66) escurece o chão; menos `contrast` (2.4) deixa as estradas menos marcadas; `hue-rotate` (172deg) troca o tom do azul.

**Testes.** Suíte nova `t_f13snow` (19 verificações, 3 execuções seguidas sem falha): botão no lugar certo; classe e filtro ligam e desligam ao trocar entre as quatro camadas; só um botão fica ativo; o menu mostra "Camada: Nevado"; usa os mesmos blocos; as faixas não bloqueiam toque em marcadores; ferramentas de pin não derrubam o botão ativo; recarregar volta a Ruas; sem erros no console. A bateria antiga continua igual.

**Não verificado.** Os blocos do mapa não carregam no ambiente de teste (rede restrita), então a aparência foi ajustada com **blocos de teste parecidos com os do OpenStreetMap** (chão bege, parque verde, água azul, estradas brancas e laranja). Num mapa real de São Paulo pode ficar um pouco mais claro ou mais escuro: se achar claro demais ou escuro demais, é só me dizer. Eu também não vi em celular de verdade.

## 27. Áreas novas (f14)

A ferramenta de áreas foi refeita: formas mais fáceis de desenhar, predefinições, cor/ícone/movimento/efeito por área e um nome pequeno que se agrupa.

**Desenhar.** Em **Mais → Adicionar ao mapa → Áreas** continuam os três botões (Área livre, Retângulo, Círculo), mas agora abre uma **barra de desenho** no topo, com as 14 predefinições para escolher antes de desenhar (a última escolhida fica lembrada):
- **Círculo:** toque no centro; aparecem duas alças. Arraste a alça da borda para o raio (a barra mostra "Raio 120 m"), a do centro para mover, ou toque em outro ponto do mapa. **Concluir** cria. (Antes eram 2 cliques, sem como ajustar.)
- **Retângulo:** toque em um canto e depois no canto oposto.
- **Área livre:** toque nos pontos; **Desfazer** tira o último; fecha tocando no primeiro ponto ou em **Concluir** (3 pontos ou mais). Não precisa mais de duplo toque.
- ESC, **Cancelar** ou tocar de novo no botão cancela. Ao concluir, a área nasce com o nome da predefinição e a folha de edição abre.

**Editar.** Tocar numa área (ou no nome dela, ou "ir até" na lista de Camadas) abre a **folha da área**, sem escurecer o mapa, para ver o efeito na hora. Tudo salva sozinho:
- **Nome** e **Anotação**; **Predefinição** (14 opções); **Cor** (12 cores + qualquer cor); **Ícone** (20 opções, ou nenhum);
- **Movimento dos ícones:** Parado, Cair, Subir, Deslizar; **Efeito da área:** Nenhum, Pulso, Raios (clarões irregulares), Borda (a borda "corre");
- **Intensidade** (3% a 60%), **Quantidade de ícones**, **Borda** (lisa, tracejada, pontilhada, sem borda), **Nome no mapa** (Automático, Sempre, Oculto);
- **Raio (metros)** nos círculos; **Editar contorno**: no polígono, arraste os pontos, toque num "+" para criar um ponto novo, selecione um ponto e use **Remover ponto**; no círculo, arraste o centro e a borda; **Duplicar**; **Excluir** (pede confirmação).
- Predefinições: Zona perigosa (caveiras, pulsa), Criaturas (garras, borda correndo), Chuva (gotas caindo), **Tempestade** (roxa, gotas caindo e raios piscando), Nevasca, Neblina, Radiação, Fogo (chamas subindo), Gás tóxico (bolhas subindo), Anomalia, Água, Zona segura, Território, Livre. Qualquer uma pode ser mudada depois.

**Nome no mapa.** A caixa grande e fixa virou uma **etiqueta pequena** (fonte 9,6 px, uma linha, borda na cor da área). Quando duas etiquetas se encostam, elas viram **"N áreas"** (toque para aproximar); áreas minúsculas na tela viram um **pontinho**. Com "Sempre" a etiqueta nunca agrupa; com "Oculto" não aparece.

**Como é desenhado.** Cada área com ícone usa um **padrão SVG** (fundo colorido + ícones) e o movimento/raios são animações do próprio padrão; pulso e borda são animações CSS da linha. Em **Camadas → Áreas** há o botão **Animar áreas** (vale só neste aparelho; também desliga sozinho com "reduzir movimento" do sistema). Desligado, os ícones ficam parados e nada pisca.

**Dados.** Cada área ganha um campo `st` (cor, ícone, movimento, efeito, intensidade, quantidade, borda, nome no mapa e a predefinição de origem). **Áreas antigas não mudam**: sem `st` seguem laranja, tracejadas, 10% e sem ícone, só com a etiqueta pequena. Círculo continua `{type:'circle', center, radius}` e o resto continua em `geojson`, então nada que já estava salvo quebra e **as regras do Firebase não precisam mudar** (shapes só exigem login).

**Arquivos que mudam:** `app.js`, `index.html` (barra de desenho, folha da área, botão "Animar áreas"; `?v=f14`; o **Leaflet Draw saiu**, o app não carrega mais esse script nem o CSS dele) e `style.css`. Nenhum arquivo novo. O `tv-sons.mp3`, `sw.js` e ícones não mudam.

**Testes.** Suíte nova `t_f14areas` (74 verificações, 2 execuções seguidas sem falha): agrupamento e ponto das etiquetas; etiqueta pequena e sem a caixa antiga; área antiga idêntica ao visual anterior; padrões e animações por predefinição; animações ligar/desligar; abrir a folha; todos os controles (predefinição, cor, ícone, movimento, efeito, quantidade, borda, nome no mapa, intensidade, nome, raio) gravando e refletindo no mapa; folhas que se excluem; filtro Perigos; desenhar círculo (alça, toque, barra), retângulo e polígono (desfazer, fechar no primeiro ponto, ESC); editar contorno de polígono (arrastar, "+", remover) e de círculo; duplicar; excluir. Suítes antigas atualizadas só onde o Leaflet Draw saiu (`t_pwa`).

**Não verificado.** Não vi em celular de verdade: o arrastar das alças foi testado com mouse simulado no Chromium, e o toque no celular usa o mesmo mecanismo do Leaflet, mas vale conferir. As animações foram conferidas no Chromium; o Safari (iPhone) trata animação dentro de padrão SVG de forma um pouco diferente e o desempenho com muitas áreas animadas ao mesmo tempo não foi medido (por isso o botão para desligar). Eu não vejo as animações em movimento, só os quadros parados: o efeito de raios e a velocidade da chuva precisam do seu olho.


## 28. Molduras de personagens e NPCs (f15)

Personagens, NPCs e tokens do mapa tático ganharam **molduras**: um anel (ou forma) ao redor do avatar, com 14 estilos e cor própria. Vale no **mapa de campo** e no **tático**.

**Estilos.** Padrão (sem moldura, o visual de sempre), Anel, Duplo, Aro grosso, Tracejado, Pontilhado, **Metálica**, **Dentada**, **Alerta** (listras), Brilho, **Pulso** (anima), **Órbita** (anima) e três **formas**: Hexágono, Octógono e Escudo (o avatar também é recortado na forma). A cor é a do token, ou uma cor própria da moldura.

**Como escolher.**
- **Personagem (token) e NPC:** no popup, o bloco **Moldura** (recolhido; toque para abrir) com 15 botões, "usar a cor do token" ou uma cor própria, e a prévia de 64 px já mostra o resultado. **Salvar** grava.
- **Mapa tático:** tokens ligados a um personagem ou NPC do mapa **herdam a moldura dele** (nada é copiado para o banco tático; trocou no mapa, o tático acompanha). Os tokens criados no tático (inimigo, aliado, objeto) têm o próprio seletor no painel do token (só o mestre), gravado em `t.fr`.
- Pilhas/grupos mostram a moldura do líder da pilha.

**Dados.** Campo novo `fr = { s:'metal', c:'#rrggbb' }` (c vazio = cor do token) em token, NPC (pin) e token tático. "Padrão" apaga o campo. Valor desconhecido ou corrompido é ignorado (vira sem moldura). Os tokens antigos não mudam. **As regras do Firebase não precisam mudar** (não validam campos).

**Como é desenhado.** Um elemento-anel (`.fr-ring`) vai antes do avatar, atrás dele, com a pintura no `::before` (assim a forma recorta só a pintura e o marcador ▶ de vez e o cadeado ficam fora do recorte). No tático, seleção, vez e oculto passam para o anel quando há moldura. As animações (Pulso, Órbita) seguem o botão de Camadas, que agora se chama **"Animar áreas e molduras"**, e o "reduzir movimento" do sistema (`html.tv-still`).

**Outros ajustes feitos no caminho.**
- **Corrigido (bug antigo):** salvar o popup de um token deixava **o marcador duplicado** no mapa (o fechamento do popup disparava um segundo redesenho dentro do primeiro). Valia desde antes do f12; agora só redesenha se o marcador ainda está no mapa.
- **Popups altos** (token com seletor aberto, ficha etc.) agora respeitam a faixa do cabeçalho e do dock ao se posicionar, em vez de abrir por trás deles; ao abrir o seletor de moldura o popup se reajusta.

**Arquivos que mudam:** `app.js`, `index.html` (`?v=f15` e o texto do botão de animações) e `style.css`. Nenhum arquivo novo.

**Testes.** Suíte nova `t_f15frames` (68 verificações): moldura só onde foi escolhida, cor própria x cor do token, geometria (anel 10 px maior e centrado), formas, cadeado, valor inválido ignorado, seletor recolhido com alvo de toque, prévia ao vivo, gravar/reabrir/"Padrão" apagando o campo, sem marcador duplicado, popup abaixo do cabeçalho e acima do dock, NPC, animações ligar/desligar, tático (herdado, próprio, aviso nos ligados, vez de combate, acompanhar a troca feita no mapa).

**Não verificado.** Não vi em celular de verdade nem no Safari (`color-mix` precisa de iOS 16.2+; em aparelho mais antigo a Metálica e as formas viram um aro de cor lisa em vez do degradê metálico, mas o app funciona). Vi só quadros parados de Pulso e Órbita. O mapa de fundo não carregou no ambiente de teste (sem internet), então a leitura das molduras sobre o mapa real das ruas não foi conferida.

## 29. Lugar (f16)

Novo tipo de marcador, o **Lugar**: um ponto do mapa com cara de cartão ("lugar para explorar"), que pode ser vasculhado, ter imagem, tags, NPCs, mapa tático e área.

**Como criar.** Barra de pins → **Lugar** → toque no mapa. A folha do Lugar abre já em modo edição. Tocar no marcador depois abre o **cartão** (a edição fica recolhida em "Editar lugar").

**O que o cartão mostra.** Imagem de representação (ou o ícone da categoria), categoria, estado de exploração (Inexplorado / Explorado parcialmente / Explorado / Esgotado / Bloqueado), nome, risco (desconhecido, baixo, médio, alto), distância até o seu personagem, tags, anotação, "Quem está aqui" (NPCs) e os botões **Vasculhar**, **Conteúdo** e **Mapa tático**.

**Categoria.** Qualquer tipo de pin (saque, médico, perigo, ameaça, abrigo, veículo…). Define o ícone e a cor do marcador. O marcador é um quadrado arredondado (para não se confundir com os pins redondos), com o nome embaixo; muda de aparência conforme o estado de exploração.

**Vasculhar com várias fontes.** O mestre marca quantas tabelas de saque quiser (casas, farmácias, bases, veículos, oficinas, mercados, acampamentos, fazendas, florestas, rios, anômalos). A busca sorteia os itens **de todas as fontes marcadas**, em rodízio, sem repetir item. Também define a faixa de itens por busca (0 a 8), a capacidade e se está bloqueado. O restante da regra de contêiner (busca única, mestre reabastece, esvazia, bloqueia) é a mesma de sempre. Lugar **sem fontes** não tem botão Vasculhar nem estado.

**NPCs.** O mestre liga NPCs ao lugar com uma certeza: **Certo**, **Provável**, **Boato** ou **Oculto** (só o mestre vê). Tocar no NPC leva o mapa até ele.

**Mapa tático.** O mestre escolhe uma cena do Tático para o lugar. O botão abre a cena (jogador só abre se ela estiver ativa); "Ativar p/ o grupo" a torna a cena ativa.

**Áreas.** Dois jeitos: **raio** (círculo centrado no lugar, que acompanha o lugar quando ele é movido) e **ocupação** (polígono desenhado à mão). A área ligada ao lugar sai junto quando o lugar é excluído; as outras áreas não são tocadas. O estilo inicial vem da categoria (perigo, criaturas, radiação, água, zona segura, território) e pode ser mudado em "Estilo da área".

**Posicionar bem à mão.** "Reposicionar no mapa": um toque no mapa leva o lugar (e o raio) para lá; Esc cancela. Arrastar o marcador também move o raio.

**Dados.** Pin com `type:'lugar'` e campo `lg = { cat, img, tags[], src[], risk, npcs[{id,c}], scene, min, max }`; área ligada tem `placeId` e `follow`. A imagem pode ser um endereço ou um arquivo reduzido (guardado em base64 dentro do pin; limite de ~220 KB). As regras do Firebase não mudam.

**Arquivos que mudam:** `app.js`, `index.html` (`?v=f16` e a folha `#lugar-sheet`) e `style.css`. Nenhum arquivo novo. O `app.js` expõe `window.__tvLoot` só para os testes (como já havia `__tvMap`).

**Testes.** Suíte nova `t_f16lugar` (84 verificações): criação, categoria/cor do marcador, cartão, tags, imagem (arquivo, endereço válido e inválido), três fontes (seis buscas de 8 itens: nenhum item de fora, nenhuma repetição, cada fonte com itens exclusivos), NPCs com certeza, tático, raio/ocupação, reposicionar, exclusão que leva só a área do lugar, arrastar o marcador com o raio. Regressão completa das suítes antigas.

**Não verificado.** Celular de verdade e Safari; a visão do jogador (o NPC "Oculto" some para quem não é mestre, mas só testei como mestre); animações só em quadros; mapa real (sem tiles aqui). Imagens grandes pesam no salvamento da lista de pins.

## 30. Lugar: fixar, miniatura do NPC, agrupar no zoom · seletores sem o branco do navegador (f17)

**Lugar.**
- **Fixar:** botão **Fixar/Fixado** no cartão e **Fixar no mapa** na edição. Fixado = o marcador não é arrastado por engano (aparece o cadeado). "Reposicionar no mapa" continua funcionando. Quem pode editar o lugar pode fixar.
- **NPCs ligados:** cartão e edição mostram a **miniatura** do NPC (a foto dele no mapa; sem foto, a bolinha da cor dele com o ícone) ao lado do nome.
- **Agrupar ao afastar:** o Lugar entra nos grupos do zoom afastado junto com tokens, NPCs, veículos e abrigos ("2 lugares" na descrição do grupo). A **área ligada ao lugar** (raio ou ocupação) e o nome dela somem junto com o marcador enquanto ele está dentro de um grupo, e voltam ao aproximar. Áreas soltas não mudam. Vale o mesmo botão "Agrupar ao afastar" do menu.

**Sem branco do navegador (todo o app).**
- **`<select>`:** a lista nativa (branca, com azul) nunca mais abre. O seletor continua sendo o mesmo elemento (o resto do app lê e grava como antes), mas o toque abre uma **lista própria**: no celular uma folha escura de baixo (alvos de 44 px, opção atual marcada, botão ×), no computador uma lista colada ao campo. Esc, tocar fora, setas, Enter/espaço, Home/End e digitar a primeira letra funcionam. A escolha dispara `input` e `change` normalmente.
- **Sugestões de campo** (`<input list=…>`, usados no nome de itens e perícias): a caixa branca do navegador foi trocada por uma lista própria sob o campo; filtra sem acento ("alco" acha "Álcool").
- **Botão "Escolher arquivo"** e o texto ao lado agora usam as cores do app. `color-scheme: dark` deixa escuros os controles nativos que sobraram (seletor de data, barras de rolagem).
- Seletor de **cor** (círculo de cor) e de **data** continuam nativos, mas escuros.

**Arquivos que mudam:** `app.js`, `index.html` (`?v=f17`) e `style.css`.

**Testes.** Suíte nova `t_f17` (46 verificações): miniatura com e sem foto, fixar/soltar (arrastar não move quando fixado; volta a mover solto), grupo de lugares com a área escondida e devolvida, toque no grupo aproxima, lista própria no celular e no desktop (fundo escuro, opção marcada, Esc, tocar fora, teclado, seletor desativado não abre, escolher dispara um `change` e o fluxo de ligar NPC funciona pela lista), sugestões, botão de arquivo escuro. Regressão completa das suítes antigas.

**Não verificado.** Celular de verdade: o bloqueio da lista nativa funciona por CSS (`pointer-events:none`) e não depende do tipo de navegador, mas só vi em Chromium simulado. Também não vi o seletor de cor/data nativos em aparelho.

## 31. Ajuste de imagem em todos os uploads (f18)

**Pedido:** a função de ajustar a imagem enviada (enquadrar, aproximar) em todo lugar onde dá para enviar imagem: NPCs, tokens, o novo Lugar e a cena do modo tático.

**O que mudou.** Uma tela própria de ajuste abre logo depois de escolher o arquivo:
- **Mover** a imagem arrastando; **aproximar/afastar** com o gesto de pinça, a roda do mouse ou os botões − e +; **girar** de 90 em 90 graus.
- **Proporções** quando o destino aceita mais de uma (cena: Original, 16:9, 4:3, 1:1; Lugar: retângulo próprio; NPC e token: círculo 1:1 com prévia da moldura).
- O resultado sai **no tamanho exato** do destino (160 px para NPC/token), então o que aparece na tela é o que fica guardado. Na cena (até 1600 px) e no Lugar (até 600 px) a imagem **nunca é ampliada** além dos pixels que a foto tem: uma foto de 900 px continua com 900 px (corrigido na f19; na f18 ela era esticada até o máximo).
- **Cancelar** não grava nada (na cena, nem cria a cena).
- **GIF animado** continua passando direto, sem ajuste, para não perder a animação.

**Onde entrou:** foto do NPC (ao escolher e botão "Ajustar" depois), imagem do token (idem), imagem do Lugar (ao escolher e botão "Ajustar" para reenquadrar a que já está lá) e mapa da cena tática. O envio de backup (.json) não é imagem e não mudou.

**Arquivos que mudam:** `app.js`, `index.html` (`?v=f18`) e `style.css`.

**Testes.** Suíte nova `t_f18` (39 verificações): abrir/cancelar/confirmar, tamanho exato de saída, arrastar e aproximar mudam o recorte, girar troca as dimensões, proporções, GIF direto, cada um dos quatro destinos. Duas suítes antigas (`t_f16lugar`, `t_tac`) passaram a clicar em "Usar imagem", porque agora existe essa etapa. Regressão completa verde.

**Não verificado.** Pinça com dois dedos em aparelho de verdade (testei com eventos de ponteiro simulados).

## 32. Rotas novas: tocar para traçar, estilo, nome pequeno que agrupa (f19)

**Pedido:** a ferramenta "Medir rota" era arcaica, o duplo clique falhava, no celular era ruim de traçar com precisão, o nome ficava enorme na tela e não agrupava com os outros itens; e queriam cor, tracejado e ícones como nas áreas.

**Desenhar (agora "Traçar rota").** Usa a mesma barra de desenho das áreas:
- **Um toque marca um ponto.** Sem duplo clique. Para terminar: toque de novo no último ponto ou no botão **Concluir**.
- **Desfazer** tira o último ponto; **Cancelar** (ou Esc) descarta tudo. Pontos já marcados se **arrastam** para ajustar.
- A barra mostra a instrução do momento e, ao vivo, a **distância e o número de pontos**.
- Enquanto desenha, o zoom por duplo toque fica desligado (era isso que atrapalhava no celular). Tocar sobre outra rota durante o desenho só marca um ponto, não abre a folha dela.
- Escolha a **predefinição** na própria barra (a escolhida é lembrada): Trilha, Estrada, Rota de fuga, Patrulha, Comércio, Perigosa, Rio/água, Comboio e Livre.

**Folha da rota** (toque na linha; faixa de toque de 26 px de largura, fácil de acertar com o dedo). Mesma aparência da folha das áreas, salva sozinha:
- Nome, predefinição, **cor** (paleta + qualquer cor), **traço** (lisa, tracejada, pontilhada, traço e ponto), **espessura** (fina, média, grossa).
- **Ícone repetido ao longo da linha** (os das áreas + pegadas, carro, abrigo, suprimentos, combustível, médico).
- **Movimento da linha:** parada, fluxo (faixa clara correndo) ou pulso. Respeita o botão "Animar áreas, rotas e molduras" e a opção de movimento reduzido do aparelho.
- **Sentido e pontas:** setas ao longo da linha, ponto de partida e bandeira de chegada, ou os dois.
- **Nome no mapa:** automático, sempre ou oculto. Anotação. Distância, pontos e tempo estimado por tipo de deslocamento (como antes).
- **Editar pontos** (arrastar alças, "+" no meio de cada trecho cria um ponto, "Remover ponto"; mínimo de 2), **Inverter sentido**, **Duplicar**, **Excluir**.

**Nome da rota no mapa.** Em vez da caixa grande de antes, uma etiqueta pequena (nome · distância) que **agrupa** como a das áreas: quando duas se encostam viram "N rotas" (toque aproxima o mapa). Quando rotas e áreas se encostam o grupo diz "N itens".

**Rotas antigas** continuam iguais (azul-gelo, fina, pontilhada) até você mudar o estilo. O estilo fica em `route.st` dentro da própria rota; não precisa mexer nas regras do Firebase.

**Outras mudanças:** a cor da rota aparece na lista da folha Camadas; "Camadas → Animar áreas e molduras" agora também cobre as rotas; o botão do menu passou de "Medir rota" para "Traçar rota". O balão antigo da rota foi removido (a folha o substitui).

**Arquivos que mudam:** `app.js`, `index.html` (`?v=f19`) e `style.css`.

**Testes.** Suíte nova `t_f19routes` (85 verificações): rota antiga preservada, faixa de toque, etiqueta pequena e grupo, folha completa (cada controle muda a linha e é salvo), desenhar por toque (desfazer, arrastar, concluir, toque sobre outra rota), editar pontos, inverter/duplicar/excluir, camada Rotas, animações, dados ruins. As suítes `t_f4m` e `t_f4z` foram ajustadas ao desenho novo (várias linhas por rota; barra de desenho em vez da dica antiga). Regressão completa.

**Não verificado.** Toque com o dedo em celular de verdade (testei com cliques simulados em tela de 390 px). As rotas já existentes em campanhas salvas não foram tocadas, mas só testei com dados de exemplo.

**Correção junto (ajuste de imagem).** Foto pequena de cena ou de Lugar não é mais esticada até o tamanho máximo (opção `noUpscale`). `t_f18` ganhou verificações (40) e `t_tac`/`t_f15frames` foram atualizadas (clicar em "Usar imagem"; novo texto do botão de animação).

## 33. Ficha de Ordem Paranormal em cartão do agente (f20)

**Pedido:** deixar a ficha automática de Ordem Paranormal com cara de ficha de jogador (retrato, vida, defesa, esquiva, bloqueio), completa mas simples, bonita e com a identidade da Ordem, usando os símbolos originais que você enviou. Recursos: **só PV e PD** (PD é o principal; não existe PE nem Sanidade). Ordem Paranormal continua sendo uma **opção**: a ficha só aparece nos personagens migrados.

**Cartão (topo da ficha).** Foto do token, nome, classe · origem, NEX, nível, jogador e a logo. Duas barras grandes, **PV** (vermelha) e **PD** (azul), com − e + de 44 px. Abaixo, **DEF · ESQ · BLO** e as condições ativas. Com uma **afinidade** escolhida (Sangue, Morte, Conhecimento, Energia ou Medo), o cartão ganha a cor e o símbolo do elemento como marca-d'água.

**Fórmulas (confirmadas por você).** Defesa = 10 + AGI + equipamento + outros (Vulnerável −2). Esquiva = Defesa + bônus da perícia Reflexos. Bloqueio = bônus da perícia Fortitude. "Bônus da perícia" = treinamento + campo Outros; as penalidades de condição não entram em Esquiva e Bloqueio. Campos novos (todos opcionais): `card.defense.{equip, other, dodge, block}`.

**Quatro abas.**
- **Agente:** o **pentágono original** com o valor de cada atributo dentro do círculo. Toque no círculo para rolar o atributo (d20 pelo valor, fica o maior; com 0, 2d20 e fica o menor; condições entram). Botão **Editar** troca os números por campos. NEX e nível com − e +. Nome, classe, origem, jogador, afinidade, PV/PD atual e máximo; embaixo seguem lembretes, anotações, equipamento, necessidades e "voltar ao formato antigo".
- **Perícias:** busca (ignora acento), filtros (Todas, Treinadas, AGI, FOR, INT, PRE, VIG). O selo de cada perícia muda o treinamento com um toque (— → +5 → +10 → +15). Tocar no nome abre treinamento, atributo e bônus. Os totais são os mesmos de antes.
- **Combate:** defesa, esquiva e bloqueio com a conta explicada e os campos editáveis; ataques e condições como antes.
- **Poderes:** **rituais** e **habilidades** em cartões coloridos pelo elemento, com filtro por elemento e por círculo. Ritual: elemento, círculo (I a IV), DT, e as formas Normal / Discente / Verdadeiro com custo em PD e dados de cada uma. **Conjurar** desconta o custo da barra de PD (avisa "PD insuficiente" e não gasta se faltar) e rola os dados; **Só rolar** não gasta. Habilidade: tipo, elemento, custo e dados opcionais. Nomes e efeitos vêm **em branco**: a mesa escreve com as próprias palavras.

**Mini-ficha lateral (desktop):** mostra DEF · ESQ · BLO.

**Símbolos dos elementos** (arquivos `op-sym-<elemento>.png`, 512×512, brancos com transparência; a cor vem do CSS): Sangue = cruz com base larga, Morte = espiral de anéis com raios, Conhecimento = roda de glifos, Energia = "V" com asas, Medo = gancho com duas bolinhas. A associação foi corrigida por você (os arquivos chegaram sem o nome do elemento). Para trocar um, basta trocar o arquivo. Também novos: `op-atributos.png` (pentágono) e `op-logo.png`.

**Valores padrão não conferidos no livro** (todos editáveis): custo por círculo (I = 1, II = 3, III = 6, IV = 10 PD) e DT automática (10 + PRE, só quando o campo DT está vazio).

**Arquivos que mudam:** `app.js`, `style.css`, `index.html` (`?v=f20`), `sw.js` (lista de arquivos guardados) e as 7 imagens `op-*.png`.

**Testes.** Suíte nova `t_f20op` (83 verificações): cartão, fórmulas, pentágono, abas, filtros, rituais (gastar PD, falta de PD, formas), habilidades, permissões, símbolos, 360/390/420 px. `t_f2` e `t_f5pool` foram adaptadas às abas.

**Não verificado.** Toque com o dedo em celular de verdade; a associação símbolo ↔ elemento depende da sua conferência; o repositório é público e o site oficial diz "All Rights Reserved" (aviso já dado).

**Também corrigido:** o formulário de nova perícia e de nova condição agora guarda o que você digitou ou escolheu se a tela for redesenhada antes de tocar em Adicionar.

## 34. Tema escuro "Obsidiana": preto, contornos e fontes brancos (f21)

**Pedido:** trocar a paleta azul-gelo do app inteiro por algo mais preto, com branco nos contornos e nas fontes, mantendo outras cores como acento (tags, itens, elementos).

**Como foi feito (quase tudo por variáveis em `style.css`).**
- Fundos: `--bg-0` #000000 (preto puro), `--bg-1` #0a0a0a, `--bg-2` #141414. O brilho azul/laranja de fundo do `body` saiu; o fundo é chapado.
- Contornos: `--line` #5a5a5a (cinza claro) para divisórias e caixas; destaque, foco e botão ativo em branco (`--frost` agora é #ffffff). `--line-hi` #d4d4d4 ficou disponível.
- Fontes: `--ink` #f5f5f5, `--ink-dim` #a3a3a3. Escala `--ice-*` virou cinza neutro (#fafafa, #e4e4e4, #b4b4b4, #6a6a6a).
- Todas as cores azuladas fixas do CSS (fundos translúcidos, vidros do HUD, `#0b1014`, `rgba(143,215,232,…)`) viraram preto/branco neutro.
- **Cores mantidas como acento:** perigo/laranja (`--hazard`), verde de abrigo, as cores de categoria dos pins e itens (água, suprimentos, combustível, médico, munição, radiação, ameaça, extração, rádio, armadilha, veículo), PV vermelho e PD azul, as cores dos 5 elementos da Ordem, Pesca (verde-água), Discord, clima.
- **Mapa:** o filtro do mapa-base escuro ficou neutro (menos saturação), então o terreno não puxa mais para azul-esverdeado. O mapa "Nevado" continua gelado de propósito (é uma opção de mapa-base).
- Controles de zoom do Leaflet agora usam o tema escuro (antes eram brancos).
- `app.js`: cor padrão de token, moldura, rota e grade tática passou de azul-gelo (#8fd7e8) para branco (#ffffff); paleta de cores das áreas/rotas trocou os dois tons azul-acinzentados por branco e cinzas; fundo da cena tática em branco vazio ficou preto; cores do embed do Discord azuladas viraram cinza.
- Ícones do app (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) refeitos: pino branco em fundo preto. `theme-color` e `manifest.webmanifest` agora são #000000.
- `index.html`: `?v=f21`.

**Contraste (WCAG).** Todos os textos de tema ficam entre 7,3:1 e 21:1 sobre os três fundos. Contornos cinza ficam em torno de 2,6:1 (decorativos); o foco e o estado ativo são brancos (mais de 18:1).

**Itens já salvos.** Rotas, áreas ou molduras que já guardam uma cor própria (inclusive o azul-gelo antigo) mantêm essa cor até alguém trocar; o que usa o padrão passa a ser branco.

**Testes.** Regressão completa. Ajustados três testes que fixavam as cores antigas: `t_f17` (fundos), `t_f19routes` (rota padrão branca) e `t_pwa` (`theme-color`).

**Arquivos que mudam:** `style.css`, `app.js`, `index.html`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`.

## 35. Animação do clima no Opera GX e no Brave (f22)

**Bug:** no Opera GX e no Brave a neve, a chuva, a névoa e os outros efeitos do clima não se mexiam.

**Causa.** O app respeita o aviso "reduzir movimento" do aparelho (`prefers-reduced-motion`) e, quando ele está ligado, deixa o clima parado. Esses dois navegadores repassam o aviso do Windows: com "Efeitos de animação" desligado em Configurações ▸ Acessibilidade ▸ Efeitos visuais, o navegador diz ao app para não animar. O efeito em si estava certo; faltava um jeito de o jogador escolher.

**Correção.** Em **Clima ▸ opções** há um novo seletor **Animação do clima**, por aparelho:
- **Automática** (padrão): segue o aparelho, como antes.
- **Ligada**: anima sempre, mesmo com "reduzir movimento".
- **Desligada**: deixa o clima parado.
Um texto embaixo explica quando o aparelho está pedindo menos movimento. Na primeira vez que o clima muda num aparelho assim, um aviso curto aponta para o seletor (uma vez só).

**Alternativa sem mexer no app:** Windows ▸ Configurações ▸ Acessibilidade ▸ Efeitos visuais ▸ ligar "Efeitos de animação".

**O que continua respeitando "reduzir movimento":** animação das áreas, rotas e molduras, a roleta de busca do Saque e as transições das gavetas. Só o clima ganhou a chave.

**Testes.** `t_wxmotion` novo (21 verificações: padrão, persistência após recarregar, os 7 climas animando, ainda parado quando o aparelho reduz e a chave está em Automática, botões de 44 px, aviso único). Regressão completa: 43 suites, nenhuma falha.

**Arquivos que mudam:** `app.js`, `style.css`, `index.html` (`?v=f22`).

## 36. Design definitivo: ficha na tela, 4 abas e papéis (f23)

Uma entrega só, com tudo do desenho "Layout definitivo" que valeu a pena, aplicado em cima do app que já existe (nada foi reescrito do zero).

**Correção de uma afirmação minha.** No quadro de design eu disse que os **turnos do Tático** eram novidade. Não eram: o Tático já tinha rodada, "vez de" e iniciativa desde antes. O f23 só **mostra** "Rodada n · Vez de X" na barra de verbos durante o combate; a mecânica de turnos é a mesma de sempre.

**Navegação.**
- **Dock de 4 abas:** Mapa, Ficha, Mochila, Mesa. O d20 flutuante (rolar dados) fica por cima do mapa e some enquanto uma folha está aberta.
- **Busca única** (tecla `/`): acha itens do mapa **e funções do app** (Ficha, Mochila, Diário, Grupo, Mundo, Ofício, Clima, Sessão, Mestre, Saque e pesca, Mapa tático, Ajustes…). O **Índice** e a faixa de 8 abas da "Mesa de jogo" saíram.
- **Mesa** (painel à direita, ou folha no celular): Feed, Grupo, Diário, Mundo e Ofício (só com o módulo ligado). A aba escolhida fica salva no aparelho.
- **Computador (≥ 1100 px):** 3 painéis, Ficha | Mapa | Mesa. Abaixo de 1360 px a Mesa começa recolhida para o mapa não apertar.

**Ficha completa na coluna da esquerda** (substitui a mini-ficha). Cabeçalho fixo com PV/PD e abas; o jogador só vê os próprios personagens, o mestre vê todos. No celular a ficha abre como folha.

**Mochila em grade** (padrão), com detalhe do item embaixo, faixa de equipamento e navegação por setas. A lista antiga continua em **Ajustes ▸ Mochila ▸ Lista**.

**Papéis.**
- **Jogador:** só cria **notas** e **tokens** no mapa. Tipos de pin, áreas e rotas são do mestre (o app avisa em vez de fazer nada). Jogador não vê a faixa do mestre nem muda a cena.
- **Mestre:** botão **Mestre** nos chips do mapa abre a faixa com cena, clima, sessão, tático, saque e configurações.
- **Ferramentas avançadas** (Ajustes, por aparelho): liga os mapas Relevo/Nevado e, para o mestre, o registro de itens (CSV). Desligado por padrão, para o jogador de TV ou celular não se perder.

**Cenas (Exploração · Combate · Descanso).** O mestre escolhe na faixa; vale para todos em tempo real, sem recarregar. A cena muda a **barra de verbos** (Procurar/Marcar/Perícia, Atacar/Esquivar/Tático, Curar/Diário…) e leva a aba da ficha junto (Perícias, Combate, Agente). O verbo Esquivar rola Reflexos e grava no feed. Chave nova no banco: `tv-map:scene` (guarda `{ id, by, at }`; entra no backup, na sincronização e no reinício da campanha).

**Seletores viram botões.** Os `select` de poucas opções viram botões segmentados ou chips (um acompanhante automático; o `select` original continua por baixo, então nada que dependia dele quebra). Listas longas e os seletores marcados continuam como lista.

**Filtros · n.** Pins, Tokens, Perigos, Rotas, Notas e Lugares saíram da barra e foram para um painel **Filtros**; o número mostra quantas categorias estão ocultas.

**Primeira vez e teclado.** Um tour de 5 a 6 passos aparece na primeira abertura de cada aparelho (refazer em Ajustes). Atalhos: `D` dados, `F` ficha, `M` mochila, `E` mesa, `/` busca, `?` lista de atalhos, `Esc` fecha o que estiver na frente (menu ou busca primeiro; depois Mochila e Saque). **Ajustes** ficou numa tela só dentro do menu ☰.

**Correções que apareceram nos testes.**
- Abrir **Mestre** ou **Dados completos** pela busca depois de outra aba da gaveta mostrava o conteúdo da aba anterior (a gaveta só desenhava depois de abrir).
- Escolher uma cena fechava a faixa do mestre sem querer (o botão era recriado antes do clique "de fora" ser avaliado).
- No celular, menu, busca e clima ficavam **atrás** da gaveta da mochila/ficha; agora abrir um deles fecha as gavetas.
- A ficha do jogador listava os personagens do mestre no seletor.
- Esc não fechava a Mochila.

**Movimento reduzido.** O anel pulsante do tour e a transição do d20 param com "reduzir movimento". Continuam com transição curta (0,15 s, só cor e deslocamento do botão) o interruptor de Ajustes, os chips de aba da Mesa e o contador de eventos do dock. O clima segue com a chave própria (seção 35).

**Regras do Firebase.** Se você usa o arquivo de regras sugerido, use o `firebase-rules.SUGESTAO-v3.json` novo: ele inclui `tv-map:scene` (leitura para a campanha, escrita só do mestre). Sem isso, o banco recusa a troca de cena (o app avisa "Não foi possível salvar a cena").

**Testes.** Regressão completa: **44 suítes, 1.621 verificações, nenhuma falha**, mais uma suíte nova do f23 (`t_f23`, 85 verificações: papéis, cenas, Mesa, ficha, filtros, busca, tour, teclado, celular e computador). Cerca de 20 suítes antigas foram atualizadas para a navegação nova (dock de 4 abas, busca no lugar do Índice, chips de filtro dentro de "Filtros", ficha na coluna). O arquivo `op-atributos.png` dá aviso de CORS quando o app é aberto direto do disco (`file://`); no GitHub Pages é a mesma origem e o aviso não existe, então os testes ignoram só essa mensagem. Verificação visual em 390 e 1280 px. Não testei em aparelho físico nem no Opera GX/Brave; a animação do clima segue a seção 35.

**Arquivos que mudam:** `app.js`, `style.css`, `index.html` (`?v=f23`), `AUDITORIA-E-MUDANCAS.md`, `firebase-rules.SUGESTAO-v3.json`.

## 37. Todos os painéis redesenhados: mais direto, mais jogo, melhor no celular (f24)

Uma entrega só. Os painéis foram refeitos por dentro (mesmo app, mesmos dados do Firebase), com menos texto e menos botões soltos. **As versões antigas foram apagadas**, não ficam como opção.

**Ficha.**
- **PV e PD** são campos que se editam direto (atual / máximo), sem as setas dos lados. Mexer em um campo e passar para o outro não perde mais a digitação.
- **Condições** viram bolinhas-chip: toque liga e desliga. "+ condição" abre as demais e o campo para condição própria.
- **Perícias:** o treino é feito por **pontinhos** (1 Treinado, 2 Veterano, 3 Expert). Tocar no último pontinho aceso tira um grau. O total fica no botão de rolar. Tocar no nome abre atributo e bônus.
- **Defesas** (DEF, ESQ, BLO) em três blocos; "Ajustar defesas" abre os campos de equipamento/extras. Vulnerável aparece como uma linha curta.
- NEX anda de 5 em 5 (5% a 95%, depois 99%).

**Token (clique no mapa).** Sem "trocar o ícone do token". O cartão mostra só o que importa. Lugares vindos do OpenStreetMap mostram a origem numa linha pequena.

**Saque.** Peças em blocos (nome em destaque); o catálogo fica recolhido até pedir ("Procurar no catálogo").

**Mochila.** Só a grade (o modo lista foi removido). Tocar numa peça abre o detalhe embaixo; faixa de equipamento fixa.

**Dados.** Teclado de dados com os 7 dados e "Dados completos". O histórico repetido saiu: as rolagens aparecem no **feed**.

**Feed.** Mostra as últimas **40** entradas. A campanha guarda no máximo **60** rolagens (as mais antigas são apagadas sozinhas).

**Mestre (agora usável no celular).** Seções que abrem e fecham (Contêineres, Espaços de equipamento, Necessidades em grupo, Recursos extras, Backup). "Entregar item" fica sempre visível. Faixa "Cena da mesa" mais limpa.
- **Sessão:** cartão da sessão ao vivo com resumo; "Nova sessão" com chips de presença; "Anteriores" recolhido.
- **Campanhas:** cartão por campanha ("Ativa", Abrir), código de convite copiável, menu "Mais" (trocar código, arquivar, reabrir, excluir), "Entrar com código", e "Configurar esta campanha" com botão Salvar fixo embaixo.

**Removido:** troca de ícone do token, modo lista da Mochila, setas ± do PV/PD, histórico de dados, textos de tutorial repetidos, botão e recursos legados do "res-seed", ~50 regras de CSS sem uso e funções mortas do JavaScript.

**Correções que apareceram nos testes.**
- Editar PV e logo depois o máximo de PD perdia o segundo valor (a ficha era redesenhada antes do foco trocar). Redesenhos agora esperam o campo terminar.
- Um eco do banco podia apagar uma edição de ficha ainda não salva (espera de ~0,65 s). Agora a edição local vence até salvar.
- Um redesenho do painel durante o `blur` de um campo causava erro "node to be removed is no longer a child" no console; o desenho agora é protegido contra reentrada.
- Balão do pin muito alto sobre a dock: ganhou altura máxima com rolagem.

**Regras do Firebase:** nenhuma mudança (use o mesmo `firebase-rules.SUGESTAO-v3.json` do f23).

**Observação.** As fontes (Chakra Petch e Barlow) vêm do Google Fonts; sem internet o app usa a fonte do aparelho.

**Testes.** Regressão completa: 41 suítes de verificação, nenhuma falha, incluindo a suíte nova `t_f24` (59 verificações: ficha, condições, pontinhos, Saque, Mochila, Dados, Mestre, Sessão, Campanhas, celular e computador). As suítes antigas foram atualizadas para os painéis novos.

**Arquivos que mudam:** `app.js`, `style.css`, `index.html` (`?v=f24`), `AUDITORIA-E-MUDANCAS.md`.


---

# Rodada f25 — UI/UX proporcional e fim das travadas

Arquivos tocados: `style.css`, `app.js`, `index.html` (só o cabeçalho e a posição dos palcos da roleta). Nenhum dado, regra de jogo ou caminho do Firebase mudou.

## O que travava (e o que foi feito)

| Sintoma | Causa real (medida com trace do Chromium) | Correção |
|---|---|---|
| Fechar/abrir ficha lateral e Mesa no PC | O recuo do mapa era uma variável CSS no `<body>`: cada toggle refazia o estilo da página inteira (~7,5 mil elementos). Pins com animação infinita e `body:has()` pioravam. | Largura fixa `--rail` e variáveis `--l/--r` só nos elementos que as usam; `:has()` trocado por classes; ping dos pins agora para (3 ciclos); só re-renderiza o painel que mudou; a lista de Camadas (3,3 mil nós) só monta quando abre. |
| Roleta do saque lenta | Dezenas de linhas animadas por `top`/`setTimeout`, relayout a cada passo; palco ficava abaixo da dobra no PC. | Uma única tira animada por transform (Web Animations, vai para a GPU); 1 item ≈ 1,7 s, 5 itens ≈ 3 s (antes 6,5–9 s); o palco flutua no topo do painel e não desloca a lista. Botão **Pular** continua. |
| Gavetas (saque, mochila, mesa, tático) | `backdrop-filter` em 14 lugares, transição de altura. | Removidos; só transform/opacity; gavetas fechadas ficam `visibility:hidden`. |
| Mapa tático | Mapa principal continuava renderizando por baixo; `invalidateSize` a cada resize. | Mapa principal fica em `content-visibility:hidden` enquanto o tático está aberto; resize no máximo 1× por frame. |

Medição (Chromium, CPU 4× mais lento, tempo de tarefa na janela da ação): fechar ficha 773→621 ms (pior frame 250→83), reabrir ficha 568→375, fechar Mesa 633→465, abrir saque 482→259, roleta 2090→492–945 ms de CPU, abrir mapa tático 328→146, abrir painel tático 278→85, trocar painel tático 270→40.

## Sistema visual

- Proporção: trilho lateral `--rail: clamp(320px, 25vw, 420px)`; gavetas `--drawer = trilho × 1,25`; cabeçalho de 56 px; botão de fechar 40 px em todos os painéis.
- Escala: espaços `--sp-1..5`, raios `--r-xs..lg`, tipos `--fs-xs..xl`; texto mínimo de 12 px; rótulos em caixa normal (sem MAIÚSCULAS espaçadas); movimento 190 ms entra / 130 ms sai; `prefers-reduced-motion` respeitado.
- Mapa tático: cabeçalho igual ao do app, barra de ferramentas flutuante centralizada no espaço livre, ferramentas em gaveta lateral (PC) ou folha inferior (celular), estado vazio com ação ("Criar cena"), zoom no canto esquerdo, a cena se enquadra na área visível.
- Cabeçalho: removido o "TAU VOLANTIS // CAMPO"; o nome do app não é mais cortado no celular (quem encolhe é o chip da campanha).

## Para testar no seu aparelho
1. Saque: clique num local e veja a roleta no topo do painel; "Pular" encerra na hora.
2. Fechar/abrir a ficha e a Mesa várias vezes seguidas com o mapa cheio de pins.
3. Mapa tático (mestre): criar cena, abrir Cena/Token/Combate/Dados, voltar ao mapa.


---

# Rodada f26 — armas com munição, gaveta de personagens, ícone da cena tática, tutoriais e painéis vivos

Arquivos novos: `tv-armas.js`, `tv-gaveta.js`, `tv-guia.js` (lógica pura, sem tela), `tests/*.test.js`, `firebase-rules.SUGESTAO-v4.json`. Alterados: `app.js`, `index.html`, `style.css`, `sw.js` (só a lista de arquivos guardados). O `sw.js` continua "rede primeiro", então não precisou trocar a versão do cache.

## ⚠ O que VOCÊ precisa fazer: publicar as regras v4
A gaveta grava em dois lugares novos do Firebase (`tv-map:roster` e `tv-map:gm-roster`). Sem as regras novas, o Firebase **recusa** a gravação e o app avisa "A gaveta não foi salva… confira as regras". Eu não publico regras por você.
1. Abra o Console do Firebase → seu projeto → **Realtime Database** → aba **Regras**.
2. Abra o arquivo `firebase-rules.SUGESTAO-v4.json` deste zip, copie **tudo** e cole no lugar do que está lá.
3. Clique em **Publicar**. (A v4 é a v3 + duas regras: `roster` pode ser lido e gravado por qualquer membro da campanha; `gm-roster` só pelo mestre.)
4. Recarregue o app (os arquivos do app já se atualizam sozinhos: o service worker é "rede primeiro").
Sem Firebase (modo só neste navegador) nada disso é necessário.

Observação de confiança: como nos tokens e nas mochilas, a regra do `roster` vale para a campanha toda; o "só o dono edita o seu personagem" é checado no app, não no banco. Num grupo de confiança isso basta; se um dia quiser travar no banco, dá para acrescentar uma regra `$id` com `ownerId`.

## 1. Armas na ficha e munição automática
- **2 lugares de arma** na Mochila: *Arma principal* e *Arma secundária*. A arma de fogo mostra o carregador (ex.: 12/12) no quadro.
- **1 unidade de munição = 1 tiro.** *Atacar* rola ataque e dano juntos e gasta 1 tiro; *Só dano* rola apenas o dano. Sem tiros, o botão vira *Recarregar*, que puxa da Mochila a munição do mesmo calibre (uma por tiro que falta).
- A ficha (aba **Combate**) e a folha **Rolar** listam as armas empunhadas; NPC também gasta o tiro dele. Dois gastos simultâneos do último tiro não passam do zero.
- Regras de conta isoladas em `tv-armas.js` (17 testes).

## 2. Aviso "cena tática ativa" → ícone pequeno que pisca
O banner grande virou um ícone redondo que pisca (3 vezes numa cena nova) acima do d20. Clique abre a cena; **segurar** esconde (reabre por Tático). Quem usa leitor de tela recebe o aviso por região viva.

## 3. Gaveta de personagens
Marcar → **Personagens** (ou o botão no painel da ficha, ou a Busca).
- Jogador cria personagens (nome, cor, ficha e mochila próprias) e os **coloca no mapa quando quiser** (toque no mapa ou "No centro"), **guarda** de volta, duplica, edita e exclui. O mestre faz o mesmo com **NPCs prontos**.
- Interruptor **Modelo** em cada entrada (jogador: desligado; NPC do mestre: ligado): com Modelo ligado, cada vez que vai ao mapa vira uma cópia nova ("Zumbi", "Zumbi 2"…) e o original continua na gaveta.
- **Limite desta versão:** um personagem *guardado* aparece na gaveta só com um resumo somente leitura (PV, nível…); a Ficha e a Mochila completas dele abrem depois de **Colocar** no mapa. Fazer a ficha abrir direto da gaveta mexeria em dezenas de pontos do app (listas de donos, trocas, saque) e arriscava vazar entradas guardadas — ficou como evolução futura.
- A aba "No mapa" lista também tokens que já estavam no mapa. O mestre vê as abas **Todos** e **NPCs e modelos**; o jogador vê só **Meus personagens**.
- Lógica em `tv-gaveta.js` (17 testes); gravação em `tv-map:roster` / `tv-map:gm-roster` (precisa das regras v4).

## 4. Painéis mais vivos, sem pesar
Kit de movimento único: só `transform`/`opacity` (e cor em pulsos), sempre finito, desligado em "reduzir movimento". Entrada escalonada de **no máximo 3 blocos pequenos**; sublinhado deslizante nas abas da Mesa e da gaveta; números de PV, armas e capacidade pulsam ao mudar; linhas novas do feed entram suaves; barras crescem por `scaleX`; todo botão afunda a 0,97 ao toque. O que mais pesava foi cortado: escalonar 7 blocos custava +28% ao abrir o Saque, então o limite ficou em 3 blocos pequenos e só opacidade.

## 5. Tutoriais por parte
10 tutoriais: Visão geral, Ficha e armas, Mochila, Saque e pesca, Mesa, Rolagem, Mapa tático (mestre), Mapa tático (jogador), Gaveta de personagens, Ferramentas do mestre.
- O passeio deixou de abrir sozinho. Na **primeira vez** que a pessoa abre cada parte aparece um aviso pequeno e discreto, colado ao botão **?** do painel: **"Ver dica rápida?"** — *Sim* / *Agora não*. Ele não bloqueia nada; some sozinho em 12 s ou ao fechar o painel (conta como "agora não").
- O botão **?** nos cabeçalhos (Ficha, Mochila, Saque, Mesa, Rolar, gaveta, tático, faixa do mestre) abre o tutorial quando quiser.
- **Ajustes → Tutoriais** lista os tutoriais do seu papel com ✓ nos já vistos e botão *Ver/Rever* (mestre vê 9, jogador 8). O estado fica em `tv-map:guia:<id>` neste aparelho; quem já tinha visto o passeio antigo não recebe o aviso da visão geral.
- Passos cujo alvo não está na tela são pulados; o tour da Ficha leva para a aba Combate para mostrar armas e munição.

## Como testei
- Testes de lógica (Node): armas 17/17, gaveta 17/17, tutoriais 18/18.
- Roteiros automáticos no Chromium (computador 1440×900 e celular 390×844), todos verdes: gaveta, movimento, armas na mochila, ataque com munição, rolagem/dados, ícone tático, tutoriais; mais os roteiros antigos do mapa tático e o de fumaça (sem erro de console).
- Desempenho (CPU 4× mais lento, 6 pares alternados contra a f25, mediana do tempo de tarefa): fechar ficha 1046→976 ms, reabrir ficha 858→828, fechar Mesa 860→815, **reabrir Mesa 476→551 (+16%, pior quadro igual: 125 ms)**, abrir Saque 434→410, fechar Saque 562→506, abrir Mochila 482→438, fechar Mochila 296→304. A roleta do saque varia de 690 a 1950 ms só pelo sorteio de quantos itens saem (a própria f25 oscila nessa faixa), então não serve de comparação.

## O que NÃO foi verificado — leia antes de jogar
- Sincronização real entre vários aparelhos com Firebase (os roteiros rodam em modo local); a gaveta compartilhada entre jogadores e o isolamento do `gm-roster` dependem de você publicar a v4 e testar com 2 contas.
- Toque real em celulares físicos e navegadores como Opera GX/Brave (testei em Chromium com emulação de toque).
- Só armas de fogo do catálogo **com calibre** contam tiros; armas sem calibre (corpo a corpo, itens personalizados) não têm carregador. Recarregar só usa munição do mesmo calibre; festim e munição sem calibre nunca voltam à Mochila.
- Leitores de tela: usei rótulos e regiões vivas, mas não testei com NVDA/VoiceOver.

## Para testar no seu aparelho
1. Mochila: equipe uma pistola em *Arma principal*, abra Ficha → Combate e toque *Atacar* até zerar; veja o botão virar *Recarregar*.
2. Gaveta: crie um personagem, coloque no mapa com "No centro", guarde, duplique. Como mestre, crie um NPC com Modelo ligado e coloque 3 vezes.
3. Mestre: ative uma cena tática e veja o ícone pulsar no aparelho do jogador; segure para esconder.
4. Abra Mochila, Saque, Rolar e a gaveta pela primeira vez e confira o aviso "Ver dica rápida?"; depois veja a lista em Ajustes → Tutoriais.

# Rodada f27 — Ficha automática de Ordem Paranormal, fase 1

## Ficha automática, fase 1
Base: Livro de Regras v1.3 e *Sobrevivendo ao Horror*, com **Jogando Sem Sanidade** e **Nível e NEX**. Só agentes (Combatente, Especialista, Ocultista), níveis 1 a 20. O jogo tem só **PV e PD**: não existe PE nem Sanidade em nenhuma tela nova.

### O que mudou
- **Personagem novo da gaveta nasce automático** (nível 1, NEX 0%) e abre direto na **criação guiada**, em seis passos: Conceito → Atributos → Origem → Classe → Perícias → Revisão. O assistente só deixa o "Continuar" liberado quando o passo está certo e mostra o que falta.
  - Atributos: todos começam em 1, você distribui 4 pontos, máximo 3 em cada; baixar **um** atributo a 0 dá 1 ponto a mais.
  - Origem: as 26 do livro e as 20 do suplemento, com perícias e o poder (resumo em palavras próprias, com a página).
  - Classe: mostra PV/PD iniciais e o que vem no nível 1 e no nível 2.
  - Perícias: o que a origem já deu não pode ser escolhido de novo (o livro manda escolher outra); mostra quantas livres ainda faltam.
- **Painel "Próximo nível"** no topo da aba Agente: ganho de PV/PD, limite de PD por turno, o que o nível novo traz e o que vem depois. **Só o mestre sobe de nível.**
- **Pendências** (trilha, poder, aumento de atributo, grau de treinamento, versatilidade, habilidade de trilha) aparecem como linhas "pendente" com o campo para resolver. **Nunca travam a ficha**: dá para subir de nível e resolver depois.
- **PV, PD, atributos, nível, perícias treinadas, classe e origem passam a ser calculados.** Em ficha automática ficam só leitura (o PV/PD máximo, o modo Editar dos atributos, o treino das perícias). O **NEX** é campo do mestre, de 0 a 99, sem arredondar para múltiplo de 5.
- **Ajustes → Regras da mesa** (mestre liga e desliga): *Jogando Sem Sanidade* (p. 104) e *Nível e NEX* (p. 99) sempre valem; *Ferimentos Debilitantes* (p. 105) e *Medo em jogo* (p. 87) são opcionais e **por enquanto só ficam gravados** — ainda não mudam nenhuma conta.
- **Ficha antiga não mexe.** Num token com ficha no formato antigo aparece também o botão **Criar personagem**: pergunta antes, guarda cópia dos dados antigos (perícias, recursos e, se a ficha já foi de Ordem, atributos, NEX, nível, PV/PD e perícias) e começa a criação guiada. Nada é convertido automaticamente. Em ficha com dados o botão principal continua sendo **Migrar**; só numa ficha realmente vazia o destaque vai para **Criar personagem**.
- **Só personagem de jogador entra na criação guiada.** NPC do mestre e **Modelo** (zumbis, cultistas…) continuam nascendo com a ficha rápida e editável de antes.
- **Concluir a criação** e **Subir de nível** pedem confirmação (não há "desfazer" nesta fase).

### Fórmulas (iguais às tabelas do livro; conferidas por script)
- PV = base + VIG + (nível − 1) × (por nível + VIG) — Combatente 20/4, Especialista 16/3, Ocultista 12/2.
- PD = base + PRE + (nível − 1) × (por nível + PRE) — Combatente 6/3, Especialista 8/4, Ocultista 10/5 (do suplemento, regra JSD).
- Limite de PD por turno = Tabela 1.2 (nível 1 a 20). Habilidades por nível = Tabelas 1.3, 1.4 e 1.5.

### Arquivos
- **Novos:** `op-classes.js` (classes, perícias, tabelas), `op-origens.js` (46 origens), `op-regras.js` (as quatro regras), `op-motor.js` (cálculos e regras da criação e dos níveis, sem tela), `op-ui.js` (as telas, só gera HTML).
- **Alterados:** `index.html` (carrega os cinco arquivos; `?v=f26` → `?v=f27`), `sw.js` (cache dos cinco), `app.js` (ligação), `style.css` (estilos `opa-*`), este `AUDITORIA-E-MUDANCAS.md`.
- Nenhuma regra nova do Firebase: a ficha automática fica dentro do próprio cartão (`card.auto`) em `tv-map:characters`, e as regras da mesa dentro da configuração da campanha.

### Como testei
- 101 testes de lógica e de tela (Node), todos verdes; as telas também foram testadas contra XSS (nome e conceito com HTML saem escapados) e contra o vazamento de PE/Sanidade.
- `tests/conferir-livro.mjs` lê os dois livros e compara tabela por tabela (PV, PD, grau, perícias, limites, os 20 níveis das três classes e as 46 origens): **OK, 418 conferências**. Provei que ele pega erro trocando valores de propósito.
- Roteiro no Chromium (celular 390×844) em `tests/ui-fumaca.mjs`: gaveta → colocar no mapa → criação nos seis passos (Policial + Combatente) → PV 23 / PD 7 → concluir → subir ao nível 2 (PV 30 / PD 11) → resolver a trilha → NEX do mestre → Regras da mesa → "Criar personagem" numa ficha antiga → **regressão da ficha antiga** (abas, barras e treino manual iguais a antes). Sem erro no console e sem barra de rolagem horizontal. Também provei que ele reprova quando eu quebro de propósito o bloqueio do treino, do PV máximo, da pendência e do "só o mestre sobe".

### Revisão final e correções
Um revisor independente leu a fase inteira e achou um problema grave e cinco importantes; todos foram corrigidos, cada um com um teste que primeiro falhou:
- **Firebase apaga lista e objeto vazios.** Depois de salvar e recarregar, a ficha automática perdia `treino`, `escolhas` e as listas de perícias da criação, e a criação travava com erro. Agora o motor tem `TVOP.normalizar`, que devolve o que sumiu (e conserta número em texto, classe ou origem desconhecida e lixo parecido); todas as funções do motor, as telas e o `ensureCard` passam por ele. Como o modo local não apaga nada, os testes simulam o que o Firebase faz (Node e navegador).
- **Trocar de classe** não deixa mais uma perícia livre da origem repetida com a que a classe nova já dá.
- **Dados danificados** não derrubam mais o painel: números em texto não viram HTML, uma classe inexistente não quebra a tela, um erro inesperado vira aviso em português e a ficha com defeito mostra "dados inválidos" sem apagar nada.
- **Criar personagem** pergunta antes e guarda cópia dos dados antigos; **NPC e Modelo** da gaveta não entram no assistente; **Concluir** e **Subir de nível** pedem confirmação.
- O teste de navegador ficou determinístico (o botão Ficha do dock alterna abrir/fechar e o teste clicava sem olhar o estado).

### O que NÃO foi verificado — leia antes de jogar
- A ficha voltando do **Firebase de verdade**: simulei no teste o que o banco faz (some lista e objeto vazios), mas não rodei contra o banco real.
- Sincronização real entre aparelhos com Firebase (os roteiros rodam em modo local) e as **regras que estão publicadas hoje**: só li os arquivos `firebase-rules.SUGESTAO-v*.json`, que não validam campo da ficha.
- Toque em celular físico e leitor de tela.
- O **efeito numérico dos poderes de origem** (Calejado, Dedicação, Cicatrizes…): são só resumo e custo; não alteram PV/PD sozinhos.
- As páginas citadas nas regras e nas origens são as de início da seção; o livro cita "Nível e NEX" ora na p. 98, ora na p. 99. Usei a do título (99).

### Para você conferir (decisões que tomei por você)
- **Grau de treinamento:** no nível 7 só dá treinado → veterano; veterano → expert só a partir do nível 14 (o texto do livro é ambíguo no NEX 35%). Se a sua mesa joga diferente, é uma linha no motor.
- **Origens Cultista Arrependido e Vítima:** seguem o JSD (sem a penalidade inicial; +1d20 em Vontade contra medo).
- **Sobra de pontos de atributo** na criação não trava o "Continuar" (só excesso trava); a tela mostra quantos faltam gastar.
- **Criação concluída e nível subido não voltam atrás** pela tela (evita trocar de classe depois de treinos e níveis). Por isso as duas ações pedem confirmação. Se alguém errar, o mestre recria o personagem; um caminho de correção fica para a fase seguinte.
- **Perícia livre repetida:** a tela nem oferece a que a origem ou a classe já deu.

### Para testar no seu aparelho
1. Gaveta → **Novo** → crie "Teste" → **Colocar** no mapa → abra a **Ficha**: o assistente de criação aparece.
2. Passe pelos seis passos escolhendo Policial + Combatente; tente gastar atributos a mais e veja o "Continuar" travar. Conclua e confira PV e PD na ficha.
3. Como mestre, toque em **Subir de nível**: veja o ganho, a pendência de trilha e preencha o nome da trilha.
4. **Mesa → Ajustes (chip da campanha)**: veja as quatro regras; ligue e desligue *Ferimentos Debilitantes* e salve.
5. Num token com ficha **antiga**, toque em **Criar personagem**: ele pergunta antes, e os dados antigos ficam guardados.
6. Na gaveta, como mestre, crie um **NPC** e um **Modelo**: eles abrem com a ficha rápida, sem o assistente.

### O que fica para as fases 2 a 4
- **Fase 2:** trilhas e poderes (catálogo, escolha pelo nome em vez de texto livre) e poderes gerais; aplicar o efeito dos poderes na ficha.
- **Fase 3:** rituais e NEX (aprender ritual soma NEX sozinho) e o histórico de exposição.
- **Fase 4:** itens do livro (catálogo separado do de loot do Tau Volantis), Ferimentos Debilitantes automáticos e os efeitos numéricos dos poderes de origem.
- **Ainda sem fase marcada:** patente e prestígio como campos da ficha (já decidido que viram campos).


# Rodada f28 e f29 — Ficha automática: limpeza e fases 2, 3 e 4

Continuação da fase 1. Agora a ficha de Ordem Paranormal é **só a automática**, com poderes, trilhas, rituais, NEX e itens. Continua valendo: **só PV, PD, nível e NEX** (nada de PE nem Sanidade em tela, dado ou texto, fora o nome oficial do poder "A Sanidade Está Lá Fora" e a regra *Jogando Sem Sanidade*); só agentes (Combatente, Especialista, Ocultista); **pendência nunca trava a ficha** (só avisa); resumos sempre em palavras próprias, com página.

## Limpeza (antes da fase 2)
- **Saíram** a ficha antiga de Ordem, a ficha modular vazia, a migração e a reversão, os recursos extras e a progressão configurável.
- Ficha sem sistema mostra o **menu de sistema**: *Ordem Paranormal* e a mensagem "Novos sistemas em breve". Personagem, NPC e Modelo nascem **sem ficha** e o jogador escolhe o sistema.
- O Mochila/loot do Tau Volantis **não mudou**.

## Fase 2 — poderes, trilhas e versatilidade
- `op-poderes.js` (95 poderes: de classe e **gerais**, que os agentes também podem pegar) e `op-trilhas.js` (24 trilhas, 4 habilidades cada), com resumo próprio, página e pré-requisitos.
- A escolha é **pelo nome, no catálogo**, com busca, requisito e o motivo quando não dá para pegar. As habilidades de trilha (níveis 2, 8, 13 e 20) entram sozinhas.
- Os **efeitos numéricos** que o livro dá (Defesa, perícias, PV, PD, atributo) são aplicados na ficha; o resto fica como texto. Aba **Poderes** mostra o que a ficha tem e o botão **Usar** que desconta o PD.

## Fase 3 — rituais e NEX
- `op-rituais.js` (98 rituais: 82 do Livro de Regras e 16 do *Sobrevivendo ao Horror*, com custo por forma — normal, discente e verdadeiro —, DT, alcance e página) e `op-paranormal.js` (33 poderes paranormais e 15 alterações de NEX).
- **Aprender ritual soma NEX** sozinho; o mestre registra a **exposição**; há histórico das alterações. **Transcender** é opcional e aparece como pendência, nunca obrigatória.
- Conjurar **desconta PD** (todo custo de PE do livro vira PD) e **pede confirmação antes de passar do limite de PD por turno**.

## Fase 4 — itens, ataque, defesa e ferimentos
- **Nova aba Itens** (a ficha agora tem Agente · Perícias · Combate · Poderes · Itens). `op-itens.js` guarda o catálogo e as regras (sem tela) e `op-ui-itens.js` gera o HTML.
- **Catálogo do livro:** 134 itens (46 armas, 6 munições, 3 proteções, 10 acessórios, 10 explosivos, 35 operacionais, 8 medicamentos, 16 paranormais) e 23 modificações. Dá para adicionar o item do catálogo, escolher o elemento (itens elementais) ou criar um **Item livre** (achado, caseiro, amaldiçoado: só nome, categoria, espaços e nota).
- **Patente e prestígio** (Tabelas do livro): a ficha mostra a patente, o crédito e os **limites por categoria**; passar do limite só **avisa**. Só o **mestre** dá ou tira prestígio.
- **Carga:** capacidade = 5 × Força (2 com Força 0) + mochilas; sobrecarregado dá −5 na Defesa e em Acrobacia, Crime e Furtividade. Proteção pesada soma o −5 de carga (o livro manda aplicar a penalidade de carga total).
- **Empunhar e vestir:** arma empunhada vira ataque na aba **Combate** e na rolagem rápida (ataque, dano, crítico, **rajada** nas automáticas, arremesso das armas de arremesso, ataque desarmado sempre disponível). A conta já vem pronta: perícia, atributo de dano, bônus de modificação (certeira, cruel…), munição carregada (dum-dum, explosiva), Golpe Pesado, Balística Avançada, Artista Marcial. Proteção e escudo vestidos entram na **Defesa**, com resistência a dano.
- **Proficiências** vêm da classe e dos poderes (Armamento Pesado, Proteção Pesada, Ninja Urbano, Balística Avançada, Tanque de Guerra). Sem proficiência na arma: −2d20 no ataque; sem proficiência na proteção: −2d20 em testes de Força e Agilidade. É só **efeito de dado**, a ficha nunca bloqueia.
- **Ferimentos Debilitantes** (regra opcional da mesa): sorteio do d6 (jogador) ou escolha do atributo (mestre); cada ferimento tira 1d20 dos testes do atributo, e o de Vigor tira 1 PV máximo por nível. Curar devolve. Quando o atributo cai abaixo de 1 dado, rola-se 2 + o que faltou e fica o menor.
- A Mochila e as armas com munição por tiro do Tau Volantis **continuam do jeito que estavam**; a munição da ficha é abstrata como no livro (a ficha só usa a munição carregada para as modificações).

### Arquivos
- **Novos:** `op-poderes.js`, `op-trilhas.js`, `op-rituais.js`, `op-paranormal.js`, `op-itens.js`, `op-ui-itens.js`.
- **Alterados:** `op-motor.js` (poderes, rituais, NEX, proficiências, ferimentos no PV), `op-ui.js`, `op-classes.js`, `app.js`, `index.html` (`?v=f29`), `sw.js` (cache dos novos), `style.css` (`opa-*` e `opi-*`).
- Nenhuma regra nova do Firebase: tudo fica no cartão (`card.auto` e `card.opi`) em `tv-map:characters`.

### Como testei
- **259 testes de lógica e de tela** (Node), todos verdes: catálogos, motor, telas (com XSS em nome de item livre), normalização do que o Firebase apaga (lista e objeto vazios) e permissões.
- `tests/conferir-livro.mjs` lê os dois livros e confere tabela por tabela: **OK, 2014 conferências** (PV/PD, 20 níveis das três classes, 46 origens, poderes, trilhas, 98 rituais, as 46 armas campo a campo, as 3 proteções e o nome de cada item na página citada). Ele achou um erro meu: a **Coronhada** estava como categoria I e o livro põe "−" (não conta como item); corrigi.
- **Roteiro no Chromium em 390×844** (`tests/ui-fumaca.mjs`): criação nos seis passos, subir de nível, trilha, poder, ritual, NEX, regras da mesa, e agora a aba Itens: adiciona arma e proteção, empunha, veste, ataca pelo Combate, a Defesa soma a proteção, Ferimento de Vigor baixa o PV máximo e Ferimento de Força tira 1d20 do ataque desarmado (cura devolve), item livre. **OK.** Também olhei as telas por captura.

### Revisão final (feita por mim, sem subagente)
Você pediu para não usar subagentes, então esta revisão foi **minha mesma, não de um revisor independente** — vale menos que a da fase 1. O que achei e corrigi:
- **Permissão:** qualquer jogador conseguia dar prestígio e escolher ferimento em si mesmo. Agora são do mestre (botões desligados para jogador, e a ação também confere). Teste novo falhou antes e passou depois.
- **Coronhada** com categoria errada (achada pelo conferidor).
- Ajustes de tela: botões de prestígio em grade e cabeçalho da seção de armas.

### O que NÃO foi verificado — leia antes de jogar
- **Firebase real:** o formato novo (`card.opi`) foi testado contra o que o banco apaga (listas e objetos vazios), mas não rodei contra o banco de verdade.
- **Celular físico e leitor de tela.**
- **Paraquedas, Traje de mergulho e Traje espacial**: a tabela do suplemento está embaralhada no texto que li; usei categoria I / II / II e espaços 2 / 5 / 5 e marquei **"a conferir"** na tela. Confira no livro de vocês.
- **Bastão policial:** o alcance "curto" também está marcado a conferir.
- **Item amaldiçoado:** não existe no catálogo; entra pelo **Item livre**.
- Efeito numérico dos **poderes de origem** (Calejado, Dedicação…) continua só resumo e custo.
- Munição **por tiro** não existe na ficha (o livro é abstrato).

### Para você conferir (decisões que tomei por você)
- **Itens dentro da ficha, não na Mochila:** a Mochila do Tau Volantis controla munição tiro a tiro e peso próprio; o livro de Ordem não. Por isso a ficha tem a sua lista de itens e **as duas coisas convivem**. Se preferir uma só, é decisão de produto, não de código.
- **Atributo 0 com penalidade:** o livro manda rolar "como se a penalidade fosse bônus e ficar com o pior". Usei **2 + o que faltou** dados, ficando com o menor (atributo 0 = 2d20, −1 = 3d20…).
- **Ferimento sempre vale quando está na ficha**, mesmo com a regra opcional desligada depois (o mestre cura pelo botão).
- **Confirmar antes de passar do limite de PD por turno** ao conjurar (só confirma, não bloqueia).
- **Transcender é opcional** e nunca vira pendência obrigatória.
- Armas empunhadas passam de 2 mãos: a ficha só avisa.

### Para testar no seu aparelho
1. Ficha vazia → escolher **Ordem Paranormal** → criar o personagem → aba **Itens**.
2. Adicione uma **Pistola** e um **Colete** (Proteção leve): empunhe e vista. Na aba **Combate** aparece "Armas da ficha" e a Defesa sobe.
3. Ligue **Rajada** numa arma automática e ataque.
4. Como mestre, **Ajustes → Regras da mesa → Ferimentos debilitantes** (salvar) e use o sorteio na aba Itens; veja o PV máximo e os dados.
5. Como jogador, confira que **Prestígio** e **Ferimento escolhido** ficam desligados.
