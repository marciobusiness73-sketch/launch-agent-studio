const agents = [
  { id: "landingAgent", short: "LP", name: "Criador de Landing Pages", status: "Pendente" },
  { id: "youtubeAgent", short: "YT", name: "Analise e Resumo de YouTube", status: "Pendente" },
  { id: "siteAgent", short: "ST", name: "Analise e Resumo de Sites", status: "Pendente" },
  { id: "promptAgent", short: "PR", name: "Gerador de Prompt Profissional", status: "Pendente" }
];

const state = {
  active: "landingAgent",
  history: JSON.parse(localStorage.getItem("launchAgentHistory") || "[]"),
  outputs: {
    landingAgent: "",
    youtubeAgent: "",
    siteAgent: "",
    promptAgent: ""
  }
};

const $ = (id) => document.getElementById(id);

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function cleanLines(value) {
  return (value || "").trim().replace(/\n{3,}/g, "\n\n");
}

function getHost(url) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return "";
  }
}

function validUrl(url, expected) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (expected === "youtube") return host.includes("youtube.com") || host.includes("youtu.be");
    return host.includes(".");
  } catch {
    return false;
  }
}

function setAgentComplete(agentId) {
  const agent = agents.find((item) => item.id === agentId);
  if (agent) agent.status = "Concluido";
  renderNav();
}

function addHistory(agentId, title, content) {
  state.history.unshift({
    agentId,
    title,
    content,
    createdAt: new Date().toLocaleString("pt-BR")
  });
  state.history = state.history.slice(0, 20);
  localStorage.setItem("launchAgentHistory", JSON.stringify(state.history));
  renderHistory();
}

function renderNav() {
  const nav = $("agentNav");
  nav.innerHTML = "";
  agents.forEach((agent, index) => {
    const button = document.createElement("button");
    button.className = `agent-tab ${state.active === agent.id ? "active" : ""}`;
    button.type = "button";
    button.innerHTML = `
      <span class="agent-icon">${agent.short}</span>
      <span>
        <span class="agent-name">${index + 1}. ${agent.name}</span>
        <span class="agent-state">${agent.status}</span>
      </span>
    `;
    button.addEventListener("click", () => activateAgent(agent.id));
    nav.appendChild(button);
  });
}

function renderHistory() {
  const list = $("historyList");
  if (state.history.length === 0) {
    list.innerHTML = '<div class="history-item"><strong>Sem itens</strong><span>Os resultados gerados aparecem aqui.</span></div>';
    return;
  }
  list.innerHTML = "";
  state.history.forEach((item) => {
    const button = document.createElement("button");
    button.className = "history-item";
    button.type = "button";
    button.innerHTML = `<strong>${item.title}</strong><span>${item.createdAt}</span>`;
    button.addEventListener("click", () => {
      activateAgent(item.agentId);
      setOutputForActive(item.content);
      showToast("Resultado carregado do historico.");
    });
    list.appendChild(button);
  });
}

function activateAgent(agentId) {
  state.active = agentId;
  document.querySelectorAll(".agent-stage").forEach((section) => section.classList.add("hidden"));
  $(agentId).classList.remove("hidden");
  const index = agents.findIndex((item) => item.id === agentId);
  $("activeStatus").textContent = `Etapa ${index + 1} de ${agents.length}`;
  $("agentTitle").textContent = agents[index].name;
  renderNav();
}

function activeOutputElement() {
  const map = {
    landingAgent: "landingOutput",
    youtubeAgent: "youtubeOutput",
    siteAgent: "siteOutput",
    promptAgent: "prdOutput"
  };
  return $(map[state.active]);
}

function setOutputForActive(content) {
  activeOutputElement().value = content;
  state.outputs[state.active] = content;
}

function renderInsights(containerId, insights) {
  const container = $(containerId);
  container.innerHTML = "";
  insights.forEach((item) => {
    const card = document.createElement("article");
    card.className = "insight-card";
    card.innerHTML = `<span>${item.label}</span><strong>${item.value}</strong>`;
    container.appendChild(card);
  });
}

function section(title, lines) {
  return `## ${title}\n${lines.map((line) => `- ${line}`).join("\n")}`;
}

function splitSentences(text) {
  return cleanLines(text)
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 28);
}

function extractKeywords(text, limit = 10) {
  const stopWords = new Set([
    "para", "como", "com", "uma", "mais", "dos", "das", "que", "por", "este", "esta", "esse", "essa",
    "isso", "sao", "sua", "seu", "ao", "aos", "nas", "nos", "de", "da", "do", "em", "no", "na", "as",
    "os", "um", "ou", "e", "o", "a", "to", "the", "and", "of", "in", "on", "for", "you", "your"
  ]);
  const counts = new Map();
  cleanLines(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !stopWords.has(word))
    .forEach((word) => counts.set(word, (counts.get(word) || 0) + 1));
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

function summarizeText(text, fallback) {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return fallback;
  return sentences.slice(0, 4).join(" ");
}

function detectIntent(text, defaultIntent) {
  const source = cleanLines(text).toLowerCase();
  const rules = [
    { words: ["curso", "aula", "aprenda", "ensinar", "estudo"], value: "educar e conduzir aprendizado pratico" },
    { words: ["venda", "comprar", "preco", "oferta", "produto"], value: "converter interesse em compra ou cadastro" },
    { words: ["software", "app", "plataforma", "sistema", "dashboard"], value: "apresentar uma solucao digital e seus beneficios" },
    { words: ["consultoria", "servico", "diagnostico", "atendimento"], value: "gerar confianca e capturar oportunidades comerciais" }
  ];
  const match = rules.find((rule) => rule.words.some((word) => source.includes(word)));
  return match ? match.value : defaultIntent;
}

function inferAudience(text, fallback) {
  const source = cleanLines(text).toLowerCase();
  const audiences = [
    { words: ["empresa", "gestor", "negocio", "vendas"], value: "empreendedores, gestores e equipes comerciais" },
    { words: ["aluno", "curso", "professor", "estudo"], value: "estudantes, professores e pessoas em processo de aprendizagem" },
    { words: ["medico", "paciente", "clinica", "saude"], value: "profissionais e usuarios ligados ao setor de saude" },
    { words: ["desenvolvedor", "codigo", "software", "api"], value: "desenvolvedores, makers e equipes de produto" },
    { words: ["marketing", "landing", "lead", "conteudo"], value: "profissionais de marketing, criadores e agencias" }
  ];
  const match = audiences.find((item) => item.words.some((word) => source.includes(word)));
  return match ? match.value : fallback;
}

function extractYoutubeVideoId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.replace("/", "").split("?")[0];
    if (parsed.searchParams.get("v")) return parsed.searchParams.get("v");
    const embedMatch = parsed.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/);
    return embedMatch ? embedMatch[1] : "";
  } catch {
    return "";
  }
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function getYoutubeMetadata(url) {
  const encodedUrl = encodeURIComponent(url);
  const providers = [
    `https://www.youtube.com/oembed?url=${encodedUrl}&format=json`,
    `https://noembed.com/embed?url=${encodedUrl}`
  ];

  for (const provider of providers) {
    try {
      const data = await fetchJson(provider);
      if (data && (data.title || data.author_name)) {
        return {
          title: data.title || "Video do YouTube",
          author: data.author_name || "Canal do YouTube",
          thumbnail: data.thumbnail_url || "",
          provider: data.provider_name || "YouTube",
          source: provider.includes("noembed") ? "noembed" : "YouTube oEmbed"
        };
      }
    } catch {
      // Try the next public metadata provider.
    }
  }

  const videoId = extractYoutubeVideoId(url);
  return {
    title: videoId ? `Video do YouTube ${videoId}` : "Video do YouTube",
    author: "Canal nao identificado automaticamente",
    thumbnail: videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : "",
    provider: "YouTube",
    source: "Fallback local"
  };
}

function buildYoutubeAnalysisText(metadata, context, transcript) {
  return cleanLines(`
Titulo: ${metadata.title}
Canal: ${metadata.author}
Plataforma: ${metadata.provider}
Contexto solicitado: ${context}
${transcript ? `Conteudo complementar informado: ${transcript}` : ""}
  `);
}

function setButtonBusy(buttonId, busy, label) {
  const button = $(buttonId);
  if (!button) return;
  if (busy) {
    button.dataset.originalLabel = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalLabel || button.textContent;
    button.disabled = false;
  }
}

function generateLanding() {
  const theme = cleanLines($("landingTheme").value);
  if (!theme) {
    showToast("Informe o tema da landing page.");
    return;
  }
  const audience = $("landingAudience").value.trim() || "publico com alta intencao de solucao";
  const goal = $("landingGoal").value;
  const style = $("landingStyle").value;
  const cta = $("landingCta").value.trim() || "Quero comecar agora";

  const content = cleanLines(`
# Roteiro Estrategico da Landing Page

## Nome sugerido
Launch Page de Alta Conversao para: ${theme}

${section("Objetivo principal", [
  `Converter visitantes em ${goal.toLowerCase()}.`,
  `Comunicar uma promessa clara para ${audience}.`,
  "Reduzir friccao entre curiosidade, entendimento e acao."
])}

${section("Promessa central", [
  `Transformar ${theme} em uma oferta clara, desejavel e facil de entender.`,
  "Apresentar valor em poucos segundos, com prova, beneficio e CTA visivel."
])}

${section("Estrutura da pagina", [
  "Hero section com headline direta, subtitulo persuasivo, CTA primario e prova rapida.",
  "Secao de dores com linguagem especifica do publico.",
  "Secao de solucao mostrando como a oferta remove friccoes.",
  "Bloco de beneficios em cards curtos e escaneaveis.",
  "Secao de funcionamento em tres passos.",
  "Prova social com depoimentos, numeros ou casos.",
  "FAQ para remover objecoes antes da conversao.",
  `CTA final com o texto: '${cta}'.`
])}

${section("Copy principal", [
  `Headline: '${theme}: transforme interesse em acao com uma pagina clara, bonita e persuasiva.'`,
  `Subtitulo: 'Uma experiencia ${style.toLowerCase()} criada para gerar confianca, explicar valor e conduzir ${audience} ate a conversao.'`,
  `CTA: '${cta}'.`,
  "Microcopy: 'Sem compromisso. Receba uma estrutura pronta para revisar e evoluir.'"
])}

${section("Identidade visual", [
  `Direcao: ${style}.`,
  "Paleta sugerida: verde petroleo para acao, azul para confianca, cinza claro para fundos e branco para leitura.",
  "Tipografia: sans-serif moderna, titulos fortes e corpo com alto contraste.",
  "Componentes: hero, cards de beneficio, comparativo, timeline, depoimentos, FAQ e formulario."
])}

## Assinatura do Squad
- UX/UI Designer: define hierarquia visual, fluxo mobile-first, componentes e prototipo no Figma.
- Web Designer: estrutura HTML5, CSS3 responsivo e padrao visual consistente.
- Front-End Developer: componentiza a interface, cria estados e garante performance.
- Copywriter: cria headline, beneficios, objecoes, prova e CTAs.
- Especialista em Marketing Digital: define publico, funil, lead magnet e canais.
- Especialista em CRO: sugere testes A/B, posicao de CTA, cores e reducao de friccao.
- Especialista em SEO: define meta title, meta description, headings e palavras-chave.
- Desenvolvedor Full Stack: recomenda formularios, CRM, banco de dados e integracoes.

${section("Recomendacoes tecnicas", [
  "Implementar em Next.js ou React com Tailwind CSS.",
  "Usar formulario conectado a CRM ou planilha.",
  "Medir eventos de scroll, clique em CTA, envio de formulario e conversao.",
  "Criar versoes A/B para headline e CTA."
])}
  `);

  $("landingOutput").value = content;
  state.outputs.landingAgent = content;
  $("landingScore").textContent = "Roteiro gerado";
  renderInsights("landingInsights", [
    { label: "Foco", value: goal },
    { label: "Squad", value: "8 perfis" },
    { label: "CTA", value: cta.slice(0, 18) }
  ]);
  setAgentComplete("landingAgent");
  addHistory("landingAgent", "Roteiro de landing page", content);
}

async function analyzeYoutube() {
  const url = $("youtubeUrl").value.trim();
  if (!validUrl(url, "youtube")) {
    showToast("Cole um link valido do YouTube.");
    return;
  }
  const context = cleanLines($("youtubeContext").value) || "analise estrategica para ideias de produto, landing page e aplicativo";
  const transcript = cleanLines($("youtubeTranscript").value);
  const host = getHost(url);

  setButtonBusy("analyzeYoutubeBtn", true, "Analisando link...");
  let metadata;
  try {
    metadata = await getYoutubeMetadata(url);
  } catch {
    metadata = await getYoutubeMetadata(url);
  } finally {
    setButtonBusy("analyzeYoutubeBtn", false);
  }

  const analysisSource = buildYoutubeAnalysisText(metadata, context, transcript);
  const keywords = extractKeywords(analysisSource, 12);
  const summary = transcript
    ? summarizeText(transcript, "Conteudo insuficiente para resumo detalhado.")
    : `O video "${metadata.title}" do canal "${metadata.author}" foi identificado pelo link. A analise automatica usa os metadados publicos do YouTube e o contexto informado para inferir tema, publico e oportunidades.`;
  const intent = detectIntent(analysisSource, "educar, gerar autoridade e converter interesse em acao");
  const audience = inferAudience(analysisSource, "pessoas interessadas no tema apresentado no video");
  const topics = transcript
    ? splitSentences(transcript).slice(0, 5)
    : [
        `Tema central inferido pelo titulo: ${metadata.title}`,
        `Canal/fonte analisada: ${metadata.author}`,
        `Contexto de uso informado: ${context}`,
        "Para uma analise sem inferencias, cole a transcricao no campo opcional."
      ];
  const content = cleanLines(`
# Analise e Resumo de YouTube

## Link analisado
- ${url}

## Metadados coletados
- Titulo: ${metadata.title}
- Canal: ${metadata.author}
- Fonte dos metadados: ${metadata.source}
${metadata.thumbnail ? `- Thumbnail: ${metadata.thumbnail}` : "- Thumbnail: nao disponivel"}

${section("Leitura estrategica", [
  `Fonte identificada: ${host}.`,
  `Foco informado: ${context}.`,
  `Resumo do conteudo: ${summary}`,
  `Objetivo provavel: ${intent}.`
])}

${section("Publico-alvo provavel", [
  audience,
  "Usuarios que preferem exemplos praticos antes de comprar, se cadastrar ou aplicar uma ideia.",
  "Pessoas que precisam transformar informacao em acao concreta."
])}

${section("Palavras-chave extraidas", keywords)}

${section("Topicos identificados", topics)}

${section("Oportunidades", [
  "Transformar o conteudo em roteiro de landing page.",
  "Criar um app que organize conceitos, exemplos e tarefas.",
  "Gerar checklist, dashboard de progresso ou assistente guiado.",
  "Produzir lead magnet com resumo e plano de acao.",
  transcript ? "Aproveitar a transcricao para criar quiz, aula, roteiro e plano de implementacao." : "Adicionar transcricao futuramente para extrair argumentos, exemplos e estrutura detalhada do video."
])}
  `);

  $("youtubeOutput").value = content;
  state.outputs.youtubeAgent = content;
  $("youtubeStatus").textContent = "Analise gerada";
  renderInsights("youtubeInsights", [
    { label: "Video", value: metadata.title.slice(0, 18) },
    { label: "Fonte", value: metadata.source },
    { label: "Keywords", value: String(keywords.length) }
  ]);
  setAgentComplete("youtubeAgent");
  addHistory("youtubeAgent", "Analise de YouTube", content);
}

function youtubeExamples() {
  const current = $("youtubeOutput").value.trim();
  if (!current) {
    showToast("Gere a analise do YouTube primeiro.");
    return;
  }
  const transcript = cleanLines($("youtubeTranscript").value);
  const keywords = extractKeywords(transcript || current, 5);
  const examples = cleanLines(`
${current}

## Exemplos praticos e didaticos
- Exemplo 1: criar uma checklist interativa baseada em ${keywords[0] || "tema principal"}, com etapas, materiais e conclusao.
- Exemplo 2: criar um mini app que resume o conteudo, gera quiz e recomenda proximos passos.
- Exemplo 3: converter os conceitos em uma landing page com hero, beneficios, prova e CTA.
- Exemplo 4: montar um painel com topicos, palavras-chave, tarefas e progresso do usuario.
- Exemplo 5: gerar um roteiro de aula com explicacao simples, exercicio e aplicacao real.
  `);
  $("youtubeOutput").value = examples;
  state.outputs.youtubeAgent = examples;
  addHistory("youtubeAgent", "Exemplos de YouTube", examples);
}

function analyzeSite() {
  const url = $("siteUrl").value.trim();
  if (!validUrl(url, "site")) {
    showToast("Cole um link valido de site.");
    return;
  }
  const context = cleanLines($("siteContext").value) || "analise de posicionamento, UX, copy, SEO e conversao";
  const siteContent = cleanLines($("siteContent").value);
  if (siteContent.length < 80) {
    showToast("Cole o conteudo, copy ou observacoes do site para uma analise real.");
    return;
  }
  const host = getHost(url);
  const keywords = extractKeywords(`${context} ${siteContent}`, 12);
  const summary = summarizeText(siteContent, "Conteudo insuficiente para resumo detalhado.");
  const intent = detectIntent(siteContent, "apresentar proposta de valor e conduzir o visitante para uma acao");
  const audience = inferAudience(siteContent, "visitantes interessados na solucao apresentada pelo site");
  const content = cleanLines(`
# Analise e Resumo de Site

## Link analisado
- ${url}

${section("Resumo do site", [
  `Dominio identificado: ${host}.`,
  `Foco informado: ${context}.`,
  `Resumo do conteudo: ${summary}`,
  `Objetivo provavel: ${intent}.`,
  `Publico provavel: ${audience}.`
])}

${section("Palavras-chave extraidas", keywords)}

${section("Estrutura/conteudo identificado", splitSentences(siteContent).slice(0, 5))}

${section("Pontos fortes a buscar", [
  "Headline clara e orientada a beneficio.",
  "Prova social proxima da primeira dobra.",
  "CTA visivel e repetido em momentos de decisao.",
  "Layout responsivo e conteudo escaneavel."
])}

${section("Oportunidades de melhoria", [
  "Criar uma jornada mais objetiva para usuarios novos.",
  "Adicionar exemplos praticos e casos de uso.",
  "Melhorar SEO com headings, meta description e conteudo indexavel.",
  "Criar lead magnet ou formulario de diagnostico."
])}
  `);

  $("siteOutput").value = content;
  state.outputs.siteAgent = content;
  $("siteStatus").textContent = "Analise gerada";
  renderInsights("siteInsights", [
    { label: "Dominio", value: host.slice(0, 18) },
    { label: "Palavras", value: String(siteContent.split(/\s+/).length) },
    { label: "Keywords", value: String(keywords.length) }
  ]);
  setAgentComplete("siteAgent");
  addHistory("siteAgent", "Analise de site", content);
}

function siteExamples() {
  const current = $("siteOutput").value.trim();
  if (!current) {
    showToast("Gere a analise do site primeiro.");
    return;
  }
  const siteContent = cleanLines($("siteContent").value);
  const keywords = extractKeywords(siteContent || current, 5);
  const examples = cleanLines(`
${current}

## Exemplos praticos e didaticos
- Exemplo 1: criar um comparador entre a promessa atual do site e uma proposta de valor mais clara sobre ${keywords[0] || "a oferta"}.
- Exemplo 2: gerar um mapa da jornada do usuario com entrada, objecoes, decisao e conversao.
- Exemplo 3: transformar a oferta do site em um app com onboarding, painel e recomendacoes.
- Exemplo 4: criar uma landing page derivada com prova social, beneficios e CTA unico.
- Exemplo 5: gerar checklist de SEO, UX, copy e performance para evolucao continua.
  `);
  $("siteOutput").value = examples;
  state.outputs.siteAgent = examples;
  addHistory("siteAgent", "Exemplos de site", examples);
}

function importAll() {
  $("prdLandingInput").value = $("landingOutput").value;
  $("prdYoutubeInput").value = $("youtubeOutput").value;
  $("prdSiteInput").value = $("siteOutput").value;
  showToast("Resultados importados para o gerador PRD.");
}

function generatePrd() {
  const landing = cleanLines($("prdLandingInput").value);
  const youtube = cleanLines($("prdYoutubeInput").value);
  const site = cleanLines($("prdSiteInput").value);
  const extra = cleanLines($("prdExtraInput").value) || "Criar um aplicativo web/mobile responsivo, produtivo e pronto para evolucao.";
  if (!landing && !youtube && !site) {
    showToast("Importe ou cole ao menos um roteiro ou analise.");
    return;
  }

  const content = cleanLines(`
# Prompt PRD Profissional

Crie um aplicativo web/mobile responsivo com base nos insumos abaixo. O produto deve combinar estrategia de landing page, analise de conteudo, analise de sites e geracao de entregaveis profissionais.

## Nome do produto
Launch Agent Studio

## Visao geral
O aplicativo sera uma central de agentes para transformar temas, videos e sites em roteiros, analises, exemplos didaticos e prompts PRD completos.

## Problema que resolve
Profissionais precisam transformar ideias soltas, videos e referencias de sites em documentos claros para construcao de produtos digitais, landing pages e aplicativos.

## Publico-alvo
- Criadores de produtos digitais
- Agencias de marketing
- Empreendedores
- Desenvolvedores independentes
- Consultores de IA e automacao

## Funcionalidades principais
- Sidebar com quatro agentes: Criador de Landing Pages, Analise de YouTube, Analise de Sites e Gerador de Prompt Profissional.
- Campos editaveis para tema, links, contexto e instrucoes adicionais.
- Geracao de roteiro por squad especializado.
- Analise estrategica de YouTube e sites.
- Botao para exemplos praticos e didaticos.
- Importacao automatica dos resultados para o gerador PRD.
- Exportacao em TXT, MD e design.md.
- Historico local de resultados.

## Fluxo do usuario
1. Usuario informa o tema da landing page.
2. O Squad gera o roteiro estrategico.
3. Usuario cola link do YouTube e gera analise.
4. Usuario cola link do site e gera analise.
5. Usuario importa os resultados para o Gerador PRD.
6. O sistema gera o prompt profissional final.
7. Usuario exporta o material.

## Requisitos funcionais
- Validar campos obrigatorios.
- Validar URLs.
- Permitir editar todos os resultados.
- Permitir copiar conteudo.
- Permitir exportar conteudo atual em .txt e .md.
- Gerar um design.md com identidade visual, layout e componentes.
- Manter historico local.

## Requisitos nao funcionais
- Interface responsiva para desktop, tablet e mobile.
- Alto contraste e boa legibilidade.
- Estados de erro, vazio e sucesso.
- Performance rapida no carregamento inicial.
- Arquitetura preparada para integrar APIs reais futuramente.

## Telas necessarias
- Tela principal com sidebar e agente ativo.
- Tela/etapa Criador de Landing Pages.
- Tela/etapa Analise de YouTube.
- Tela/etapa Analise de Sites.
- Tela/etapa Gerador de Prompt Profissional.

## Componentes principais
- Sidebar de agentes com status.
- Textareas grandes editaveis.
- Inputs de URL.
- Cards de insights.
- Botoes de gerar, importar, copiar e exportar.
- Historico lateral.
- Toast de feedback.

## Design system sugerido
- Cores: verde petroleo para acao, azul para informacao, cinza claro para fundo, branco para superficies, preto azulado para sidebar.
- Tipografia: sans-serif moderna com titulos fortes e corpo legivel.
- Cards com raio de 8px.
- Layout denso, produtivo e sem aparencia de landing page promocional.

## Stack sugerida
- Frontend: React ou Next.js.
- Estilizacao: Tailwind CSS.
- Componentes: shadcn/ui.
- Icones: Lucide Icons.
- Estado: Zustand ou Context API.
- Backend futuro: Next API Routes ou Node.js.
- Banco futuro: Supabase ou PostgreSQL.

## Criterios de aceite
- O usuario consegue navegar pelos quatro agentes.
- O usuario consegue gerar roteiro de landing page.
- O usuario consegue analisar link de YouTube com validacao.
- O usuario consegue analisar link de site com validacao.
- O usuario consegue gerar exemplos praticos.
- O usuario consegue importar resultados para o PRD.
- O usuario consegue exportar TXT, MD e design.md.
- A interface funciona em desktop e mobile.

## Insumos fornecidos

### Roteiro de landing page
${landing || "Nao informado."}

### Analise do YouTube
${youtube || "Nao informado."}

### Analise do site
${site || "Nao informado."}

### Instrucoes adicionais
${extra}
  `);

  $("prdOutput").value = content;
  state.outputs.promptAgent = content;
  renderInsights("prdInsights", [
    { label: "Documento", value: "PRD" },
    { label: "Fontes", value: [landing, youtube, site].filter(Boolean).length },
    { label: "Export", value: "3 formatos" }
  ]);
  setAgentComplete("promptAgent");
  addHistory("promptAgent", "Prompt PRD profissional", content);
}

function designDoc() {
  const prd = $("prdOutput").value.trim();
  return cleanLines(`
# design.md - Launch Agent Studio

## Identidade visual
- Produto: Launch Agent Studio.
- Personalidade: estrategica, produtiva, moderna e confiavel.
- Interface: aplicativo de trabalho, sem hero promocional.

## Paleta de cores
- Acao primaria: #0e8f83.
- Acao primaria hover: #087168.
- Informacao: #2563eb.
- Fundo: #f5f7fb.
- Sidebar: #111827.
- Texto principal: #162033.
- Texto secundario: #667085.
- Linhas: #d9e1ee.

## Tipografia
- Fonte: Inter ou sans-serif equivalente.
- Titulos: peso 800, alta clareza.
- Corpo: peso 400-600, line-height entre 1.45 e 1.6.

## Layout
- Sidebar fixa no desktop.
- Navegacao por agentes com status.
- Area principal dividida em painel de entrada e painel de resultado.
- Mobile: sidebar no topo e paineis empilhados.

## Componentes
- Sidebar de agentes.
- Cards de insights.
- Textareas editaveis.
- Inputs de URL.
- Selects para objetivo e estilo.
- Botoes primarios, secundarios e icon buttons.
- Toast de feedback.
- Historico de resultados.

## Estados
- Vazio: campos prontos para briefing.
- Loading futuro: botao com estado processando.
- Sucesso: badge de analise gerada.
- Erro: toast com mensagem objetiva.

## Acessibilidade
- Contraste alto.
- Labels associados visualmente aos campos.
- Botoes com texto claro.
- Layout responsivo.
- Foco visivel em inputs.

## PRD base
${prd || "Gere um PRD antes de exportar este arquivo."}
  `);
}

function downloadFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function copyText(content) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(content);
  }
  const textarea = document.createElement("textarea");
  textarea.value = content;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return Promise.resolve();
}

function currentContent() {
  return activeOutputElement().value.trim();
}

function bindEvents() {
  $("generateLandingBtn").addEventListener("click", generateLanding);
  $("analyzeYoutubeBtn").addEventListener("click", analyzeYoutube);
  $("youtubeExamplesBtn").addEventListener("click", youtubeExamples);
  $("analyzeSiteBtn").addEventListener("click", analyzeSite);
  $("siteExamplesBtn").addEventListener("click", siteExamples);
  $("importAllBtn").addEventListener("click", importAll);
  $("generatePrdBtn").addEventListener("click", generatePrd);

  $("copyResultBtn").addEventListener("click", async () => {
    const content = currentContent();
    if (!content) {
      showToast("Nao ha conteudo para copiar.");
      return;
    }
    await copyText(content);
    showToast("Conteudo copiado.");
  });

  $("exportMdBtn").addEventListener("click", () => {
    const content = currentContent();
    if (!content) {
      showToast("Gere algum conteudo antes de exportar.");
      return;
    }
    downloadFile("launch-agent-studio.md", content);
  });

  $("exportTxtBtn").addEventListener("click", () => {
    const content = $("prdOutput").value.trim();
    if (!content) {
      showToast("Gere o PRD antes de exportar TXT.");
      return;
    }
    downloadFile("prompt-prd-profissional.txt", content);
  });

  $("exportDesignBtn").addEventListener("click", () => {
    downloadFile("design.md", designDoc());
  });

  $("clearHistoryBtn").addEventListener("click", () => {
    state.history = [];
    localStorage.removeItem("launchAgentHistory");
    renderHistory();
    showToast("Historico limpo.");
  });
}

function init() {
  renderNav();
  renderHistory();
  bindEvents();
  activateAgent("landingAgent");
  renderInsights("landingInsights", [
    { label: "Briefing", value: "0%" },
    { label: "Squad", value: "Pronto" },
    { label: "Export", value: "MD" }
  ]);
}

init();
