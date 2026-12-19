'use strict'
;(()=>{
const $=id=>document.getElementById(id)
const {examples,scores,params}=window.atlasCatalog
const counts=[1,2,4,8], paths={
  book:'M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v15',
  path:'M8 6h13M8 12h13M8 18h13M3 6h.3M3 12h.3M3 18h.3',
  branch:'M3 9h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 12h3V6h3M12 12v6h3',
  sample:'M5 21h15M9 17h8M10 3h5v9h-5zM12.5 12v2M12 3V1M15 7a7 7 0 0 1 1 14M7 21l3-4',
  reset:'M3 11a9 9 0 1 1 1 6M3 4v7h7',left:'M20 12H4m6-6-6 6 6 6',right:'M4 12h16m-6-6 6 6-6 6',
  down:'M12 4v16m-6-6 6 6 6-6',focus:'M9 3H3v6M15 3h6v6M3 15v6h6M15 21h6v-6M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  open:'M6 18 18 6M6 6h12v12',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  play:'M6 4v16l13-8Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z'
}
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke-width="1.8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=svg(el.dataset.i))
const fmt=(x,n=4)=>x.toLocaleString('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n})
const set=(el,v)=>el.setAttribute('aria-pressed',String(v))
const num=i=>String(i).padStart(2,'0')
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const keys=[...blocks.keys()]
const id=k=>blocks.get(k)
const isNet=k=>id(k).chapter<2
const ver=k=>k==='mean'?'Média':isNet(k)?'011':k==='mask'?'118':k==='links'?'120':k==='agreement'?'112':k
const abbr=k=>isNet(k)||['mean','mask','links','agreement'].includes(k)?id(k).label:k+' · '+id(k).label
let site=81,n=8,k='mean',mode='guide',view='image',frame=-1,x=30,y=16,timer=0,request=0
let stack,net,scale=1,grid,planes,drag=false,order=guide,overview=true
const select=$('sample')
for(const row of examples)select.add(new Option(row[1]+' · '+row[2]+' · '+String(row[0]).padStart(3,'0'),row[0]))
$('counts').innerHTML=counts.map(q=>'<button data-n="'+q+'">'+q+'</button>').join('')
$('steps').innerHTML=guide.map((k,i)=>'<button data-step="'+k+'"><span>'+num(i+1)+'</span>'+short[i]+'</button>').join('')
$('chapters').innerHTML='<button data-chapter="all">Visão geral</button>'+chapters.map((v,i)=>'<button data-chapter="'+i+'">'+v+'</button>').join('')
$('jump').innerHTML=chapters.map((v,j)=>'<optgroup label="'+v+'">'+keys.filter(key=>id(key).chapter===j).map(key=>'<option value="'+key+'">'+abbr(key)+'</option>').join('')+'</optgroup>').join('')
$('tiles').innerHTML=Array.from({length:3},(_,j)=>'<figure><div class="tiletop"><b></b><span></span></div><div class="plane"><canvas width="64" height="48" tabindex="0" role="img"></canvas><i></i></div><figcaption><span></span><strong></strong></figcaption></figure>').join('')
const tiles=Array.from($('tiles').querySelectorAll('figure'))
function mark(group,key,value){
  $(group).querySelectorAll('button').forEach(b=>set(b,b.dataset[key]===String(value)))
}
function click(group,key,fn){
  $(group).addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b||b.disabled)return
    stop()
    fn(b.dataset[key])
  })
}
function stop(){
  clearInterval(timer);timer=0;$('play').innerHTML=svg('play')
  $('play').title='Reproduzir percurso';$('play').setAttribute('aria-label',$('play').title)
}
stop()
function move(i){
  const next=order[order.indexOf(k)+i]
  if(next)change(next)
  if(!next||next===order.at(-1))stop()
}
$('play').onclick=()=>{
  if(timer)return stop()
  if(k===guide.at(-1))change(guide[0])
  $('play').innerHTML=svg('pause');$('play').title='Pausar percurso'
  $('play').setAttribute('aria-label',$('play').title)
  timer=setInterval(()=>{if($('tiles').getAttribute('aria-busy')==='false')move(1)},4600)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
document.querySelectorAll('.back,.next').forEach(b=>b.onclick=()=>{stop();move(b.classList.contains('back')?-1:1)})
$('reset').onclick=()=>{
  stop();site=81;n=8;mode='guide';x=30;y=16;frame=-1;view='image';overview=true;$('tone').checked=true;$('ratio').value=50;change('mean')
}
select.onchange=()=>{stop();site=+select.value;change(k)}
$('tone').onchange=()=>{if($('tiles').getAttribute('aria-busy')==='false')render()}
$('jump').onchange=()=>{stop();overview=false;change($('jump').value)}
$('frame').onchange=()=>{stop();frame=+$('frame').value;change(k)}
click('counts','n',v=>{n=+v;if(frame>=n)frame=-1;change(k)})
click('steps','step',change)
click('chapters','chapter',v=>{
  overview=v==='all'
  change(overview?(grid[k]||k==='117'?k:'output'):['input','features','mean','112','118'][v])
})
click('graph','key',change)
click('views','mode',v=>{
  mode=v
  if(mode==='full')overview=!!grid?.[k]||k==='output'
  if(v==='guide'){
    frame=-1
    if(!guide.includes(k))k=['fixed','output','109','112','120'][id(k).chapter]
  }
  change(k)
})
click('maps','view',v=>{view=v;if($('tiles').getAttribute('aria-busy')==='false')render()})
$('ratio').oninput=()=>{if($('tiles').getAttribute('aria-busy')==='false')render()}
function labels(){
  if(overview&&!['output','117',...scores.methods].includes(k))overview=false
  order=mode==='guide'?guide:overview?['mean','output',...scores.methods.slice(1,14),'117','118','119','120']:keys
  const full=mode==='full'
  select.value=site
  mark('counts','n',n);mark('steps','step',k);mark('views','mode',mode);mark('chapters','chapter',overview?'all':id(k).chapter)
  $('guided').hidden=full;$('full').hidden=!full;$('deep').hidden=!full
  $('jump').value=k
  $('frame').replaceChildren(new Option('Média de '+n,-1),...Array.from({length:n},(_,j)=>new Option('Quadro '+(j+1),j)))
  $('frame').value=frame
  $('frame').disabled=!isNet(k)
  document.querySelectorAll('.back').forEach(b=>b.disabled=k===order[0])
  document.querySelectorAll('.next').forEach(b=>b.disabled=k===order.at(-1))
  if(!full){
    const b=$('steps').querySelector('[aria-pressed=true]')
    $('steps').scrollLeft=b.offsetLeft-($('steps').clientWidth-b.offsetWidth)/2
  }
  const stage=ver(k)
  $('tag').textContent=isNet(k)?'P1 · Rede 011':(+stage>=116?'Exploração · ':'P34 · ')+stage
  $('tag').className=+stage>=116?'trial':''
  $('title').textContent=id(k).label
  let desc=id(k).explain
  if(n===1&&id(k).chapter>=3&&k!=='117')desc='Com um quadro não há repetição a medir. As trocas ficam inativas e as saídas 112–116 e 118–120 coincidem com a 109. Selecione dois ou mais quadros.'
  if(k==='mean'&&n===1)desc='Com um quadro, a média é a própria captura. Use o seletor de quadros para observar o efeito de combinar as primeiras imagens.'
  if(k==='input')desc+=n===1?' Com um quadro, a captura e a entrada são iguais.':frame<0?' Compare a primeira captura com a média que entra na rede.':' Compare a média das capturas com o quadro escolhido para entrar na rede.'
  if(k==='109')desc+=' Peso de '+fmt(params.byCount[counts.indexOf(n)]*100,1)+'%.'
  $('explain').textContent=desc
  const row=examples.find(e=>e[0]===site)
  $('acq').textContent='FMD · '+row[3]+' · campo '+row[4]+' · recorte '+site+' · 64 × 48 px'
}
const slotFor=(i,count)=>i>=0?i:count===1?0:8+counts.indexOf(count)
const flow=createFlow({
  $,slotFor,pixel,id,load:bundle,
  inspect(layer,i){
    stop();mode='full';overview=false
    if(i!==undefined)frame=i
    change(layer)
    $('jump').focus({preventScroll:true})
    $('full').scrollIntoView({block:'start'})
  }
})
async function change(next){
  k=next;labels()
  const token=++request
  $('tiles').setAttribute('aria-busy','true');$('error').hidden=true;$('live').hidden=false;$('share').hidden=true
  $('live').textContent='Carregando medições…'
  const slot=slotFor(frame,n)
  flow.pending(site,n)
  try{
    const [s,t]=await Promise.all([bundle('s'+site),isNet(k)?bundle('n'+site+'-'+slot):null])
    if(token!==request)return
    stack=s;net=t
    grid=scores.sites[site]
    const sorted=s.ref.values.slice().sort()
    scale=Math.max(.018,sorted[Math.floor(sorted.length*.999)]*1.08)
    if(mode==='full')graph()
    render()
    window.refreshResults(site,n,k)
    $('tiles').setAttribute('aria-busy','false')
    $('live').hidden=true
  }catch(err){
    if(token!==request)return
    stop();console.error(err);$('live').hidden=true;$('error').hidden=false
    $('error').textContent='Não foi possível ler esta etapa. Use um navegador atualizado e mantenha a pasta dados junto do site.'
  }
}
function data(key){
  if(isNet(key))return net?.[key]||(key==='output'?(frame<0?stack['104-'+n]:stack['r'+frame]):null)
  if(key==='117')return stack['113-'+n]
  return stack[(key==='115'?'113':key)+'-'+n]
}
function pixel(a){
  const r=64/a.w
  return a.values[Math.floor(y/r)*a.w+Math.floor(x/r)]
}
const compact={
  mixed_c3:'Dilatada · mista',fixed_c3:'Dilatada · fixa',105:'Restaurar antes',107:'Repor sinal',112:'Troca local',
  114:'Igualar RMS',118:'Proteger região',119:'Atenuar anel',links:'Conexões',120:'Troca seletiva'
}
function wideMap(){
  // Reading links connect research branches. Detailed tabs show the operations instead.
  const cells=[
    ['mean',0,0,'Média'],['output',0,1,'Rede 011'],
    ['104',1,0,'Após média','mean'],['105',1,1,'Por quadro','output'],['106',2,1,'Brilho','105'],
    ['107',3,1,'Resíduo','106'],['108',4,1,'Filtro','107'],
    ['109',5,1,'Por contagem','108'],['110',5,0,'Peso global','108'],['111',5,2,'Contraste','109'],
    ['112',6,1,'Troca local','109'],['113',6,2,'Uniforme','109'],
    ['114',7,0,'Mesmo RMS','112'],['115',7,3,'Ruído','113'],
    ['116',7,1,'Meia força','112'],['117',7,2,'Limites','113'],
    ['118',8,1,'Proteção','116'],['119',9,0,'Anel','118'],['120',9,2,'Seleção','118']
  ]
  const g=$('graph')
  g.style.width='1172px';g.style.height='308px';g.className='wide'
  let links='',cards=''
  for(const [key,col,row,label,prior] of cells){
    const x=col*119,y=row*80
    if(prior){
      const [,c,r]=cells.find(a=>a[0]===prior),px=c*119,py=r*80
      const route=c===col?'M'+(px+50)+' '+(py+68)+'v10':'M'+(px+101)+' '+(py+34)+' C'+(px+114)+' '+(py+34)+' '+(x-11)+' '+(y+34)+' '+(x-2)+' '+(y+34)
      links+='<path d="'+route+'" stroke="'+(key===k?'#007469':'#7faaa4')+'" stroke-width="1.5" fill="none" marker-end="url(#arr)"/>'
    }
    const cap=key==='output'?'011 · '+(frame<0?'média':'Q'+(frame+1)):key==='mean'?'FMD':key
    cards+='<button data-key="'+key+'" style="left:'+x+'px;top:'+y+'px" aria-pressed="'+(key===k)+'" title="'+abbr(key)+'"><small>'+cap+'</small><b>'+label+'</b><span></span></button>'
  }
  g.innerHTML='<svg width="1172" height="308" aria-hidden="true"><defs><marker id="arr" markerWidth="4" markerHeight="5" refX="3" refY="2.5" orient="auto"><path d="M0 0L4 2.5L0 5z" fill="#598e89"/></marker></defs>'+links+'</svg>'+cards
  g.parentElement.scrollLeft=cells.find(r=>r[0]===k)[1]*119-(g.parentElement.clientWidth-110)/2
  $('mapnotes').textContent='Ordem de leitura · Em areia, explorações após o P34. Os grupos detalham as operações.'
}
function graph(){
  if(overview)return wideMap()
  $('graph').className=''
  const ch=id(k).chapter, nodes=keys.filter(key=>id(key).chapter===ch)
  const width=(1+Math.max(...nodes.map(s=>id(s).col)))*167-29
  const bottom=(1+Math.max(...nodes.map(s=>id(s).row)))*84-12
  let h=bottom,branches=0
  const g=$('graph')
  g.style.width=width+'px'
  let links='',cards=''
  for(const key of nodes){
    const {parents,col,row,label}=id(key)
    const l=col*167,t=row*84
    for(const a of parents){
      if(!nodes.includes(a))continue
      const p=id(a),left=p.col*167+138,top=p.row*84+36
      const spread=l-left
      let path
      if(spread>180&&p.row>row&&!nodes.some(s=>id(s).col===col&&id(s).row>row)){
        // Bring long branches into the bottom of each target without crossing a card.
        const lane=bottom+13+branches*11
        path='M'+(left-46-branches*46)+' '+(top+36)+' V'+lane+' H'+(l+69)+' V'+(t+74)
        branches++
        h=Math.max(h,lane+7)
      }else if(spread>180){
        const lane=p.row*84+78
        h=Math.max(h,lane+7)
        path='M'+left+' '+top+' h9 V'+lane+' H'+(l-15)+' V'+(t+36)+' H'+(l-2)
      }else path='M'+left+' '+top+' C'+(left+15)+' '+top+' '+(l-16)+' '+(t+36)+' '+(l-2)+' '+(t+36)
      links+='<path d="'+path+'" stroke="'+(k===key?'#097565':'#8ab8af')+'" fill="none" stroke-width="1.7" marker-end="url(#arr)"/>'
    }
    const caption=key==='117'?'Limite do painel':isNet(key)?'011 · '+(data(key)?.channels?'RMS':'1 canal'):ver(key)
    cards+='<button data-key="'+key+'" style="left:'+l+'px;top:'+t+'px" aria-pressed="'+(key===k)+'"><small>'+caption+'</small><b>'+(compact[key]||label)+'</b><span></span></button>'
  }
  g.style.height=h+'px'
  g.innerHTML='<svg width="'+width+'" height="'+h+'" aria-hidden="true"><defs><marker id="arr" markerWidth="4" markerHeight="5" refX="3" refY="2.5" orient="auto"><path d="M0 0L4 2.5L0 5z" fill="#5d9e92"/></marker></defs>'+links+'</svg>'+cards
  const wrap=g.parentElement
  wrap.scrollLeft=id(k).col*167-(wrap.clientWidth-150)/2
  $('mapnotes').textContent='Selecione um bloco para ver sua saída. As setas indicam relações dentro do grupo.'
}
function before(){
  const parent={mean:'q0',104:'mean',105:'104',106:'105',107:'106',108:'107',109:'108',110:'109',111:'109',
    agreement:'mean',112:'109',113:'112',114:'113',115:'113',116:'109',117:'112',mask:'109',118:'109',links:'mask',119:'118',120:'119'}
  const prev={fixed:'input',mixed:'input',difference:'fixed',ridge:'mixed',output:'ridge',sum:'ridge',skip:'ridge',input:'input'}
  if(k==='input'&&n>1)return frame<0?'q0':'mean'
  if(isNet(k))return prev[k]||id(k).parents[0]
  return parent[k]
}
function metrics(a){
  let loss=0,high=0
  const diff=a.values.map((v,i)=>v-stack.ref.values[i])
  for(let i=0;i<diff.length;i++){
    loss+=diff[i]**2
    if(i>=64&&i<3008&&i%64>0&&i%64<63)high+=(diff[i]-(diff[i-1]+diff[i+1]+diff[i-64]+diff[i+64])/4)**2
  }
  return [loss/3072,null,null,high/2852]
}
function measured(key,a){return grid[key]?.[counts.indexOf(n)]??metrics(a)}
function initTile(j,name,meta,plane,type){
  const tile=tiles[j]
  tile.querySelector('b').textContent=name
  tile.querySelector('.tiletop span').textContent=meta
  tile.querySelector('canvas').setAttribute('aria-label',name+'. Mova a posição com as setas.')
  planes[j]={plane,type}
}
const isPlain=type=>type==='image'||type==='limit'
function render(){
  if(!stack||!stack['mean-'+n]||isNet(k)&&!net)return
  const key=before(),beforePlane=key==='q0'?stack.q0:data(key),center=data(k)
  const old=key==='q0'?'image':id(key).kind,kind=id(k).kind
  const plain=isPlain(kind),dual=plain&&isPlain(old)
  const canMap=dual&&k!=='117'&&k!=='input'
  for(const b of $('maps').querySelectorAll('button'))b.disabled=!canMap&&b.dataset.view!=='image'
  if(!canMap)view='image'
  mark('maps','view',view);$('wipe').hidden=view!=='split'
  const first=key==='q0'?'Primeira captura':abbr(key)
  const current=k==='117'?'113 · Troca uniforme':abbr(k)
  const sub=isNet(k)?frame<0?'Média de '+n:'Quadro '+(frame+1):n+(n===1?' quadro':' quadros')
  planes=[]
  initTile(0,first,key==='q0'?'1 quadro':key==='mean'&&k==='input'?n+' quadros':sub,beforePlane,old)
  initTile(1,view==='error'?'Erro de intensidade':view==='detail'?'Erro de detalhe':view==='split'?'Antes / depois':current,
    kind==='rms'?'RMS':sub,center,kind)
  initTile(2,'Referência','42 quadros',stack.ref,'image')
  let legend=''
  if(['error','detail'].includes(view)){
    legend='<i class="win"></i> Menor erro <i class="loss"></i> Maior erro <i class="tie"></i> Empate'+(view==='detail'?' · Borda excluída':'')+' · '+current+' em relação a '+first
  }else if(kind==='mask'||old==='mask'){
    legend='<i class="win"></i> Núcleo <i class="margin"></i> Margem <i class="ring"></i> Primeiro anel'
    if(kind==='links')legend+=' · Conexões marcadas em dourado'
  }else if(kind==='delta'||old==='delta')legend='Azul indica valores negativos e dourado indica positivos. A escala é simétrica em torno de zero.'
  else if(kind==='rms'||old==='rms')legend='Os mapas RMS têm escala própria e resumem a magnitude dos canais. Não representam intensidade óptica.'
  else if(k==='117')legend='A 117 compara limites entre métodos e não gera uma nova imagem. <a href="#limite">Experimentar a mistura ↓</a>'
  $('legend').innerHTML=legend;$('legend').hidden=!legend
  for(let j=0;j<3;j++)paint(j)
  const both=dual&&k!=='117'&&k!=='input'
  if(both){
    const right=measured(k,center),left=k==='mean'&&n===1?right:measured(key,beforePlane)
    const result=(label,i)=>{
      const a=left[i]*1e6,b=right[i]*1e6,v=a?(b/a-1)*100:0
      const mark=Math.abs(a-b)<1e-7?'Igual':(v>0?'+':'')+fmt(v,Math.abs(v)<.01?4:2)+'%'
      return '<div><span>'+label+'</span><b>'+fmt(a,3)+' → '+fmt(b,3)+'</b><em class="'+(mark==='Igual'?'':v<0?'good':'bad')+'">'+mark+'</em></div>'
    }
    $('readout').innerHTML=result('Erro de intensidade',0)+result('Erro de detalhe',3)+'<small>MSE × 10⁶ · menor é melhor<br>'+(!grid[key]||!grid[k]?'Estimativa a partir das imagens':'Medição do recorte')+'</small>'
  }else $('readout').innerHTML='<p>'+(k==='117'?'Os valores da 117 descrevem o painel de 100 campos.':'Selecione um ponto para acompanhar os valores da entrada, da operação e da referência.')+'</p>'
  inspect()
  if($('reel').open)strip()
  flow.show({site,n,k,frame,stack,tone:$('tone').checked?scale:1})
  point()
}
function high(a,i){return a[i]-(a[i-1]+a[i+1]+a[i-64]+a[i+64])/4}
function paint(j){
  const {plane,type}=planes[j],arr=plane.values
  const canvas=tiles[j].querySelector('canvas')
  canvas.width=plane.w;canvas.height=arr.length/plane.w
  const ctx=canvas.getContext('2d'),im=ctx.createImageData(canvas.width,canvas.height)
  const tone=$('tone').checked?scale:1
  const max=Math.max(...arr.map(Math.abs),1e-8)
  const mask=[[17,37,54],[103,158,225],[63,222,181],[255,199,111]]
  const cut=Math.round(+$('ratio').value*.64)
  const gain=view==='detail'&&stack['gain'+k+'-'+n]
  for(let i=0;i<arr.length;i++){
    const v=arr[i]
    let col
    if(j===1&&(view==='error'||view==='detail')){
      const edge=view==='detail'&&(i<64||i>=3008||i%64===0||i%64===63)
      const err=a=>view==='detail'?high(a,i):a[i]
      const ref=err(stack.ref.values)
      const delta=gain?gain.values[i]:(err(planes[0].plane.values)-ref)**2-(err(arr)-ref)**2
      col=edge?[231,235,231]:delta>1e-14?[52,202,165]:delta< -1e-14?[245,128,81]:[19,44,60]
    }else if(type==='mask')col=mask[v]
    else if(type==='links')col=v?[255,197,96]:[15,40,56]
    else if(type==='rms'||type==='agreement'||type==='delta'){
      const t=Math.sqrt(Math.abs(v)/(type==='agreement'?1:max))
      col=v<0?[14+t*49,39+t*135,59+t*187]:[14+t*241,39+t*166,59+t*58]
    }else{
      const a=j===1&&view==='split'&&i%64<cut?planes[0].plane.values[i]:v
      const g=255*a/tone
      col=j===1&&view==='split'&&i%64===cut&&cut>0?[44,206,167]:[g,g,g]
    }
    im.data.set(col,i*4);im.data[i*4+3]=255
  }
  ctx.putImageData(im,0,0)
}
function inspect(){
  if(mode!=='full')return
  const a=data(k),info=id(k)
  const input=info.parents.map(s=>'<button data-key="'+s+'">'+abbr(s)+'</button>').join(' ')
  let markup='<div><span>Conexões de entrada</span> '+(input||'Capturas FMD')+'</div>'
  const p=counts.indexOf(n),coef={'107':params.raw,'108':params.raw,'109':params.byCount[p],'110':params.globalWeight,'111':params.contrast[p],'112':params.alpha,'115':params.beta}
  if(k in coef)markup+='<p>Coeficiente escolhido na validação · <b>'+fmt(coef[k],6)+'</b></p>'
  if(isNet(k)){
    markup+='<div class="inputs"><span>Entradas da rede</span>'
    for(let i=-1;i<n;i++)markup+='<button data-slot="'+i+'" aria-pressed="'+(i===frame)+'">'+(i<0?'Média':'Q'+(i+1))+'<small></small></button>'
    markup+='</div>'
  }
  if(a.channels){
    markup+='<div><span>'+a.channels.length+' canais · RMS espacial por canal</span><div class="channels">'+a.channels.map((v,i)=>'<div><small>C'+(i+1)+'</small> '+fmt(v,5)+'</div>').join('')+'</div></div>'
  }
  if(info.chapter===4){
    const mask=stack['mask-'+n].values,links=stack['links-'+n].values
    const count=i=>mask.filter(c=>c===i).length
    markup+='<p>Núcleo · '+count(2)+' px　 Margem · '+count(1)+' px　 Anel · '+count(3)+' px　 Conexões selecionadas · '+links.reduce((a,v)=>a+(v&1)+(v>>1),0)+'</p>'
  }
  if(k==='117')markup+='<a href="#limite">Ver limites do painel ↓</a>'
  $('deep').innerHTML=markup
}
$('deep').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.key){overview=false;change(b.dataset.key)}
  else {frame=+b.dataset.slot;change(k)}
}
function value(a,type){
  const v=pixel(a)
  return type==='mask'?['Exterior','Margem','Núcleo','Anel'][v]:type==='links'?['Nenhuma','Direita','Abaixo','Ambas'][v]:fmt(v,6)
}
function point(){
  if(!planes||!stack)return
  $('share').hidden=true
  $('pos').textContent='x '+num(x)+'   y '+num(y)
  flow.point(x,y)
  tiles.forEach((tile,j)=>{
    const {plane,type}=planes[j],r=64/plane.w
    const ring=tile.querySelector('i')
    ring.style.left=(Math.floor(x/r)+.5)*100/plane.w+'%'
    ring.style.top=(Math.floor(y/r)+.5)*100/(plane.w*.75)+'%'
    tile.querySelector('figcaption span').textContent=type==='rms'?'RMS · '+plane.w+' × '+plane.w*.75:type==='image'?'Intensidade':type==='limit'?'Intensidade 113':type==='mask'?'Zona':type==='links'?'Aresta':type==='delta'?'Valor com sinal':'Concordância'
    tile.querySelector('strong').textContent=value(plane,type)
    if(j===1&&view!=='image')tile.querySelector('figcaption span').textContent='Saída · intensidade'
  })
  if($('reel').open){
    for(const b of $('strip').querySelectorAll('[data-still]')){
      b.textContent=fmt(pixel(stack[b.dataset.still]),6)
    }
  }
  if(mode==='full'&&(!isNet(k)||net)){
    for(const b of $('graph').querySelectorAll('button')){
      const key=b.dataset.key
      b.querySelector('span').textContent=key==='117'?'Limite':value(data(key),id(key).kind)
    }
    for(const b of $('deep').querySelectorAll('[data-slot]')){
      const i=+b.dataset.slot
      b.querySelector('small').textContent=fmt(pixel(i<0?stack['mean-'+n]:stack['q'+i]),5)
    }
  }
}
for(const tile of tiles){
  const cv=tile.querySelector('canvas')
  function choose(e){
    if($('tiles').getAttribute('aria-busy')==='true')return
    const r=cv.getBoundingClientRect()
    x=clamp(Math.floor(64*(e.clientX-r.left)/r.width),0,63)
    y=clamp(Math.floor(48*(e.clientY-r.top)/r.height),0,47)
    point()
  }
  cv.onpointerdown=e=>{drag=true;cv.setPointerCapture(e.pointerId);choose(e)}
  cv.onpointermove=e=>{if(drag)choose(e)}
  cv.onlostpointercapture=()=>{drag=false}
  cv.onkeydown=e=>{
    const keys={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}
    if(!keys[e.key]||$('tiles').getAttribute('aria-busy')==='true')return
    e.preventDefault()
    x=clamp(x+keys[e.key][0],0,63);y=clamp(y+keys[e.key][1],0,47);point()
  }
}
function strip(){
  const reel=$('strip')
  if(!stack)return
  reel.innerHTML=Array.from({length:n},(_,i)=>
    '<button data-shot="'+i+'" aria-pressed="'+(isNet(k)&&i===frame)+'"><b>Quadro '+(i+1)+'</b>'+
    ['q','r'].map(a=>'<small>'+(a==='q'?'Entrada':'Saída 011')+'</small><canvas aria-hidden="true" width="64" height="48" data-id="'+a+i+'"></canvas><span data-still="'+a+i+'"></span>').join('')+'</button>').join('')
  for(const c of reel.querySelectorAll('canvas')){
    const ctx=c.getContext('2d'), im=ctx.createImageData(64,48)
    stack[c.dataset.id].values.forEach((v,i)=>{
      const g=v*255/($('tone').checked?scale:1)
      im.data.set([g,g,g,255],4*i)
    })
    ctx.putImageData(im,0,0)
  }
}
$('reel').ontoggle=()=>{if($('reel').open&&$('tiles').getAttribute('aria-busy')==='false'){strip();point()}}
$('strip').onclick=e=>{
  const b=e.target.closest('[data-shot]')
  if(!b)return
  stop();frame=+b.dataset.shot;mode='full';overview=false;change('output')
  $('full').scrollIntoView({block:'start'})
}
$('link').onclick=async()=>{
  stop()
  const local=location.protocol==='file:'
  const q=new URLSearchParams({recorte:site,n,etapa:k,modo:mode,entrada:frame,x,y,mapa:view,geral:+overview,
    realce:+$('tone').checked,corte:$('ratio').value})
  const value=(local?'index.html':location.origin+location.pathname)+'?'+q+($('vertical').open?'#vertical':'#inicio')
  $('share').hidden=false;$('linkText').value=value
  let copied=false
  try{await navigator.clipboard.writeText(value);copied=true}catch{}
  if(!copied)$('linkText').select()
  $('copyState').textContent=(copied?'Copiado. ':'Selecione e copie o endereço. ')+(local?'Link relativo para usar com a pasta do site. O endereço do disco fica fora do link.':'O link restaura amostra, quadro, operação, visualização e posição.')
}
window.addEventListener('DOMContentLoaded',()=>{
  const q=new URLSearchParams(location.search)
  function number(name,fallback,max,min=0){
    const v=Number(q.get(name))
    return q.has(name)&&Number.isInteger(v)&&v>=min&&v<=max?v:fallback
  }
  if(examples.some(r=>r[0]===+q.get('recorte')))site=+q.get('recorte')
  if(counts.includes(+q.get('n')))n=+q.get('n')
  mode=q.get('modo')==='full'?'full':'guide'
  if((mode==='full'?keys:guide).includes(q.get('etapa')))k=q.get('etapa')
  if(mode==='full'){frame=number('entrada',-1,n-1,-1);overview=!!number('geral',0,1)}
  x=number('x',x,63);y=number('y',y,47)
  $('tone').checked=!!number('realce',1,1)
  $('ratio').value=number('corte',50,100)
  if(['image','error','detail','split'].includes(q.get('mapa')))view=q.get('mapa')
  flow.start()
  change(k)
})
})()
