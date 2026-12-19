'use strict'
const blocks=new Map()
function block(k,label,explain,parents,col,row,chapter,kind='image'){
  blocks.set(k,{k,label,explain,parents:parents?parents.split(' '):[],col,row,chapter,kind})
}
const chapters=['Especialistas','Fusão 011','Quadros','Trocas locais','Proteção']
const guide=['mean','fixed','mixed','ridge','output','105','106','109','112','120']
const short=['Média','CNN fixa','CNN mista','Ridge','Rede 011','Ordem','Brilho','Detalhe','Vizinhos','Proteção']
block('input','Entrada da rede','A mesma entrada alimenta as duas redes especialistas. Selecione uma captura ou a média das primeiras capturas.','',0,0,0)
for(const [j,cnn] of ['fixed','mixed'].entries()){
  const model=j?'mista':'fixa'
  const steps=[
    ['c1','Conv. 5 × 5','Extrai 16 respostas locais com uma janela de cinco pixels por lado.'],
    ['relu1','Ativação 1','Zera respostas negativas antes da próxima convolução.'],
    ['c2','Conv. 3 × 3','Combina as respostas em 16 canais, mantendo o tamanho da imagem.'],
    ['relu2','Ativação 2','Mantém a parte positiva da segunda convolução.'],
    ['c3','Conv. dilatada','Aumenta o alcance da janela sem diminuir a resolução.'],
    ['relu3','Ativação 3','Separa as respostas positivas antes de gerar uma correção.'],
    ['c4','Resíduo','Reúne os 16 canais em uma correção com sinal.'],
    ['sum','Soma','Adiciona a correção à entrada. Os limites de intensidade são aplicados no passo seguinte.']
  ]
  let prev='input'
  steps.forEach(([id,title,text],i)=>{
    const key=cnn+'_'+id
    block(key,title+' · '+model,text,prev+(i===7?' input':''),i+1,j,0,i===6?'delta':i<6?'rms':'image')
    prev=key
  })
  block(cnn,'CNN '+model,j?'A segunda rede aprendeu com degradações variadas. Recebe a mesma imagem da CNN fixa e produz outra estimativa.':'A primeira rede aprendeu com uma degradação fixa. Ela calcula uma correção e a soma à imagem de entrada.',prev,9,j,0)
}
block('difference','Diferença','A saída da rede fixa menos a da mista indica onde as estimativas divergem.','fixed mixed',10,0,0,'delta')
block('ridge_features','17 atributos','A regressão combina contraste, textura e diferenças entre os especialistas. A tela resume os 17 atributos.','difference mixed',11,0,0,'rms')
block('ridge','Estimativa ridge','A regressão usa 17 atributos para corrigir a saída da rede mista. Essa estimativa segue por um atalho até a soma final.','ridge_features mixed',12,0,0)
block('highpass','Passa-altas','Subtrai da entrada uma versão suavizada com filtro gaussiano de 2 pixels.','input',0,0,1,'delta')
block('features','Seis canais','Reúne a entrada, duas estimativas, sua diferença, a estimativa ridge e o passa-altas.','input fixed mixed difference ridge highpass',1,0,1,'rms')
for(const [key,title,desc,parent,col,row] of [
  ['stem_c1','Conv. inicial','A rede de fusão lê os seis canais e forma 12 respostas.','features',2,0],
  ['stem1','Ativação 1','Deixa passar as respostas positivas.','stem_c1',3,0],
  ['stem_c2','Conv. fina','Combina padrões na resolução original.','stem1',4,0],
  ['stem2','Ramo direto','Guarda o detalhe em resolução plena e envia uma cópia ao ramo reduzido.','stem_c2',5,0],
  ['pool','Média 2 × 2','Cada grupo de quatro pixels vira uma célula. A grade passa a ter 32 × 24 posições.','stem2',6,1],
  ['low_c1','Conv. reduzida','Produz 16 canais na grade menor.','pool',7,1],
  ['low1','Ativação 3','Filtra respostas negativas na grade menor.','low_c1',8,1],
  ['low_c2','Conv. dilatada','Combina informação de uma vizinhança maior em 12 canais.','low1',9,1],
  ['low2','Ativação 4','Preserva as respostas positivas do ramo reduzido.','low_c2',10,1],
  ['up','Ampliação','A interpolação bilinear retorna à grade de 64 × 48 posições.','low2',11,1],
  ['join','União','Junta 12 canais do ramo direto aos 12 canais ampliados.','stem2 up',12,0],
  ['head_c1','Conv. final','Combina as duas escalas em 12 respostas.','join',13,0],
  ['head1','Ativação 5','Última ativação antes de prever a correção.','head_c1',14,0]
])block(key,title,desc,parent,col,row,1,'rms')
block('residual','Correção','O sinal da correção define onde adicionar ou retirar intensidade.','head1',15,0,1,'delta')
block('skip','Atalho','A estimativa ridge chega intacta à soma final.','ridge',15,1,1)
block('sum','Soma final','A rede soma a correção à estimativa ridge.','skip residual',16,0,1)
block('output','Saída da 011','A rede combina detalhes e contexto em duas escalas, soma a correção à estimativa ridge e limita a saída entre 0 e 1.','sum',17,0,1)
block('mean','Média das capturas','A média reduz parte do ruído que varia entre as capturas. A referência usa 42 quadros reservados para medir o erro.','',0,0,2)
block('104','Restaurar a média','Calcula a média dos quadros e aplica a rede 011 uma vez. A 105 testa a ordem inversa.','mean output',1,0,2)
block('105','Restaurar antes de somar','A 011 restaura cada quadro separadamente. A média dessas saídas pode diferir da restauração da média, pois a rede é não linear.','output',1,1,2)
block('106','Ajustar o brilho','Soma um único valor ao recorte para igualar o brilho médio da 105 ao das capturas.','105 mean',2,1,2)
block('107','Repor parte do sinal','Devolve uma fração da diferença entre a média bruta e a 106. O peso foi escolhido na validação.','106 mean',3,1,2)
block('108','Filtrar a diferença','Suaviza essa diferença com um filtro gaussiano de 0,60 pixel e mantém o peso da 107.','106 mean',4,1,2)
block('109','Recuperar detalhe','A quantidade de sinal devolvida à 106 depende do número de quadros. A 109 é o controle visual dos estudos seguintes.','106 108',5,0,2)
block('110','Peso único','Usa o mesmo peso em todas as contagens, escolhido na validação com o resíduo já filtrado.','106 108',5,2,2)
block('111','Contraste local','Ajusta os pesos na validação incluindo uma penalidade de contraste. A rede continua congelada.','109',6,0,2)
block('agreement','Concordância','Mede quanto o contraste entre vizinhos se repete nas capturas. Um valor alto reduz a troca local.','mean',0,1,3,'agreement')
block('112','Troca entre vizinhos','Usa a repetição do contraste para escolher onde suavizar a parte que a 109 devolveu. O objetivo é reduzir ruído e preservar bordas.','109 agreement',1,0,3)
block('113','Troca uniforme','Usa a força média da 112 em todas as conexões. Isso separa o efeito da intensidade do efeito da localização.','109 agreement',1,1,3)
block('114','Igualar a magnitude','Ajusta a correção uniforme para ter a mesma magnitude RMS da 112 em cada recorte.','112 113',2,0,3)
block('115','Supressão adicional','A validação selecionou intensidade zero. O resultado coincide com a 113 em todos os pixels.','113',2,1,3)
block('116','Meia força','Calcula o ponto médio entre a 109 e a 112. Este é o primeiro estudo exploratório depois do P34.','109 112',2,2,3)
block('117','Limites da mistura','Testa se uma mesma proporção pode melhorar dois erros e preservar os recortes. Explore a mistura 112–113 no gráfico interativo abaixo.','112 113',3,1,3,'limit')
block('mask','Regiões protegidas','Os centros com contraste local repetido e seus quatro vizinhos ficam protegidos. O primeiro anel fica logo fora dessa margem.','agreement',0,0,4,'mask')
block('118','Proteger a estrutura','Bloqueia trocas que tocam o núcleo ou a margem. Melhorou frente à 109, mas não superou o controle de máscaras deslocadas.','116 mask',1,0,4)
block('119','Atenuar todo o anel','Reduz pela metade a troca entre dois pontos do primeiro anel. O ganho na margem veio com perda no anel.','118',2,0,4)
block('links','Conexões escolhidas','Mantém a atenuação onde o contraste entre vizinhos se repete. A marca representa uma conexão para a direita ou para baixo.','mask agreement',1,1,4,'links')
block('120','Proteger conexões repetíveis','Parte da 118 e aplica meia troca apenas às conexões repetíveis do anel. O erro médio caiu frente à 119, mas subiu no recorte 308 com oito quadros.','118 links',2,1,4)
