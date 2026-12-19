'use strict'
// The vertical reader reuses the archive and the active point of the main inspector.
function createFlow({$,slotFor,pixel,id,load,inspect}){
  const panel=$('vertical'),root=$('flow'),dialog=$('paperZoom')
  const diagrams={
    'p34-1':['P34 · Figura 1 · p. 2','25397957',553,'As quatro contagens usam os primeiros quadros. As capturas de índice 8 a 49 formam a referência fixa.'],
    'p1-2':['P1 · Figura 2 · p. 4','25163957',924,'A fusão reúne seis canais, combina a resolução original com uma versão reduzida e soma a correção à estimativa ridge.'],
    'p34-2':['P34 · Figura 2 · p. 3','25397957',665,'Na 104 a rede restaura a média. A 105 calcula a média das restaurações e alimenta a 106, ponto de partida de 107 a 109.']
  }
  let state,loaded,version=0,position=[0,0],cells=[],lastPoint='',lastSelection=''
  const format=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:6,maximumFractionDigits:6})
  let anchor=''
  function start(){
    if(['#vertical','#entradas','#especialistas','#fusao','#ordem'].includes(location.hash)){
      panel.open=true;anchor=location.hash.slice(1)
    }
  }
  $('openFlow').onclick=()=>{panel.open=true}
  const badge=i=>i===-1?'Média':'Q'+(i+1)
  const label=i=>i===-1?'Média das capturas':'Quadro '+(i+1)
  function paper(file,step,title,copy){
    const [source,doi,h,alt]=diagrams[file]
    return '<div class="flow-intro"><div><div class="flow-step">'+step+'</div><h3>'+title+'</h3>'+copy+
      '<a target="_blank" rel="noopener" href="https://doi.org/10.5281/zenodo.'+doi+'">'+source+' · Abrir artigo ↗</a></div>'+
      '<button class="flow-paper" data-paper="'+file+'" aria-label="Ampliar diagrama de '+source+'">'+
      '<img src="'+file+'.png" alt="'+alt+'" width="1806" height="'+h+'"><span>Ampliar ↗</span></button></div>'
  }
  function zoom(file){
    const [source,,,alt]=diagrams[file],img=new Image()
    $('paperName').textContent=source
    img.src=file+'.png';img.alt=alt
    $('paperScroll').replaceChildren(img)
    dialog.showModal()
    resize(innerWidth<760)
    $('paperClose').focus()
  }
  function resize(large){
    const box=$('paperScroll')
    box.classList.toggle('large',large)
    box.scrollLeft=0;box.scrollTop=0
    $('paperSize').textContent=large?'Ajustar à tela':'Tamanho original'
  }
  $('paperClose').onclick=()=>dialog.close()
  $('paperSize').onclick=()=>resize(!$('paperScroll').classList.contains('large'))
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}

  function markup({n,site},frames){
    const many=n>1
    const row=(layer,title,note)=>{
      const info=id(layer),kind=info.kind
      return '<div class="flow-row"><div class="flow-label"><b>'+(title||info.label)+'</b><small>'+
        (note||(kind==='rms'?'Atividade · RMS':kind==='delta'?'Valor com sinal':'Intensidade'))+'</small></div>'+
        frames.map(i=>'<button data-layer="'+layer+'" data-frame="'+i+'" title="'+label(i)+' · '+info.explain+'">'+
        '<span class="flow-frame">'+badge(i)+'</span><span class="flow-image"><canvas aria-hidden="true"></canvas></span>'+
        '<span class="flow-value"></span></button>').join('')+'</div>'
    }
    const internal=(title,keys)=>'<details class="flow-layers"><summary>'+title+' · '+keys.length+
      ' blocos</summary>'+keys.map(key=>row(key)).join('')+'</details>'
    const specialist=key=>internal('Dentro da CNN '+(key==='fixed'?'fixa':'mista'),
      ['c1','relu1','c2','relu2','c3','relu3','c4','sum'].map(sub=>key+'_'+sub))
    const grid=body=>'<div class="flow-scroll" tabindex="0" role="region" aria-label="Quadros por etapa. Deslize para comparar as colunas.">'+
      '<div class="flow-grid" style="--columns:'+frames.length+'">'+body+'</div></div>'
    const note='<p class="flow-key">Cada número acompanha o ponto marcado. Selecione uma miniatura para abrir a etapa no mapa completo. '+
      'Os mapas RMS resumem a atividade de vários canais. Nas correções, <b class="negative">azul</b> indica redução e <b class="positive">dourado</b> indica aumento. Cada linha usa a mesma escala entre quadros.</p>'
    const results=[['104','Restaurar a média'],['105','Média das saídas'],['106','Ajustar o brilho'],['109','Recuperar detalhe'],['ref','Só para comparar']]
    return '<div class="flow-status"><b>Recorte '+site+' · '+n+(many?' quadros':' quadro')+'</b><span id="flowPoint"></span>'+
      (many?'<label>Seguir <select id="flowColumn"><option value="all">Todas as entradas</option>'+
        frames.map(i=>'<option value="'+i+'">'+label(i)+'</option>').join('')+'</select></label>':'')+
      '<a href="#tiles">Mudar o ponto ↑</a><a href="#inicio">Trocar amostra ↑</a></div>'+
      '<section id="entradas">'+paper('p34-1','01 · Capturas','O que entra na rede?',
        '<p>'+(many?'Cada coluna acompanha uma captura. A última mostra uma passagem separada da rede sobre a média das '+n+' capturas.':'Com uma captura, a média é a própria imagem. Por isso há uma só coluna.')+
        '</p><p>As 42 capturas em verde ficam reservadas para a comparação final. Q1 corresponde ao índice 0 da figura.</p>')+
      '<div class="flow-hint">Deslize a tabela para ver os outros quadros →</div>'+grid(row('input','Entrada','Imagem recebida'))+'</section>'+
      '<section id="especialistas"><div class="flow-step">02 · Duas redes em paralelo</div><h3>Duas leituras da mesma imagem</h3>'+
      '<p>As duas redes recebem a mesma entrada. A primeira aprendeu com um tipo de degradação e a segunda, com vários. A estimativa ridge combina 17 características para ajustar a resposta da rede mista.</p>'+
      grid(specialist('fixed')+row('fixed','A · CNN fixa','Primeira estimativa')+
        specialist('mixed')+row('mixed','B · CNN mista','Outra estimativa')+
        internal('Comparação de A e B',['difference','ridge_features'])+row('ridge','Estimativa ridge','Base da correção'))+
      note+'</section>'+
      '<section id="fusao">'+paper('p1-2','03 · Fusão da rede 011','Como as duas leituras se juntam?',
        '<p>A rede combina seis mapas. Um caminho conserva o tamanho da imagem e outro usa uma cópia menor para enxergar uma área maior.</p>'+
        '<p>A linha tracejada leva a estimativa ridge até a soma final. A rede calcula quanto somar ou retirar em cada ponto.</p>')+
      grid(internal('Entrada e resolução original',['highpass','features','stem_c1','stem1','stem_c2','stem2'])+
        internal('Caminho em meia resolução e retorno',['pool','low_c1','low1','low_c2','low2','up'])+
        internal('União das duas escalas',['join','head_c1','head1'])+
        row('residual','Correção','Azul subtrai, dourado soma')+
        internal('Atalho e soma',['skip','sum'])+row('output','Saída da 011','Imagem restaurada'))+'</section>'+
      '<section id="ordem">'+paper('p34-2','04 · Resultado','Quando calcular a média?',
        '<p>'+(many?'A 104 restaura a média das capturas, como na última coluna acima. A 105 tira a média das '+n+' saídas individuais.':'Com um único quadro, as duas ordens produzem a mesma imagem.')+'</p>'+
        '<p>A 106 ajusta o brilho da 105. A 109 parte da 106 e devolve parte do detalhe filtrado. Na figura, F representa a rede 011.</p>')+
      '<div class="flow-results">'+results.map(([key,title])=>{
        const ref=key==='ref',tag=ref?'div':'button'
        return '<'+tag+' data-result="'+key+'"><b>'+(ref?'Referência · 42':key)+'</b><small>'+title+
          '</small><span class="flow-image"><canvas aria-hidden="true"></canvas></span><span class="flow-value"></span></'+tag+'>'
      }).join('')+'</div><div class="flow-end"><p>Os mapas são arredondados separadamente. A última casa decimal pode variar entre a saída da 011 e a 104.</p>'+
      '<a href="#resultados">Comparar os erros ↓</a><a href="#vertical">Topo do mapa ↑</a></div></section>'
  }
  function draw(tone){
    // Compare like with like. All columns of an internal layer use one magnitude scale.
    const peaks=new Map()
    for(const {key,plane,kind} of cells){
      if(kind==='image')continue
      let max=peaks.get(key)||1e-8
      for(const v of plane.values)max=Math.max(max,Math.abs(v))
      peaks.set(key,max)
    }
    for(const {canvas,plane,key,kind} of cells){
      const {w,values}=plane
      canvas.width=w;canvas.height=values.length/w
      const ctx=canvas.getContext('2d'),im=ctx.createImageData(w,canvas.height),peak=peaks.get(key)
      for(let j=0;j<values.length;j++){
        const v=values[j],p=j*4
        if(kind==='image')im.data[p]=im.data[p+1]=im.data[p+2]=255*v/tone
        else {
          const t=Math.sqrt(Math.abs(v)/peak)
          im.data[p]=14+t*(v<0?49:241)
          im.data[p+1]=39+t*(v<0?135:166)
          im.data[p+2]=59+t*(v<0?187:58)
        }
        im.data[p+3]=255
      }
      ctx.putImageData(im,0,0)
    }
  }
  function point(x,y){
    position=[x,y]
    if(!cells.length||!panel.open||lastPoint===x+','+y)return
    lastPoint=x+','+y
    $('flowPoint').textContent='Ponto x '+x+' · y '+y
    for(const w of [64,32]){
      const r=64/w
      root.style.setProperty('--x'+w,(Math.floor(x/r)+.5)*100/w+'%')
      root.style.setProperty('--y'+w,(Math.floor(y/r)+.5)*100/(w*.75)+'%')
    }
    for(const c of cells){
      c.value.textContent=format.format(pixel(c.plane))
      if(c.i!==undefined)c.el.setAttribute('aria-label',label(c.i)+' · '+id(c.key).label+' · '+c.value.textContent)
    }
  }
  function highlight(){
    const {frame,k,n}=state
    const i=n===1?0:frame
    if(lastSelection===k+'/'+i)return
    lastSelection=k+'/'+i
    for(const c of cells){
      if(c.el.tagName==='BUTTON')c.el.setAttribute('aria-pressed',String(k===c.key&&(c.i===undefined||i===c.i)))
    }
  }
  function populate(frames,nets){
    const {n,stack,tone}=state
    root.innerHTML=markup(state,frames)
    $('flowNav').innerHTML='<a href="#entradas">Capturas</a><a href="#especialistas">Especialistas</a><a href="#fusao">Fusão</a><a href="#ordem">Resultado</a>'
    const tables=Array.from(root.querySelectorAll('.flow-scroll'))
    tables.forEach(el=>el.onscroll=()=>{
      for(const other of tables)if(Math.abs(other.scrollLeft-el.scrollLeft)>1)other.scrollLeft=el.scrollLeft
    })
    const byFrame=new Map(frames.map((i,j)=>[i,nets[j]]))
    cells=Array.from(root.querySelectorAll('[data-layer],[data-result]'),el=>{
      const {layer,result,frame}=el.dataset
      const i=layer?+frame:undefined
      const plane=layer?byFrame.get(i)[layer]:stack[result==='ref'?'ref':result+'-'+n]
      const canvas=el.querySelector('canvas')
      if(plane.w===32)canvas.parentElement.classList.add('half')
      return {el,i,key:layer||result,kind:layer?id(layer).kind:'image',plane,canvas,value:el.querySelector('.flow-value')}
    })
    const choice=$('flowColumn')
    if(choice)choice.onchange=()=>{
      const single=choice.value!=='all'
      root.classList.toggle('flow-single',single)
      for(const c of cells){
        if(c.i===undefined)continue
        c.el.hidden=single&&String(c.i)!==choice.value
      }
      for(const el of root.querySelectorAll('.flow-row')){
        const key=el.querySelector('button').dataset.layer
        let note=el.querySelector('p')
        if(single&&!note){
          note=document.createElement('p')
          note.textContent=id(key).explain
          el.firstChild.appendChild(note)
        }
        if(note)note.hidden=!single
      }
      for(const table of tables)table.scrollLeft=0
    }
    draw(tone);highlight();point(...position)
    if(anchor){$(anchor).scrollIntoView();anchor=''}
  }
  const keyOf=(site,n)=>site+'/'+n
  function reset(){
    version++;loaded=null;cells=[];lastPoint='';lastSelection=''
    $('flowNav').replaceChildren()
    root.classList.remove('flow-single')
    root.replaceChildren()
    root.setAttribute('aria-busy','false')
  }
  function pending(site,n){
    if(state&&keyOf(state.site,state.n)!==keyOf(site,n)){
      state=null;reset()
    }
  }
  async function show(current){
    state=current
    if(!panel.open||!state)return
    const {site,n,tone}=state,key=keyOf(site,n)
    if(loaded?.key===key){
      if(!cells.length)return
      if(tone!==loaded.tone){draw(tone);loaded.tone=tone}
      highlight();point(...position);return
    }
    reset()
    const ticket=version,frames=Array.from({length:n},(_,i)=>i)
    if(n>1)frames.push(-1)
    loaded={key,tone}
    root.setAttribute('aria-busy','true')
    root.innerHTML='<p role="status">Carregando as etapas da rede…</p>'
    try{
      const nets=await Promise.all(frames.map(i=>load('n'+site+'-'+slotFor(i,n))))
      if(version!==ticket||!panel.open)return
      populate(frames,nets)
      loaded.tone=state.tone
    }catch(err){
      if(version!==ticket)return
      console.error(err);reset()
      root.innerHTML='<p role="alert">Não foi possível abrir todos os quadros. <button data-retry>Tentar novamente</button></p>'
    }finally{
      if(version===ticket)root.setAttribute('aria-busy','false')
    }
  }
  panel.ontoggle=()=>{if(panel.open)show(state);else reset()}
  root.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    const {layer,frame,result,paper}=btn.dataset
    if(paper)zoom(paper)
    else if(layer)inspect(layer,+frame)
    else if(result)inspect(result)
    else if(btn.hasAttribute('data-retry'))show(state)
  }
  return {show,point,pending,start}
}
