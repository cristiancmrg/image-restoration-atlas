'use strict'
// Classic local scripts work both under file: and inside a nested static directory.
const cache=new Map(), requests=new Map()
function atlasData([key,layout,encoded]){
  if(key==='atlas'){window.atlasCatalog=layout; return}
  const request=requests.get(key)
  if(!request)return
  unpack(layout,encoded).then(request.ok,request.fail)
}
async function unpack(layout,encoded){
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  const buffer=new Uint8Array(await new Response(stream).arrayBuffer())
  const out=Object.create(null)
  let offset=0
  for(const [key,[w,size,scale,base,channels]] of Object.entries(layout)){
    const values=new Float64Array(w*w*3/4)
    const prev=base?out[base].values:null
    for(let i=0;i<values.length;i++){
      let v=0
      for(let j=size-1;j>=0;j--)v=(v<<8)|buffer[offset+j*values.length+i]
      const bits=32-size*8
      values[i]=((v<<bits)>>bits)/scale+(prev?prev[i]:0)
    }
    offset+=values.length*size
    out[key]={values,w,channels}
  }
  if(offset!==buffer.length)throw Error('Comprimento inesperado')
  return out
}
function bundle(key){
  if(cache.has(key)){
    const pending=cache.get(key)
    cache.delete(key);cache.set(key,pending)
    return pending
  }
  if(!/^[sn]\d{1,3}(-\d{1,2})?$/.test(key))throw Error('Amostra inválida')
  const script=document.createElement('script')
  const promise=new Promise((ok,fail)=>{
    requests.set(key,{ok,fail})
    script.src='dados/'+key+'.js'
    script.onerror=()=>fail(Error('Dados ausentes'))
    document.head.appendChild(script)
  }).then(result=>{
    // One stack, eight captures and a separate network pass for their mean.
    if(cache.size>10){
      for(const k of cache.keys())if(k!==key&&!requests.has(k)){cache.delete(k);break}
    }
    return result
  },e=>{cache.delete(key);throw e}).finally(()=>{script.remove();requests.delete(key)})
  cache.set(key,promise)
  return promise
}
