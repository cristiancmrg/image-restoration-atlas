// Visualização local dos registros já calculados. Nenhuma rede é executada aqui.
(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const {scores, p1, examples} = window.atlasCatalog
  const {counts, methods, limit} = scores
  const names = {
    mean: 'Média simples', 104: 'Restaurar a média', 105: 'Restaurar cada quadro',
    106: 'Ajustar o brilho', 107: 'Devolver o resíduo', 108: 'Filtrar o resíduo',
    109: 'Peso por contagem', 110: 'Peso global', 111: 'Contraste local',
    112: 'Troca adaptativa', 113: 'Troca uniforme', 114: 'Mesma energia',
    115: 'Supressão de ruído', 116: 'Meia troca', 118: 'Proteger detalhes',
    119: 'Anel inteiro', 120: 'Seleção no anel'
  }
  const before = {
    104: 'mean', 105: '104', 106: '105', 107: '106', 108: '107',
    109: 'mean', 110: '109', 111: '109', 112: '109', 113: '112',
    114: '112', 115: '113', 116: '109', 118: '109', 119: '118', 120: '119'
  }
  const metrics = [
    ['Intensidade', 'MSE × 10⁶', 1e6, 3, 'Erro quadrático médio da intensidade.'],
    ['Estrutura', 'SSIM', 1, 6, 'Similaridade entre o resultado e a referência.'],
    ['Gradiente', 'MAE × 10³', 1e3, 5, 'Erro absoluto médio das variações entre vizinhos.'],
    ['Detalhe', 'MSE × 10⁶', 1e6, 3, 'Erro quadrático do contraste com os quatro vizinhos. A borda fica de fora.']
  ]
  const num = (x, d) => x.toLocaleString('pt-BR', {maximumFractionDigits:d, minimumFractionDigits:d})
  const label = k => k === 'mean' ? names[k] : k + ' · ' + names[k]
  const abbr = k => k === 'mean' ? 'Média' : k
  const frames = n => n === 1 ? '1 quadro' : n + ' quadros'
  const pressed = (b, state) => b.setAttribute('aria-pressed', String(state))
  const methodList = methods.map(k => '<option value="' + k + '">' + label(k) + '</option>').join('')
  const blank = value => Math.abs(value) <= 1e-14
  const line = (x1, y1, x2, y2, cls) =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + cls + '"/>'
  const dot = (x, y, cls) => '<circle cx="' + x + '" cy="' + y + '" r="4" class="' + cls + '"/>'
  const text = (x,y,v,anchor='middle') =>
    '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + v + '</text>'
  const svg = (w,h,content,desc) =>
    '<svg class="data-plot" role="img" aria-label="' + desc + '" viewBox="0 0 ' + w + ' ' + h + '">' + content + '</svg>'
  function change(a, b, larger = false) {
    if (blank(b - a)) return '<span class="equal">Igual</span>'
    const ratio = (b - a) / Math.abs(a) * 100
    const v = Math.abs(ratio)
    const sign = b > a ? '+' : '−'
    const delta = a === 0 ? 'Δ ' + sign + num(Math.abs(b - a), 6) :
      v < 0.0001 ? (b > a ? '↑' : '↓') + ' &lt;0,0001%' : sign + num(v, v < 0.01 ? 4 : 2) + '%'
    const gain = (b > a) === larger
    return '<span class="' + (gain ? 'favorable' : 'adverse') + '">' + delta + '</span>'
  }

  let site, n, stage, metric = 0
  $('metrics').innerHTML = [0, 3, 1, 2].map(i =>
    '<button data-metric="' + i + '">' + metrics[i][0] + '</button>').join('')
  $('compare').innerHTML = `
    <div class="pair">
      <label><span class="method-tag tag-a">A</span><select id="methodA" aria-label="Método de referência A">${methodList}</select></label>
      <label><span class="method-tag tag-b">B</span><select id="methodB" aria-label="Método em comparação B">${methodList}</select></label>
      <label class="link-step"><input type="checkbox" id="followStep" checked> Seguir etapa</label>
    </div>
    <div id="scopeLabel"></div>
    <div class="comparison-head"><span>Quadros</span><span id="unit"></span><span>B frente a A</span></div>
    <div id="bars"></div>
    <div id="verdict" aria-live="polite"></div>`
  const ref = $('methodA'), candidate = $('methodB'), follow = $('followStep')
  function selectPair() {
    const b = before[stage] ? stage : stage === '117' ? '112' : '109'
    ref.value = before[b]
    candidate.value = b
  }
  function context() {
    const [,name,tech,series] = examples.find(e => e[0] === site)
    if ($('scope').value === 'all') return [scores.all, 'Painel completo · 100 campos', 'painel']
    const desc = name + ' · ' + tech
    if ($('scope').value === 'series') return [scores.groups[series], desc + ' · 20 campos', series]
    return [scores.sites[site], desc + ' · Recorte ' + site, 'recorte-' + site]
  }
  function measure(x) {
    return num(x * metrics[metric][2], metrics[metric][3])
  }
  function bar(x, max, tag) {
    return '<span class="bar-data"><b>' + tag + '</b>' +
      '<svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect width="' + (100*x/max) + '" height="8" rx="1"/></svg><span>' + measure(x) + '</span></span>'
  }
  function table(data) {
    const previous = $('table').querySelector('.results-scroll')
    const scroll = previous && [previous.scrollLeft, previous.scrollTop]
    const focus = document.activeElement?.dataset
    $('table').innerHTML = '<p>Escolha uma célula para definir o método B e a contagem de quadros. ' +
      'A 117 estuda misturas e não produz uma imagem própria.</p><div class="results-scroll" tabindex="0">' +
      '<table><thead><tr><th scope="col">' + metrics[metric][1] + '</th>' +
      counts.map(v => '<th scope="col">' + frames(v) + '</th>').join('') +
      '</tr></thead><tbody>' + methods.map(k =>
        '<tr' + (k === '116' ? ' class="after-paper"' : '') + '><th scope="row">' + label(k) + '</th>' +
        data[k].map((row,i) => '<td><button data-pick="' + k + '" data-count="' + counts[i] +
          '" aria-label="' + label(k) + ', ' + frames(counts[i]) + ', ' + measure(row[metric]) +
          '" aria-pressed="' + (candidate.value === k && counts[i] === n) + '">' + measure(row[metric]) +
          '</button></td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
      '<p>Até a 115, P34. A partir da 116, explorações posteriores nos mesmos campos.</p>'
    if (focus?.pick) {
      $('table').querySelector('[data-pick="' + focus.pick + '"][data-count="' + focus.count + '"]')
        .focus({preventScroll:true})
    }
    if (scroll) $('table').querySelector('.results-scroll').scrollTo(...scroll)
  }
  function render() {
    const [data, desc] = context()
    const a = ref.value, b = candidate.value, j = counts.indexOf(n)
    const [title, unit, , , note] = metrics[metric]
    const isSSIM = metric === 1
    $('metrics').querySelectorAll('button').forEach(btn => pressed(btn, +btn.dataset.metric === metric))
    $('scopeLabel').textContent = desc
    $('unit').textContent = unit + (isSSIM ? ' · maior é melhor' : ' · menor é melhor')
    const max = isSSIM ? 1 : Math.max(...data[a].concat(data[b]).map(row => row[metric]))
    const focus = document.activeElement?.dataset.frames
    $('bars').innerHTML = counts.map((v, i) => {
      const x = data[a][i][metric], y = data[b][i][metric]
      return '<button data-frames="' + v + '" aria-pressed="' + (i === j) + '"><b>' + v +
        '</b><span>' + bar(x, max, 'A') + bar(y, max, 'B') + '</span>' + change(x, y, isSSIM) + '</button>'
    }).join('')
    if (focus) $('bars').querySelector('[data-frames="' + focus + '"]').focus({preventScroll:true})
    const x = data[a][j], y = data[b][j]
    const reading = i => {
      const delta = y[i] - x[i]
      if (blank(delta)) return 'igual'
      return delta < 0 ? '<strong class="favorable">menor</strong>' : '<strong class="adverse">maior</strong>'
    }
    $('verdict').innerHTML = '<b>' + abbr(b) + ' frente a ' + abbr(a) + ' · ' + frames(n) +
      '</b><span>Erro de intensidade ' + reading(0) + '</span><span>Erro de detalhe ' + reading(3) + '</span>'
    $('metricnote').textContent = note + ' As barras começam em zero. A variação usa A como base. ' +
      'Verde indica melhora e terracota indica piora. ' +
      (metric === 3 ? 'Para a média e as versões 104 a 106, o detalhe foi medido depois. ' : '') +
      (follow.checked && !before[stage] ? 'Neste bloco, a comparação mostra ' + abbr(b) + ' frente a ' + abbr(a) + '. ' : '') +
      (a === '115' || b === '115' ? 'A 115 selecionou intensidade zero e repetiu a 113.' : '')
    $('download').title = 'Exportar todas as métricas e contagens · ' + desc
    $('raw').querySelector('summary').textContent = 'Tabela de todos os métodos · ' + title.toLowerCase()
    if ($('raw').open) table(data)
  }
  $('metrics').onclick = e => {
    const b = e.target.closest('[data-metric]')
    if (b) { metric = +b.dataset.metric; render() }
  }
  ref.onchange = candidate.onchange = () => { follow.checked = false; render() }
  follow.onchange = () => { if (follow.checked) selectPair(); render() }
  $('scope').onchange = render
  $('raw').ontoggle = () => { if ($('raw').open) table(context()[0]) }
  $('download').onclick = () => {
    const [data, , id] = context()
    const csv = [['grupo','estudo','metodo','quadros', ...scores.metrics,'detalhe_retrospectivo']]
    for (const k of methods) {
      for (const [i, count] of counts.entries()) {
        csv.push([id, +k >= 116 ? 'apos_P34' : 'P34', k, count, ...data[k][i],
          scores.retrospectiveDetail.includes(k) ? 'sim' : 'nao'])
      }
    }
    const url = URL.createObjectURL(new Blob([csv.map(row => row.join(',')).join('\r\n') + '\r\n'],
      {type:'text/csv;charset=utf-8'}))
    const link = document.createElement('a')
    link.href = url
    link.download = 'atlas-fmd-' + id + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  function setFrames(count) {
    if (count === n) render()
    else $('counts').querySelector('[data-n="' + count + '"]').click()
  }
  $('bars').onclick = e => {
    const b = e.target.closest('[data-frames]')
    if (b) setFrames(+b.dataset.frames)
  }
  $('table').onclick = e => {
    const b = e.target.closest('[data-pick]')
    if (!b) return
    follow.checked = false
    candidate.value = b.dataset.pick
    setFrames(+b.dataset.count)
  }

  // 117. For the two quadratic losses only, E(t) is exactly determined by
  // the saved endpoint errors and the mean square distance of the outputs.
  const weight = $('weight')
  $('limits').setAttribute('aria-live','polite')
  $('mixcount').innerHTML = counts.map(x => '<button data-count="' + x + '">' + x + '</button>').join('')
  $('mixcount').before(Object.assign(document.createElement('span'), {className:'mix-title',textContent:'Quadros'}))
  let mixN
  function mixture(count) {
    mixN = count
    const i = counts.indexOf(count), t = +weight.value / 100
    $('leftw').textContent = '112 · ' + (100 - +weight.value) + '%'
    $('rightw').textContent = '113 · ' + weight.value + '%'
    $('mixcount').querySelectorAll('button').forEach(b => pressed(b, +b.dataset.count === count))
    $('limits').innerHTML = [0, 3].map((index, j) => {
      const [a, b] = limit.pair.map(k => scores.all[k][i][index])
      const q = limit.gaps[i][j]
      const best = Math.min(...methods.filter(k => k === 'mean' || +k <= 115).map(k => scores.all[k][i][index]))
      const error = u => q === 0 ? a : (1 - u) * a + u * b - u * (1 - u) * q
      const v = error(t), curve = Array.from({length:101}, (_,k) => error(k / 100))
      const low = Math.min(best, ...curve), high = Math.max(best, ...curve)
      const px = u => 6 + 288 * u
      const py = y => high === low ? 27 : 45 - 36 * (y - low) / (high - low)
      const points = curve.map((y,k) => px(k/100).toFixed(2) + ',' + py(y).toFixed(2)).join(' ')
      const plot = line(6,py(best),294,py(best),'guide-best') +
        '<polyline class="series-b" points="' + points + '"/>' +
        line(px(t),3,px(t),50,'cursor') + dot(px(t),py(v),'point-b')
      return '<div class="mix-stat"><b>' + metrics[index][0] + '</b><div>' +
        '<strong>' + num(v * 1e6, 4) + '</strong>' + change(best, v) + '</div>' +
        svg(300,53,plot, 'MSE de ' + metrics[index][0].toLowerCase() + ' conforme aumenta a participação da 113') +
        '<small>Melhor do P34 · ' + num(best * 1e6, 4) + '</small></div>'
    }).join('')
    const item = limit.counts[i]
    const both = count === limit.frames && t > limit.lo && t < limit.hi
    const title = both ? 'Os dois erros médios caíram.' : 'A mistura não superou os dois mínimos.'
    const detail = item.gains ?
      'Com passos de 1%, de ' + (Math.floor(limit.lo * 100) + 1) + '% a ' +
      (Math.ceil(limit.hi * 100) - 1) + '% da 113, os dois erros caem. Em toda essa faixa, pelo menos ' +
      limit.unavoidable + ' recortes perdem detalhe frente à 109, inclusive o 308.' :
      'Com ' + frames(count) + ', nenhum dos ' + item.distinct +
      ' pares distintos superou os dois mínimos. Experimente oito quadros.'
    $('limitcaption').innerHTML = '<b>' + title + '</b> ' + detail
  }
  $('limits').insertAdjacentHTML('beforebegin',
    '<div class="mix-guide">MSE × 10⁶ · Menor é melhor</div>')
  $('limits').insertAdjacentHTML('afterend', '<p class="mix-help">As curvas vão de 0% a 100% da 113. ' +
    'As escalas verticais são independentes. O tracejado marca o melhor valor entre as 13 opções do P34.</p>')
  $('mixcount').onclick = e => {
    const b = e.target.closest('[data-count]')
    if (b) mixture(+b.dataset.count)
  }
  weight.oninput = () => mixture(mixN)

  // P1. Curves use a shared validation criterion and retain different stop times.
  const epoch = $('epoch'), loss = p1.validation, arms = ['control', 'candidate']
  const losses = arms.flatMap(k => loss[k])
  const low = Math.floor(Math.min(...losses) * 10000) / 10000
  const high = Math.ceil(Math.max(...losses) * 10000) / 10000
  const finalEpoch = Math.max(...arms.map(k => loss[k].length)) - 1
  epoch.max = finalEpoch
  function training() {
    const e = +epoch.value
    $('epochlabel').textContent = String(e)
    const focus = document.activeElement?.dataset.best
    const x = j => 64 + 357 * j / finalEpoch
    const y = v => 171 - 154 * (v - low) / (high - low)
    let lines = ''
    for (let j = 0; j < 5; j++) {
      const v = low + (high - low) * j / 4
      lines += line(x(0),y(v),x(finalEpoch),y(v),'guide') + text(54,y(v)+4,num(v,5),'end')
    }
    for (const j of [0,12,24,36,finalEpoch]) lines += text(x(j),193,j)
    lines += line(x(e),12,x(e),176,'cursor')
    $('trainkey').innerHTML = arms.map((k,j) => {
      const tag = j ? 'b' : 'a'
      const ys = loss[k], best = p1.best[k]
      const path = ys.map((v,i) => x(i).toFixed(2) + ',' + y(v).toFixed(2)).join(' ')
      lines += '<polyline class="series-' + tag + '" points="' + path + '"/>'
      if (e < ys.length) lines += dot(x(e),y(ys[e]),'point-' + tag)
      return '<div><b class="train-label tag-' + tag + '">' + (j ? 'Rede 011' : 'Controle') +
        '</b><span>' + (e < ys.length ? num(ys[e],6) : 'Encerrado') +
        '</span><button data-best="' + best + '">Mínimo na época ' + best + '</button></div>'
    }).join('')
    if (focus) $('trainkey').querySelector('[data-best="' + focus + '"]').focus({preventScroll:true})
    $('curve').innerHTML = svg(438,204,lines, 'Perda de validação nas épocas 0 a ' + finalEpoch)
  }
  $('trainkey').onclick = e => {
    const b = e.target.closest('[data-best]')
    if (!b) return
    epoch.value = b.dataset.best
    training()
  }
  $('curve').onclick = e => {
    const box = $('curve').querySelector('svg').getBoundingClientRect()
    epoch.value = Math.round(((e.clientX - box.left) / box.width * 438 - 64) / 357 * finalEpoch)
    training()
  }
  epoch.oninput = training
  $('cohort').innerHTML = p1.groups.map(({n},i) =>
    '<option value="' + i + '">' + ['Teste fixo','Teste adicional','Teste independente'][i] +
    ' · ' + num(n,0) + ' imagens</option>').join('')
  function cohort() {
    const {control, candidate} = p1.groups[+$('cohort').value]
    const endpoints = [
      ['MSE × 10³','mse',1000,3], ['RMS do fundo','rms',1,2],
      ['Linhas escuras','dark',100,2], ['Artefatos · 19,125','fp19',100,2], ['Artefatos · 8','fp8',100,2]
    ]
    $('p1table').innerHTML = '<table><thead><tr><th scope="col">Medida</th><th scope="col">Controle</th>' +
      '<th scope="col">Rede 011</th></tr></thead><tbody>' + endpoints.map(([title,k,scale,d]) => {
        const gain = (candidate[k] > control[k]) === (k === 'dark')
        const value = v => num(v*scale,d) + (scale === 100 ? '%' : '')
        return '<tr><th scope="row">' + title + '</th><td>' + value(control[k]) + '</td><td class="' +
          (gain ? 'favorable' : 'adverse') + '">' + (candidate[k] > control[k] ? '↑ ' : '↓ ') +
          value(candidate[k]) + '</td></tr>'
      }).join('') + '</tbody></table><p>As setas mostram a direção da mudança. Só a retenção de linhas ' +
      'escuras favorece valores maiores. Ela conta as linhas que mantiveram metade ou mais do contraste. ' +
      'O RMS e os limiares de artefato usam níveis de cinza.</p>'
  }
  $('cohort').onchange = cohort
  training()
  cohort()

  window.refreshResults = (siteID, count, k) => {
    const countChanged = count !== n
    site = +siteID
    n = +count
    stage = String(k)
    if (follow.checked) selectPair()
    render()
    if (countChanged) mixture(n)
  }
})()
