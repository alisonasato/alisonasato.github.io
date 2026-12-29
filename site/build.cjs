const fs=require('node:fs'), path=require('node:path')
const {marked}=require('marked')
const root=path.resolve(__dirname,'..')
const site='https://alisonasato.github.io/',desk=site+'fde-desk/',profile='https://github.com/alisonasato'
const repo=profile+'/fde-desk', source=profile+'/alisonasato.github.io'
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replaceAll('\r','')
const put=(file,str)=>fs.writeFileSync(path.join(root,file),str.trim()+'\n')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const out='target="_blank" rel="noopener noreferrer"'
const icons={
  github:'<path fill="currentColor" stroke="none" d="M12 0.8a11.4 11.4 0 0 0-3.6 22.2c.57.1.78-.25.78-.55v-2.14c-3.18.7-3.86-1.34-3.86-1.34-.52-1.3-1.27-1.65-1.27-1.65-1.04-.7.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.75 2.67 1.24 3.32.95.1-.74.4-1.24.73-1.52-2.54-.29-5.21-1.27-5.21-5.65 0-1.25.44-2.27 1.18-3.06-.12-.29-.51-1.45.11-3.02 0 0 .96-.31 3.14 1.17a10.92 10.92 0 0 1 5.73 0c2.18-1.48 3.13-1.17 3.13-1.17.63 1.57.23 2.73.12 3.02.74.79 1.18 1.81 1.18 3.06 0 4.39-2.68 5.36-5.23 5.64.41.36.78 1.06.78 2.14v3.08c0 .31.2.66.79.55A11.4 11.4 0 0 0 12 .8Z"/>',
  external:'<path d="m5 19 14-14M6 5h13v13"/>',
  right:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
  down:'<path d="M12 3v17m-7-7 7 7 7-7"/>',
  up:'<path d="M12 21V4m-7 7 7-7 7 7"/>',
  play:'<path fill="currentColor" stroke-width="1.5" d="M6 4q0-1 1-.4l13 7.8q1 .6 0 1.2L7 20.4q-1 .6-1-.4Z"/>',
  code:'<path d="m7 6-6 6 6 6m10-12 6 6-6 6m-3-15-4 18"/>',
  spark:'<path d="M10 3c1.3 6.9 2.3 8 9 9.5-6.7 1.4-7.7 2.4-9 9.5-1.3-7.1-2.3-8.1-9-9.5C7.7 11 8.7 9.9 10 3Zm9-2v6m-3-3h6m-2 13v4m-2-2h4"/>',
  db:'<ellipse cx="12" cy="5.5" rx="8.5" ry="3.5"/><path d="M3.5 5.5v13c0 4.65 17 4.65 17 0v-13m0 6.5c0 4.65-17 4.65-17 0"/>',
  document:'<path d="M13 2H5v20h14V8zM13 2v6h6M8 12h8m-8 4h6"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 4V3H3v12h1"/>',
  menu:'<path d="M3 5h18M3 12h18M3 19h18"/>', close:'<path d="M5 5l14 14M19 5 5 19"/>'
}
function icon(key,w=18){
  return `<svg class="icon" width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`
}
const cases=[
  ['01-integracao-api','Integração de API','Como receber o mesmo evento três vezes e criar um único trabalho na fila?','code','FastAPI · PostgreSQL · Outbox','Simulação'],
  ['02-agente-rag-operacional','Copiloto de operações','Como sugerir uma resposta com fontes e manter o reenvio sob aprovação humana?','spark','RAG · Gemini · pgvector','Relato anonimizado'],
  ['03-pipeline-etl-automacao','Conciliação de entregas','Como distinguir uma tentativa de envio de uma entrega confirmada pelo destino?','db','Python · SQL · ETL','Simulação']
]
const docs=[
  ['cases/01-integracao-api/adr-001-fila-idempotencia','Fila e idempotência','ADR 001','Compare alternativas e veja como a arquitetura trata falhas e repetições.'],
  ['cases/02-agente-rag-operacional/evals-e-guardrails','Avaliações e guardrails','Qualidade','Confira as regras de aprovação e os critérios de avaliação do copiloto.'],
  ['ops-artifacts/runbook-incidentes','Runbook de incidentes','Plantão','Consulte os procedimentos para indisponibilidade, atrasos e divergências.'],
  ['ops-artifacts/postmortem-exemplo','Postmortem de exemplo','Incidente','Acompanhe a investigação de uma falha de triagem causada por lentidão no ERP.']
]
const num=i=>String(i+1).padStart(2,'0')
function layout(file,title,desc,content,home=false){
  const base=home?'':'../'.repeat(file.split('/').length-1)
  const url=site+file.replace(/index\.html$/,'')
  const top=home?'':base+'index.html'
  const brand=`<a class="brand" href="${top}#inicio"><img width="34" height="34" src="${base}assets/mark.svg" alt="">@alisonasato</a>`
  const items=[['cases','Cases'],['demo','Demonstração'],['documentos','Documentação']]
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#ffffff">
  <title>${esc(title)} · @alisonasato</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:title" content="${esc(title)} · @alisonasato">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${site}assets/capa.png">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="${home?'website':'article'}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${url}">
  <link rel="icon" href="${base}assets/mark.svg" type="image/svg+xml">
  <link rel="preload" href="${base}assets/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}assets/style.css">
  <script defer src="${base}assets/site.js"></script>
</head>
<body id="inicio">
<a class="skip" href="#conteudo">Ir para o conteúdo</a>
<header class="bar"><div class="wrap top">${brand}
  <nav id="navigation" aria-label="Principal">${items.map(([id,n])=>`<a href="${top}#${id}" ${home?'data-track="'+id+'"':''}>${n}</a>`).join('')}</nav>
  <a class="github" href="${profile}" ${out} aria-label="GitHub de alisonasato">${icon('github',19)}<span>GitHub</span>${icon('external',15)}</a>
  <button aria-label="Menu" aria-controls="navigation" aria-expanded="false">${icon('menu',23)}${icon('close',23)}</button>
</div></header>
<main id="conteudo">${content}</main>
<footer><div class="wrap bottom">${brand}<a href="${source}" ${out}>Código do portfólio ${icon('external',15)}</a><a href="#inicio">Topo ${icon('up',15)}</a></div></footer>
</body></html>`
}
const deskButton=`<a class="button main" href="${desk}" ${out}>${icon('play',17)}Testar o FDE Desk</a>`
function homepage(){
  const html=`
<section class="hero">
  <div class="wrap opening">
    <div class="intro">
      <p class="eyebrow">Forward Deployed Engineer</p>
      <h1>Engenharia para<br><span>operações B2B.</span></h1>
      <p class="summary">Integro APIs, IA e dados para ajudar equipes de suporte a investigar falhas e agir com segurança.</p>
      <div class="ctas">${deskButton}<a class="button secondary" href="#cases">Explorar cases ${icon('down',17)}</a></div>
    </div>
    <img class="architecture" src="assets/architecture.svg" alt="Integração entre a API, a busca de conhecimento do copiloto e o pipeline de dados" width="660" height="450" fetchpriority="high">
  </div>
</section>
<section id="cases" class="wrap listing">
  <div class="section-title"><h2>Cases selecionados</h2><a class="textlink" href="demo.html" ${out}>Simular o fluxo completo ${icon('external',16)}</a></div>
  <div class="cards">${cases.map(([slug,name,question,symbol,tech,type],i)=>`
    <a class="card tone${i}" href="cases/${slug}/index.html">
      <div class="cardtop"><span class="glyph">${icon(symbol,24)}</span><span class="num">Case ${num(i)}</span>${icon('external',20)}</div>
      <h3>${name}</h3><p>${question}</p><small>${tech}</small>
    </a>`).join('')}
  </div>
  <p class="case-note">O Case 02 parte de um relato de produção anonimizado. Os Cases 01 e 03 simulam a entrada e a conciliação do mesmo evento.</p>
</section>
<section id="demo" class="demo"><div class="wrap feature">
  <div><p class="eyebrow">Demonstração interativa</p>
  <h2>FDE Desk</h2>
  <p>Assuma os dois lados de um atendimento técnico. Envie uma pergunta como cliente, confira a fonte da sugestão e decida se o webhook pode ser reenviado.</p>
  <div class="ctas">${deskButton}<a href="${repo}" ${out} class="textlink">Ver código ${icon('external',16)}</a></div>
  <small>Sem login. A demonstração usa dados fictícios e sugestões locais. O projeto Docker inclui a integração com o Gemini.</small></div>
  <a class="shot" href="${desk}" ${out} aria-label="Abrir o FDE Desk em outra aba"><img src="assets/fde-desk.png" loading="lazy" width="1440" height="900" alt="Cliente e atendente ao lado da resposta sugerida pelo copiloto"></a>
</div></section>
<section class="wrap impact">
  <div><p class="eyebrow">Case 02</p><h2>Impacto relatado</h2><p>O relato descreve o tempo médio de triagem por ticket elegível e o uso de rascunhos com pouca ou nenhuma edição.</p></div>
  <div class="metric"><strong>18 <span>→</span> 4 <em>min</em></strong><span>Tempo de triagem</span></div>
  <div class="metric"><strong>82<em>%</em></strong><span>Adoção dos rascunhos</span></div>
  <small>Os valores são aproximados. O relato original não informa o volume de tickets nem a janela de medição. <a href="cases/${cases[1][0]}/index.html#resultados-relatados-e-proximos-criterios">Ver os critérios de medição</a></small>
</section>
<section id="documentos" class="wrap library"><h2>Documentação técnica</h2>
  <div class="documents">${docs.map(([p,title,k,about])=>`<a href="${p}.html"><span class="paper">${icon('document',22)}</span><div><h3>${title}</h3><p>${about}</p></div>${icon('right',21)}</a>`).join('')}</div>
  <details class="steps"><summary>Como testar o fluxo completo em três minutos ${icon('down',20)}</summary>
  <ol><li>Em <b>Integração de API</b>, repita o evento e altere o conteúdo. Confira os códigos 200 e 409.</li><li>Em <b>Conciliação ETL</b>, processe o lote inicial. Três dos quatro eventos têm confirmação.</li><li>No <b>Copiloto de triagem</b>, confira a regra e a consulta ao destino. Aprove o reenvio simulado.</li><li>Volte à conciliação e processe a atualização. A cobertura chega a quatro de quatro. Repita o lote e confira que nenhum registro mudou.</li></ol>
  <a class="textlink" href="demo.html?etapa=1" ${out}>Abrir simulador integrado ${icon('external',16)}</a></details>
  <details class="steps"><summary>Da descoberta ao plantão ${icon('down',20)}</summary>
  <ol><li><b>Suporte.</b> Acompanhar uma triagem completa, medir o tempo ativo e identificar decisões que precisam de uma fonte vigente.</li>
  <li><b>Parceiro de integração.</b> Definir a identidade do evento, o significado da confirmação e a forma de consultar uma entrega incerta.</li>
  <li><b>Operação.</b> Validar o relatório de exceções, definir quem assume cada pendência e quando interromper reenvios.</li></ol>
  <a class="textlink" href="ops-artifacts/runbook-incidentes.html">Consultar o runbook ${icon('right',16)}</a></details>
</section>`
  put('index.html',layout('index.html','Forward Deployed Engineering','Três cases de engenharia para operações B2B, da integração de APIs à triagem com IA e à conciliação de entregas. Teste o FDE Desk.',html,true))
}
homepage()

function flow(text,idx){
  const nodes={}
  for(const [,key,name] of text.matchAll(/\b([A-Z])[[{]"([^"]+)"[\]}]/g))nodes[key]=esc(name)
  const box=(key,heading='')=>`<div class="node">${heading?`<b>${heading}</b>`:''}${nodes[key]||key}</div>`
  const arrow=`<span class="arrow">${icon('down',17)}</span>`
  const row=(...items)=>`<div class="row">${items.join('')}</div>`
  const seq=(...steps)=>steps.join(arrow)
  const pair=(a,b)=>`<div class="process">${box(a)}${icon('right',17)}${box(b)}</div>`
  const label=text=>`<div class="question">${text}</div>`
  let chart
  if(idx===0)chart=seq(pair('A','B'),label(nodes.C),row(box('D','Sim'),box('E','Não')),label('Após gravar o evento e a outbox'),box('F'),label(nodes.G),row(box('H','Recibo válido'),box('I','Incerto'),box('J','Falhas esgotadas')))
  if(idx===1)chart=seq(pair('A','B'),label(nodes.C),row(`<div class="lane"><b>Orientação documental</b>${seq(box('D'),box('E'),box('F'))}</div>`,`<div class="lane"><b>Diagnóstico operacional</b>${seq(box('G'),box('H'))}</div>`),box('I'),label(nodes.J),row(box('K','Não'),box('L','Sim')),row(box('M','Aprovação rejeitada'),box('N','Aprovação concedida')))
  if(idx===2)chart=seq(pair('A','B'),label(nodes.C),row(box('D','Não'),box('E','Sim')),label('Para os registros válidos'),box('F'),box('G'),box('H'))
  return `<figure class="flow" aria-label="Fluxo do processo">${chart}</figure>`
}
const slug=str=>str.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function article(file,idx,docId){
  const isCase=docId==null
  const md=read(file)
  const dest=file.replace('README.md','index.html').replace(/\.md$/,'.html')
  const base='../'.repeat(file.split('/').length-1)
  const title=md.match(/^# (.+)$/m)[1]
  let body=md.slice(md.indexOf('\n# '+title)+title.length+3).trim()
  const meta=isCase?cases[idx][2]:docs[docId][3]
  const kind=isCase?'Case '+num(idx)+' · '+cases[idx][5]:docs[docId][2]
  const toc=[]
  // O Markdown permanece disponível para leitura no repositório.
  body=body.replace(/```mermaid\n([\s\S]*?)```/g,(_,text)=>flow(text,idx))
  if(isCase&&idx===1)body=body.replace(/^\*\*\[Testar o atendimento online\].+$/m,'')
  body=body.replace(/```(\w+)\n([\s\S]*?)```/g,(_,language,code)=>{
    return `<figure class="snippet"><figcaption>${language.toUpperCase()}<button type="button" data-copy>${icon('copy',15)}<span aria-live="polite">Copiar</span></button></figcaption><pre tabindex="0"><code>${esc(code.trim())}</code></pre></figure>`
  })
  const html=marked.parse(body,{gfm:true})
    .replace(/<h2>(.+?)<\/h2>/g,(_,text)=>{
      const id=slug(text)
      toc.push(`<a data-track="${id}" href="#${id}">${text}</a>`)
      return `<h2 id="${id}">${text}</h2>`
    }).replace(/<table>([\s\S]*?)<\/table>/g,'<div class="table" tabindex="0"><table>$1</table></div>')
    .replace(/href="([^"]+?)\.md"/g,(_,p)=>`href="${p.replace(/README$/,'index')}.html"`)
    .replace(/href="([^"]*demo\.html)"/g,(_,p)=>`href="${p}?etapa=${isCase?idx+1:2}" ${out}`)
    .replace(/href="(https:[^"]+)"/g,(_,p)=>`href="${p}" ${out}`)
  const related=isCase?docs[[0,1,2][idx]]:null
  const next=isCase?cases[(idx+1)%3]:null
  const goto=isCase?(idx===1?deskButton:`<a class="button main" href="${base}demo.html?etapa=${idx+1}" ${out}>${icon('play',16)}Testar ${idx===0?'a integração':'a conciliação'}</a>`):
    `<a class="button secondary" href="${base}index.html#documentos">${icon('back',16)}Documentação</a>`
  const target=isCase?`<a class="textlink" href="${base+related[0]}.html">${icon('document',17)}${related[1]}</a>`:
    `<a class="textlink" href="${base}cases/${cases[[0,1,2,1][docId]][0]}/index.html">Ler o case relacionado ${icon('right',16)}</a>`
  const below=next?`<a class="next" href="${base}cases/${next[0]}/index.html"><small>${idx===2?'Voltar ao primeiro case':'Próximo case'}</small><b>${next[1]}</b>${icon('right',24)}</a>`:
    `<a class="next" href="${base}index.html#documentos"><small>Voltar ao portfólio</small><b>Documentação técnica</b>${icon('right',24)}</a>`
  const content=`
    <section class="topdoc"><div class="wrap">
      <a class="crumb" href="${base}index.html#${isCase?'cases':'documentos'}">${icon('back',16)}${isCase?'Todos os cases':'Documentação técnica'}</a>
      <p class="eyebrow">${kind}</p>
      <h1>${title}</h1>
      <p class="statement">${meta}</p>
      <div class="ctas">${goto}${target}</div>
    </div></section>
    <div class="wrap reading">
      <aside><p class="label">Nesta página</p><nav aria-label="Índice do conteúdo">${toc.join('')}</nav><a href="${source}/blob/main/${file}" ${out}>${icon('github',16)} Ver no GitHub</a></aside>
      <article class="article">${html}${below}</article>
    </div>`
  put(dest,layout(dest,title,meta,content))
}
cases.forEach(([dir],i)=>article('cases/'+dir+'/README.md',i))
docs.forEach(([file],i)=>article(file+'.md',null,i))
put('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['',...cases.map(([dir])=>'cases/'+dir+'/'),...docs.map(([p])=>p+'.html')].map(p=>`  <url><loc>${site+p}</loc></url>`).join('\n')}
</urlset>`)
