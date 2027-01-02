/* Venera — biblioteca de estudo. Estado local primeiro, servidor a seguir. */

const $ = (s) => document.querySelector(s);
/* A primeira frase de um texto. Vive aqui em cima porque tanto as abas de
   notícias como a de leitura mostram só isto, deixando o corpo para o artigo. */
const primeiraFrase = (texto) => {
  const limpo = String(texto || "").trim();
  const fim = limpo.search(/[.!?](\s|$)/);
  return fim > 0 ? limpo.slice(0, fim + 1) : limpo;
};

/**
 * Escrever num elemento que pode não existir. As folhas do livro e da nota
 * ganharam campos novos: se o app.js chegar antes do index.html — coisa que
 * acontece quando se carregam os ficheiros um a um — o que falta fica por
 * preencher em vez de rebentar a abertura do livro.
 */
const porTexto = (sel, valor) => {
  const el = document.querySelector(sel);
  if (el) el.textContent = valor;
};
const porValor = (sel, valor) => {
  const el = document.querySelector(sel);
  if (el) el.value = valor;
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const DIA = 864e5;
const TIPOS = ["notas", "cartoes", "livros", "areas", "leituras"];

const COR = {
  "financas-geopolitica": "var(--latao)",
  "curso-historia": "var(--rust)",
  "curso-psicologia": "var(--latao)",
  "curso-cultura": "var(--rust)",
  "inteligencia-artificial": "var(--indigo)",
  "curso-linguas": "var(--indigo)",
  "curso-ciencia": "var(--indigo)",
  "curso-uteis": "var(--sobe)",
};
let NOMES = {
  "financas-geopolitica": "Finanças & Geopolítica",
  "curso-historia": "História",
  "curso-psicologia": "Psicologia",
  "curso-cultura": "Cultura Geral",
  "inteligencia-artificial": "Inteligência Artificial",
  "curso-linguas": "Línguas",
  "curso-ciencia": "Ciência",
  "curso-uteis": "Melhoria Pessoal",
};

/**
 * A semana tem sete dias e os cursos passaram a ser sete: um por dia, sempre o
 * mesmo. A ordem desta lista é a ordem da semana — índice 0 é segunda — e é ela
 * que manda no curso do dia, na sigla de cada cartão e na ordem da estante.
 */
const CURSOS = [
  "curso-historia",
  "curso-psicologia",
  "curso-cultura",
  "inteligencia-artificial",
  "curso-linguas",
  "curso-ciencia",
  "curso-uteis",
];
const DIAS_SIGLA = ["SEG", "TER", "QUA", "QUI", "SEX", "SAB", "DOM"];

/* Cada curso são 150 aulas, uma por semana. É o percurso a sério — os temas
   escritos à mão são só o índice do que se quer apanhar pelo caminho. */
const TOTAL_AULAS = 150;

/* A capa de cada curso. São cartazes altos: entram inteiros no topo da página
   do curso, sem corte. */
const CAPA = {
  "curso-historia": "/capa-historia.jpg",
  "curso-psicologia": "/capa-psicologia.jpg",
  "curso-cultura": "/capa-cultura.jpg",
  "inteligencia-artificial": "/capa-ia.jpg",
  "curso-linguas": "/capa-linguas.jpg",
  "curso-ciencia": "/capa-ciencia.jpg",
  "curso-uteis": "/capa-uteis.jpg",
};

/* Cursos que recomeçaram do zero: as aulas publicadas antes desta data são da
   numeração antiga e não pertencem ao percurso atual. Ficam de fora das contas
   e da lista, com um botão para as apagar de vez. */
const RECOMECO = { "inteligencia-artificial": "2026-09-03" };

/* O currículo completo dos sete cursos — as 150 aulas de cada um, mesmo as que
   ainda não saíram. Vive num ficheiro à parte porque são 30 kB que só a página
   do curso precisa; carrega-se uma vez e fica. */
let curriculos = null;
async function carregarCurriculos() {
  if (curriculos) return curriculos;
  try {
    const r = await fetch("/curriculos.json");
    curriculos = r.ok ? await r.json() : {};
  } catch {
    curriculos = {};
  }
  return curriculos;
}

/* "Dia 12 — Uruk e o nascimento da cidade" → 12. */
const numeroAula = (titulo) => {
  const m = /^\s*Dia\s+(\d+)/i.exec(titulo || "");
  return m ? Number(m[1]) : null;
};

/* Concluída quer dizer lida até ao fim, e é a app que o regista quando o
   último capítulo aparece no ecrã. Não há botão para marcar à mão: um percurso
   que se marca sozinho não diz nada a ninguém. */
const chaveAula = (rotina, data) => `${rotina}:${data}`;

/**
 * Quando a aula foi dada por lida, ou 0. Vive na biblioteca e não no aparelho:
 * o id é a própria aula, por isso o iPhone e o iPad escrevem na mesma linha em
 * vez de cada um guardar a sua.
 */
const lidaEm = (rotina, data) => {
  const r = estado.biblioteca.leituras?.[chaveAula(rotina, data)];
  return r && !r.apagado && r.lido ? r.atualizado_em : 0;
};

/* Emoji de cada curso, para quando o tema não disser nada de especial. */
const EMOJI_CURSO = {
  "curso-historia": "🏛️",
  "curso-psicologia": "🧠",
  "curso-cultura": "🌍",
  "inteligencia-artificial": "🤖",
  "curso-linguas": "🗣️",
  "curso-ciencia": "🔬",
  "curso-uteis": "🎯",
};

/**
 * O emoji sai do texto do tema, não de um campo à parte. O sincronizador só
 * guarda o nome e o feito de cada tema, e assim os temas que escreveres à mão
 * também ficam com o seu — sem migração nem mexer no servidor.
 */
const EMOJI_TEMA = [
  // Melhoria Pessoal: o que se faz com as mãos vem primeiro, senão palavras
  // como "medir" ou "corrente" eram apanhadas pelas regras de estudo.
  [/cozinha|receita|refogado|carne|peixe|sopa|caldo|arroz|massa|ovos/i, "🍳"],
  [/motor|travão|pneu|óleo|alternador|obd2|automóvel|roda/i, "🚗"],
  [/elétric|circuito|interruptor|disjuntor|multímetro|lei de ohm/i, "💡"],
  [/canaliza|torneira|sifão|tubagem|desentupir|fuga de água/i, "🔧"],
  [/furar|parede|broca|bucha|martelo|serra|madeira|carpintaria/i, "🔨"],
  [/pintar|tinta|primário|acabamento/i, "🖌️"],
  [/socorros|extintor|fogo|emergênc/i, "🚨"],
  [/\birs\b|imposto|dedução|contrato|seguro/i, "📄"],
  [/palavras?-passe|dois fatores|segurança digital/i, "🔐"],
  [/\bnós\b|nó de|volta do fiel/i, "🪢"],
  [/manutenção de casa|estação do ano/i, "🏠"],

  // História e mundo
  [/guerra|batalha|conflito armado|militar|holocausto/i, "⚔️"],
  [/idade média|feudal|castelo|cruzada/i, "🏰"],
  [/impér|\broma\b|grécia|civilizaç|antiguidade|pré-históri|mesopotâmia|egito/i, "🏺"],
  [/marítim|expansão|descobri|navega/i, "⛵"],
  [/religi|igreja|cren|espiritual|mitolog/i, "🕊️"],

  [/geopolít|direitos humanos|sustentab|europeia|\bonu\b/i, "🌍"],

  // Mente
  [/memória|cérebro|cogni|neuro|atenção|linguagem e pensamento|aprendizagem|condicionamento/i, "🧠"],
  [/decisão|decidir|vieses/i, "🤔"],
  [/emoç|ansiedade|stress|bem-estar|felicidade|motivaç|resiliênc/i, "💗"],
  [/comunica|escuta|persuas|relaciona|influênc/i, "💬"],
  [/hábito|disciplina|rotina/i, "🔁"],
  [/dinheiro|finanç|investi|orçament|economia|poupar/i, "💶"],

  // Cultura e línguas
  [/mapa|geografi|país|capital|oceano|relevo/i, "🗺️"],
  [/pintura|escultura|\barte\b|arquitetura|música|cinema|\bdança\b|teatro/i, "🎨"],
  [/revoluç|reforma|liberal|constitucional|independênc|república|descoloniza/i, "🏴"],
  [/literatura|obras clássicas|poesia|\blivro/i, "📚"],
  [/filosofi|(^|[\s(])ética|moral|pensadores/i, "🏛️"],
  [/gramátic|verbo|vocabulár|pronome|alfabeto|conjug|subjuntivo|artigos/i, "✍️"],
  [/ouvir|rádio|áudio|pronúnc|falar|conversa|cumpriment|perguntar/i, "🎧"],


  // Ciência
  [/físic|mecânica|energia|força|relatividade|quântic|termodinâmic|ótica|ópti|eletromagnet/i, "⚛️"],
  [/químic|molécul|reaç/i, "🧪"],
  [/biolog|célula|celular|genétic|evoluç|espécies|fisiolog/i, "🧬"],
  [/astronom|estrela|galáxi|planeta|cosmolog|buraco negro|universo|sistema solar/i, "🌌"],
  [/geolog|meteorolog|clima|\bterra\b|oceanograf|paleontolog/i, "🌋"],
  [/estatístic|probabilidad|cálculo|álgebra|matemátic|geometria|lógica/i, "📐"],
  [/números|horas|datas|calendário/i, "🔢"],
  [/rede neural|machine learning|deep learning|algoritmo|programaç|\bdados\b/i, "🤖"],
  [/treino|corpo|alimentaç|\bsono\b|recupera/i, "💪"],
  [/tempo|planeamento|prioridade|produtiv|execução/i, "⏱️"],
];
const emojiDoTema = (nome, rotina) =>
  EMOJI_TEMA.find(([re]) => re.test(nome || ""))?.[1] || EMOJI_CURSO[rotina] || "📘";

/**
 * Que aula foi dada por concluída em que dia. Fica só neste telefone: o
 * servidor guarda o percurso — que temas estão feitos — e isto é apenas a
 * marca de "já dei a de hoje", que não vale a pena sincronizar.
 */
const AULAS_FEITAS = "venera:aulas-feitas";
const aulasFeitas = () => {
  try {
    return JSON.parse(localStorage.getItem(AULAS_FEITAS) || "{}");
  } catch {
    return {};
  }
};
const diaDeHoje = () => new Date().toLocaleDateString("sv");
const DIAS_NOME = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
/** O dia da semana de um curso, ou -1 se a rotina não for de curso. */
const diaDoCurso = (rotina) => CURSOS.indexOf(rotina);

/* As rotinas correm de manhã mas a edição só fica no ar às 13h00. Antes disso,
   no próprio dia do curso, o cartão dizia "sem tema por fazer" ou "última aula
   há 21 dias" — que é verdade e não ajuda nada. Passa a dizer que a aula vem a
   caminho. */
const HORA_PUBLICACAO = 13;
const aSairHoje = (rotina) => {
  const agora = new Date();
  if (diaDoCurso(rotina) !== (agora.getDay() + 6) % 7) return false;
  if (agora.getHours() >= HORA_PUBLICACAO) return false;
  // As edições são datadas em UTC, como o publicar.sh as grava.
  const hoje = agora.toISOString().slice(0, 10);
  return !(estado.cursos || []).some((c) => c.rotina === rotina && c.data === hoje);
};

/* --------------------------------------------------------------- estado --- */

const guardado = (chave, valorInicial) => {
  try {
    return JSON.parse(localStorage.getItem(chave)) ?? valorInicial;
  } catch {
    return valorInicial;
  }
};

const estado = {
  chave: localStorage.getItem("venera:chave") || "",
  biblioteca: guardado("venera:biblioteca", { notas: {}, cartoes: {}, livros: {}, areas: {} }),
  sujos: new Set(guardado("venera:sujos", [])),
  desde: guardado("venera:desde", 0),
  vista: "estante",
  edicaoAberta: null,
  fila: [],
  cartaoAtual: null,
  versoVisivel: false,
  focoGeo: null, // índice do acontecimento escolhido no mapa
};

// Quem já usava a app tem uma biblioteca gravada sem a gaveta dos livros.
for (const tipo of TIPOS) estado.biblioteca[tipo] ||= {};

function gravarLocal() {
  try {
    localStorage.setItem("venera:biblioteca", JSON.stringify(estado.biblioteca));
    localStorage.setItem("venera:sujos", JSON.stringify([...estado.sujos]));
    localStorage.setItem("venera:desde", JSON.stringify(estado.desde));
  } catch {
    // Espaço esgotado — as fotografias das capas são o que mais pesa. O que
    // está em memória continua a valer e a sincronização leva-o para o
    // servidor; rebentar aqui deixava a app a meio de uma edição.
    marcarEstado("sem espaço local", "offline");
  }
}

/** Marca um item como alterado: carimba a hora, grava e agenda sincronização. */
function alterar(tipo, item) {
  item.atualizado_em = Date.now();
  estado.biblioteca[tipo][item.id] = item;
  estado.sujos.add(`${tipo}:${item.id}`);
  gravarLocal();
  agendarSync();
}

const vivos = (tipo) => Object.values(estado.biblioteca[tipo]).filter((i) => !i.apagado);

/* -------------------------------------------------------------- desfazer ---

   Apagar nunca deitou nada fora: o item fica com `apagado: true` e continua no
   servidor. Faltava a porta de saída. Guarda-se a pilha das últimas remoções e
   o botão do topo devolve-as, da mais recente para a mais antiga. A pilha vive
   no aparelho, para sobreviver a fechar e reabrir a app. */

const DESFAZER_MAX = 12;
const DESFAZER_VALIDADE = 24 * 60 * 60 * 1000; // passado um dia já não é engano
const NOME_TIPO = { notas: "nota", cartoes: "cartão", livros: "livro", areas: "área" };

let pilhaDesfazer = guardado("venera:desfazer", []).filter(
  (m) => m && Date.now() - (m.quando || 0) < DESFAZER_VALIDADE
);

function gravarDesfazer() {
  try {
    localStorage.setItem("venera:desfazer", JSON.stringify(pilhaDesfazer));
  } catch {
    // sem espaço: a pilha em memória continua a servir esta sessão
  }
  mostrarBotaoDesfazer();
}

function mostrarBotaoDesfazer() {
  const botao = $("#btn-desfazer");
  if (!botao) return;
  const ultimo = pilhaDesfazer[pilhaDesfazer.length - 1];
  botao.dataset.vazio = ultimo ? "nao" : "sim";
  botao.disabled = !ultimo;
  if (!ultimo) {
    botao.title = "Nada para repor";
    return botao.setAttribute("aria-label", "Nada para repor");
  }
  const nome = `${NOME_TIPO[ultimo.tipo] || "item"}${ultimo.rotulo ? `: ${ultimo.rotulo}` : ""}`;
  botao.title = `Repor ${nome}`;
  botao.setAttribute("aria-label", `Repor ${nome}`);
}

/** Todo o apagar feito à mão passa por aqui, para deixar rasto. */
function apagarItem(tipo, item, rotulo) {
  item.apagado = true;
  alterar(tipo, item);
  pilhaDesfazer.push({
    tipo,
    id: item.id,
    quando: Date.now(),
    rotulo: String(rotulo || "").trim().slice(0, 48),
  });
  if (pilhaDesfazer.length > DESFAZER_MAX) pilhaDesfazer.shift();
  gravarDesfazer();
}

function desfazerApagar() {
  const marca = pilhaDesfazer.pop();
  gravarDesfazer();
  if (!marca) return;
  const item = estado.biblioteca[marca.tipo]?.[marca.id];
  if (!item) return marcarEstado("já não existe", "offline");
  item.apagado = false;
  alterar(marca.tipo, item);
  marcarEstado("reposto", "ligado");
  if (marca.tipo === "notas") desenharNotas();
  if (marca.tipo === "cartoes") {
    contarRevisao();
    if (estado.vista === "revisao") desenharRevisao();
  }
  if (marca.tipo === "livros") desenharLivros();
  if (marca.tipo === "areas") desenharAprendizagem();
}

/* ------------------------------------------------------------------ rede --- */

function marcarEstado(texto, tipo) {
  const alvo = $("#estado");
  alvo.textContent = texto;
  alvo.dataset.estado = tipo;
  // O ponto vive agora no canto do botão de atualizar.
  $("#btn-atualizar")?.setAttribute("data-rede", tipo);
}

async function api(caminho, opcoes = {}) {
  const resposta = await fetch(caminho, {
    ...opcoes,
    headers: {
      Authorization: `Bearer ${estado.chave}`,
      ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
      ...opcoes.headers,
    },
  });
  if (resposta.status === 401) {
    localStorage.removeItem("venera:chave");
    estado.chave = "";
    irPara("chave");
    throw new Error("chave recusada");
  }
  if (!resposta.ok) throw new Error(`http ${resposta.status}`);
  return resposta.json();
}

let temporizador;
function agendarSync() {
  clearTimeout(temporizador);
  temporizador = setTimeout(sincronizar, 1200);
}

/**
 * O botão do topo: sincroniza e volta a pedir a edição, em vez de esperar pelo
 * temporizador. A seta roda enquanto isso acontece e, no fim, fica um visto ou
 * um alerta durante um segundo e meio — girar e voltar ao normal não dizia se
 * tinha corrido bem. Dois toques seguidos não fazem dois pedidos.
 */
let aAtualizar = false;

function faseAtualizar(fase, segundos = 1.6) {
  const botao = $("#btn-atualizar");
  if (!botao) return;
  botao.dataset.fase = fase;
  clearTimeout(botao._voltar);
  if (fase === "feito" || fase === "falhou") {
    botao._voltar = setTimeout(() => { botao.dataset.fase = ""; }, segundos * 1000);
  }
}

/** Põe no botão a hora da última atualização, para quem carrega saber se vale. */
function tituloAtualizar() {
  const botao = $("#btn-atualizar");
  if (!botao) return;
  const ultima = Number(localStorage.getItem("venera:ultima-atualizacao")) || 0;
  if (!ultima) {
    botao.title = "Atualizar agora";
    return botao.setAttribute("aria-label", "Atualizar");
  }
  const min = Math.round((Date.now() - ultima) / 60000);
  const quando =
    min < 1 ? "agora mesmo" : min < 60 ? `há ${min} min` : min < 1440 ? `há ${Math.round(min / 60)} h` : `há ${Math.round(min / 1440)} dias`;
  botao.title = `Atualizar agora — última ${quando}`;
  botao.setAttribute("aria-label", `Atualizar. Última atualização ${quando}`);
}

async function atualizarTudo() {
  if (aAtualizar) return; // já vai a caminho: o segundo toque não repete o pedido
  const botao = $("#btn-atualizar");
  if (!navigator.onLine) {
    marcarEstado("offline", "offline");
    return faseAtualizar("falhou");
  }
  aAtualizar = true;
  botao.disabled = true;
  botao.setAttribute("aria-busy", "true");
  faseAtualizar("gira");
  let correu = true;
  try {
    cacheEstante = { quando: 0, dados: null }; // força ir buscar de novo
    await sincronizar();
    // sincronizar() engole os próprios erros; o estado é que diz como acabou.
    correu = $("#estado").dataset.estado === "ligado";
    if (ROTINA_DO_MODULO[estado.vista]) await carregarModulo(ROTINA_DO_MODULO[estado.vista]);
  } catch {
    correu = false;
  } finally {
    aAtualizar = false;
    botao.disabled = false;
    botao.removeAttribute("aria-busy");
    if (correu) localStorage.setItem("venera:ultima-atualizacao", Date.now());
    tituloAtualizar();
    faseAtualizar(correu ? "feito" : "falhou");
  }
}

async function sincronizar() {
  if (!estado.chave) return;
  if (!navigator.onLine) return marcarEstado("offline", "offline");

  marcarEstado("a sincronizar", "a-sincronizar");
  // Dos TIPOS, não escrito à mão: um tipo novo esquecido aqui sincronizava
  // para baixo e nunca para cima, e isso não dá erro nenhum.
  const porEnviar = Object.fromEntries(TIPOS.map((t) => [t, []]));
  for (const marca of estado.sujos) {
    const [tipo, item] = marca.split(":");
    const dados = estado.biblioteca[tipo]?.[item];
    if (dados) porEnviar[tipo].push(dados);
  }

  try {
    const r = await api("/api/sync", {
      method: "POST",
      body: JSON.stringify({ desde: estado.desde, ...porEnviar }),
    });
    for (const tipo of TIPOS) {
      for (const vindo of r[tipo] || []) {
        const atual = estado.biblioteca[tipo][vindo.id];
        if (!atual || vindo.atualizado_em > atual.atualizado_em) {
          estado.biblioteca[tipo][vindo.id] = vindo;
        }
      }
    }
    estado.sujos.clear();
    estado.desde = r.agora;
    gravarLocal();
    marcarEstado("guardado", "ligado");
    contarRevisao();
    if (estado.vista === "notas") desenharNotas();
  } catch (erro) {
    marcarEstado(navigator.onLine ? "por guardar" : "offline", "offline");
  }
}

/* ----------------------------------------------------------------- rotas --- */

const VISTAS = [
  "chave",
  "noticias",
  "aprendizagem",
  "leitura",
  "notas",
  "revisao",
  "definicoes",
  "edicao",
  "artigo",
  "curso",
];

/** Cada rotina tem o seu módulo: as edições deixaram de partilhar uma estante. */
const MODULO = {
  "financas-geopolitica": "noticias",
  ...Object.fromEntries(CURSOS.map((r) => [r, "aprendizagem"])),
};
const ROTINA_DO_MODULO = { noticias: "financas-geopolitica", aprendizagem: "inteligencia-artificial" };

/**
 * Navegar é duas coisas: mostrar a vista e deixar rasto no histórico. O rasto
 * é o que faz o gesto de voltar do telemóvel recuar dentro da app em vez de a
 * fechar — antes disto, sair de um artigo era impossível sem tocar no rodapé.
 */
const posicoes = {};

function irPara(vista, ...args) {
  if (estado.vista) posicoes[estado.vista] = window.scrollY;
  const dados = { venera: true, vista, args };
  // A primeira navegação substitui a entrada em branco; as seguintes empilham.
  // Repetir a mesma vista também substitui, senão o histórico enchia-se de cópias.
  if (history.state?.venera && !(history.state.vista === vista && !args.length)) {
    history.pushState(dados, "");
  } else {
    history.replaceState(dados, "");
  }
  mostrar(vista, args);
}

window.addEventListener("popstate", (evento) => {
  const dados = evento.state;
  if (!dados?.venera) return; // já não é nosso: deixa o browser fazer o que quer
  mostrar(dados.vista, dados.args || [], true);
});

function mostrar(vista, args = [], restaurar = false) {
  if (estado.vista && estado.vista !== vista) posicoes[estado.vista] = window.scrollY;
  estado.vista = vista;
  VISTAS.forEach((v) => {
    const alvo = $(`#v-${v}`);
    if (alvo) alvo.dataset.ativa = v === vista ? "sim" : "nao";
  });
  document.querySelectorAll(".aba").forEach((aba) => {
    const ativa =
      aba.dataset.ir === vista ||
      ((vista === "edicao" || vista === "artigo") && aba.dataset.ir === (estado.moduloOrigem || "noticias"));
    aba.setAttribute("aria-current", ativa ? "page" : "false");
  });
  // A voltar, recupera-se o sítio onde se ia; a entrar de novo, começa-se em cima.
  const alvoScroll = restaurar ? posicoes[vista] || 0 : 0;
  window.scrollTo({ top: alvoScroll, behavior: "instant" });

  if (ROTINA_DO_MODULO[vista]) carregarModulo(ROTINA_DO_MODULO[vista]);
  if (vista === "leitura") desenharLivros();
  if (vista === "notas") { desenharQuote(); desenharNotas(); }
  if (vista === "revisao") comecarRevisao();
  if (vista === "definicoes") desenharDefinicoes();
  if (vista === "curso") desenharCurso(...args);
  if (vista === "edicao") abrirEdicao(...args);
  if (vista === "artigo") abrirArtigo(...args);

  // O conteúdo de algumas vistas só chega depois do pedido à rede, e nessa altura
  // a página ainda não tem altura para lá chegar. Duas tentativas resolvem.
  if (alvoScroll) {
    requestAnimationFrame(() => window.scrollTo({ top: alvoScroll, behavior: "instant" }));
    setTimeout(() => window.scrollTo({ top: alvoScroll, behavior: "instant" }), 300);
  }
}

/* --------------------------------------------------------------- estante --- */

const dataCurta = (iso) => {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
};

const porExtenso = (iso) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("pt-PT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** Um pedido serve os dois módulos; sem isto trocar de aba refazia tudo. */
let cacheEstante = { quando: 0, dados: null };

async function buscarEstante() {
  if (cacheEstante.dados && Date.now() - cacheEstante.quando < 30000) return cacheEstante.dados;
  const [estanteDados, feed] = await Promise.all([api("/api/estante"), api("/api/feed")]);
  cacheEstante = { quando: Date.now(), dados: { estanteDados, feed } };
  return cacheEstante.dados;
}

async function carregarModulo(rotina) {
  const modulo = MODULO[rotina];
  try {
    const { estanteDados, feed } = await buscarEstante();
    NOMES = estanteDados.rotinas || NOMES;
    marcarEstado("guardado", "ligado");
    // Na aprendizagem não há uma rotina, há sete: a estante e o arquivo juntam-nas.
    const daVista = (r) => (modulo === "aprendizagem" ? MODULO[r] === "aprendizagem" : r === rotina);
    desenharEstante(estanteDados.lombadas.filter((l) => daVista(l.rotina)), modulo);
    desenharDossies(feed.edicoes.filter((e) => daVista(e.rotina)), rotina, modulo);
    if (modulo === "aprendizagem") {
      // A aula mais recente de cada curso, pela ordem em que os cursos vivem.
      estado.cursos = CURSOS.map((r) => feed.edicoes.find((e) => e.rotina === r)).filter(Boolean);
      // Todas as aulas publicadas, não só a última: é daqui que sai o "aula N
      // de 150" de cada cartão.
      estado.lombadas = estanteDados.lombadas;
      estado.edicaoCurso = feed.edicoes.find((e) => e.rotina === rotina) || null;
      // O cabeçalho é a data de hoje, não a da última aula: a página é de hoje,
      // a aula é que pode ser velha — e isso já se diz no cartão dela.
      const agora = new Date();
      $("#data-aprendizagem").textContent = porExtenso(agora.toISOString().slice(0, 10));
      $("#dia-aprendizagem").textContent = agora.toLocaleDateString("pt-PT", { weekday: "long" });
      desenharAprendizagem();
    }

    if (modulo === "noticias") {
      const hoje = feed.edicoes.find((e) => e.rotina === rotina);
      estado.edicaoNoticias = hoje || null;
      const dataMostrar = hoje?.data || estanteDados.lombadas.find((l) => l.rotina === rotina)?.data;
      if (dataMostrar) {
        const hojeIso = dataMostrar;
        $("#data-noticias-dia").textContent = porExtenso(hojeIso);
        $("#data-noticias-semana").textContent = new Date(hojeIso + "T12:00:00Z")
          .toLocaleDateString("pt-PT", { weekday: "long" });
      }
      desenharNoticias();
      api(`/api/historico/${rotina}`)
        .then((h) => {
          estado.historico = h.series;
          desenharNoticias();
        })
        .catch(() => {});
      const primeira = estanteDados.lombadas.find((l) => l.rotina === rotina);
      if (primeira) mostrarResumoDoDia(rotina, primeira.data);
    }
  } catch {
    marcarEstado(navigator.onLine ? "sem ligação" : "offline", "offline");
    if (!$(`#estante-${modulo}`).children.length) {
      $(`#dossies-${modulo}`).innerHTML = vazio(
        "Não foi possível carregar",
        "Verifica a ligação. O que já leste continua disponível offline."
      );
    }
  }
}

const vazio = (titulo, texto, botao = "") =>
  `<div class="vazio"><strong>${esc(titulo)}</strong><p>${esc(texto)}</p>${botao}</div>`;

const porExtensoComDia = (iso) => {
  const d = new Date(iso + "T12:00:00Z");
  const dia = d.toLocaleDateString("pt-PT", { weekday: "long" });
  return `${porExtenso(iso)} · ${dia}`;
};

/* --------------------------------------------------------------- artigo --- */

/** "há 2 horas". Sem hora no item, cai para a data da edição. */
function haQuanto(item, edicao) {
  const quando = item.publicado_em ? Date.parse(item.publicado_em) : null;
  if (!Number.isFinite(quando)) return porExtenso(edicao.data);
  const minutos = Math.max(0, Math.round((Date.now() - quando) / 60000));
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `há ${horas}h`;
  return porExtenso(edicao.data);
}


function abrirArtigo(indice) {
  const edicao = estado.edicaoNoticias;
  if (!edicao) return irPara("noticias");
  const item = edicao.itens[indice];
  if (!item) return irPara("noticias");

  estado.artigoIndice = indice;
  $("#artigo-seccao").textContent = item.rubrica || "Tema";

  const partes = String(item.texto).split(/Porque interessa:\s*/i);
  const paragrafos = partes[0].trim().split(/\n{2,}/).filter(Boolean);
  const entrada = paragrafos.shift() || "";
  const porque = partes[1]?.trim().replace(/^./, (c) => c.toUpperCase());
  const marcada = vivos("notas").some((n) => n.origem?.chave === chaveItem(item));
  $("#artigo-marcar").setAttribute("aria-pressed", marcada);


  $("#artigo-corpo").innerHTML = `
    <p class="etiqueta">
      <span class="selo">${esc(item.rubrica || "Tema")}</span>
      <span class="quando">· ${esc(haQuanto(item, edicao))}</span>
    </p>
    <h1>${esc(item.titulo)}</h1>
    <p class="entrada">${esc(entrada)}</p>

    ${(() => {
      // Só quando não há fotografia própria: a foto do Commons manda sempre.
      if (item.imagem) return "";
      const empresa = empresaDe(item.titulo, item.rubrica);
      if (!empresa) return "";
      return `<div class="cartao-empresa">
        <span class="logo">
          <img src="https://www.google.com/s2/favicons?domain=${esc(empresa.dominio)}&sz=128"
               alt="" loading="lazy" decoding="async"
               onerror="this.closest('.cartao-empresa')?.remove()">
        </span>
        <span class="quem">
          <b>${esc(empresa.nome)}</b>
          ${empresa.ticker ? `<i>${esc(empresa.ticker)}</i>` : ""}
        </span>
      </div>`;
    })()}

    ${
      item.imagem
        ? `<figure class="foto-artigo">
             <img src="${esc(item.imagem.url)}" alt="" loading="lazy" decoding="async">
             <figcaption>${esc(item.imagem.credito)}</figcaption>
           </figure>`
        : ""
    }

    ${
      item.pontos
        ? `<section class="resumo-rapido">
             <p class="cabeca rotulo">
               <svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>
               Resumo rápido
             </p>
             <ol>${item.pontos.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
           </section>`
        : ""
    }

    <div class="corpo">${paragrafos.map((p) => `<p>${esc(p)}</p>`).join("")}</div>

    ${porque ? `<div class="porque" style="--marcador:${COR[edicao.rotina]}"><b>Porque interessa</b>${esc(porque)}</div>` : ""}

    <div class="fontes">${item.fontes
      .map(
        (f) =>
          `<a class="fonte" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.titulo)} ↗</a>`
      )
      .join("")}</div>`;

  const passo = (i, rotulo, alinhar) => {
    const outro = edicao.itens[i];
    return `<button data-passo="${i}" ${outro ? "" : "disabled"} style="text-align:${alinhar}">
      <span class="rotulo">${rotulo}</span>
      <span class="t">${outro ? esc(outro.titulo.slice(0, 34)) + (outro.titulo.length > 34 ? "…" : "") : "—"}</span>
    </button>`;
  };
  $("#artigo-passos").innerHTML = passo(indice - 1, "‹ Anterior", "left") + passo(indice + 1, "Próxima ›", "right");

  window.scrollTo({ top: 0, behavior: "instant" });
}

$("#artigo-voltar").addEventListener("click", () => irPara("noticias"));

$("#artigo-marcar").addEventListener("click", () => {
  const edicao = estado.edicaoNoticias;
  const item = edicao?.itens[estado.artigoIndice];
  if (!item) return;
  alternarNota(item, edicao);
  abrirArtigo(estado.artigoIndice);
});

$("#artigo-partilhar").addEventListener("click", async () => {
  const item = estado.edicaoNoticias?.itens[estado.artigoIndice];
  if (!item) return;
  const texto = `${item.titulo}\n\n${item.fontes?.[0]?.url || ""}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: item.titulo, text: texto });
    } catch {
      /* cancelado */
    }
  } else {
    navigator.clipboard?.writeText(texto);
  }
});

$("#artigo-passos").addEventListener("click", (e) => {
  const passo = e.target.closest("[data-passo]");
  if (passo && !passo.disabled) abrirArtigo(Number(passo.dataset.passo));
});

/* -------------------------------------------------------------- notícias --- */

/** Linha do percurso do índice. Com menos de dois dias não se desenha nada. */
function faisca(pontos, sinal) {
  if (!pontos || pontos.length < 3) return "";
  const niveis = pontos.map((p) => p.nivel);
  const min = Math.min(...niveis);
  const alcance = Math.max(...niveis) - min || 1;
  // Margem de 2 em cada lado: encostado à borda, metade do traço ficava cortada.
  const d = niveis
    .map((n, i) => {
      const x = 2 + (i / (niveis.length - 1)) * 96;
      const y = 23 - ((n - min) / alcance) * 20;
      return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  // non-scaling-stroke: sem isto o esticar horizontal deformava a espessura.
  return `<svg class="faisca" data-sinal="${sinal}" viewBox="0 0 100 26" preserveAspectRatio="none">
    <path d="${d}" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

/**
 * A que metade pertence o item. O campo "modulo" manda; as edições antigas não
 * o trazem, e para essas resta olhar para a rubrica.
 */
const REGIOES = /geopol|m[ée]dio oriente|europa|[áa]sia|am[ée]ricas|áfrica|africa/i;
const E_GEO = (item) =>
  item.modulo ? item.modulo === "geopolitica" : REGIOES.test(item.rubrica || "");

/* ------------------------------------------------------------ mapa do mundo --- */

/**
 * O mapa é uma fotografia: public/mapa-mundo.jpg, uma composição de satélite
 * equirretangular recortada entre os 82°N e os 60°S — fora fica só calote, onde
 * não há acontecimentos. As legendas gravadas na imagem original (nomes de
 * continentes e graus) foram apagadas antes de a meter na app.
 */
const MAPA_LAT_TOPO = 82;
const MAPA_LAT_BASE = -60;
const MAPA_LARG = 360;
/* A altura de desenho é maior do que a proporção real: o mapa fica mais alto no
   ecrã, que é o que se quer num telemóvel, ao custo de esticar as latitudes. */
const MAPA_ALT = 172;
const MAPA_ESCALA_Y = MAPA_ALT / (MAPA_LAT_TOPO - MAPA_LAT_BASE);

/* Os nomes dos continentes vinham gravados na fotografia e ficavam ilegíveis ao
   tamanho do telemóvel. Voltam como texto do próprio mapa: nítidos em qualquer
   ampliação e na tipografia da app. */
const CONTINENTES = [
  ["América do Norte", 48, -102],
  ["América do Sul", -20, -60],
  ["Europa", 57, 26],
  ["África", 6, 18],
  ["Ásia", 48, 96],
  ["Oceânia", -27, 134],
];

/** Projeção equirretangular: longitude para x, latitude para y. */
const projX = (lon) => lon + 180;
const projY = (lat) => (MAPA_LAT_TOPO - lat) * MAPA_ESCALA_Y;

/* Onde pousar o ponto de cada país. Centróides aproximados — a capital exata não
   mudava nada a esta escala. */
const COORD = {
  US: [38.5, -96], CN: [34, 104], RU: [58, 68], UA: [49, 31.5], IR: [32.5, 53.5],
  IL: [31.5, 34.9], PS: [31.5, 34.5], TW: [23.7, 121], JP: [36.5, 138], KP: [40, 127],
  KR: [36.5, 127.8], IN: [22.5, 79], TR: [39, 35.5], SA: [23.5, 45], AE: [24, 54],
  QA: [25.3, 51.2], YE: [15.5, 47.5], LB: [33.9, 35.9], SY: [35, 38.5], IQ: [33, 43.5],
  EG: [26.5, 30], VE: [7, -66], BR: [-10, -52], MX: [23.5, -102], CA: [56, -100],
  GB: [53, -2], DE: [51, 10.5], FR: [46.5, 2.5], IT: [42.8, 12.8], ES: [40, -3.5],
  PT: [39.5, -8], NL: [52.2, 5.5], PL: [52, 19.5], GR: [39, 22.5], NO: [62, 10],
  SE: [62, 15.5], CH: [46.8, 8.2], BY: [53.5, 28], HU: [47, 19.5], RO: [45.8, 25],
  RS: [44, 20.8], NG: [9.5, 8], ZA: [-29, 24.5], DZ: [28, 2.5], LY: [27, 17],
  SD: [15.5, 30], ET: [9, 39.5], MA: [31.8, -6.5], PK: [30, 69.5], AF: [34, 66],
  ID: [-2, 118], VN: [16, 106], PH: [12.5, 122], TH: [15, 101], AU: [-25, 134],
  AR: [-35, -64], CL: [-35, -71], CO: [4, -73], PE: [-10, -76], KZ: [48, 67],
  AZ: [40.3, 47.7], AM: [40.2, 45], SG: [1.35, 103.8], MY: [4, 102], EU: [50.5, 5],
};

const NOME_PAIS = {
  US: "Estados Unidos", CN: "China", RU: "Rússia", UA: "Ucrânia", IR: "Irão",
  IL: "Israel", PS: "Palestina", TW: "Taiwan", JP: "Japão", KP: "Coreia do Norte",
  KR: "Coreia do Sul", IN: "Índia", TR: "Turquia", SA: "Arábia Saudita",
  AE: "Emirados", QA: "Catar", YE: "Iémen", LB: "Líbano", SY: "Síria", IQ: "Iraque",
  EG: "Egito", VE: "Venezuela", BR: "Brasil", MX: "México", CA: "Canadá",
  GB: "Reino Unido", DE: "Alemanha", FR: "França", IT: "Itália", ES: "Espanha",
  PT: "Portugal", NL: "Países Baixos", PL: "Polónia", GR: "Grécia", NO: "Noruega",
  SE: "Suécia", CH: "Suíça", BY: "Bielorrússia", HU: "Hungria", RO: "Roménia",
  RS: "Sérvia", NG: "Nigéria", ZA: "África do Sul", DZ: "Argélia", LY: "Líbia",
  SD: "Sudão", ET: "Etiópia", MA: "Marrocos", PK: "Paquistão", AF: "Afeganistão",
  ID: "Indonésia", VN: "Vietname", PH: "Filipinas", TH: "Tailândia", AU: "Austrália",
  AR: "Argentina", CL: "Chile", CO: "Colômbia", PE: "Peru", KZ: "Cazaquistão",
  AZ: "Azerbaijão", AM: "Arménia", SG: "Singapura", MY: "Malásia", EU: "União Europeia",
};

/* --------------------------------------------------------------- empresas --- */

/**
 * Os temas de mercado não trazem fotografia — e uma fotografia genérica de bolsa
 * não diz nada. O que diz é o logótipo de quem está em causa, por isso lê-se a
 * empresa no título e mostra-se a marca no topo do artigo.
 */
const EMPRESAS = [
  ["NVIDIA", "NVDA", /\bnvidia\b|\bnvda\b/i, "nvidia.com"],
  ["Broadcom", "AVGO", /\bbroadcom\b|\bavgo\b/i, "broadcom.com"],
  ["Amazon", "AMZN", /\bamazon\b|\bamzn\b|\baws\b/i, "amazon.com"],
  ["IREN", "IREN", /\biren\b|iris energy/i, "iren.com"],
  ["Rocket Lab", "RKLB", /rocket lab|\brklb\b/i, "rocketlabusa.com"],
  ["Nebius", "NBIS", /\bnebius\b|\bnbis\b/i, "nebius.com"],
  ["Microsoft", "MSFT", /\bmicrosoft\b|\bmsft\b|\bazure\b/i, "microsoft.com"],
  ["Apple", "AAPL", /\bapple\b|\baapl\b/i, "apple.com"],
  ["Alphabet", "GOOGL", /\balphabet\b|\bgoogle\b|\bgoogl\b/i, "abc.xyz"],
  ["Meta", "META", /\bmeta platforms\b|\bmeta\b(?! descrit)|\bfacebook\b/i, "meta.com"],
  ["Tesla", "TSLA", /\btesla\b|\btsla\b/i, "tesla.com"],
  ["AMD", "AMD", /\bamd\b|advanced micro/i, "amd.com"],
  ["Intel", "INTC", /\bintel\b|\bintc\b/i, "intel.com"],
  ["TSMC", "TSM", /\btsmc\b|taiwan semiconductor/i, "tsmc.com"],
  ["ASML", "ASML", /\basml\b/i, "asml.com"],
  ["Palantir", "PLTR", /\bpalantir\b|\bpltr\b/i, "palantir.com"],
  ["Oracle", "ORCL", /\boracle\b|\borcl\b/i, "oracle.com"],
  ["Micron", "MU", /\bmicron\b/i, "micron.com"],
  ["Marvell", "MRVL", /\bmarvell\b|\bmrvl\b/i, "marvell.com"],
  ["Qualcomm", "QCOM", /\bqualcomm\b|\bqcom\b/i, "qualcomm.com"],
  ["Arm", "ARM", /\barm holdings\b/i, "arm.com"],
  ["Super Micro", "SMCI", /super micro|\bsmci\b/i, "supermicro.com"],
  ["Vertiv", "VRT", /\bvertiv\b/i, "vertiv.com"],
  ["Coinbase", "COIN", /\bcoinbase\b/i, "coinbase.com"],
  ["Strategy", "MSTR", /\bmicrostrategy\b|\bmstr\b/i, "strategy.com"],
  ["Netflix", "NFLX", /\bnetflix\b|\bnflx\b/i, "netflix.com"],
  ["Walmart", "WMT", /\bwalmart\b|\bwmt\b/i, "walmart.com"],
  ["Salesforce", "CRM", /\bsalesforce\b/i, "salesforce.com"],
  ["Adobe", "ADBE", /\badobe\b/i, "adobe.com"],
  ["Uber", "UBER", /\buber\b/i, "uber.com"],
  ["Boeing", "BA", /\bboeing\b/i, "boeing.com"],
  ["ExxonMobil", "XOM", /\bexxon\b/i, "exxonmobil.com"],
  ["Chevron", "CVX", /\bchevron\b/i, "chevron.com"],
  ["Shell", "SHEL", /\bshell\b/i, "shell.com"],
  ["JPMorgan", "JPM", /\bjpmorgan\b|\bjp morgan\b/i, "jpmorganchase.com"],
  ["Goldman Sachs", "GS", /goldman sachs/i, "goldmansachs.com"],
  ["Berkshire", "BRK", /\bberkshire\b/i, "berkshirehathaway.com"],
  ["OpenAI", "", /\bopenai\b|\bchatgpt\b/i, "openai.com"],
  ["Anthropic", "", /\banthropic\b|\bclaude\b/i, "anthropic.com"],
  ["Reserva Federal", "", /reserva federal|\bfed\b|\bfomc\b/i, "federalreserve.gov"],
  ["BCE", "", /\bbce\b|banco central europeu/i, "ecb.europa.eu"],
  ["Bitcoin", "BTC", /\bbitcoin\b|\bbtc\b/i, "bitcoin.org"],
  ["Ethereum", "ETH", /\bethereum\b|\beth\b/i, "ethereum.org"],
];

function empresaDe(...textos) {
  const alvo = textos.filter(Boolean).join(" ");
  if (!alvo) return null;
  for (const [nome, ticker, padrao, dominio] of EMPRESAS)
    if (padrao.test(alvo)) return { nome, ticker, dominio };
  return null;
}

/* --------------------------------------------------------------- bandeiras --- */

/**
 * Nem toda a edição traz foto: as antigas não trazem nenhuma e o Commons às
 * vezes não devolve nada. Nesses casos lê-se o país no título e desenha-se a
 * bandeira. São emojis de indicador regional — o telemóvel e o Mac desenham-nas
 * como imagem, não gastam pedido nenhum e funcionam sem rede.
 */
const PAISES = [
  ["US", /\beua\b|estados unidos|washington|casa branca|reserva federal|\bfed\b|wall street/i],
  ["CN", /\bchina\b|chin[êe]s|pequim|xi jinping/i],
  ["RU", /\br[úu]ssia\b|russo|moscovo|kremlin|putin/i],
  ["UA", /ucr[âa]nia|ucraniano|kiev|zelensky/i],
  ["IR", /\bir[ãa]o\b|iraniano|teer[ãa]o|ormuz/i],
  ["IL", /israel|israelita|telavive|netanyahu/i],
  ["PS", /gaza|palestin|cisjord[âa]nia|hamas/i],
  ["TW", /taiwan|formosa|tsmc/i],
  ["JP", /jap[ãa]o|japon[êe]s|t[óo]quio|banco do jap[ãa]o/i],
  ["KP", /coreia do norte|norte-coreano|pyongyang/i],
  ["KR", /coreia do sul|sul-coreano|seul|samsung/i],
  ["IN", /[íi]ndia\b|indiano|nova deli/i],
  ["TR", /turquia|turco|ancara|erdogan/i],
  ["SA", /ar[áa]bia saudita|saudita|riade|\bopep\b/i],
  ["AE", /emirados|dubai|abu dhabi/i],
  ["QA", /\bcatar\b|\bqatar\b|\bdoha\b/i],
  ["YE", /i[ée]men|houthi|mar vermelho/i],
  ["LB", /l[íi]bano|libanês|beirute|hezbollah/i],
  ["SY", /\bs[íi]ria\b|damasco/i],
  ["IQ", /iraque|bagdade/i],
  ["EG", /\begito\b|\bcairo\b|\bsuez\b/i],
  ["VE", /venezuela|caracas|maduro/i],
  ["BR", /brasil|bras[íi]lia|petrobras/i],
  ["MX", /m[ée]xico|cidade do m[ée]xico/i],
  ["CA", /canad[áa]|otava/i],
  ["GB", /reino unido|brit[âa]nico|londres|inglaterra|banco de inglaterra/i],
  ["DE", /alemanha|alem[ãa]o|berlim|bundesbank/i],
  ["FR", /fran[çc]a|franc[êe]s|paris/i],
  ["IT", /it[áa]lia|italiano|\broma\b/i],
  ["ES", /espanha|espanhol|madrid/i],
  ["PT", /portugal|portugu[êe]s|lisboa/i],
  ["NL", /pa[íi]ses baixos|holanda|amesterd[ãa]o|\basml\b/i],
  ["PL", /pol[óo]nia|vars[óo]via/i],
  ["GR", /gr[ée]cia|atenas/i],
  ["NO", /noruega|\boslo\b/i],
  ["SE", /su[ée]cia|estocolmo/i],
  ["CH", /su[íi][çc]a|zurique|\bberna\b/i],
  ["BY", /bielorr[úu]ssia|minsk/i],
  ["HU", /hungria|budapeste|orb[áa]n/i],
  ["RO", /rom[ée]nia|bucareste/i],
  ["RS", /s[ée]rvia|belgrado/i],
  ["NG", /nig[ée]ria|abuja|lagos/i],
  ["ZA", /[áa]frica do sul|joanesburgo|pret[óo]ria/i],
  ["DZ", /arg[ée]lia|\bargel\b/i],
  ["LY", /\bl[íi]bia\b|tr[íi]poli/i],
  ["SD", /sud[ãa]o|cartum/i],
  ["ET", /eti[óo]pia|adis abeba/i],
  ["MA", /marrocos|\brabat\b/i],
  ["PK", /paquist[ãa]o|islamabade/i],
  ["AF", /afeganist[ãa]o|cabul|talib[ãa]/i],
  ["ID", /indon[ée]sia|jacarta/i],
  ["VN", /vietname|han[óo]i/i],
  ["PH", /filipinas|manila/i],
  ["TH", /tail[âa]ndia|banguecoque/i],
  ["AU", /austr[áa]lia|camberra|sydney/i],
  ["AR", /argentina|buenos aires|milei/i],
  ["CL", /\bchile\b|santiago do chile/i],
  ["CO", /col[ôo]mbia|bogot[áa]/i],
  ["PE", /\bperu\b|\blima\b/i],
  ["KZ", /cazaquist[ãa]o|astana/i],
  ["AZ", /azerbaij[ãa]o|baku/i],
  ["AM", /\barm[ée]nia\b|erevan/i],
  ["SG", /\bsingapura\b/i],
  ["MY", /mal[áa]sia|kuala lumpur/i],
  ["EU", /uni[ãa]o europeia|\bue\b|bruxelas|banco central europeu|\bbce\b|zona euro/i],
];

/** Duas letras ISO viram bandeira somando-lhes o bloco de indicadores regionais. */
const emojiBandeira = (iso) =>
  String.fromCodePoint(...[...iso].map((letra) => 0x1f1e6 + letra.charCodeAt(0) - 65));

/** Todos os países mencionados, pela ordem em que aparecem no texto. */
function isosDe(...textos) {
  const alvo = textos.filter(Boolean).join(" ");
  if (!alvo) return [];
  const achados = [];
  for (const [iso, padrao] of PAISES) {
    const m = alvo.match(padrao);
    if (m) achados.push({ iso, onde: m.index });
  }
  return achados.sort((a, b) => a.onde - b.onde).map((a) => a.iso);
}

function isoDe(...textos) {
  const alvo = textos.filter(Boolean).join(" ");
  if (!alvo) return "";
  // Ganha quem for mencionado mais cedo. Pela ordem da tabela, "o Irão restringe
  // o tráfego dos EUA" dava bandeira americana a uma notícia sobre o Irão.
  let melhor = "";
  let onde = Infinity;
  for (const [iso, padrao] of PAISES) {
    const achado = alvo.match(padrao);
    if (achado && achado.index < onde) {
      onde = achado.index;
      melhor = iso;
    }
  }
  return melhor;
}

function bandeiraDe(...textos) {
  const iso = isoDe(...textos);
  return iso ? emojiBandeira(iso) : "";
}

/** Minutos de leitura a 200 palavras por minuto — a conta de sempre das redações. */
const minutos = (item) => Math.max(1, Math.round(String(item.texto || "").split(/\s+/).length / 200));

/** Duas letras sempre: com a inicial só, "Mercados" e "Macro" ficavam iguais. */
const SIGLA = (texto) => {
  const palavras = (texto || "?").replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean);
  if (!palavras.length) return "?";
  if (palavras.length === 1) return palavras[0].slice(0, 2).toUpperCase();
  return palavras.slice(0, 2).map((p) => p[0].toUpperCase()).join("");
};

/**
 * O ícone vem do próprio site da fonte, não de um serviço pelo meio: já se está
 * a ler essa fonte, não faz sentido contar a mais ninguém. Se falhar, fica a sigla.
 */
function iconeDaFonte(item) {
  const url = item.fontes?.[0]?.url;
  if (!url) return "";
  try {
    return `<img src="${esc(new URL(url).origin)}/favicon.ico" alt="" loading="lazy" decoding="async">`;
  } catch {
    return "";
  }
}

function linhaNoticia(item, i, cor, semRubrica = false) {
  const marcada = vivos("notas").some((n) => n.origem?.chave === chaveItem(item));
  // Nos temas de geopolítica o mosaico passa a ser o sítio: a foto do dia, ou a
  // bandeira do país, ou — se nada disso houver — a sigla de sempre.
  const geo = E_GEO(item);
  const bandeira = geo ? bandeiraDe(item.titulo, item.rubrica) : "";
  const mosaico = item.imagem
    ? `<span class="mosaico-noticia com-foto"><img src="${esc(item.imagem.url)}" alt="" loading="lazy" decoding="async"></span>`
    : bandeira
      ? `<span class="mosaico-noticia com-bandeira"><b class="bandeira">${bandeira}</b></span>`
      : `<span class="mosaico-noticia"><b>${esc(SIGLA(item.rubrica || item.titulo))}</b>${iconeDaFonte(item)}</span>`;
  return `<button class="noticia" data-item-noticia="${i}" style="--marcador:${cor}">
    ${mosaico}
    <span class="corpo">
      <h3>${esc(item.titulo)}</h3>
      <span class="meta">${semRubrica ? "" : `${esc(item.rubrica || "Tema")} `}<em data-nivel="${esc(
        item.impacto
      )}">${esc(item.impacto)}</em> <span class="min">${minutos(item)} min</span></span>
    </span>
    <span class="lado">
      <span class="marcador-nota" data-marcar="${i}" aria-pressed="${marcada}">
        <svg viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>
      </span>
      <svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>
    </span>
  </button>`;
}

const chaveItem = (item) => `${estado.edicaoNoticias?.data || ""}:${item.titulo}`;

/* Guardado à parte para o clique no mapa saber quantos temas tem cada país. */
let marcadoresDoDia = [];

function desenharNoticias() {
  const alvo = $("#noticias-corpo");
  const edicao = estado.edicaoNoticias;
  if (!edicao) {
    alvo.innerHTML = vazio(
      "Sem edição de hoje",
      "Assim que a rotina publicar, os temas do dia aparecem aqui."
    );
    return;
  }

  const meia = estado.meiaNoticias || "geral";
  const cor = COR["financas-geopolitica"];
  const painel = edicao.painel || {};
  const geo = painel.geopolitica || {};
  const itens = edicao.itens.map((item, i) => ({ item, i }));
  const mercado = itens.filter(({ item }) => !E_GEO(item));
  const geopoliticos = itens.filter(({ item }) => E_GEO(item));

  const lista = (conjunto, semNada) =>
    `<div class="grupo">${
      conjunto.map(({ item, i }) => linhaNoticia(item, i, cor)).join("") ||
      `<p class="linha"><span class="texto"><span>${semNada}</span></span></p>`
    }</div>`;

  /* Por tópicos: a rubrica passa a ser cabeçalho e cada assunto fica junto do
     seu. Uma lista de doze linhas seguidas lê-se muito pior do que quatro
     grupos de três. */
  const listaPorTopico = (conjunto, semNada) => {
    if (!conjunto.length) return lista(conjunto, semNada);
    const grupos = new Map();
    for (const entrada of conjunto) {
      const chave = entrada.item.rubrica || "Outros";
      if (!grupos.has(chave)) grupos.set(chave, []);
      grupos.get(chave).push(entrada);
    }
    // Primeiro os tópicos com mais temas: dá uma hierarquia natural ao dia.
    return [...grupos.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(
        ([topico, itens]) =>
          `<p class="topico"><span>${esc(topico)}</span><i>${itens.length}</i></p>` +
          `<div class="grupo">${itens
            .map(({ item, i }) => linhaNoticia(item, i, cor, true))
            .join("")}</div>`
      )
      .join("");
  };

  // O VIX é um índice de medo, não um preço: o número absoluto não diz nada a
  // quem olha de relance, e roubava um terço da fila aos índices que interessam.
  const indicesUteis = (painel.indices || []).filter((l) => !/\bvix\b/i.test(l.nome || ""));

  const blocoIndices = () =>
    indicesUteis.length
      ? `<div class="indices">${indicesUteis
          .map((l) => {
            const sinal =
              typeof l.variacao !== "number" ? "igual" : l.variacao > 0 ? "sobe" : l.variacao < 0 ? "desce" : "igual";
            const seta = sinal === "sobe" ? "↑" : sinal === "desce" ? "↓" : "→";
            return `<div class="cartao-indice">
              <span class="n">${esc(l.nome)}<span class="seta-var" data-sinal="${sinal}">${seta}</span></span>
              <span class="v">${esc(l.valor || "—")}</span>
              <span class="rodape-indice">
                ${variacao(l.variacao)}
                ${faisca(
                  l.serie ? l.serie.map((v) => ({ nivel: v })) : estado.historico?.[l.nome]?.pontos,
                  sinal
                )}
              </span>
            </div>`;
          })
          .join("")}</div>`
      : "";

  /* Focos do dia: um por país detectado, com o peso a contar os temas e o grau
     a guardar o pior impacto. É isto que acende os pontos no mapa. */
  /* ------------------------------------------------------------- mapa --- */
  /* Um marcador por acontecimento, não por país. Quando o título menciona dois
     países — "EUA anunciam tarifas sobre a China" — o primeiro é a origem e o
     segundo o alvo, e desenha-se um arco entre eles. */
  const marcadores = (marcadoresDoDia = (() => {
    const feitos = [];
    for (const { item, i } of geopoliticos) {
      const isos = isosDe(item.titulo, item.rubrica).filter((iso) => COORD[iso]);
      if (!isos.length) continue;
      const origem = isos[0];
      const alvo = isos.find((iso) => iso !== origem) || "";
      const [la, lo] = COORD[origem];
      feitos.push({
        i,
        item,
        origem,
        alvo,
        casa: { x: projX(lo), y: projY(la) },   // o sítio verdadeiro do país
        x: projX(lo),
        y: projY(la),
        impacto: item.impacto || "medio",
      });
    }

    /* Dois acontecimentos no mesmo país nascem no mesmo pixel, e aí o empurrão
       não sabe para que lado ir: a direção é o vetor entre eles, que é zero.
       Dá-se-lhes um desvio inicial em leque, cada um no seu ângulo. */
    const porPais = new Map();
    for (const m of feitos) {
      const ordem = porPais.get(m.origem) || 0;
      porPais.set(m.origem, ordem + 1);
      if (!ordem) continue;
      const angulo = ordem * 2.3;
      m.x += Math.cos(angulo) * 3;
      m.y += Math.sin(angulo) * 3;
    }

    /* Afastamento por relaxação: enquanto dois pontos estiverem mais perto do
       que o diâmetro de toque, empurram-se um ao outro. É o que garante que
       todos são tocáveis, mesmo quando os países são vizinhos — Israel e o
       Líbano ficavam por baixo um do outro. */
    const MIN = 14.5;
    for (let passo = 0; passo < 120; passo++) {
      let mexeu = false;
      for (let a = 0; a < feitos.length; a++) {
        for (let b = a + 1; b < feitos.length; b++) {
          let dx = feitos[b].x - feitos[a].x;
          let dy = feitos[b].y - feitos[a].y;
          let d = Math.hypot(dx, dy);
          if (d >= MIN) continue;
          // Rede de segurança: se ainda assim coincidirem, separa-se por um
          // ângulo fixo em vez de dividir por zero.
          if (d < 0.05) {
            const angulo = (a * 1.7 + b) % (Math.PI * 2);
            dx = Math.cos(angulo);
            dy = Math.sin(angulo);
            d = 1;
          }
          const empurra = (MIN - d) / 2;
          const ux = (dx / d) * empurra;
          const uy = (dy / d) * empurra;
          feitos[a].x -= ux;
          feitos[a].y -= uy;
          feitos[b].x += ux;
          feitos[b].y += uy;
          mexeu = true;
        }
      }
      // Puxão de volta para casa: sem isto, um grupo grande espalhava-se pelo
      // mapa inteiro e os pontos deixavam de dizer onde é a notícia. Só nas
      // primeiras voltas — a puxar até ao fim, o empurrão nunca ganhava e os
      // pontos acabavam mais perto do que o dedo distingue.
      if (passo < 70) {
        for (const m of feitos) {
          m.x += (m.casa.x - m.x) * 0.07;
          m.y += (m.casa.y - m.y) * 0.07;
        }
      }
      for (const m of feitos) {
        m.x = Math.min(MAPA_LARG - 6, Math.max(6, m.x));
        m.y = Math.min(MAPA_ALT - 6, Math.max(6, m.y));
      }
      if (!mexeu && passo > 70) break;
    }
    return feitos;
  })());

  const escolhido = marcadores.some((m) => m.i === estado.focoGeo) ? estado.focoGeo : null;
  const marcado = marcadores.find((m) => m.i === escolhido) || null;

  /* Regiões, para o quadro de atividade por baixo do mapa. */
  const REGIOES_MAPA = ["Médio Oriente", "Europa", "Ásia", "Américas", "África"];
  const regiao = (item) => {
    const r = (item.rubrica || "").toLowerCase();
    if (/m[ée]dio oriente|golfo|magreb/.test(r)) return "Médio Oriente";
    if (/europa|b[áa]lt|balc/.test(r)) return "Europa";
    if (/[áa]sia|pac[íi]fico|indo/.test(r)) return "Ásia";
    if (/am[ée]rica|latina/.test(r)) return "Américas";
    if (/[áa]frica|sahel/.test(r)) return "África";
    return "";
  };

  const RAIO = { alto: 4.4, medio: 3.4, baixo: 2.7 };

  const mapaHTML = () => {
    if (!marcadores.length && !geopoliticos.length) return "";

    // Arcos primeiro, para os marcadores ficarem por cima.
    const arcos = marcadores
      .filter((m) => m.alvo)
      .map((m) => {
        const [la, lo] = COORD[m.alvo];
        const x2 = projX(lo);
        const y2 = projY(la);
        // Curva para cima, com altura proporcional à distância.
        const cx = (m.x + x2) / 2;
        const cy = (m.y + y2) / 2 - Math.min(38, Math.abs(x2 - m.x) * 0.34 + 8);
        return `<path class="arco" data-impacto="${esc(m.impacto)}"
          d="M${m.x.toFixed(1)} ${m.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>
          <circle class="ponta" data-impacto="${esc(m.impacto)}" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="1.8"/>`;
      })
      .join("");

    // Quando um ponto teve de sair do sítio, fica um fio a ligá-lo ao país.
    const fios = marcadores
      .filter((m) => Math.hypot(m.x - m.casa.x, m.y - m.casa.y) > 3)
      .map(
        (m) => `<line class="fio" data-impacto="${esc(m.impacto)}"
          x1="${m.casa.x.toFixed(1)}" y1="${m.casa.y.toFixed(1)}"
          x2="${m.x.toFixed(1)}" y2="${m.y.toFixed(1)}"/>
          <circle class="raiz" data-impacto="${esc(m.impacto)}" cx="${m.casa.x.toFixed(1)}" cy="${m.casa.y.toFixed(1)}" r="1"/>`
      )
      .join("");

    const pontos = marcadores
      .map((m) => {
        const r = RAIO[m.impacto] || RAIO.medio;
        return `<g class="foco" data-tema="${m.i}" data-impacto="${esc(m.impacto)}"
            aria-current="${escolhido === m.i}"
            data-x="${m.x.toFixed(1)}" data-y="${m.y.toFixed(1)}"
            style="transform:translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)">
            <circle class="halo" r="${(r * 2.4).toFixed(1)}"/>
            <circle class="anel" r="${(r * 1.55).toFixed(1)}"/>
            <circle class="nucleo" r="${r.toFixed(1)}"/>
            <circle class="alvo" r="9"/>
            <title>${esc(m.item.titulo)}</title>
          </g>`;
      })
      .join("");

    const paises = new Set(marcadores.flatMap((m) => [m.origem, m.alvo].filter(Boolean)));

    return `<div class="mapa-caixa">
      <div class="mapa-cabeca">
        <span class="rotulo"><i class="emoji">🗺️</i>Mapa do dia</span>
        <span class="rotulo conta-mapa">${marcadores.length} ${
      marcadores.length === 1 ? "acontecimento" : "acontecimentos"
    } · ${paises.size} ${paises.size === 1 ? "país" : "países"}</span>
      </div>
      <div class="mapa-palco">
        <svg class="mapa-mundo" viewBox="0 0 ${MAPA_LARG} ${MAPA_ALT}" role="img"
             aria-label="Mapa dos acontecimentos do dia" preserveAspectRatio="xMidYMid meet">
          <g class="mundo" id="mapa-mundo">
            <image href="/mapa-mundo.jpg" x="0" y="0" width="${MAPA_LARG}" height="${MAPA_ALT}"
                   preserveAspectRatio="none"/>
            ${CONTINENTES.map(
              ([nome, la, lo]) =>
                `<text class="continente" x="${projX(lo).toFixed(1)}" y="${projY(la).toFixed(1)}">${esc(nome)}</text>`
            ).join("")}
            ${arcos}
            ${fios}
            ${pontos}
          </g>
        </svg>
        ${
          marcado
            ? `<button class="tira-mapa" data-abrir-tema="${marcado.i}">
                <span class="corpo">
                  <span class="rotulo">${
                    marcado.alvo
                      ? `${emojiBandeira(marcado.origem)} → ${emojiBandeira(marcado.alvo)} ${esc(
                          NOME_PAIS[marcado.origem] || marcado.origem
                        )} · ${esc(NOME_PAIS[marcado.alvo] || marcado.alvo)}`
                      : `${emojiBandeira(marcado.origem)} ${esc(
                          NOME_PAIS[marcado.origem] || marcado.origem
                        )} · impacto ${esc(marcado.impacto)}`
                  }</span>
                  <b>${esc(marcado.item.titulo)}</b>
                </span>
                <span class="seta">›</span>
              </button>`
            : ""
        }
      </div>
      <p class="mapa-legenda rotulo">
        <i class="bolha alto"></i>alto
        <i class="bolha medio"></i>médio
        <i class="bolha baixo"></i>baixo
        <b class="dica">${
          marcado ? "toca no cartão para abrir" : "toca num ponto para ver"
        }</b>
      </p>
    </div>`;
  };

  /* Atividade por região: barra em segmentos, como um medidor de painel. */
  const COR_REGIAO = {
    "Médio Oriente": "#e8402f",
    "Ásia": "#f08a3c",
    "Europa": "#f2b430",
    "Américas": "#4b8ede",
    "África": "#57b98a",
  };

  const blocoRegioes = () => {
    const contas = REGIOES_MAPA.map((nome) => ({
      nome,
      n: geopoliticos.filter(({ item }) => regiao(item) === nome).length,
      altos: geopoliticos.filter(({ item }) => regiao(item) === nome && item.impacto === "alto").length,
    })).filter((r) => r.n);
    if (!contas.length) return "";

    const maior = Math.max(...contas.map((c) => c.n));
    const SEGMENTOS = 10;
    const paises = new Set(marcadores.flatMap((m) => [m.origem, m.alvo].filter(Boolean)));

    return `<div class="cabecalho-lista"><span class="rotulo"><i class="emoji">📊</i>Atividade por região</span></div>
      <div class="grupo quadro-regioes">
        ${contas
          .sort((a, b) => b.n - a.n)
          .map((c) => {
            const cheios = Math.max(1, Math.round((c.n / maior) * SEGMENTOS));
            const barras = Array.from(
              { length: SEGMENTOS },
              (_, i) =>
                `<i style="${i < cheios ? `background:${COR_REGIAO[c.nome]}` : ""}"></i>`
            ).join("");
            return `<div class="linha-regiao">
              <span class="nome"><i class="ponto" style="background:${COR_REGIAO[c.nome]}"></i>${esc(c.nome)}</span>
              <b style="color:${COR_REGIAO[c.nome]}">${c.n}</b>
              <span class="segmentos">${barras}</span>
              <span class="rotulo altos">${c.altos ? `${c.altos} de impacto alto` : "sem impacto alto"}</span>
            </div>`;
          })
          .join("")}
        <div class="rodape-regioes">
          <span><b>${geopoliticos.length}</b> <i class="rotulo">acontecimentos</i></span>
          <span><b>${paises.size}</b> <i class="rotulo">países</i></span>
        </div>
      </div>`;
  };

  /* Destaques do dia: os cinco de maior gravidade, com origem e alvo à vista. */
  const ORDEM_IMPACTO = { alto: 0, medio: 1, baixo: 2 };
  const blocoDestaquesGeo = () => {
    if (!marcadores.length) return "";
    const topo = [...marcadores]
      .sort((a, b) => (ORDEM_IMPACTO[a.impacto] ?? 3) - (ORDEM_IMPACTO[b.impacto] ?? 3))
      .slice(0, 5);
    return `<div class="cabecalho-lista">
        <span class="rotulo"><i class="emoji">⭐</i>Destaques do dia</span>
        <button class="ver-mais" data-abrir-edicao>Ver todas ›</button>
      </div>
      <div class="grupo">${topo
        .map(
          (m) => `<button class="destaque-geo" data-item-noticia="${m.i}">
            <span class="bandeiras">
              <i class="emoji">${emojiBandeira(m.origem)}</i>
              ${m.alvo ? `<i class="seta-rel">→</i><i class="emoji">${emojiBandeira(m.alvo)}</i>` : ""}
            </span>
            <span class="corpo">
              <b>${esc(m.item.titulo)}</b>
              <span class="rotulo">${esc(primeiraFrase(m.item.texto).slice(0, 90))}</span>
            </span>
            <span class="selo-impacto" data-impacto="${esc(m.impacto)}">${esc(m.impacto)}</span>
          </button>`
        )
        .join("")}</div>`;
  };

  /* Os blocos ricos do painel viviam só na edição completa. Passam a aparecer
     também nas abas, que é onde se lê o dia sem abrir mais nada. */
  const emPainel = (html) => (html ? `<div class="painel painel-aba">${html}</div>` : "");

  const blocoDestaque = () => {
    const d = painel.destaque;
    if (!d) return "";
    const sinal = typeof d.variacao !== "number" ? "igual" : d.variacao > 0 ? "sobe" : "desce";
    return `<div class="cabecalho-lista"><span class="rotulo">${EMOJI("📌")}Destaque do dia</span></div>
      <div class="cartao-destaque" data-sinal="${sinal}">
        <div class="linha-topo">
          <div class="quem">
            <b>${esc(d.nome)}</b>
            ${d.descricao ? `<span>${esc(d.descricao)}</span>` : ""}
          </div>
          <div class="numeros">
            ${variacao(d.variacao)}
            ${d.valor ? `<span class="preco">${esc(d.valor)}</span>` : ""}
          </div>
        </div>
        ${d.texto ? `<p>${esc(primeiraFrase(d.texto))}</p>` : ""}
      </div>`;
  };

  /* Posições em mosaico: quatro fichas por ecrã, cada uma com o ticker, a
     variação e a razão numa linha. A lista corrida obrigava a ler tudo. */
  const mosaicoPosicoes = (linhas, titulo, emoji) =>
    linhas?.length
      ? bloco(
          `${EMOJI(emoji)}${titulo}`,
          `<div class="mosaico-posicoes">${linhas
            .map((l) => {
              const sinal =
                typeof l.variacao !== "number" ? "igual" : l.variacao > 0 ? "sobe" : "desce";
              return `<div class="ficha-posicao" data-sinal="${sinal}">
                <div class="cabeca">
                  <b>${esc(l.nome)}</b>
                  ${variacao(l.variacao)}
                </div>
                ${l.valor ? `<span class="preco">${esc(l.valor)}</span>` : ""}
                ${l.leitura ? `<p>${esc(l.leitura)}</p>` : ""}
              </div>`;
            })
            .join("")}</div>`
        )
      : "";

  /* Nas abas as tabelas são listas: o `table` deixava cair a explicação no
     telemóvel, e a explicação é justamente o que se quer ler. */
  const linhaAba = (nome, valor, direita, explicacao) =>
    `<div class="linha-aba">
      <span class="nome">${nome}</span>
      ${valor ? `<span class="valor">${esc(valor)}</span>` : ""}
      <span class="direita">${direita}</span>
      ${explicacao ? `<p class="explica">${esc(explicacao)}</p>` : ""}
    </div>`;

  const blocoCarteira = () => mosaicoPosicoes(painel.carteira, "A tua carteira hoje", "💼");
  const blocoAccoes = () => mosaicoPosicoes(painel.accoes, "Ações em foco", "📊");

  const blocoTeatros = () =>
    geo.conflitos
      ? bloco(
          `${EMOJI("🛰️")}Teatros`,
          `<div class="lista-aba">${geo.conflitos
            .map((c) => {
              const b = bandeiraDe(c.nome);
              return linhaAba(
                `${b ? `<i class="bandeira-linha">${b}</i>` : ""}${esc(c.nome)}`,
                "",
                `<span class="prob">${esc(c.probabilidade || "")}</span>`,
                c.situacao
              );
            })
            .join("")}</div>`
        )
      : "";

  const blocoImpactoCarteira = () => {
    if (!geo.impacto_carteira) return "";
    const sinais = { positivo: "▲", neutro: "→", negativo: "▼" };
    return bloco(
      `${EMOJI("🧭")}Impacto na carteira`,
      `<div class="lista-aba">${geo.impacto_carteira
        .map((i) =>
          linhaAba(
            esc(i.nome),
            "",
            `<span class="var" data-sinal="${
              i.sentido === "positivo" ? "sobe" : i.sentido === "negativo" ? "desce" : "igual"
            }">${sinais[i.sentido] || "→"}</span>`,
            i.justificacao
          )
        )
        .join("")}</div>`
    );
  };

  /* Os números soltos do risco: conflitos ativos, focos, quem está mais exposto. */
  const grelhaRisco = () => {
    const r = geo.risco || {};
    const campos = [
      ["Conflitos ativos", r.conflitos],
      ["Alertas críticos", r.alertas],
      ["Focos", r.hotspots],
      ["Mais expostos", r.expostos],
    ].filter(([, v]) => tem(v));
    return campos.length
      ? `<div class="grelha grelha-risco">${campos
          .map(([k, v]) => `<div><span>${k}</span><span>${esc(String(v))}</span></div>`)
          .join("")}</div>`
      : "";
  };

  const blocoVeredicto = (fonte, titulo, emoji) =>
    fonte?.veredicto
      ? bloco(
          `${EMOJI(emoji)}${titulo}`,
          `<div class="veredicto veredicto-aba" data-tom="${esc(fonte.veredicto.tom)}">
            ${fonte.veredicto.titulo ? `<div class="tom">${esc(fonte.veredicto.titulo)}</div>` : ""}
            <p>${esc(primeiraFrase(fonte.veredicto.texto))}</p>
          </div>`
        )
      : "";

  /* Três chegam para dar o sentido do dia; a lista toda está na edição. */
  const cortar = (lista, quantos = 3) => (lista ? lista.slice(0, quantos) : lista);
  const avaliacaoCurta = (fonte, titulo, emoji) => {
    const op = cortar(fonte.oportunidades);
    const ri = cortar(fonte.riscos);
    if (!op && !ri) return "";
    const cartao = (rotulo, itens, tom) =>
      itens?.length
        ? `<div class="cartao-avaliacao" data-tom="${tom}">
            <span class="rotulo">${rotulo}</span>
            <ul>${itens.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          </div>`
        : "";
    return bloco(
      `${EMOJI(emoji)}${titulo}`,
      `<div class="par-avaliacao">${cartao("Oportunidades", op, "bom")}${cartao("Riscos", ri, "mau")}</div>`
    );
  };

  const semGeoAqui = "Esta edição não trouxe temas geopolíticos.";
  const cartaoGeo = ({ item, i }) => `<button class="cartao-geo" data-item-noticia="${i}" style="--marcador:${cor}">
      ${
        item.imagem
          ? `<span class="faixa-geo com-foto"><img src="${esc(item.imagem.url)}" alt="" loading="lazy" decoding="async"></span>`
          : bandeiraDe(item.titulo, item.rubrica)
            ? `<span class="faixa-geo com-bandeira"><b class="bandeira">${bandeiraDe(item.titulo, item.rubrica)}</b></span>`
            : `<span class="faixa-geo">${esc(SIGLA(item.rubrica || item.titulo))}</span>`
      }
      <span class="dentro">
        <span class="selo" style="color:${cor};align-self:flex-start">${esc(item.rubrica || "Tema")}</span>
        <h3>${esc(item.titulo)}</h3>
        <span class="pe">
          <span class="rotulo">${minutos(item)} min de leitura</span>
          <span class="marcador-nota" data-marcar="${i}"
            aria-pressed="${vivos("notas").some((n) => n.origem?.chave === chaveItem(item))}">
            <svg viewBox="0 0 24 24" style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7"><path d="M6 4h12v17l-6-4-6 4z"/></svg>
          </span>
        </span>
      </span>
    </button>`;

  const carrossel = (conjunto) =>
    conjunto.length
      ? `<div class="carrossel">${conjunto.map(cartaoGeo).join("")}</div>
         <div class="pontos-carrossel">${conjunto
           .map((_, n) => `<i data-atual="${n === 0}"></i>`)
           .join("")}</div>`
      : `<div class="grupo"><p class="linha"><span class="texto"><span>${semGeoAqui}</span></span></p></div>`;

  // Na vista geral o "ver tudo" salta para a meia correspondente; nas outras
  // continua a abrir a edição inteira.
  const cabecalho = (titulo, icone = "", meiaDestino = "") =>
    `<div class="cabecalho-lista">
      <span class="rotulo">${icone}${titulo}</span>
      <button class="ver-mais" ${
        meiaDestino ? `data-ver-meia="${meiaDestino}"` : "data-abrir-edicao"
      }>Ver tudo ›</button>
    </div>`;

  const EMOJI = (e) => `<i class="emoji">${e}</i>`;

  const blocoRisco = () =>
    geo.risco && tem(geo.risco.indice)
      ? `<div class="grupo medidor-caixa" style="padding:0.85rem 1rem 1rem">
          <div class="cabeca-medidor">
            <span class="rotulo"><i class="emoji">⚔️</i>Índice de agressividade</span>
            ${geo.risco.nivel ? `<span class="nivel-risco" data-alto="${geo.risco.indice >= 61 ? 1 : 0}">${esc(geo.risco.nivel)}</span>` : ""}
          </div>
          <div class="medidor">
            <span class="valor">${geo.risco.indice}</span>
            <span class="de">/ 100</span>
          </div>
          <div class="medidor-barra" data-alto="${geo.risco.indice >= 61 ? 1 : 0}"><i style="width:${geo.risco.indice}%"></i></div>
          <div class="escala-risco"><span>0 · calmo</span><span>50</span><span>100 · crítico</span></div>
          ${grelhaRisco()}
        </div>`
      : "";

  const blocoAlertas = () =>
    geo.alertas
      ? `<div class="cabecalho-lista"><span class="rotulo"><i class="emoji">⚠️</i>Do dia</span></div>
         <div class="grupo" style="padding:0.4rem 1rem">
           <ul class="alertas">${geo.alertas
             .slice(0, 4)
             .map((a) => {
               const b = bandeiraDe(a.texto);
               return `<li data-nivel="${esc(a.nivel)}">${b ? `<i class="bandeira-linha">${b}</i>` : ""}${esc(a.texto)}</li>`;
             })
             .join("")}</ul>
         </div>`
      : "";

  const semMercado = "Esta edição não trouxe temas de mercado.";
  const semGeo = "Esta edição não trouxe temas geopolíticos.";

  const paginas = {
    // Geral é a vista da maqueta: as duas metades seguidas, na mesma página.
    // A geral é a vista de relance: índices, quatro destaques, geopolítica e as
    // duas leituras do dia numa frase cada. O resto vive nas outras abas.
    geral: () =>
      blocoIndices() +
      cabecalho("Destaques de investimentos", EMOJI("📈"), "mercado") +
      // Três, agora que cada linha respira mais: com quatro, a geopolítica caía
      // outra vez para debaixo da barra.
      lista(mercado.slice(0, 3), semMercado) +
      cabecalho("Geopolítica", EMOJI("🌍"), "geo") +
      carrossel(geopoliticos) +
      emPainel(
        blocoVeredicto(painel, "Leitura de mercado", "📈") +
          blocoVeredicto(geo, "Leitura geopolítica", "🌍")
      ),
    mercado: () =>
      blocoIndices() +
      cabecalho("Investimentos", EMOJI("📈")) +
      listaPorTopico(mercado, semMercado) +
      blocoDestaque() +
      emPainel(
        blocoCarteira() +
          blocoAccoes() +
          avaliacaoCurta(painel, "Leitura de mercado", "⚖️") +
          blocoVeredicto(painel, "Veredicto", "🧾")
      ),
    geo: () => {
      return (
        mapaHTML() +
        blocoRisco() +
        blocoDestaquesGeo() +
        blocoRegioes() +
        blocoAlertas() +
        cabecalho("Geopolítica", EMOJI("🌍")) +
        listaPorTopico(geopoliticos, semGeo) +
        emPainel(
          blocoTeatros() +
            blocoImpactoCarteira() +
            avaliacaoCurta(geo, "Leitura geopolítica", "⚖️") +
            blocoVeredicto(geo, "Veredicto", "🧾")
        )
      );
    },
  };

  alvo.innerHTML = (paginas[meia] || paginas.geral)();
}

$("#noticias-corpo").addEventListener(
  "scroll",
  (e) => {
    const faixa = e.target.closest(".carrossel");
    if (!faixa) return;
    const largura = faixa.firstElementChild?.getBoundingClientRect().width || 1;
    const atual = Math.round(faixa.scrollLeft / (largura + 11));
    faixa.nextElementSibling
      ?.querySelectorAll("i")
      .forEach((p, n) => p.setAttribute("data-atual", n === atual));
  },
  true
);

function mudarMeia(meia) {
  estado.meiaNoticias = meia;
  document
    .querySelectorAll("[data-meia]")
    .forEach((o) => o.setAttribute("aria-selected", o.dataset.meia === meia));
  desenharNoticias();
  window.scrollTo({ top: 0, behavior: "instant" });
}

document
  .querySelectorAll("[data-meia]")
  .forEach((b) => b.addEventListener("click", () => mudarMeia(b.dataset.meia)));

// O "ver tudo" das listas é desenhado a cada pintura, por isso vai por delegação.
$("#noticias-corpo").addEventListener("click", (e) => {
  const ver = e.target.closest("[data-ver-meia]");
  if (ver) return mudarMeia(ver.dataset.verMeia);

  // O cartão que aparece sobre o mapa abre o tema.
  const tira = e.target.closest("[data-abrir-tema]");
  if (tira) return irPara("artigo", Number(tira.dataset.abrirTema));

  // Tocar no mar, fora de qualquer ponto, afasta o mapa.
  if (e.target.closest(".mapa-palco") && !e.target.closest("[data-tema]") && estado.focoGeo !== null) {
    estado.focoGeo = null;
    desenharNoticias();
    return aproximarMapa();
  }

  const ponto = e.target.closest("[data-tema]");
  if (!ponto) return;

  // Cada ponto é um acontecimento: o primeiro toque aproxima e mostra o cartão,
  // o segundo abre a notícia.
  const indice = Number(ponto.dataset.tema);
  if (indice === estado.focoGeo) return irPara("artigo", indice);

  estado.focoGeo = indice;
  desenharNoticias();
  aproximarMapa();
});

/**
 * Aproximar é mexer no transform do grupo, não no viewBox: assim o CSS trata da
 * animação e os pontos de terra ficam do mesmo tamanho, graças ao non-scaling-stroke.
 */
function aproximarMapa() {
  const g = $("#mapa-mundo");
  if (!g) return;
  const alvo = marcadoresDoDia.find((m) => m.i === estado.focoGeo);
  const k = alvo ? 2.4 : 1;

  if (!alvo) g.style.transform = "none";
  else {
    // Centra-se acima do meio: o cartão do acontecimento ocupa a parte de baixo
    // do palco e taparia o próprio ponto.
    g.style.transform = `translate(${(MAPA_LARG / 2 - k * alvo.x).toFixed(1)}px, ${(
      MAPA_ALT * 0.36 -
      k * alvo.y
    ).toFixed(1)}px) scale(${k})`;
  }

  // A terra cresce com a aproximação — é o que faz o mapa parecer mapa e não uma
  // grelha esticada. Os pontos dos países é que não: levam a escala ao contrário
  // para ficarem sempre do mesmo tamanho no ecrã.
  const inverso = (1 / k).toFixed(3);
  g.querySelectorAll(".foco").forEach((f) => {
    f.style.transform = `translate(${f.dataset.x}px, ${f.dataset.y}px) scale(${inverso})`;
  });
}

/* Resumo do dia escolhido na estante. A estante só traz o título, por isso
   o resumo completo tem de ser ido buscar à edição desse dia. */
async function mostrarResumoDoDia(rotina, data) {
  const alvo = $("#resumo-dia");
  const cor = COR[rotina];
  document.querySelectorAll("#estante-noticias .lombada").forEach((l) =>
    l.setAttribute("aria-current", l.dataset.data === data ? "true" : "false")
  );

  alvo.innerHTML = `<div class="resumo-dia"><p class="rotulo">a abrir…</p></div>`;
  try {
    const edicao = await api(`/api/edicao/${rotina}/${data}`);
    const itens = edicao.itens || [];
    const geos = itens.filter(E_GEO).length;
    const mercados = itens.length - geos;
    const altos = itens.filter((i) => i.impacto === "alto").length;
    const parte = (n) => (itens.length ? Math.round((n / itens.length) * 100) : 0);
    // Índice da edição: os temas de impacto alto primeiro, que é por onde se começa.
    const sumario = [...itens]
      .sort((a, b) => (b.impacto === "alto") - (a.impacto === "alto"))
      .slice(0, 3);

    alvo.innerHTML = `<div class="resumo-dia" style="--marcador:${cor}">
      <div class="capa-topo">
        <span class="selo-rotina" style="color:${cor};border-color:${cor}">${esc(
      NOMES[rotina] || rotina
    )}</span>
        <span class="rotulo dia">${esc(porExtensoComDia(edicao.data))}</span>
      </div>

      <h3>${esc(edicao.titulo)}</h3>
      <p class="entrada">${esc(edicao.resumo)}</p>

      <div class="balanco">
        <div class="barra-balanco" role="presentation">
          <i class="mercado" style="width:${parte(mercados)}%"></i>
          <i class="geo" style="width:${parte(geos)}%"></i>
        </div>
        <ul class="contas">
          <li><b>${mercados}</b> investimentos</li>
          <li><b>${geos}</b> geopolítica</li>
          <li><b>${altos}</b> de impacto alto</li>
        </ul>
      </div>

      ${
        sumario.length
          ? `<div class="sumario">
              <span class="rotulo">Nesta edição</span>
              <ol>${sumario
                .map(
                  (i) =>
                    `<li data-impacto="${esc(i.impacto)}"><span>${esc(i.titulo)}</span></li>`
                )
                .join("")}</ol>
            </div>`
          : ""
      }

      <div class="rodape-cartao">
        <span class="rotulo">${itens.length} temas</span>
        <button class="ver-mais" data-abrir-dia="${esc(data)}">Ler a edição ›</button>
      </div>
    </div>`;
  } catch {
    alvo.innerHTML = `<div class="resumo-dia">${vazio(
      "Não foi possível abrir",
      "Este dia ainda não está guardado neste aparelho e não há ligação."
    )}</div>`;
  }
}

$("#estante-noticias").addEventListener("click", (e) => {
  const lombada = e.target.closest("[data-data]");
  if (lombada) mostrarResumoDoDia(lombada.dataset.rotina, lombada.dataset.data);
});

$("#resumo-dia").addEventListener("click", (e) => {
  const abrir = e.target.closest("[data-abrir-dia]");
  if (abrir) irPara("edicao", "financas-geopolitica", abrir.dataset.abrirDia);
});

// Fonte sem favicon: tira-se a imagem e fica a sigla por baixo.
$("#noticias-corpo").addEventListener(
  "error",
  (e) => { if (e.target.tagName === "IMG") e.target.remove(); },
  true
);

function alternarNota(item, edicao) {
  const chave = chaveItem(item);
  const jaLa = vivos("notas").find((n) => n.origem?.chave === chave);
  if (jaLa) return apagarItem("notas", jaLa, jaLa.titulo);
  alterar("notas", {
    id: id(),
    titulo: item.titulo,
    texto: item.texto,
    origem: { chave, rotina: edicao.rotina, data: edicao.data, titulo: edicao.titulo },
    criado_em: Date.now(),
    apagado: false,
  });
}

$("#noticias-corpo").addEventListener("click", (e) => {
  if (e.target.closest("[data-abrir-edicao]")) {
    const ed = estado.edicaoNoticias;
    return irPara("edicao", ed.rotina, ed.data);
  }
  const marcar = e.target.closest("[data-marcar]");
  const linha = e.target.closest("[data-item-noticia]");
  const ed = estado.edicaoNoticias;
  if (!ed) return;

  if (marcar) {
    e.stopPropagation();
    alternarNota(ed.itens[Number(marcar.dataset.marcar)], ed);
    return desenharNoticias();
  }

  // Um tema abre sozinho, não a edição inteira.
  if (linha) irPara("artigo", Number(linha.dataset.itemNoticia));
});

function desenharEstante(lombadas, modulo) {
  const hoje = new Date().toISOString().slice(0, 10);
  const alvo = $(`#estante-${modulo}`);

  if (!lombadas.length) {
    alvo.innerHTML = `<p class="rotulo" style="align-self:center">sem volumes arquivados</p>`;
    return;
  }

  alvo.innerHTML = lombadas
    .map((l) => {
      // Mais temas, volume mais alto. O número vai impresso no topo da lombada.
      const altura = Math.min(140, 78 + l.itens * 8);
      return `<button class="lombada"
        style="height:${altura}px;background-color:${COR[l.rotina] || "var(--latao)"}"
        data-hoje="${l.data === hoje ? "sim" : "nao"}"
        data-rotina="${esc(l.rotina)}" data-data="${esc(l.data)}"
        title="${esc(NOMES[l.rotina])} — ${esc(l.titulo)}"
        aria-label="${esc(dataCurta(l.data))}, ${l.itens} temas"><i class="n">${l.itens}</i><b class="d">${esc(
        dataCurta(l.data)
      )}</b></button>`;
    })
    .join("");
}

function desenharDossies(edicoes, rotina, modulo) {
  const alvo = $(`#dossies-${modulo}`);
  // Nem todos os módulos têm linha de data — as Notícias deixaram de a mostrar.
  const data = $(`#data-${modulo}`);
  if (data) data.textContent = edicoes[0] ? porExtenso(edicoes[0].data) : "";

  alvo.innerHTML =
    edicoes
      .map(
        (e) => `<button class="dossie" style="--marcador:${COR[e.rotina]}"
      data-rotina="${esc(e.rotina)}" data-data="${esc(e.data)}">
      <span class="rotulo" style="color:${COR[e.rotina]}">${esc(NOMES[e.rotina] || e.rotina)}</span>
      <h3>${esc(e.titulo)}</h3>
      <p>${esc(e.resumo)}</p>
      <span class="linha-meta rotulo">${e.itens.length} temas · ${esc(dataCurta(e.data))}</span>
    </button>`
      )
      .join("") ||
    vazio(
      NOMES[rotina] || rotina,
      "A rotina ainda não arquivou nada aqui. A edição aparece assim que a próxima corrida terminar."
    );
}

/* ---------------------------------------------------------------- painel --- */

/** A edição manda o número; o sinal, a seta e a cor são desenhados aqui. */
function variacao(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return "";
  const sinal = v > 0 ? "sobe" : v < 0 ? "desce" : "igual";
  const seta = v > 0 ? "▲" : v < 0 ? "▼" : "→";
  return `<span class="var" data-sinal="${sinal}">${seta} ${Math.abs(v).toFixed(2).replace(".", ",")}%</span>`;
}

const bloco = (titulo, corpo) =>
  corpo ? `<section class="bloco"><span class="rotulo">${titulo}</span>${corpo}</section>` : "";

const linhaCotacao = (l) => `<tr>
  <td class="nome">${esc(l.nome)}</td>
  <td class="num">${esc(l.valor || "")}</td>
  <td class="num">${variacao(l.variacao)}</td>
  <td class="leitura">${esc(l.leitura || "")}</td>
</tr>`;

const tem = (v) => v !== null && v !== undefined && v !== "";

/** Cada bloco só aparece se a edição o trouxer — o painel todo é opcional. */
function desenharPainel(p) {
  if (!p || typeof p !== "object") return "";
  let html = "";

  if (p.indices) {
    html += bloco("Índices", `<table class="tabela">${p.indices.map(linhaCotacao).join("")}</table>`);
  }

  if (p.accoes) {
    html += bloco("Ações", `<table class="tabela">${p.accoes.map(linhaCotacao).join("")}</table>`);
  }

  if (p.carteira || p.destaque) {
    let corpo = "";
    if (p.destaque) {
      const d = p.destaque;
      corpo += `<div class="destaque">
        <div class="topo">
          <div>
            <div class="tick">${esc(d.nome)}</div>
            ${d.descricao ? `<div class="desc">${esc(d.descricao)}</div>` : ""}
          </div>
          <div style="text-align:right">
            ${variacao(d.variacao)}
            ${d.valor ? `<div class="desc">${esc(d.valor)}</div>` : ""}
          </div>
        </div>
        ${d.texto ? `<p class="texto">${esc(d.texto)}</p>` : ""}
      </div>`;
    }
    if (p.carteira) corpo += `<table class="tabela">${p.carteira.map(linhaCotacao).join("")}</table>`;
    html += bloco("Carteira", corpo);
  }

  html += avaliacaoHTML(p, "Leitura de mercado");

  html += geopoliticaHTML(p.geopolitica);

  return html ? `<div class="painel">${html}</div>` : "";
}

/** Oportunidades, riscos e veredicto — as duas metades do painel têm os seus. */
function avaliacaoHTML(o, titulo) {
  let html = "";

  if (o.oportunidades || o.riscos) {
    const coluna = (rotulo, itens, tom) =>
      itens
        ? `<div><span class="rotulo">${rotulo}</span>
             <ul class="lista" data-tom="${tom}">${itens.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
           </div>`
        : "";
    html += bloco(
      titulo,
      `<div class="duas">${coluna("Oportunidades", o.oportunidades, "bom")}${coluna("Riscos", o.riscos, "mau")}</div>`
    );
  }

  if (o.veredicto) {
    const v = o.veredicto;
    html += bloco(
      "Veredicto",
      `<div class="veredicto" data-tom="${esc(v.tom)}">
        ${v.titulo ? `<div class="tom">${esc(v.titulo)}</div>` : ""}
        <p>${esc(v.texto)}</p>
      </div>`
    );
  }

  return html;
}

function geopoliticaHTML(g) {
  if (!g || typeof g !== "object") return "";
  let html = "";

  if (g.risco) {
    const r = g.risco;
    const setas = { sobe: "▲", desce: "▼", estavel: "→" };
    let corpo = "";
    if (tem(r.indice)) {
      corpo += `<div class="medidor">
          <span class="valor">${r.indice}</span>
          <span class="de">/ 100${r.nivel ? ` · ${esc(r.nivel)}` : ""}${r.tendencia ? ` ${setas[r.tendencia]}` : ""}</span>
        </div>
        <div class="medidor-barra" data-alto="${r.indice >= 61 ? 1 : 0}"><i style="width:${r.indice}%"></i></div>`;
    }
    const campos = [
      ["Conflitos ativos", r.conflitos],
      ["Alertas críticos", r.alertas],
      ["Focos", r.hotspots],
      ["Mais expostos", r.expostos],
    ].filter(([, v]) => tem(v));
    if (campos.length) {
      corpo += `<div class="grelha">${campos
        .map(([k, v]) => `<div><span>${k}</span><span>${esc(String(v))}</span></div>`)
        .join("")}</div>`;
    }
    html += bloco("Risco global", corpo);
  }

  if (g.alertas) {
    html += bloco(
      "Do dia",
      `<ul class="alertas">${g.alertas
        .map((a) => {
          const b = bandeiraDe(a.texto);
          return `<li data-nivel="${esc(a.nivel)}">${b ? `<i class="bandeira-linha">${b}</i>` : ""}${esc(a.texto)}</li>`;
        })
        .join("")}</ul>`
    );
  }

  if (g.conflitos) {
    html += bloco(
      "Teatros",
      `<table class="tabela">${g.conflitos
        .map(
          (c) => `<tr>
            <td class="nome">${bandeiraDe(c.nome) ? `<i class="bandeira-linha">${bandeiraDe(c.nome)}</i>` : ""}${esc(c.nome)}</td>
            <td class="num">${esc(c.probabilidade || "")}</td>
            <td class="leitura">${esc(c.situacao || "")}</td>
          </tr>`
        )
        .join("")}</table>`
    );
  }

  html += avaliacaoHTML(g, "Leitura geopolítica");

  if (g.impacto_carteira) {
    const sinais = { positivo: "▲", neutro: "→", negativo: "▼" };
    html += bloco(
      "Impacto na carteira",
      `<table class="tabela">${g.impacto_carteira
        .map(
          (i) => `<tr>
            <td class="nome">${esc(i.nome)}</td>
            <td class="num"><span class="var" data-sinal="${
              i.sentido === "positivo" ? "sobe" : i.sentido === "negativo" ? "desce" : "igual"
            }">${sinais[i.sentido]}</span></td>
            <td class="leitura">${esc(i.justificacao || "")}</td>
          </tr>`
        )
        .join("")}</table>`
    );
  }

  return html ? `<div class="meia-revisao"><span class="rotulo divisor">Geopolítica</span>${html}</div>` : "";
}

/** Onde vai o curso de IA. */
function desenharProgresso(pr) {
  if (!pr || typeof pr !== "object") return "";
  const selos = [];
  if (tem(pr.dia)) selos.push(`Dia <b>${pr.dia}</b>`);
  if (pr.nivel) selos.push(`<b>${esc(pr.nivel)}</b>`);
  if (tem(pr.percentagem)) selos.push(`<b>${pr.percentagem}%</b> do curso`);
  if (tem(pr.leitura_min)) selos.push(`<b>${pr.leitura_min}</b> min`);
  return selos.length
    ? `<div class="progresso">${selos.map((s) => `<span class="selo">${s}</span>`).join("")}</div>`
    : "";
}

/* --------------------------------------------------------------- leitura --- */

async function abrirEdicao(rotina, data) {
  const cabecalho = $("#edicao-cabecalho");
  const itens = $("#edicao-itens");
  cabecalho.innerHTML = `<p class="rotulo" style="margin-top:1.4rem">a abrir…</p>`;
  itens.innerHTML = "";

  let edicao;
  try {
    edicao = await api(`/api/edicao/${rotina}/${data}`);
  } catch {
    cabecalho.innerHTML = vazio(
      "Não foi possível abrir",
      "Esta edição ainda não está guardada neste aparelho e não há ligação."
    );
    return;
  }

  estado.edicaoAberta = edicao;
  // Guarda de que módulo veio, para o "voltar" não atirar sempre para Notícias.
  estado.moduloOrigem = MODULO[edicao.rotina] || "noticias";
  $("#btn-voltar-edicao").textContent =
    estado.moduloOrigem === "aprendizagem" ? "← Aprendizagem" : "← Notícias";
  const cor = COR[edicao.rotina];
  /* Numa aula, "impacto alto" não quer dizer nada: os capítulos não competem
     entre si, seguem-se. No lugar do selo vai a posição, e por cima um índice
     que salta para qualquer capítulo. */
  const eAula = estado.moduloOrigem === "aprendizagem";

  cabecalho.innerHTML = `
    <p class="rotulo" style="color:${cor};margin-top:1.4rem">${esc(NOMES[edicao.rotina] || edicao.rotina)}</p>
    <h1 class="titulo-grande">${esc(edicao.titulo)}</h1>
    <p class="linha-meta rotulo">${esc(porExtenso(edicao.data))} · ${edicao.itens.length} temas</p>
    ${desenharProgresso(edicao.progresso)}
    <p class="resumo">${esc(edicao.resumo)}</p>
    <div style="--marcador:${cor}">${desenharPainel(edicao.painel)}</div>
    ${
      eAula && edicao.itens.length > 2
        ? `<nav class="indice-aula" style="--marcador:${cor}">
             <p class="rotulo">Nesta aula</p>
             ${edicao.itens
               .map(
                 (it, i) => `<button data-verbete="${i}">
                   <span class="n">${i + 1}</span>
                   <span class="t">${esc(it.rubrica || it.titulo)}</span>
                 </button>`
               )
               .join("")}
           </nav>`
        : ""
    }`;

  itens.innerHTML = edicao.itens
    .map((item, i) => {
      const partes = String(item.texto).split(/Porque interessa:\s*/i);
      const corpo = partes[0].trim();
      // O rótulo já diz "Porque interessa", por isso a frase começa em maiúscula.
      const porque = partes[1]?.trim().replace(/^./, (c) => c.toUpperCase());
      const marca = [
        tem(item.capitulo) ? `Cap. ${item.capitulo}` : "",
        item.rubrica ? esc(item.rubrica) : "",
      ].filter(Boolean);
      return `<article class="verbete" id="verbete-${i}" style="--marcador:${cor}">
        <div class="verbete-meta">
          ${marca.length ? `<span class="capitulo rotulo">${marca.join(" · ")}</span>` : ""}
          ${
            eAula
              ? `<span class="passo-aula rotulo">${i + 1} de ${edicao.itens.length}</span>`
              : `<span class="impacto rotulo" data-nivel="${esc(item.impacto)}">
                   <i></i><i></i><i></i> impacto ${esc(item.impacto)}
                 </span>`
          }
        </div>
        <h3>${esc(item.titulo)}</h3>
        ${
          /* A imagem faz parte da aula, não é enfeite: a rotina pede-a por termo,
             o Worker vai buscá-la ao Commons e até agora ela chegava aqui e não
             era desenhada. O mesmo valia para os pontos de retenção. */
          item.imagem
            ? `<figure class="foto-artigo">
                 <img src="${esc(item.imagem.url)}" alt="" loading="lazy" decoding="async">
                 <figcaption>${esc(item.imagem.credito)}</figcaption>
               </figure>`
            : ""
        }
        ${corpo
          .split(/\n{2,}/)
          .map((par) => `<p>${esc(par.trim())}</p>`)
          .join("")}
        ${
          item.pontos?.length
            ? `<section class="resumo-rapido">
                 <p class="cabeca rotulo">
                   <svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>
                   Resumo rápido
                 </p>
                 <ol>${item.pontos.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ol>
               </section>`
            : ""
        }
        ${porque ? `<div class="porque"><b>Porque interessa</b>${esc(porque)}</div>` : ""}
        <div class="fontes">${item.fontes
          .map(
            (f) =>
              `<a class="fonte" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.titulo)} ↗</a>`
          )
          .join("")}</div>
        <div class="accoes">
          <button class="btn" data-acao="nota" data-item="${i}">Guardar nota</button>
          <button class="btn" data-acao="cartao" data-item="${i}">Fazer cartão</button>
        </div>
      </article>`;
    })
    .join("");

  if (eAula) itens.insertAdjacentHTML("beforeend", fechoDaAula(rotina, data));
  completarImagens(edicao.itens, itens);
}

/* ---------------------------------------------------- imagens que faltaram --- */

const semMarcas = (html) =>
  new DOMParser().parseFromString(String(html || ""), "text/html").body.textContent.replace(/\s+/g, " ").trim();

/**
 * Uma pesquisa no Commons, com o mesmo critério do Worker: só serve um ficheiro
 * que tenha no nome uma palavra do que se pediu. Larguras só das padrão (1280).
 */
async function pesquisarCommons(termo) {
  const pergunta = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*",
    generator: "search", gsrsearch: `${termo} filetype:bitmap|drawing`,
    gsrnamespace: "6", gsrlimit: "6",
    prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1280",
  });
  const r = await fetch(`https://commons.wikimedia.org/w/api.php?${pergunta}`);
  if (!r.ok) throw new Error(`commons ${r.status}`);
  const dados = await r.json();
  if (dados?.error) throw new Error(`commons ${dados.error.code}`); // vem com HTTP 200
  const palavras = termo.toLowerCase().split(/[^a-zà-ÿ0-9]+/i).filter((p) => p.length >= 4);
  let melhor = null;
  for (const pagina of dados?.query?.pages || []) {
    const info = pagina.imageinfo?.[0];
    const url = info?.thumburl || info?.url || "";
    if (!url.startsWith("https://upload.wikimedia.org/")) continue;
    const titulo = String(pagina.title || "").toLowerCase();
    const acertos = palavras.filter((p) => titulo.includes(p)).length;
    if (palavras.length && !acertos) continue;
    if (melhor && acertos <= melhor.acertos) continue;
    const autor = semMarcas(info.extmetadata?.Artist?.value).slice(0, 90) || "Wikimedia Commons";
    const licenca = semMarcas(info.extmetadata?.LicenseShortName?.value).slice(0, 40);
    melhor = { acertos, url, credito: [autor, licenca].filter(Boolean).join(" · ") };
  }
  return melhor;
}

/** O termo inteiro primeiro; se não der nada, só as primeiras palavras. */
async function acharImagem(termo) {
  const palavras = termo.split(/\s+/).filter(Boolean);
  const tentativas = [termo, ...[3, 2].filter((n) => palavras.length > n).map((n) => palavras.slice(0, n).join(" "))];
  for (const t of tentativas) {
    // "Search too busy" é frequente e passa depressa: insiste-se duas vezes.
    let achada = null;
    for (let vez = 1; ; vez++) {
      try {
        achada = await pesquisarCommons(t);
        break;
      } catch (erro) {
        if (vez === 3) throw erro;
        await new Promise((r) => setTimeout(r, vez * 1500));
      }
    }
    if (achada) return achada;
  }
  return null;
}

/**
 * Quando o Worker não conseguiu a imagem ao publicar, deixa o termo no tema e é
 * o telemóvel que a procura. Uma a uma, e guardada, para só se pedir uma vez.
 */
async function completarImagens(temas, sitio) {
  const CHAVE = "venera:imagens";
  let guardadas = {};
  try { guardadas = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { /* começa vazia */ }
  const faltam = temas
    .map((item, i) => ({ termo: !item.imagem && item.imagem_por_achar, artigo: sitio.querySelector(`#verbete-${i}`) }))
    .filter((f) => f.termo && f.artigo);
  for (const { termo, artigo } of faltam) {
    try {
      const imagem = guardadas[termo] || (await acharImagem(termo));
      if (!artigo.isConnected) return; // já se mudou de aula
      if (!imagem) continue;
      guardadas[termo] = { url: imagem.url, credito: imagem.credito };
      artigo.querySelector("h3")?.insertAdjacentHTML(
        "afterend",
        `<figure class="foto-artigo">
           <img src="${esc(imagem.url)}" alt="" loading="lazy" decoding="async">
           <figcaption>${esc(imagem.credito)}</figcaption>
         </figure>`
      );
      localStorage.setItem(CHAVE, JSON.stringify(guardadas));
    } catch {
      // sem rede ou Commons em baixo: a aula lê-se na mesma
    }
  }
}

/** Marcar e desmarcar uma aula como lida. É o leitor que decide. */
function marcarLida(rotina, data, lida) {
  alterar("leituras", { id: chaveAula(rotina, data), lido: !!lida, apagado: false });
  const rodape = $("#fecho-aula");
  if (rodape) rodape.outerHTML = fechoDaAula(rotina, data);
}

/* O bloco do fim da aula. Ler por alto não é ler: quem decide se aquilo conta
   é quem leu, não um contador de scroll. */
function fechoDaAula(rotina, data) {
  const lida = lidaEm(rotina, data);
  return `<div class="fecho-aula" id="fecho-aula" data-lida="${lida ? "sim" : "nao"}">
    <p class="titulo">${lida ? "Aula concluída" : "Leste esta aula até ao fim?"}</p>
    <p class="nota">${
      lida
        ? `Marcada a ${esc(dataCurta(new Date(lida).toISOString().slice(0, 10)))}. Conta para o percurso do curso.`
        : "Só marcada é que conta como feita. Enquanto não estiver, o curso continua a mostrá-la por ler."
    }</p>
    <button class="btn" ${lida ? "" : 'data-tom="forte"'} data-lida-aula="${esc(rotina)}"
      data-data="${esc(data)}" data-valor="${lida ? "nao" : "sim"}">
      ${lida ? "Afinal não li" : "✓ Li esta aula"}
    </button>
  </div>`;
}

$("#edicao-cabecalho").addEventListener("click", (e) => {
  const alvo = e.target.closest("[data-verbete]");
  if (!alvo) return;
  $(`#verbete-${alvo.dataset.verbete}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
});

/* ----------------------------------------------------------------- notas --- */

const ETIQUETAS = [
  ["☰", "Todas"],
  ["💡", "Ideias"],
  ["📖", "Leituras"],
  ["👤", "Pessoais"],
  ["🗄️", "Arquivo"],
];

/** Etiqueta escolhida nas fichas. "Todas" mostra tudo menos o arquivo. */
let etiquetaEscolhida = "Todas";

function desenharNotas() {
  const procura = $("#procura").value.trim().toLowerCase();
  const todas = vivos("notas");

  $("#etiquetas-notas").innerHTML = ETIQUETAS.map(
    ([emoji, nome]) => `<button class="ficha-genero" data-etiqueta="${esc(nome)}"
      aria-current="${etiquetaEscolhida === nome}"><i class="emoji">${emoji}</i>${esc(nome)}</button>`
  ).join("");

  const lista = todas
    .filter((n) =>
      etiquetaEscolhida === "Todas" ? n.etiqueta !== "Arquivo" : n.etiqueta === etiquetaEscolhida
    )
    .filter((n) => !procura || `${n.titulo} ${n.texto}`.toLowerCase().includes(procura))
    .sort((a, b) => b.atualizado_em - a.atualizado_em);

  if (lista.length) {
    $("#lista-notas").innerHTML = lista
      .map((n) => {
        const quando = n.origem
          ? `${NOMES[n.origem.rotina] || n.origem.rotina} · ${dataCurta(n.origem.data)}`
          : dataCurta(new Date(n.atualizado_em).toISOString().slice(0, 10));
        return `<article class="nota" data-nota="${esc(n.id)}">
          <span class="quando">${esc(quando)}</span>
          <h4>${esc(n.titulo || "Sem título")}</h4>
          ${n.texto ? `<p>${esc(n.texto)}</p>` : ""}
          ${n.etiqueta ? `<span class="selo-etiqueta" data-et="${esc(n.etiqueta)}">${esc(n.etiqueta)}</span>` : ""}
        </article>`;
      })
      .join("");
    return;
  }

  const filtrado = procura || etiquetaEscolhida !== "Todas";
  $("#lista-notas").innerHTML = todas.length && filtrado
    ? vazio(
        "Nada encontrado",
        procura ? "Nenhuma nota tem essas palavras." : `Ainda não há notas em ${etiquetaEscolhida}.`
      )
    : `<div class="convite-livros">
        <span class="medalha"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 3h9l3 3v15H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg></span>
        <h3>Ainda não há notas</h3>
        <p>Abre uma edição e guarda o que interessa — ou escreve uma nota solta.</p>
        <button class="btn" data-tom="forte" id="btn-primeira-nota">Escrever a primeira nota</button>
        <div class="duas-colunas">
          <div><b>Escreve livremente</b><span>Captura pensamentos, ideias e reflexões.</span></div>
          <div><b>Organiza e encontra</b><span>Mantém tudo arrumado e fácil de rever.</span></div>
        </div>
      </div>`;
}

$("#lista-notas").addEventListener("click", (e) => {
  if (e.target.closest("#btn-primeira-nota")) abrirFolha("nota-nova", {});
});

$("#quote").addEventListener("click", (e) => {
  // "Ver mais quotes" salta para a seguinte da lista, sem esperar por amanhã.
  if (!e.target.closest("#btn-outra-quote")) return;
  saltoQuote += 1;
  desenharQuote();
});

$("#etiquetas-notas").addEventListener("click", (e) => {
  const ficha = e.target.closest("[data-etiqueta]");
  if (!ficha) return;
  etiquetaEscolhida = ficha.dataset.etiqueta;
  desenharNotas();
});

/* --------------------------------------------------------------- revisão --- */

const NOTAS_SM2 = [
  { q: 1, rotulo: "Outra vez" },
  { q: 3, rotulo: "Difícil" },
  { q: 4, rotulo: "Bom" },
  { q: 5, rotulo: "Fácil" },
];

/**
 * SM-2 com dois desvios deliberados: no algoritmo original, "Difícil" e "Bom"
 * dão sempre o mesmo intervalo e só mexem na facilidade — os botões ficariam
 * todos com o mesmo prazo. Aqui "Fácil" salta à frente e "Difícil" avança devagar.
 * q<3 devolve o cartão ao fim da sessão em vez de o adiar para outro dia.
 */
function agendar(sm2, q) {
  let { intervalo, facilidade, repeticoes, revisoes } = sm2;
  if (q < 3) {
    repeticoes = 0;
    intervalo = 0;
  } else {
    repeticoes += 1;
    if (repeticoes === 1) intervalo = q === 5 ? 4 : 1;
    else if (repeticoes === 2) intervalo = q === 5 ? 10 : 6;
    else if (q === 3) intervalo = Math.max(intervalo + 1, Math.round(intervalo * 1.2));
    else intervalo = Math.round(intervalo * facilidade * (q === 5 ? 1.3 : 1));
  }
  facilidade = Math.max(1.3, facilidade + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  return {
    intervalo,
    facilidade: Number(facilidade.toFixed(2)),
    repeticoes,
    revisoes: (revisoes || 0) + 1,
    // Acerto é ter-se lembrado: "Difícil", "Bom" ou "Fácil". "Outra vez" não conta.
    acertos: (sm2.acertos || 0) + (q >= 3 ? 1 : 0),
    ultima: Date.now(),
    proxima: Date.now() + (intervalo === 0 ? 6e5 : intervalo * DIA),
  };
}

const prazo = (dias) => (dias === 0 ? "10 min" : dias === 1 ? "1 dia" : `${dias} dias`);

const devidos = () => vivos("cartoes").filter((c) => (c.sm2?.proxima || 0) <= Date.now());

function contarRevisao() {
  const n = devidos().length;
  const alvo = $("#conta-revisao");
  alvo.textContent = n || "";
  alvo.dataset.zero = n ? "nao" : "sim";
}

/* Entrar no módulo mostra o painel; a sessão só arranca a pedido. */
function comecarRevisao() {
  $("#revisao-painel").hidden = false;
  $("#revisao-sessao").hidden = true;
  desenharPainelRevisao();
}

/**
 * Os métodos de estudo. Cada um é uma forma diferente de escolher e apresentar
 * os cartões — não são etiquetas decorativas: a fila muda mesmo.
 */
const METODOS = {
  espacada: {
    nome: "Revisão ativa e espaçada",
    texto: "Revê no momento certo, retém mais tempo.",
    cor: "var(--latao)",
    icone: `<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="8" cy="14" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="16" cy="14" r="1"/><circle cx="8" cy="18" r="1"/><circle cx="12" cy="18" r="1"/></svg>`,
    fila: () => devidos().sort((a, b) => a.sm2.proxima - b.sm2.proxima),
    vazio: "Nada devido. Os cartões voltam sozinhos quando chegar a altura.",
  },
  flashcards: {
    nome: "Flashcards",
    texto: "Frente e verso, com o verso escondido até dizeres.",
    cor: "var(--latao)",
    icone: `<svg viewBox="0 0 24 24"><rect x="2.5" y="8" width="14" height="10.5" rx="2"/><path d="M6 6h11.5a2 2 0 0 1 2 2v8.5"/><path d="M9 4h9a2.5 2.5 0 0 1 2.5 2.5V15"/><path d="M6 12h7M6 15h4"/></svg>`,
    fila: (todos) => baralhar(todos),
    vazio: "Ainda não há cartões. Faz um a partir de uma nota ou de uma edição.",
  },
  intercalada: {
    nome: "Prática intercalada",
    texto: "Mistura assuntos: nunca dois seguidos do mesmo tema.",
    cor: "var(--latao)",
    icone: `<svg viewBox="0 0 24 24"><path d="M5 18c3.5 0 3-6 7-8s6 1 7-3" stroke-dasharray="2.2 2.4"/><circle cx="5" cy="18" r="2" fill="currentColor" stroke="none"/><circle cx="19" cy="6" r="2" fill="currentColor" stroke="none"/></svg>`,
    fila: (todos) => intercalar(baralhar(todos)),
    vazio: "Ainda não há cartões para misturar.",
  },
  micro: {
    nome: "Micro-learning",
    texto: "Cinco cartões, poucos minutos, várias vezes ao dia.",
    cor: "var(--latao)",
    icone: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    fila: (todos) => (devidos().length ? devidos() : baralhar(todos)).slice(0, 5),
    vazio: "Ainda não há cartões.",
  },
  recuperacao: {
    nome: "Recuperação ativa",
    texto: "Escreve de cabeça antes de ver a resposta.",
    cor: "var(--latao)",
    icone: `<svg viewBox="0 0 24 24"><path d="M9.5 4.5A3.5 3.5 0 0 0 6 8a3 3 0 0 0-2 5.2A3.2 3.2 0 0 0 7 19h2.5z"/><path d="M14.5 4.5A3.5 3.5 0 0 1 18 8a3 3 0 0 1 2 5.2A3.2 3.2 0 0 1 17 19h-2.5z"/><path d="M12 4v16M9 9h1.5M14.5 9H13M9.5 14H11M14.5 14H13"/></svg>`,
    fila: (todos) => baralhar(devidos().length ? devidos() : todos),
    escrever: true,
    vazio: "Ainda não há cartões para testar.",
  },
  palacio: {
    nome: "Palácio da memória",
    texto: "Associa cada ideia a um lugar da casa.",
    cor: "var(--latao)",
    icone: `<svg viewBox="0 0 24 24"><path d="M4 21V9l2-2 2 2V9h8V7l2-2 2 2v12z"/><path d="M10 21v-5h4v5"/><path d="M18 5V2.5l2.5 1L18 5"/></svg>`,
    fila: (todos) => baralhar(todos).slice(0, LUGARES.length),
    lugares: true,
    vazio: "Ainda não há cartões para arrumar no palácio.",
  },
};

/* Os lugares do percurso. São sempre os mesmos e pela mesma ordem: é isso que
   faz o método funcionar — o sítio é a pista para a memória. */
const LUGARES = [
  "à porta de entrada",
  "no corredor",
  "na sala, junto ao sofá",
  "na cozinha, sobre a bancada",
  "à mesa de jantar",
  "na secretária",
  "no quarto, na mesa de cabeceira",
];

const baralhar = (lista) => {
  const c = [...lista];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
};

/** Reordena para que dois cartões seguidos não venham do mesmo assunto. */
function intercalar(lista) {
  const porAssunto = new Map();
  for (const c of lista) {
    const chave = assuntoDoCartao(c);
    if (!porAssunto.has(chave)) porAssunto.set(chave, []);
    porAssunto.get(chave).push(c);
  }
  const montes = [...porAssunto.values()].sort((a, b) => b.length - a.length);
  const saida = [];
  while (montes.some((m) => m.length)) {
    for (const monte of montes) if (monte.length) saida.push(monte.shift());
  }
  return saida;
}

function arrancarSessao(metodo = "espacada") {
  const m = METODOS[metodo] || METODOS.espacada;
  estado.metodo = metodo;
  estado.fila = m.fila(vivos("cartoes"));
  estado.total = estado.fila.length;
  estado.resposta = "";
  $("#revisao-painel").hidden = true;
  $("#revisao-sessao").hidden = false;
  $("#nome-metodo").textContent = m.nome;
  proximoCartao();
}

/** A que assunto pertence o cartão: a rotina de origem, ou "Soltos". */
const assuntoDoCartao = (c) =>
  c.origem?.rotina ? NOMES[c.origem.rotina] || c.origem.rotina : "Soltos";

const COR_ASSUNTO = (nome) =>
  nome === NOMES["financas-geopolitica"]
    ? "var(--latao)"
    : nome === NOMES["inteligencia-artificial"]
      ? "var(--indigo)"
      : "var(--papel-fosco)";

function desenharPainelRevisao() {
  const cartoes = vivos("cartoes");
  const paraHoje = devidos();
  const revisoes = cartoes.reduce((n, c) => n + (c.sm2.revisoes || 0), 0);
  const acertos = cartoes.reduce((n, c) => n + (c.sm2.acertos || 0), 0);
  const taxa = revisoes ? Math.round((acertos / revisoes) * 100) : 0;

  const hoje = new Date();
  $("#data-revisao").textContent = hoje.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
  $("#dia-revisao").textContent = hoje.toLocaleDateString("pt-PT", { weekday: "long" });

  const mosaico = (icone, n, etiqueta) =>
    `<div class="mosaico"><span class="icone">${icone}</span><span class="n">${n}</span><span class="et">${etiqueta}</span></div>`;

  $("#revisao-numeros").innerHTML = [
    mosaico(`<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4h-4"/></svg>`, paraHoje.length, "A rever hoje"),
    mosaico(`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>`, revisoes, "Revisões feitas"),
    mosaico(`<svg viewBox="0 0 24 24"><path d="M12 2c1 4-2 5-2 8a4 4 0 0 0 8 0c0-1-.4-2-1-3 2 2 3 4 3 6a8 8 0 0 1-16 0c0-5 5-7 8-11z"/></svg>`, sequenciaDeDias(), "Dias seguidos"),
    mosaico(`<svg viewBox="0 0 24 24"><path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/></svg>`, revisoes ? `${taxa}%` : "—", "Taxa de acerto"),
  ].join("");

  // Hoje, por assunto
  $("#revisao-devidos").textContent = paraHoje.length;
  const porAssunto = {};
  for (const c of paraHoje) porAssunto[assuntoDoCartao(c)] = (porAssunto[assuntoDoCartao(c)] || 0) + 1;
  const assuntos = Object.entries(porAssunto).sort((a, b) => b[1] - a[1]);

  $("#revisao-legenda").innerHTML =
    assuntos
      .map(
        ([nome, n]) =>
          `<li style="--ponto:${COR_ASSUNTO(nome)}">${esc(nome)}<span class="n">${n}</span></li>`
      )
      .join("") || `<li style="--ponto:var(--tinta-3)">nada devido</li>`;

  const feitosHoje = cartoes.filter(
    (c) => c.sm2.ultima && new Date(c.sm2.ultima).toDateString() === hoje.toDateString()
  ).length;
  const alvo = paraHoje.length + feitosHoje;
  $("#revisao-anel").innerHTML = anel(alvo ? Math.round((feitosHoje / alvo) * 100) : 0);

  $("#btn-comecar-revisao").disabled = !paraHoje.length;
  $("#btn-comecar-revisao").textContent = paraHoje.length ? "▶ Começar revisão" : "Nada para rever agora";

  // Métodos: só os que existem de facto.
  $("#revisao-metodos").innerHTML = Object.entries(METODOS)
    .map(
      ([chave, m]) => {
        // Quantos cartões esta estratégia usaria agora: é a diferença entre
        // escolher às cegas e saber o que vem a seguir.
        const quantos = m.fila(cartoes).length;
        // Div e não button: o navegador aperta o conteúdo de um <button> a uma
        // altura própria, e as últimas linhas do texto acabavam por baixo do
        // rodapé. Com role e tabindex continua a ser tocável e navegável.
        return `<div class="metodo" role="button" tabindex="0" data-metodo="${chave}" style="--ponto:${m.cor}">
          <span class="icone">${m.icone}</span>
          <h4>${esc(m.nome)}</h4>
          <p>${esc(m.texto)}</p>
          <span class="rodape-metodo">
            <i class="quantos">${quantos} ${quantos === 1 ? "cartão" : "cartões"}</i>
            <span class="selo">Começar ›</span>
          </span>
        </div>`;
      }
    )
    .join("");

  // Próximas: agrupadas pelo dia em que ficam devidas.
  const futuros = cartoes.filter((c) => c.sm2.proxima > Date.now());
  const porDia = {};
  for (const c of futuros) {
    const chave = new Date(c.sm2.proxima).toDateString();
    (porDia[chave] ||= []).push(c);
  }
  const dias = Object.entries(porDia)
    .sort((a, b) => new Date(a[0]) - new Date(b[0]))
    .slice(0, 5);

  $("#revisao-proximas").innerHTML =
    dias
      .map(([chave, lista]) => {
        const d = new Date(chave);
        const assunto = assuntoDoCartao(lista[0]);
        const emDias = Math.max(1, Math.round((d - new Date().setHours(0, 0, 0, 0)) / DIA));
        return `<div class="proxima-revisao" style="--ponto:${COR_ASSUNTO(assunto)}">
          <span class="dia"><b>${d.getDate()}</b><span>${d.toLocaleDateString("pt-PT", { month: "short" })}</span></span>
          <span class="corpo">
            <b>${lista.length} ${lista.length === 1 ? "conceito" : "conceitos"}</b>
            <span>${esc(assunto)} · daqui a ${prazo(emDias)}</span>
          </span>
        </div>`;
      })
      .join("") ||
    `<p class="linha"><span class="texto"><span>Sem revisões agendadas. Faz cartões a partir das notas ou dos temas.</span></span></p>`;
}

$("#btn-comecar-revisao").addEventListener("click", () => arrancarSessao("espacada"));

// Cada método arranca a sua sessão; a técnica de Feynman abre uma nota.
/* As duas metades da aba: estudar agora ou ver a evolução. */
document.querySelectorAll("[data-meia-revisao]").forEach((b) =>
  b.addEventListener("click", () => {
    const meia = b.dataset.meiaRevisao;
    document
      .querySelectorAll("[data-meia-revisao]")
      .forEach((x) => x.setAttribute("aria-selected", x.dataset.meiaRevisao === meia));
    $("#meia-estudar").hidden = meia !== "estudar";
    $("#meia-progresso").hidden = meia !== "progresso";
  })
);

$("#revisao-metodos").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const alvo = e.target.closest("[data-metodo]");
  if (!alvo) return;
  e.preventDefault();
  alvo.click();
});

$("#revisao-metodos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-metodo]");
  if (b) arrancarSessao(b.dataset.metodo);
});

$("#revisao-feynman").addEventListener("click", () => {
  const cartoes = vivos("cartoes");
  const alvo = baralhar(devidos().length ? devidos() : cartoes)[0];
  abrirFolha("nota-nova", {
    frente: alvo ? `Explicar: ${alvo.frente}` : "Explicar em palavras minhas",
    verso: alvo
      ? `${alvo.frente}\n\nExplica como se estivesses a ensinar alguém que nunca ouviu falar disto. Onde tropeçares, é aí que ainda não sabes.\n\n`
      : "Escolhe um conceito e explica-o como se estivesses a ensinar alguém.\n\n",
    etiqueta: "Ideias",
  });
});
$("#btn-sair-revisao").addEventListener("click", comecarRevisao);

function proximoCartao() {
  estado.cartaoAtual = estado.fila[0] || null;
  estado.versoVisivel = false;
  estado.resposta = "";
  desenharRevisao();
}

function desenharRevisao() {
  const palco = $("#palco-revisao");
  const feitos = (estado.total || 0) - estado.fila.length;
  $("#progresso-revisao").textContent = estado.total ? `${feitos} de ${estado.total}` : "";
  $("#barra-revisao").style.width = estado.total ? `${(feitos / estado.total) * 100}%` : "0%";

  const metodo = METODOS[estado.metodo] || METODOS.espacada;

  if (!estado.cartaoAtual) {
    const totalCartoes = vivos("cartoes").length;
    palco.innerHTML = totalCartoes
      ? vazio(estado.total ? "Sessão terminada" : "Nada a rever", metodo.vazio)
      : vazio("Ainda não há cartões", "Abre uma edição e transforma um tema num cartão.");
    contarRevisao();
    return;
  }

  const c = estado.cartaoAtual;
  const posicao = (estado.total || 0) - estado.fila.length;

  palco.innerHTML = `
    ${
      // No palácio da memória o lugar vem antes da pergunta: é o sítio que
      // serve de pista, e é por isso que a ordem é sempre a mesma.
      metodo.lugares
        ? `<p class="lugar-palacio"><i>📍</i>${esc(LUGARES[posicao % LUGARES.length])}</p>`
        : ""
    }
    <div class="cartao">
      <div class="frente">${esc(c.frente)}</div>
      ${estado.versoVisivel ? `<div class="verso">${esc(c.verso)}</div>` : ""}
      ${
        // Recuperação ativa: escreve-se de cabeça antes de revelar, e depois
        // fica lado a lado com a resposta certa.
        metodo.escrever && estado.versoVisivel && estado.resposta
          ? `<div class="tua-resposta"><span class="rotulo">o que escreveste</span>${esc(estado.resposta)}</div>`
          : ""
      }
    </div>
    ${
      estado.versoVisivel
        ? `<div class="notas-revisao">${NOTAS_SM2.map(
            (n) =>
              `<button class="btn" data-nota-sm2="${n.q}">${n.rotulo}<small>${prazo(
                agendar(c.sm2, n.q).intervalo
              )}</small></button>`
          ).join("")}</div>`
        : `${
            metodo.escrever
              ? `<textarea class="campo" id="resposta-revisao" placeholder="Escreve a resposta de cabeça">${esc(
                  estado.resposta || ""
                )}</textarea>`
              : ""
          }
           <div class="accoes" style="margin-top:0.9rem">
             <button class="btn" data-tom="forte" id="btn-ver" style="flex:1">Ver resposta</button>
             <button class="btn" data-editar-cartao="${esc(c.id)}">Editar</button>
           </div>`
    }`;
}

function classificar(q) {
  const c = estado.cartaoAtual;
  c.sm2 = agendar(c.sm2, q);
  alterar("cartoes", c);
  estado.fila.shift();
  if (q < 3) estado.fila.push(c); // volta no fim da sessão
  proximoCartao();
}

/* ----------------------------------------------------------------- folha --- */

const folha = $("#folha");
let contexto = null;

function abrirFolha(modo, dados = {}) {
  contexto = { modo, ...dados };
  const nota = modo.startsWith("nota");
  // Duas palavras, duas cores: a segunda é que diz de que peça se trata.
  const [verbo, peca] = {
    "nota-nova": ["Nova", "nota"],
    "nota-editar": ["Editar", "nota"],
    "cartao-novo": ["Novo", "cartão"],
    "cartao-editar": ["Editar", "cartão"],
  }[modo];
  const alvoTitulo = $("#folha-titulo");
  if (alvoTitulo) alvoTitulo.innerHTML = `${verbo} <i>${peca}</i>`;
  porTexto(
    "#folha-sub",
    nota ? "Regista as tuas ideias, leituras e reflexões." : "A frente pergunta, o verso responde."
  );
  porTexto("#folha-rotulo", dados.origem
    ? NOMES[dados.origem.rotina] || dados.origem.rotina
    : nota
      ? "Nota solta"
      : "Cartão solto"
  );
  porTexto(
    "#folha-origem-data",
    dados.origem ? diaPorExtenso(dados.origem.data) : "Sem ligação a uma edição"
  );

  porTexto("#folha-rot-frente", nota ? "Título" : "Frente — a pergunta");
  porTexto("#folha-rot-verso", nota ? "Conteúdo da nota" : "Verso — a resposta");
  $("#folha-frente").placeholder = nota ? "Título" : "A pergunta";
  $("#folha-verso").placeholder = nota ? "O que queres guardar" : "A resposta";
  $("#folha-frente").value = dados.frente || "";
  $("#folha-verso").value = dados.verso || "";
  // A etiqueta só faz sentido nas notas; nos cartões a fila esconde-se.
  $("#folha-etiquetas").hidden = !nota;
  const rotEtiquetas = $("#folha-rot-etiquetas");
  if (rotEtiquetas) rotEtiquetas.hidden = !nota;
  marcarEtiqueta(dados.etiqueta || (etiquetaEscolhida !== "Todas" ? etiquetaEscolhida : ""));
  $("#folha-aviso").textContent = "";
  $("#folha-apagar").hidden = !modo.endsWith("editar");
  $("#folha-para-cartao").hidden = modo !== "nota-editar";
  pintarContaFolha();
  folha.showModal();
  const corpo = $(".corpo-folha");
  if (corpo) corpo.scrollTop = 0;
  // Só o que está vazio é que chama o teclado. A editar, o teclado a subir de
  // imediato tapava metade do texto que se veio ler.
  if (modo.endsWith("nova") || modo.endsWith("novo")) $("#folha-frente").focus();
}

/** O dia por extenso, quando a data vier no formato esperado. */
function diaPorExtenso(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) ? porExtenso(iso) : String(iso || "");
}

function pintarContaFolha() {
  const conta = $("#folha-conta");
  if (!conta) return;
  const texto = $("#folha-verso")?.value.trim() || "";
  const n = texto ? texto.split(/\s+/).length : 0;
  conta.textContent = n === 1 ? "1 palavra" : `${n} palavras`;
}

$("#folha-verso")?.addEventListener("input", pintarContaFolha);
$("#folha-fechar")?.addEventListener("click", () => folha.close());

function marcarEtiqueta(valor) {
  contexto.etiqueta = valor || "";
  document
    .querySelectorAll("[data-etiqueta]")
    .forEach((b) =>
      b.setAttribute("aria-current", b.dataset.etiqueta === contexto.etiqueta ? "true" : "false")
    );
}

// Tocar na etiqueta já escolhida tira-a: uma nota pode não ter nenhuma.
$("#folha-etiquetas")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-etiqueta]");
  if (b) marcarEtiqueta(contexto.etiqueta === b.dataset.etiqueta ? "" : b.dataset.etiqueta);
});

function guardarFolha() {
  const frente = $("#folha-frente").value.trim();
  const verso = $("#folha-verso").value.trim();
  const nota = contexto.modo.startsWith("nota");

  if (!nota && !frente) return ($("#folha-aviso").textContent = "A frente do cartão não pode ficar vazia.");
  if (nota && !frente && !verso) return ($("#folha-aviso").textContent = "Escreve um título ou um texto.");

  if (nota) {
    const item = estado.biblioteca.notas[contexto.id] || {
      id: id(),
      criado_em: Date.now(),
      origem: contexto.origem || null,
      apagado: false,
    };
    alterar("notas", { ...item, titulo: frente, texto: verso, etiqueta: contexto.etiqueta || "" });
    desenharNotas();
  } else {
    const item = estado.biblioteca.cartoes[contexto.id] || {
      id: id(),
      criado_em: Date.now(),
      origem: contexto.origem || null,
      apagado: false,
      sm2: { intervalo: 0, facilidade: 2.5, repeticoes: 0, proxima: Date.now(), revisoes: 0 },
    };
    alterar("cartoes", { ...item, frente, verso });
    contarRevisao();
    if (estado.vista === "revisao") desenharRevisao();
  }
  folha.close();
}

function apagarFolha() {
  const tipo = contexto.modo.startsWith("nota") ? "notas" : "cartoes";
  const item = estado.biblioteca[tipo][contexto.id];
  if (item) apagarItem(tipo, { ...item }, item.titulo || item.frente);
  folha.close();
  if (tipo === "notas") desenharNotas();
  else {
    estado.fila = estado.fila.filter((c) => c.id !== contexto.id);
    contarRevisao();
    proximoCartao();
  }
}

/* ---------------------------------------------------------------- eventos --- */

document.addEventListener("click", (evento) => {
  const alvo = evento.target.closest("[data-ir], [data-rotina], [data-acao], [data-nota], [data-nota-sm2], [data-editar-cartao], #btn-ver, #btn-nota-nova, #btn-chave, #btn-desfazer, [data-lida-aula], #folha-guardar, #folha-cancelar, #folha-apagar, #folha-para-cartao, #estado");
  if (!alvo) return;

  if (alvo.dataset.ir) return irPara(alvo.dataset.ir);
  if (alvo.dataset.rotina) return irPara("edicao", alvo.dataset.rotina, alvo.dataset.data);

  if (alvo.dataset.lidaAula) {
    return marcarLida(alvo.dataset.lidaAula, alvo.dataset.data, alvo.dataset.valor === "sim");
  }

  if (alvo.dataset.acao) {
    const item = estado.edicaoAberta.itens[Number(alvo.dataset.item)];
    const origem = { rotina: estado.edicaoAberta.rotina, data: estado.edicaoAberta.data };
    const texto = String(item.texto).replace(/\s*Porque interessa:\s*/i, "\n\nPorque interessa: ");
    if (alvo.dataset.acao === "nota") {
      abrirFolha("nota-nova", { origem, frente: item.titulo, verso: texto });
    } else {
      abrirFolha("cartao-novo", { origem, frente: "", verso: texto });
    }
    return;
  }

  if (alvo.dataset.nota) {
    const n = estado.biblioteca.notas[alvo.dataset.nota];
    return abrirFolha("nota-editar", {
      id: n.id,
      frente: n.titulo,
      verso: n.texto,
      origem: n.origem,
      etiqueta: n.etiqueta,
    });
  }

  if (alvo.dataset.editarCartao) {
    const c = estado.biblioteca.cartoes[alvo.dataset.editarCartao];
    return abrirFolha("cartao-editar", { id: c.id, frente: c.frente, verso: c.verso, origem: c.origem });
  }

  if (alvo.dataset.notaSm2) return classificar(Number(alvo.dataset.notaSm2));

  switch (alvo.id) {
    case "btn-ver":
      // Na recuperação ativa guarda-se o que foi escrito, para ficar lado a
      // lado com a resposta certa.
      estado.resposta = $("#resposta-revisao")?.value.trim() || "";
      estado.versoVisivel = true;
      return desenharRevisao();
    case "btn-nota-nova":
      return abrirFolha("nota-nova", {});
    case "btn-chave":
      return ligar();
    case "folha-guardar":
      return guardarFolha();
    case "folha-cancelar":
      return folha.close();
    case "folha-apagar":
      return apagarFolha();
    case "folha-para-cartao": {
      const titulo = $("#folha-frente").value.trim();
      const corpo = $("#folha-verso").value.trim();
      folha.close();
      return abrirFolha("cartao-novo", { origem: contexto.origem, frente: titulo, verso: corpo });
    }
    case "estado":
      return sincronizar();
    case "btn-atualizar":
      return atualizarTudo();
    case "btn-desfazer":
      return desfazerApagar();
  }
});

mostrarBotaoDesfazer();
tituloAtualizar();

$("#procura").addEventListener("input", desenharNotas);
$("#campo-chave").addEventListener("keydown", (e) => e.key === "Enter" && ligar());

document.addEventListener("keydown", (evento) => {
  if (estado.vista !== "revisao" || folha.open || !estado.cartaoAtual) return;
  if (evento.key === " " && !estado.versoVisivel) {
    evento.preventDefault();
    estado.versoVisivel = true;
    return desenharRevisao();
  }
  if (estado.versoVisivel && ["1", "2", "3", "4"].includes(evento.key)) {
    classificar(NOTAS_SM2[Number(evento.key) - 1].q);
  }
});

window.addEventListener("online", sincronizar);
window.addEventListener("offline", () => marcarEstado("offline", "offline"));

$("#btn-voltar-edicao").addEventListener("click", () => irPara(estado.moduloOrigem || "noticias"));

/* ---------------------------------------------------------------- quotes --- */

/* Colectânea fixa: roda pelo dia do ano, funciona offline e não gasta corridas.
   Todas de obras publicadas e identificadas — se acrescentares, mantém a fonte. */
const QUOTES = [
  ["Não é que tenhamos pouco tempo, é que perdemos muito.", "Séneca, Sobre a Brevidade da Vida"],
  ["Enquanto se adia, a vida passa.", "Séneca, Cartas a Lucílio"],
  ["Nenhum vento é favorável a quem não sabe para que porto se dirige.", "Séneca, Cartas a Lucílio"],
  ["O impedimento à ação faz avançar a ação. O que está no caminho torna-se o caminho.", "Marco Aurélio, Meditações"],
  ["Tens poder sobre a tua mente, não sobre os acontecimentos.", "Marco Aurélio, Meditações"],
  ["A qualidade da tua vida depende da qualidade dos teus pensamentos.", "Marco Aurélio, Meditações"],
  ["Ninguém escreve um livro só; escreve-o com tudo o que leu.", "Montaigne, Ensaios"],
  ["O primeiro princípio é não te enganares a ti próprio — e tu és a pessoa mais fácil de enganar.", "Richard Feynman"],
  ["A ciência é uma forma de não nos enganarmos.", "Richard Feynman"],
  ["Não sobrevive a espécie mais forte, mas a que melhor se adapta à mudança.", "atribuído a Charles Darwin"],
  ["A ignorância gera mais confiança do que o conhecimento.", "Charles Darwin, A Origem do Homem"],
  ["Ler é conversar com os homens mais sábios de séculos passados.", "Descartes, Discurso do Método"],
  ["Divide cada dificuldade em tantas partes quantas forem possíveis para a resolver.", "Descartes, Discurso do Método"],
  ["Alguns livros devem ser provados, outros engolidos, e poucos mastigados e digeridos.", "Francis Bacon, Ensaios"],
  ["O conhecimento é poder.", "Francis Bacon, Meditationes Sacrae"],
  ["Aquele que tem um porquê para viver suporta quase qualquer como.", "Nietzsche, Crepúsculo dos Ídolos"],
  ["Os limites da minha linguagem são os limites do meu mundo.", "Wittgenstein, Tractatus"],
  ["Aquilo de que não se pode falar, deve-se calar.", "Wittgenstein, Tractatus"],
  ["Uma vida não examinada não vale a pena ser vivida.", "Sócrates, em Apologia de Platão"],
  ["Só sei que nada sei.", "atribuído a Sócrates, a partir de Platão"],
  ["Somos aquilo que fazemos repetidamente.", "Will Durant, a resumir Aristóteles"],
  ["O todo é maior do que a soma das partes.", "Aristóteles, Metafísica"],
  ["Aprender sem pensar é trabalho perdido; pensar sem aprender é perigoso.", "Confúcio, Analectos"],
  ["Não te preocupes por não seres conhecido; preocupa-te por não seres digno de o ser.", "Confúcio, Analectos"],
];

let saltoQuote = 0;

function desenharQuote() {
  const inicio = Date.UTC(new Date().getUTCFullYear(), 0, 1);
  const dia = Math.floor((Date.now() - inicio) / DIA);
  const [texto, fonte] = QUOTES[(dia + saltoQuote) % QUOTES.length];
  $("#quote").innerHTML = `<span class="rotulo">Quote do dia ❞</span>
    <blockquote>“${esc(texto)}”</blockquote>
    <figcaption>${esc(fonte)}</figcaption>
    <button class="ver-mais" id="btn-outra-quote">Ver mais quotes ›</button>`;
}

/* ---------------------------------------------------------- aprendizagem --- */

const CORES_AREA = { latao: "var(--latao)", indigo: "var(--indigo)", sobe: "var(--sobe)", rust: "var(--rust)" };

const progressoArea = (a) =>
  a.temas.length ? Math.round((a.temas.filter((t) => t.feito).length / a.temas.length) * 100) : 0;

/**
 * Sequência de dias: dias seguidos, a contar de hoje para trás, com pelo menos
 * uma alteração na biblioteca. Sai do que já existe, não de um contador à parte.
 */
function sequenciaDeDias() {
  const dias = new Set();
  for (const tipo of TIPOS) {
    for (const item of Object.values(estado.biblioteca[tipo])) {
      if (item.atualizado_em) dias.add(new Date(item.atualizado_em).toDateString());
    }
  }
  let conta = 0;
  const cursor = new Date();
  while (dias.has(cursor.toDateString())) {
    conta++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return conta;
}

const anel = (pct) => `<svg class="anel" viewBox="0 0 40 40">
  <circle class="fundo" cx="20" cy="20" r="16"/>
  <circle class="frente" cx="20" cy="20" r="16"
    stroke-dasharray="${(2 * Math.PI * 16).toFixed(1)}"
    stroke-dashoffset="${(2 * Math.PI * 16 * (1 - pct / 100)).toFixed(1)}"/>
  <text x="20" y="20">${pct}</text>
</svg>`;

/* ------------------------------------------------------------ áreas base --- */

/**
 * Seis áreas de arranque, cada uma com um percurso já escrito do princípio ao
 * fim. Semeiam-se uma vez só: se depois forem apagadas, ficam apagadas.
 */
const AREAS_SEMENTE = [
  {
    nome: "Inteligência Artificial",
    sigla: "QUI",
    cor: "indigo",
    rotina: "inteligencia-artificial",
    temas: [], // esta área é o curso: o percurso vem das aulas publicadas
  },
  {
    nome: "Melhoria Pessoal",
    sigla: "DOM",
    cor: "sobe",
    rotina: "curso-uteis",
    temas: [
      "Canalização básica: desentupir, trocar torneira e sifão",
      "Furar parede: brocas, buchas e onde não furar",
      "Pintar uma divisão: preparação, primário e acabamento",
      "Nós essenciais: direito, oito, volta do fiel e nó de pescador",
      "Kit de primeiros socorros e os primeiros cinco minutos",
      "Extintores: classes de fogo e qual usar",
      "Eletricidade: tensão, corrente, resistência e a lei de Ohm",
      "Quadro elétrico: disjuntores, diferencial e o que faz saltar a luz",
      "Trocar tomada, interruptor e ponto de luz em segurança",
      "Usar o multímetro: continuidade, tensão e resistência",
      "Motor a quatro tempos: as quatro fases explicadas",
      "Óleo, filtros e travões: quando mudar e o que verificar",
      "Pneus: pressão, desgaste irregular e mudança de roda",
      "Bateria e alternador: medir e arrancar com pinças",
      "Ler códigos OBD2 e perceber a luz do motor",
      "Orçamento pessoal: registar, categorizar e poupar por objetivo",
      "IRS: escalões, deduções e o que se perde por esquecimento",
      "Contratos e seguros: o que ler antes de assinar",
      "Segurança digital: gestor de palavras-passe e dois fatores",
      "Manutenção de casa e de carro por estação do ano",
      "Cozinha: faca, cortes e o refogado que é base de tudo",
      "Cozinha: ponto da carne, do peixe e dos ovos",
      "Cozinha: arroz, massa e batata sem falhar as proporções",
      "Cozinha: sopa, caldos e cozinhar em lote para a semana",
    ],
  },
  {
    nome: "História",
    sigla: "SEG",
    cor: "rust",
    rotina: "curso-historia",
    temas: [
      "Mesopotâmia e Egito: escrita, cidade e Estado",
      "Grécia: pólis, democracia ateniense e o legado do pensamento",
      "Roma: república, império e as razões da queda",
      "Idade Média: feudalismo, Igreja e as invasões",
      "Formação de Portugal: condado, Afonso Henriques e a reconquista",
      "Expansão marítima: Ceuta, Índia, Brasil e o preço humano",
      "Renascimento, Reforma e revolução científica",
      "Revoluções liberais: França, América e o constitucionalismo",
      "Revolução Industrial e o nascimento do operariado",
      "Primeira República e o Estado Novo em Portugal",
      "Duas guerras mundiais e o Holocausto",
      "Guerra Fria, descolonização e o 25 de Abril",
      "Integração europeia e o mundo depois de 1989",
    ],
  },
  {
    nome: "Línguas",
    sigla: "SEX",
    cor: "indigo",
    rotina: "curso-linguas",
    temas: [
      "Alfabeto, sons nasais e as ligações entre palavras",
      "Cumprimentos, apresentações e tratamento por tu ou vous",
      "Artigos definidos, indefinidos e partitivos",
      "Presente dos verbos em -er, -ir e -re",
      "Être, avoir, aller e faire: os quatro que abrem tudo",
      "Números, horas, dias e datas",
      "Perguntar: est-ce que, inversão e as palavras interrogativas",
      "Passado composto contra imperfeito",
      "Futuro próximo e futuro simples",
      "Pronomes complemento: le, la, lui, y, en",
      "Vocabulário do dia a dia: casa, comida, transportes, trabalho",
      "Subjuntivo presente: quando e porquê",
      "Ler um jornal francês e ouvir rádio sem legendas",
    ],
  },
  {
    nome: "Psicologia",
    sigla: "TER",
    cor: "latao",
    rotina: "curso-psicologia",
    temas: [
      "Processos mentais: perceção, atenção e consciência",
      "Memória: como se forma, como se perde, como se treina",
      "Linguagem e pensamento",
      "Tomada de decisão e os vieses que a torcem",
      "Inteligência emocional e regulação das emoções",
      "Motivação intrínseca contra recompensa externa",
      "Stress, ansiedade e o que o corpo faz com eles",
      "Aprendizagem e condicionamento",
      "Hábitos: como se instalam e como se mudam",
      "Personalidade: os modelos e o que explicam",
      "Comunicação eficaz e escuta ativa",
      "Conflitos, influência e persuasão",
      "Psicopatologias e as principais abordagens terapêuticas",
      "Resiliência, bem-estar e psicologia positiva",
    ],
  },
  {
    nome: "Cultura Geral",
    sigla: "QUA",
    cor: "rust",
    rotina: "curso-cultura",
    temas: [
      "Geografia física: relevo, climas e oceanos",
      "Países, capitais e como se lê um mapa político",
      "Geopolítica: quem manda onde e porquê",
      "Grandes civilizações antigas e o que nos deixaram",
      "Pintura e escultura: das cavernas ao contemporâneo",
      "Arquitetura: os estilos e o que os distingue",
      "Música: erudita, popular e as suas revoluções",
      "Cinema: os filmes que mudaram a linguagem",
      "Obras clássicas da literatura mundial",
      "Filosofia antiga: os gregos e as perguntas que ficaram",
      "Religiões do mundo e as suas mitologias",
      "Ética e moral no dia a dia",
      "Economia global em termos simples",
      "Direitos humanos e sustentabilidade",
    ],
  },
  {
    nome: "Ciência",
    sigla: "SAB",
    cor: "indigo",
    rotina: "curso-ciencia",
    temas: [
      "O método científico: observar, questionar, testar",
      "Mecânica: forças, movimento e energia",
      "Termodinâmica e o que é o calor",
      "Ótica e eletromagnetismo",
      "Relatividade e física quântica em linguagem clara",
      "Estrutura da matéria e ligações químicas",
      "Reações químicas e química orgânica",
      "Biologia celular e genética",
      "Evolução e a origem das espécies",
      "Sistema solar, estrelas e galáxias",
      "Cosmologia, buracos negros e matéria escura",
      "Geologia, meteorologia e mudanças climáticas",
      "Sistema nervoso, cognição e memória",
      "Estatística e probabilidade: ler números sem cair em armadilhas",
    ],
  },
];

/** Semeia as áreas de arranque. Uma vez só: se forem apagadas, ficam apagadas. */
function semearAreas() {
  if (localStorage.getItem("venera:areas-semente")) return;
  localStorage.setItem("venera:areas-semente", "1");
  if (vivos("areas").length) return; // quem já tinha as suas fica com elas
  for (const base of AREAS_SEMENTE) {
    alterar("areas", {
      id: id(),
      nome: base.nome,
      sigla: base.sigla,
      cor: base.cor,
      rotina: base.rotina || "",
      temas: base.temas.map((nome) => ({ nome, feito: false })),
      criado_em: Date.now(),
      apagado: false,
    });
  }
}

/**
 * Migração para a versão 2 das áreas: Mecânica e Eletricidade desaparecem e os
 * seus temas passam para Melhoria Pessoal, que era Coisas úteis. Cada área fica
 * ligada à rotina do seu curso.
 */
function migrarAreas() {
  if (localStorage.getItem("venera:areas-versao") === "2") return;
  localStorage.setItem("venera:areas-versao", "2");

  const porNome = (n) => vivos("areas").find((a) => (a.nome || "").toLowerCase() === n);
  const uteis = porNome("coisas úteis") || porNome("melhoria pessoal");
  if (uteis) {
    const juntar = [porNome("mecânica"), porNome("eletricidade")].filter(Boolean);
    const nomesJa = new Set(uteis.temas.map((t) => t.nome));
    for (const velha of juntar) {
      for (const tema of velha.temas) if (!nomesJa.has(tema.nome)) uteis.temas.push(tema);
      velha.apagado = true;
      alterar("areas", velha);
    }
    uteis.nome = "Melhoria Pessoal";
    uteis.sigla = "MP";
    uteis.rotina = "curso-uteis";
    alterar("areas", uteis);
  }

  // As restantes ganham a rotina do curso correspondente.
  for (const base of AREAS_SEMENTE) {
    const existente = porNome(base.nome.toLowerCase());
    if (existente && !existente.rotina) {
      existente.rotina = base.rotina;
      alterar("areas", existente);
    }
  }

  // A área do curso de IA pode ainda não existir: cria-se sem temas.
  if (!porNome("inteligência artificial")) {
    const ia = AREAS_SEMENTE[0];
    alterar("areas", {
      id: id(),
      nome: ia.nome,
      sigla: ia.sigla,
      cor: ia.cor,
      rotina: ia.rotina,
      temas: [],
      criado_em: Date.now(),
      apagado: false,
    });
  }
}

/**
 * Versão 3: os cursos passam a ser quatro. O Francês alarga-se a Línguas e a
 * Cozinha deixa de ser área própria — os seus temas entram na Melhoria Pessoal.
 */
function migrarCursos() {
  if (localStorage.getItem("venera:areas-versao") === "3") return;
  localStorage.setItem("venera:areas-versao", "3");

  const porNome = (n) => vivos("areas").find((a) => (a.nome || "").toLowerCase() === n);

  const frances = porNome("francês");
  if (frances) {
    frances.nome = "Línguas";
    frances.sigla = "LN";
    frances.rotina = "curso-linguas";
    alterar("areas", frances);
  }

  const cozinha = porNome("cozinha");
  const melhoria = porNome("melhoria pessoal");
  if (cozinha && melhoria) {
    const jaLa = new Set(melhoria.temas.map((t) => t.nome));
    for (const tema of cozinha.temas) {
      if (!jaLa.has(tema.nome)) melhoria.temas.push({ ...tema, nome: `Cozinha: ${tema.nome}` });
    }
    alterar("areas", melhoria);
    cozinha.apagado = true;
    alterar("areas", cozinha);
  }
}

/**
 * Versão 4: um curso por dia da semana. Nascem a Psicologia, a Cultura Geral e
 * a Ciência, e a sigla de cada área deixa de ser as iniciais do nome — passa a
 * ser o dia em que esse curso acontece, que é o que o cartão mostra ao canto.
 */
function migrarSemana() {
  if (localStorage.getItem("venera:areas-versao") === "4") return;
  localStorage.setItem("venera:areas-versao", "4");

  const porRotina = (r) => vivos("areas").find((a) => a.rotina === r);
  const porNome = (n) => vivos("areas").find((a) => (a.nome || "").toLowerCase() === n);

  for (const base of AREAS_SEMENTE) {
    const dia = diaDoCurso(base.rotina);
    if (dia < 0) continue;
    const existente = porRotina(base.rotina) || porNome(base.nome.toLowerCase());
    if (existente) {
      // Quem já tinha a área fica com os temas dela; só a sigla muda.
      existente.rotina = base.rotina;
      existente.sigla = DIAS_SIGLA[dia];
      alterar("areas", existente);
    } else {
      alterar("areas", {
        id: id(),
        nome: base.nome,
        sigla: DIAS_SIGLA[dia],
        cor: base.cor,
        rotina: base.rotina,
        temas: base.temas.map((nome) => ({ nome, feito: false })),
        criado_em: Date.now(),
        apagado: false,
      });
    }
  }
}

/** O primeiro tema por fazer de uma área — o que vem a seguir. */
const proximoTema = (area) => area.temas.find((t) => !t.feito)?.nome || "";

function desenharAprendizagem() {
  try {
    desenharAprendizagemInterno();
  } catch (erro) {
    /* Uma área malformada não pode levar a vista inteira à frente. Antes, um
       campo em falta esvaziava o ecrã todo e não dizia porquê — e no telemóvel
       não há consola para descobrir. */
    console.error("aprendizagem:", erro);
    $("#aprender-plano").innerHTML =
      `<p class="rotulo" style="padding:1rem 0">Não foi possível desenhar esta vista: ${esc(
        erro.message
      )}</p>`;
  }
}

function desenharAprendizagemInterno() {
  /* Antes de tudo o resto: uma área a que falte o nome ou os temas não pode
     levar a vista à frente. Acontece com áreas criadas à mão e com as que
     sobraram de migrações antigas. */
  vivos("areas").forEach((a) => {
    if (!Array.isArray(a.temas)) a.temas = [];
    if (!a.nome) a.nome = NOMES[a.rotina] || "Sem nome";
  });

  /* Só depois de a biblioteca ter descido do servidor ao menos uma vez
     (estado.desde deixa de ser 0). Num aparelho acabado de ligar, semear com a
     lista vazia criava os sete cursos de raiz — e a sincronização seguinte
     levava-os para o servidor, ficando tudo duplicado em todo o lado. */
  if (estado.desde) {
    semearAreas();
    migrarAreas();
    migrarCursos();
    migrarSemana();
  }
  // A estante segue a semana: segunda em cima, domingo em baixo. As áreas sem
  // curso — criadas à mão — ficam no fim, pela ordem em que foram feitas.
  const areas = vivos("areas").sort((a, b) => {
    const da = diaDoCurso(a.rotina);
    const db = diaDoCurso(b.rotina);
    return (da < 0 ? 99 : da) - (db < 0 ? 99 : db);
  });
  const curso = estado.edicaoCurso;

  const temasTotais = areas.reduce((n, a) => n + a.temas.length, 0);
  const temasFeitos = areas.reduce((n, a) => n + a.temas.filter((t) => t.feito).length, 0);
  const geral = temasTotais ? Math.round((temasFeitos / temasTotais) * 100) : 0;
  const cartoesSabidos = vivos("cartoes").filter((c) => c.sm2.repeticoes > 0).length;

  const mosaico = (icone, n, etiqueta) =>
    `<div class="mosaico"><span class="icone">${icone}</span><span class="n">${n}</span><span class="et">${etiqueta}</span></div>`;

  $("#aprender-numeros").innerHTML = [
    mosaico(`<svg viewBox="0 0 24 24"><path d="M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z"/></svg>`, areas.length, "Áreas ativas"),
    // O progresso era um anel com o número lá dentro, de outro tamanho e noutro
    // sítio. Passa a ser um número como os outros, com o anel reduzido a ícone.
    mosaico(anel(geral), `${geral}%`, "Progresso geral"),
    mosaico(`<svg viewBox="0 0 24 24"><path d="M12 2c1 4-2 5-2 8a4 4 0 0 0 8 0c0-1-.4-2-1-3 2 2 3 4 3 6a8 8 0 0 1-16 0c0-5 5-7 8-11z"/></svg>`, sequenciaDeDias(), "Dias seguidos"),
    mosaico(`<svg viewBox="0 0 24 24"><path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/></svg>`, temasFeitos + cartoesSabidos, "Conceitos sabidos"),
  ].join("");

  /* A aula que está na app é a última publicada, não necessariamente a de hoje.
     (diasDesde serve tanto o cartão da aula como a lista de cursos.)
     Dizer "o curso de hoje" quando a rotina não corre há onze dias é mentira, e
     ainda por cima esconde que a rotina parou. */
  const diasDesde = (data) => {
    if (!data) return null;
    const d = new Date(`${data}T12:00:00`);
    return Math.max(0, Math.round((Date.now() - d.getTime()) / DIA));
  };
  const atraso = curso ? diasDesde(curso.data) : null;
  const frescura =
    atraso === null
      ? ""
      : atraso === 0
        ? `<span class="selo fresco">hoje</span>`
        : atraso === 1
          ? `<span class="selo velho">ontem</span>`
          : `<span class="selo velho">há ${atraso} dias</span>`;

  /* ------------------------------------------------------------- lição --- */
  /* Cada dia da semana tem o seu curso, sempre o mesmo: segunda História, terça
     Psicologia, quarta Cultura Geral, quinta IA, sexta Línguas, sábado Ciência,
     domingo Melhoria Pessoal. A ordem está no CURSOS. */
  const cursos = estado.cursos || [];
  const diaSemana = (new Date().getDay() + 6) % 7; // 0 = segunda
  const rotinaDoDia = CURSOS[diaSemana];

  const areaDoDia = areas.find((a) => a.rotina === rotinaDoDia);
  const aulaDoDia = cursos.find((c) => c.rotina === rotinaDoDia && diasDesde(c.data) === 0);
  const ultimaDaArea = cursos.find((c) => c.rotina === rotinaDoDia);
  const temaDoDia = areaDoDia ? proximoTema(areaDoDia) : "";

  const nomeDoDia = NOMES[rotinaDoDia] || areaDoDia?.nome || "Hoje";
  const corDoDia = COR[rotinaDoDia] || "var(--latao)";
  const dias = ultimaDaArea ? diasDesde(ultimaDaArea.data) : null;

  /*
   * A aula do dia repete-se enquanto não for dada por concluída. Não é preciso
   * agendar nada: o tema do dia é sempre o primeiro por fazer do percurso, por
   * isso se a segunda passar sem se carregar em Concluído, na segunda seguinte
   * aparece o mesmo. Carregar marca o tema como feito e é o seguinte que passa
   * a ser o primeiro por fazer.
   */
  const cartaoLicao = () => {
    const feitaHoje = aulasFeitas()[rotinaDoDia] === diaDeHoje();
    const vemAi = aSairHoje(rotinaDoDia);
    const titulo = vemAi
      ? `A aula de hoje sai às ${HORA_PUBLICACAO}h00`
      : aulaDoDia?.titulo || temaDoDia || `Sem tema por fazer em ${nomeDoDia}`;
    const emoji = emojiDoTema(titulo, rotinaDoDia);
    const diaNome = DIAS_NOME[diaSemana];

    const meta = vemAi
      ? `${nomeDoDia} publica uma aula por semana, às ${HORA_PUBLICACAO}h00`
      : feitaHoje
      ? temaDoDia
        ? `A seguir, na próxima ${diaNome}: ${temaDoDia}`
        : "Percurso terminado — não há mais temas por fazer"
      : aulaDoDia
        ? `Aula de hoje${aulaDoDia.progresso?.dia ? ` · Dia ${aulaDoDia.progresso.dia}` : ""}${
            aulaDoDia.progresso?.leitura_min ? ` · ${aulaDoDia.progresso.leitura_min} min` : ""
          }`
        : temaDoDia
          ? `Sem o Concluído, volta na próxima ${diaNome}`
          : ultimaDaArea
            ? `Última aula há ${dias} ${dias === 1 ? "dia" : "dias"}`
            : "Rotina ainda sem aulas";

    /* Lida quer dizer lida até ao fim, registado quando o último capítulo
       aparece no ecrã. É o que responde a "já vi esta aula ou tenho de voltar
       a ela?" — o Concluído dos temas é outra coisa e não serve para isto. */
    const lida = aulaDoDia && lidaEm(aulaDoDia.rotina, aulaDoDia.data);

    /* As aulas por ler não voltam ao cartão — a de hoje é sempre a de hoje.
       Mas ficam contadas aqui, para uma falha não desaparecer em silêncio. */
    const recomeco = RECOMECO[rotinaDoDia];
    const atrasadas = (estado.lombadas || []).filter(
      (l) =>
        l.rotina === rotinaDoDia &&
        (!recomeco || l.data >= recomeco) &&
        l.data !== aulaDoDia?.data &&
        !lidaEm(l.rotina, l.data)
    ).length;

    const capitulos = Array.isArray(aulaDoDia?.itens) ? aulaDoDia.itens.length : 0;
    const detalhes = aulaDoDia
      ? [
          aulaDoDia.progresso?.dia ? `Dia ${aulaDoDia.progresso.dia} de ${TOTAL_AULAS}` : null,
          capitulos ? `${capitulos} capítulos` : null,
          aulaDoDia.progresso?.leitura_min ? `${aulaDoDia.progresso.leitura_min} min` : null,
          aulaDoDia.progresso?.nivel || null,
        ]
          .filter(Boolean)
          .join(" · ")
      : "";

    const abrir = aulaDoDia
      ? `data-curso="${esc(aulaDoDia.rotina)}" data-data="${esc(aulaDoDia.data)}"`
      : areaDoDia
        ? `data-area="${esc(areaDoDia.id)}"`
        : "";

    return `<div class="cartao-licao" data-foto="${esc(rotinaDoDia)}"
        data-feita="${feitaHoje ? "sim" : "nao"}" style="--marcador:${corDoDia}">
      <span class="veu"></span>
      <div class="dentro">
        <span class="rotulo nome-area">${esc(nomeDoDia)} · ${esc(diaNome)}</span>
        <b><span class="emoji">${vemAi ? "⏳" : lida || feitaHoje ? "✅" : emoji}</span>${esc(
          titulo
        )}</b>
        <span class="rotulo meta">${esc(aulaDoDia ? detalhes : meta)}</span>
        ${
          aulaDoDia?.resumo
            ? `<p class="sinopse">${esc(aulaDoDia.resumo)}</p>`
            : ""
        }
        ${
          aulaDoDia
            ? `<span class="estado-aula" data-lida="${lida ? "sim" : "nao"}">${
                lida
                  ? `✓ Aula concluída`
                  : "Por ler"
              }</span>`
            : ""
        }
        ${
          atrasadas
            ? `<button class="atrasadas" data-area="${esc(areaDoDia?.id || "")}">
                 ${atrasadas} ${
                   atrasadas === 1 ? "aula anterior por ler" : "aulas anteriores por ler"
                 } neste curso →
               </button>`
            : ""
        }
        <div class="accoes-licao">
          ${abrir ? `<button class="btn" ${abrir}>Abrir</button>` : ""}
          ${
            temaDoDia && !feitaHoje
              ? `<button class="btn" data-tom="forte" data-concluir="${esc(rotinaDoDia)}">✓ Concluído</button>`
              : feitaHoje
                ? `<button class="btn" data-desconcluir="${esc(rotinaDoDia)}">Afinal não</button>`
                : ""
          }
        </div>
      </div>
    </div>`;
  };

  const cartoesDevidos = devidos().length;
  const porFazer = areas.flatMap((a) => a.temas.filter((t) => !t.feito));

  $("#conta-temas").textContent = `${porFazer.length} temas por fazer`;
  $("#aprender-plano").innerHTML = `${cartaoLicao()}
    <div class="cartao-plano">
      <button class="linha-plano" style="--marcador:var(--papel-fosco)" data-ir="revisao">
        <span class="emoji">🔁</span>
        <span class="corpo">
          <b>${
            cartoesDevidos
              ? `${cartoesDevidos} ${cartoesDevidos === 1 ? "cartão" : "cartões"} para rever`
              : "Nada para rever hoje"
          }</b>
          <span>Revisão espaçada</span>
        </span>
        <span class="seta">›</span>
      </button>
    </div>`;

  /* ------------------------------------------------------------- áreas --- */
  /* Cada curso é um cartão grande com a sua fotografia, o progresso do percurso
     e a idade da última aula. A imagem é escolhida pelo data-rotina no CSS. */
  $("#aprender-areas").innerHTML = areas.length
    ? `<div class="cartoes-curso">${areas
        .map((a) => {
          const pct = progressoArea(a);
          const feitos = a.temas.filter((t) => t.feito).length;
          const aula = cursos.find((c) => c.rotina === a.rotina);
          const d = aula ? diasDesde(aula.data) : null;
          const idade = d === 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`;

          /* O percurso do curso são as 150 aulas. O número da aula vem do
             progresso que a rotina publica; se faltar, conta-se o que está na
             estante. Os temas ficam para quem ainda não tem aulas nenhumas. */
          const publicadas = (estado.lombadas || []).filter((l) => l.rotina === a.rotina).length;
          const dia = aula?.progresso?.dia || publicadas;
          const pctAulas = Math.round((dia / TOTAL_AULAS) * 100);
          return `<button class="cartao-curso-grande" data-area="${esc(a.id)}"
              data-foto="${esc(a.rotina || "")}" style="--marcador:${CORES_AREA[a.cor]}">
            <span class="veu"></span>
            <span class="dentro">
              <span class="alto">
                <span class="marca">
                  <span class="sigla">${esc(a.sigla || SIGLA(a.nome))}</span>
                  ${a.rotina === rotinaDoDia ? `<span class="hoje">hoje</span>` : ""}
                </span>
                ${
                  aSairHoje(a.rotina)
                    ? `<span class="aula sem"><i class="rotulo">Sai hoje</i><b>${HORA_PUBLICACAO}h00</b></span>`
                    : aula
                      ? `<span class="aula" data-curso="${esc(aula.rotina)}" data-data="${esc(aula.data)}">
                          <i class="rotulo">Última aula</i><b>${idade}</b>
                        </span>`
                      : `<span class="aula sem"><i class="rotulo">Sem aulas ainda</i></span>`
                }
              </span>
              <span class="baixo">
                <h4>${esc(a.nome)}</h4>
                <span class="rotulo">${
                  dia
                    ? `Aula ${dia} de ${TOTAL_AULAS} · ${pctAulas}%`
                    : a.temas.length
                      ? `${feitos} de ${a.temas.length} temas · ${pct}%`
                      : "percurso pelas aulas"
                }</span>
                ${
                  dia
                    ? `<span class="barra-progresso"><i style="width:${Math.max(pctAulas, 1)}%"></i></span>`
                    : a.temas.length
                      ? `<span class="barra-progresso"><i style="width:${pct}%"></i></span>`
                      : ""
                }
              </span>
            </span>
          </button>`;
        })
        .join("")}</div>`
    : vazio("Ainda sem cursos", "Cria o primeiro e liga-lhe uma rotina.");
}





/**
 * O cartaz do curso: o percurso inteiro numa página, em vez da folha de
 * seleção. Em cima o que já se andou, ao meio o trilho dos temas, em baixo as
 * aulas que a rotina já publicou — da mais recente para a primeira.
 */
async function desenharCurso(areaId) {
  const area = estado.biblioteca.areas?.[areaId];
  if (!area) return irPara("aprendizagem");
  cursoAberto = areaId;

  const todasDaRotina = (estado.lombadas || []).filter((l) => l.rotina === area.rotina);
  const recomeco = RECOMECO[area.rotina];
  const antigas = recomeco ? todasDaRotina.filter((l) => l.data < recomeco) : [];
  const publicadas = recomeco ? todasDaRotina.filter((l) => l.data >= recomeco) : todasDaRotina;
  const ultima = (estado.cursos || []).find(
    (c) => c.rotina === area.rotina && (!recomeco || c.data >= recomeco)
  );
  const dia =
    ultima?.progresso?.dia ||
    Math.max(0, ...publicadas.map((l) => numeroAula(l.titulo) || 0)) ||
    publicadas.length;
  const pct = Math.round((dia / TOTAL_AULAS) * 100);
  const concluidas = publicadas.filter((l) => lidaEm(l.rotina, l.data)).length;
  const diaSem = diaDoCurso(area.rotina);
  const cadencia = diaSem >= 0 ? `Uma aula por semana · ${DIAS_NOME[diaSem]}` : "Percurso livre";

  /* A capa fica por trás de tudo, fixa, com o escuro por cima: o cartaz é o
     ambiente da página, não um banner no topo. */
  const capa = CAPA[area.rotina];
  $("#v-curso").style.setProperty("--capa", capa ? `url("${capa}")` : "none");

  $("#curso-cabecalho").innerHTML = `
    <div class="cartaz-topo">
      <p class="selo">Curso completo</p>
      <h1>${esc(area.nome)}</h1>
      <p class="subtitulo">${esc(cadencia)}</p>
    </div>
    <div class="cartaz-numeros">
      <div><b>${dia}</b><span>de ${TOTAL_AULAS} aulas</span></div>
      <div><b>${pct}%</b><span>do percurso</span></div>
      <div><b>${publicadas.length}</b><span>publicadas</span></div>
      <div><b>${concluidas}</b><span>concluídas</span></div>
    </div>`;

  $("#curso-percurso").innerHTML = `<p class="cartaz-seccao">O percurso completo</p>
    <p class="cartaz-nota">a carregar o currículo…</p>`;

  const todos = await carregarCurriculos();
  if (cursoAberto !== areaId) return; // saiu do curso enquanto isto chegava
  const curriculo = todos[area.rotina] || [];

  /* Cada aula publicada encontra o seu lugar pelo número do "Dia N" do título;
     as que ainda não saíram ficam com o nome do currículo, apagadas. */
  const porNumero = new Map();
  publicadas.forEach((l, i) => {
    const n = numeroAula(l.titulo) ?? i + 1;
    porNumero.set(n, l);
  });

  const total = Math.max(curriculo.length, ...porNumero.keys(), 0) || TOTAL_AULAS;
  const linhas = [];
  for (let n = 1; n <= total; n++) {
    const l = porNumero.get(n);
    const nome = l
      ? String(l.titulo).replace(/^\s*Dia\s+\d+\s*[—–-]\s*/i, "")
      : curriculo[n - 1] || "";
    if (!nome) continue;
    const lida = l && lidaEm(l.rotina, l.data);
    const estadoLinha = l ? (lida ? "sim" : "publicada") : "porsair";
    linhas.push(`<div class="etapa" data-feito="${estadoLinha}">
      <span class="n">${n}</span>
      ${
        l
          ? `<button class="caixa" data-curso="${esc(l.rotina)}" data-data="${esc(l.data)}">
               <span class="dentro">
                 <h4>${esc(nome)}</h4>
                 <span class="meta">
                   <span class="quando">${esc(dataCurta(l.data))}</span>
                   ${lida ? `<span class="feito">Concluído</span>` : ""}
                 </span>
               </span>
             </button>`
          : `<div class="caixa">
               <span class="dentro"><h4>${esc(nome)}</h4></span>
             </div>`
      }
    </div>`);
  }

  $("#curso-percurso").innerHTML = `<p class="cartaz-seccao">O percurso completo</p>
    <div class="trilho">${linhas.join("")}</div>
    <p class="cartaz-nota">${
      dia >= TOTAL_AULAS
        ? "Percurso completo."
        : `Faltam ${TOTAL_AULAS - dia} aulas para fechar o percurso.`
    }</p>`;

  $("#curso-aulas").innerHTML = "";
  $("#curso-rodape").innerHTML = antigas.length
    ? `<p class="cartaz-nota">${antigas.length} ${
        antigas.length === 1 ? "aula da numeração antiga" : "aulas da numeração antiga"
      }, de antes do recomeço.</p>
       <button class="btn" data-purgar="${esc(area.rotina)}" data-antes="${esc(recomeco)}">
         Apagar as aulas antigas
       </button>`
    : "";
}

/* Qual o curso aberto, para o toque num tema saber onde o marcar. */
let cursoAberto = null;

$("#v-curso").addEventListener("click", (e) => {
  const aula = e.target.closest("[data-curso]");
  if (aula) return irPara("edicao", aula.dataset.curso, aula.dataset.data);

  const purgar = e.target.closest("[data-purgar]");
  if (purgar) return apagarAulasAntigas(purgar.dataset.purgar, purgar.dataset.antes, purgar);

  const ir = e.target.closest("[data-ir]");
  if (ir) irPara(ir.dataset.ir);
});

/** Apaga do servidor as aulas anteriores ao recomeço do curso. Não tem volta. */
async function apagarAulasAntigas(rotina, antes, botao) {
  if (!confirm("Apagar as aulas antigas deste curso? Não há forma de as recuperar.")) return;
  botao.disabled = true;
  botao.textContent = "a apagar…";
  try {
    const r = await api("/api/purgar", {
      method: "POST",
      body: JSON.stringify({ rotina, antes }),
    });
    marcarEstado(`${r.apagadas} apagadas`, "ligado");
    cacheEstante = { quando: 0, dados: null };
    await carregarModulo(rotina);
    desenharCurso(cursoAberto);
  } catch (erro) {
    botao.disabled = false;
    botao.textContent = "Apagar as aulas antigas";
    marcarEstado("não deu", "offline");
  }
}

let areaAberta = null;

function mostrarEdicaoArea(sim) {
  $("#area-edicao").hidden = !sim;
  $("#area-percurso").hidden = sim;
  $("#area-guardar").style.display = sim ? "" : "none";
  $("#area-apagar").style.display = sim && areaAberta?.nome ? "" : "none";
}

/** O percurso da área: tocar num tema marca-o feito, tocar outra vez desmarca. */
function desenharPercursoArea() {
  const feitos = areaAberta.temas.filter((t) => t.feito).length;
  const total = areaAberta.temas.length;
  $("#area-progresso").textContent = total
    ? `${feitos} de ${total} temas · ${Math.round((feitos / total) * 100)}%`
    : "sem temas ainda";

  $("#area-temas-lista").innerHTML = areaAberta.temas
    .map(
      (t, i) => `<li>
        <button data-tema="${i}" data-feito="${t.feito ? "sim" : "nao"}">
          <span class="caixa">${t.feito ? "✓" : ""}</span>
          <span class="emoji">${emojiDoTema(t.nome, areaAberta.rotina)}</span>
          <span class="nome">${esc(t.nome)}</span>
        </button>
      </li>`
    )
    .join("");
}

$("#area-temas-lista").addEventListener("click", (e) => {
  const alvo = e.target.closest("[data-tema]");
  if (!alvo) return;
  const tema = areaAberta.temas[Number(alvo.dataset.tema)];
  tema.feito = !tema.feito;
  alterar("areas", areaAberta);
  desenharPercursoArea();
  desenharAprendizagem();
});

$("#area-editar").addEventListener("click", () => mostrarEdicaoArea(true));

function abrirArea(area) {
  areaAberta = area || {
    id: id(),
    nome: "",
    sigla: "",
    cor: "latao",
    temas: [],
    criado_em: Date.now(),
    apagado: false,
  };
  $("#area-rotulo").textContent = area ? areaAberta.nome : "Nova área";
  $("#area-nome").value = areaAberta.nome;
  $("#area-sigla").value = areaAberta.sigla;
  $("#area-temas").value = areaAberta.temas.map((t) => (t.feito ? "x " : "") + t.nome).join("\n");
  $("#area-apagar").style.display = area ? "" : "none";
  marcarCorArea(areaAberta.cor);

  // Área existente abre no percurso; área nova abre logo na edição.
  mostrarEdicaoArea(!area);
  desenharPercursoArea();
  $("#folha-area").showModal();
}

function marcarCorArea(cor) {
  areaAberta.cor = cor;
  $("#area-cores").innerHTML = Object.entries(CORES_AREA)
    .map(
      ([n, c]) =>
        `<button class="ponto-cor" data-cor-area="${n}" aria-current="${n === cor}" style="background:${c}" aria-label="${n}"></button>`
    )
    .join("");
}

$("#area-cores").addEventListener("click", (e) => {
  const cor = e.target.closest("[data-cor-area]");
  if (cor) marcarCorArea(cor.dataset.corArea);
});

$("#btn-area-nova").addEventListener("click", () => abrirArea(null));
$("#area-cancelar").addEventListener("click", () => $("#folha-area").close());

$("#area-guardar").addEventListener("click", () => {
  // Guardar volta ao percurso, que é onde se vive depois de a área existir.
  areaAberta.nome = $("#area-nome").value.trim();
  if (!areaAberta.nome) return;
  areaAberta.sigla = $("#area-sigla").value.trim().toUpperCase();
  // "x " à cabeça marca o tema como feito; é a forma mais rápida de o fazer a escrever.
  areaAberta.temas = $("#area-temas")
    .value.split("\n")
    .map((linha) => linha.trim())
    .filter(Boolean)
    .map((linha) => {
      const feito = /^x\s+/i.test(linha);
      return { nome: linha.replace(/^x\s+/i, ""), feito };
    });
  alterar("areas", areaAberta);
  mostrarEdicaoArea(false);
  desenharPercursoArea();
  $("#area-rotulo").textContent = areaAberta.nome;
  desenharAprendizagem();
});

$("#area-apagar").addEventListener("click", () => {
  apagarItem("areas", areaAberta, areaAberta.nome);
  $("#folha-area").close();
  desenharAprendizagem();
});

/**
 * Dar a aula do dia por concluída: marca o tema no percurso e guarda o dia, que
 * é o que faz o cartão mudar de cara até amanhã. Desfazer devolve as duas
 * coisas ao que estavam — enganar-se no botão não custa um tema.
 */
function concluirAulaDoDia(rotina, sim) {
  const area = vivos("areas").find((a) => a.rotina === rotina);
  if (!area) return;
  const registo = aulasFeitas();

  if (sim) {
    const tema = area.temas.find((t) => !t.feito);
    if (!tema) return;
    tema.feito = true;
    registo[rotina] = diaDeHoje();
  } else {
    // O último por fazer voltou a ser o de hoje: desmarca-se esse.
    const feitos = area.temas.filter((t) => t.feito);
    const ultimo = feitos[feitos.length - 1];
    if (ultimo) ultimo.feito = false;
    delete registo[rotina];
  }

  localStorage.setItem(AULAS_FEITAS, JSON.stringify(registo));
  alterar("areas", area);
  desenharAprendizagem();
}

/* O plano é desenhado a cada pintura: os seus botões vão por delegação, senão
   ficavam sem dono e o toque não fazia nada. */
function cliqueAprender(e) {
  const concluir = e.target.closest("[data-concluir]");
  if (concluir) return concluirAulaDoDia(concluir.dataset.concluir, true);

  const desfazer = e.target.closest("[data-desconcluir]");
  if (desfazer) return concluirAulaDoDia(desfazer.dataset.desconcluir, false);

  const area = e.target.closest("[data-area]");
  if (area) return irPara("curso", area.dataset.area);

  const aula = e.target.closest("[data-curso]");
  if (aula) return irPara("edicao", aula.dataset.curso, aula.dataset.data);

  const ir = e.target.closest("[data-ir]");
  if (ir) irPara(ir.dataset.ir);
}

$("#aprender-plano").addEventListener("click", cliqueAprender);
$("#aprender-areas").addEventListener("click", cliqueAprender);

document.querySelector('[data-ir="aprendizagem-arquivo"]').addEventListener("click", () => {
  const arquivo = $("#aprender-arquivo");
  arquivo.hidden = !arquivo.hidden;
});

/* ---------------------------------------------------------------- livros --- */

const ESTADOS_LIVRO = { a_ler: "A ler", lido: "Lido", recomendado: "Quero ler" };

let livroAberto = null;
/* Tirar a capa é uma decisão: sem isto, o guardar voltava a procurá-la. */
let capaRemovida = false;

const GENEROS = [
  ["📖", "Ficção"],
  ["🌱", "Desenvolvimento Pessoal"],
  ["💼", "Negócios"],
  ["🏛️", "História"],
  ["👤", "Biografias"],
  ["🔬", "Ciência"],
  ["🧠", "Filosofia"],
  ["💶", "Finanças"],
];

/** Género escolhido nas fichas de biblioteca. Vazio é tudo. */
let generoEscolhido = "";

const ICONE_LIVRO = {
  livros: `<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 1-2-2zM20 5a2 2 0 0 0-2-2h-5v18h5a2 2 0 0 0 2-2z"/></svg>`,
  paginas: `<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h4"/></svg>`,
  dias: `<svg viewBox="0 0 24 24"><path d="M12 3c1.6 3.2.4 5-1 6.5C9.2 11.4 8 12.9 8 15a4 4 0 0 0 8 0c0-1.6-.7-2.8-1.5-3.8"/></svg>`,
  nota: `<svg viewBox="0 0 24 24"><path d="M12 4l2.4 5.2 5.6.7-4.2 3.9 1.2 5.6L12 16.6 6.9 19.4l1.2-5.6L4 9.9l5.6-.7z"/></svg>`,
};

/* Objetivo anual e registo de leitura vivem só neste aparelho: são hábitos,
   não conteúdo, e não valia a pena mais um tipo no sincronismo. */
const META_CHAVE = "venera:meta-livros";
const REGISTO_CHAVE = "venera:leitura-registo";
const metaLivros = () => Number(localStorage.getItem(META_CHAVE)) || 24;
const registoLeitura = () => {
  try {
    return JSON.parse(localStorage.getItem(REGISTO_CHAVE) || "{}");
  } catch {
    return {};
  }
};

/** Marca no registo as páginas lidas hoje, quando o marcador avança. */
function anotarLeitura(paginas) {
  if (paginas <= 0) return;
  const reg = registoLeitura();
  const hoje = new Date().toISOString().slice(0, 10);
  reg[hoje] = (reg[hoje] || 0) + paginas;
  // Guarda-se um ano; o resto não interessa a ninguém.
  const limite = new Date(Date.now() - 365 * DIA).toISOString().slice(0, 10);
  for (const dia of Object.keys(reg)) if (dia < limite) delete reg[dia];
  localStorage.setItem(REGISTO_CHAVE, JSON.stringify(reg));
}

/** Dias seguidos com leitura, a contar de hoje ou de ontem. */
function sequenciaLeitura(reg) {
  let dias = 0;
  const d = new Date();
  if (!reg[d.toISOString().slice(0, 10)]) d.setDate(d.getDate() - 1);
  for (;;) {
    if (!reg[d.toISOString().slice(0, 10)]) break;
    dias += 1;
    d.setDate(d.getDate() - 1);
  }
  return dias;
}

/**
 * Pergunta ao Open Library qual é a capa deste título. Devolve o endereço ou
 * cadeia vazia. Falha em silêncio: sem rede, ou sem resultado, quem chamou
 * fica com a inicial em vez da capa.
 */
async function buscarCapa(titulo, autor) {
  if (!titulo) return "";
  try {
    const q = new URLSearchParams({ title: titulo, limit: "1" });
    if (autor) q.set("author", autor);
    const r = await fetch(`https://openlibrary.org/search.json?${q}&fields=cover_i`);
    const d = await r.json();
    const id = d?.docs?.[0]?.cover_i;
    return id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : "";
  } catch {
    return "";
  }
}

/** A procura em segundo plano, ao guardar: só para quem ainda não tem capa. */
async function procurarCapa(livro) {
  if (!livro.titulo || livro.capa || livro.foto) return;
  const url = await buscarCapa(livro.titulo, livro.autor);
  if (!url) return;
  livro.capa = url;
  alterar("livros", livro);
  desenharLivros();
}

/** A capa do livro, ou a inicial do título quando não há. */
/** A fotografia tirada pelo dono manda sobre a capa vinda do catálogo. */
const imagemLivro = (l) => l?.foto || l?.capa || "";

const capaHTML = (l, classe = "capa") =>
  imagemLivro(l)
    ? `<span class="${classe} com-capa"><img src="${esc(imagemLivro(l))}" alt="" loading="lazy"
        onerror="this.remove()"></span>`
    : `<span class="${classe}">${esc((l.titulo || "?").trim().charAt(0).toUpperCase())}</span>`;

/**
 * O ficheiro de arte do livro, em /public. O nome sai do título: sem acentos,
 * em minúsculas, espaços por hífenes. "Dominar a Dopamina" procura
 * "/fundo-livro-dominar-a-dopamina.jpg". Não havendo ficheiro, o onerror tira
 * a imagem e o cartão volta ao fundo normal — nada a configurar.
 */
/**
 * O fundo de um cartão tem duas hipóteses, por esta ordem: o ficheiro dedicado
 * em /public e, não o havendo, a própria capa do livro — que já está guardada
 * e já aparece na miniatura. Só quando falham as duas é que o cartão volta ao
 * fundo liso. Vai em window porque o app.js é um módulo e o onerror dos
 * templates é atributo, que só vê o que está no objeto global.
 */
window.recuarFundo = function (img) {
  const capa = img.dataset.capa;
  if (capa) {
    img.dataset.capa = ""; // segunda falha cai no ramo de baixo
    img.classList.add("de-capa");
    // O cartão precisa de saber: uma capa clara num fundo escuro pede outro véu,
    // e a miniatura, que o fundo próprio esconde, aqui faz falta.
    img.closest(".cartao-leitura, .livro")?.classList.add("fundo-de-capa");
    img.src = capa;
    return;
  }
  img.closest(".cartao-leitura, .livro")?.classList.remove("com-fundo");
  img.remove();
};

const nomeFundo = (titulo) =>
  "/fundo-livro-" +
  String(titulo || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") +
  ".jpg";

const percentagemLivro = (l) =>
  l.paginas > 0 ? Math.min(100, Math.round(((l.pagina || 0) / l.paginas) * 100)) : 0;

function desenharLivros() {
  const procura = $("#procura-livros").value.trim().toLowerCase();
  const todos = vivos("livros");
  const lidos = todos.filter((l) => l.estado === "lido");
  const aLer = todos
    .filter((l) => l.estado === "a_ler")
    .sort((a, b) => b.atualizado_em - a.atualizado_em);
  const depois = todos.filter((l) => l.estado === "recomendado");
  const atual = aLer[0] || null;

  /* ------------------------------------------------------- a ler agora --- */
  /* Um cartão grande por livro a meio: lê-se mais do que um livro ao mesmo
     tempo e nenhum deles merece ficar reduzido a uma miniatura. A arte de
     cada um entra como fundo; sem ficheiro, o cartão fica como estava. */
  const cartaoALer = (l, primeiro) => {
    const pct = percentagemLivro(l);
    return `<article class="cartao-leitura atual com-fundo">
      <img class="fundo-livro" src="${esc(nomeFundo(l.titulo))}" alt="" loading="lazy"
        data-capa="${esc(imagemLivro(l))}" onerror="recuarFundo(this)">
      <span class="veu"></span>
      <div class="cabeca">
        <span class="rotulo">${primeiro ? "A ler agora" : "Também estás a ler"}</span>
        ${l.genero ? `<span class="rotulo gen">${esc(l.genero)}</span>` : ""}
      </div>
      <div class="corpo">
        ${capaHTML(l)}
        <div class="quem">
          <h3>${esc(l.titulo || "Sem título")}</h3>
          ${l.autor ? `<p>${esc(l.autor)}</p>` : ""}
        </div>
        <b class="pct">${pct}%</b>
      </div>
      <span class="barra-progresso"><i style="width:${pct}%"></i></span>
      <p class="paginas rotulo">${
        l.paginas
          ? `Página ${l.pagina || 0} de ${l.paginas}`
          : "Sem número de páginas — abre o livro para o indicar"
      }</p>
      <button class="btn" data-tom="forte" data-livro="${esc(l.id)}">Continuar a ler →</button>
    </article>`;
  };

  const blocoAtual = () => {
    if (!atual) {
      return `<div class="cartao-leitura vazio-leitura">
        <span class="rotulo">A ler agora</span>
        <h3>Ainda não estás a ler nenhum livro</h3>
        <p>${
          todos.length
            ? "Escolhe um livro da tua biblioteca para começar."
            : "Adiciona o primeiro e a tua estante começa aqui."
        }</p>
        <button class="btn" data-tom="forte" id="btn-escolher-livro">${
          todos.length ? "Escolher livro" : "Adicionar primeiro livro"
        }</button>
      </div>`;
    }
    return aLer.map((l, i) => cartaoALer(l, i === 0)).join("");
  };

  /* --------------------------------------------------------- objetivo --- */
  const blocoObjetivo = () => {
    const meta = metaLivros();
    const feitos = lidos.length;
    const pct = Math.min(100, Math.round((feitos / meta) * 100));
    const faltam = Math.max(0, meta - feitos);
    return `<button class="cartao-leitura objetivo" id="btn-meta">
      <div class="cabeca">
        <span class="rotulo">Objetivo ${new Date().getFullYear()}</span>
        <span class="rotulo editar">alterar</span>
      </div>
      <b class="grande">${feitos} <i>/ ${meta} livros</i></b>
      <span class="barra-progresso"><i style="width:${pct}%"></i></span>
      <p class="rotulo">${
        faltam ? `${faltam} ${faltam === 1 ? "livro" : "livros"} para atingir o objetivo` : "objetivo cumprido"
      }</p>
    </button>`;
  };

  /* ------------------------------------------------------------ ritmo --- */
  const blocoRitmo = () => {
    const reg = registoLeitura();
    const dias = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * DIA).toISOString().slice(0, 10);
      dias.push({ dia: d, paginas: reg[d] || 0 });
    }
    const semana = dias.slice(7);
    const paginasSemana = semana.reduce((t, d) => t + d.paginas, 0);
    const sessoes = semana.filter((d) => d.paginas).length;
    const maior = Math.max(1, ...dias.map((d) => d.paginas));
    return `<div class="cartao-leitura ritmo">
      <div class="cabeca">
        <span class="rotulo">Ritmo de leitura</span>
        <span class="fogo">🔥 ${sequenciaLeitura(reg)} ${
      sequenciaLeitura(reg) === 1 ? "dia seguido" : "dias seguidos"
    }</span>
      </div>
      <div class="barras-dias">${dias
        .map(
          (d) =>
            `<i style="height:${d.paginas ? 14 + Math.round((d.paginas / maior) * 20) : 4}px"
                data-lido="${d.paginas ? "sim" : "nao"}" title="${d.dia}"></i>`
        )
        .join("")}</div>
      <p class="rotulo">Esta semana · ${sessoes} ${sessoes === 1 ? "sessão" : "sessões"} · ${paginasSemana} ${
      paginasSemana === 1 ? "página" : "páginas"
    }</p>
    </div>`;
  };

  /* ---------------------------------------------------------- ideias --- */
  const blocoIdeias = () => {
    const notas = vivos("notas")
      .filter((n) => n.etiqueta === "Leituras")
      .sort((a, b) => b.atualizado_em - a.atualizado_em)
      .slice(0, 3);
    if (!notas.length) return "";
    return `<div class="cabecalho-lista">
        <span class="rotulo"><i class="emoji">💡</i>Ideias recentes</span>
        <button class="ver-mais" data-ir="notas">Ver todas ›</button>
      </div>
      <div class="grupo ideias-leitura">${notas
        .map(
          (n) => `<button class="ideia" data-nota="${esc(n.id)}">
            <p>“${esc(primeiraFrase(n.texto) || n.titulo)}”</p>
            <span class="rotulo">${esc(n.titulo || "Nota de leitura")}</span>
          </button>`
        )
        .join("")}</div>`;
  };

  /* ------------------------------------------------- próximas leituras --- */
  const blocoProximas = () => {
    if (!depois.length) return "";
    return `<div class="cabecalho-lista">
        <span class="rotulo"><i class="emoji">🔖</i>Próximas leituras</span>
      </div>
      <div class="proximas">${depois
        .slice(0, 6)
        .map(
          (l) => `<button class="proxima" data-livro="${esc(l.id)}">
            ${capaHTML(l)}
            <b>${esc(l.titulo || "Sem título")}</b>
            <span class="rotulo">${esc(l.autor || "")}</span>
            <span class="rotulo fino">${[l.genero, l.paginas ? `${l.paginas} páginas` : ""]
              .filter(Boolean)
              .join(" · ")}</span>
          </button>`
        )
        .join("")}</div>`;
  };

  /* ----------------------------------------------------- a tua leitura --- */
  const blocoEstatisticas = () => {
    const reg = registoLeitura();
    const paginasLidas =
      lidos.reduce((t, l) => t + (l.paginas || 0), 0) +
      aLer.reduce((t, l) => t + (l.pagina || 0), 0);
    const comNota = todos.filter((l) => l.avaliacao > 0);
    const media = comNota.length
      ? (comNota.reduce((t, l) => t + l.avaliacao, 0) / comNota.length).toFixed(1).replace(".", ",")
      : "—";
    const cela = (icone, valor, etiqueta) =>
      `<div class="celula">${icone}<b>${valor}</b><span>${etiqueta}</span></div>`;
    return `<div class="cabecalho-lista">
        <span class="rotulo"><i class="emoji">📊</i>A tua leitura</span>
      </div>
      <div class="painel-livros">
        ${cela(ICONE_LIVRO.livros, lidos.length, "Livros lidos")}
        ${cela(ICONE_LIVRO.paginas, paginasLidas.toLocaleString("pt-PT"), "Páginas")}
        ${cela(ICONE_LIVRO.dias, Object.keys(reg).length, "Dias de leitura")}
        ${cela(ICONE_LIVRO.nota, media, "Avaliação média")}
      </div>`;
  };

  /* -------------------------------------------------------- biblioteca --- */
  const blocoBiblioteca = () => {
    const generos = GENEROS.map(([emoji, nome]) => {
      const doGenero = todos.filter((l) => l.genero === nome);
      return { emoji, nome, n: doGenero.length, lidos: doGenero.filter((l) => l.estado === "lido").length };
    }).filter((g) => g.n || !todos.length);
    return `<div class="cabecalho-lista">
        <span class="rotulo"><i class="emoji">📚</i>Explora a tua biblioteca</span>
        ${generoEscolhido ? `<button class="ver-mais" data-genero="">Limpar ›</button>` : ""}
      </div>
      <div class="fichas-genero">${generos
        .map(
          (g) => `<button class="ficha-genero" data-genero="${esc(g.nome)}"
            aria-current="${generoEscolhido === g.nome}">
            <i class="emoji">${g.emoji}</i>
            <span class="corpo"><b>${esc(g.nome)}</b>${
            g.n ? `<i>${g.n} ${g.n === 1 ? "livro" : "livros"} · ${g.lidos} ${g.lidos === 1 ? "concluído" : "concluídos"}</i>` : ""
          }</span>
          </button>`
        )
        .join("")}</div>`;
  };

  /* Coleção: a estante do que já foi lido, por capas. */
  const blocoColecao = () => {
    if (!lidos.length) return "";
    const porData = [...lidos].sort((a, b) => b.atualizado_em - a.atualizado_em);
    return `<div class="cabecalho-lista">
        <span class="rotulo"><i class="emoji">🏆</i>Coleção · ${lidos.length} ${
      lidos.length === 1 ? "livro lido" : "livros lidos"
    }</span>
      </div>
      <div class="colecao">${porData
        .map(
          (l) => `<button class="lombo" data-livro="${esc(l.id)}">
            ${capaHTML(l, "capa grande")}
            <b>${esc(l.titulo || "Sem título")}</b>
            ${
              l.avaliacao
                ? `<span class="estrelinhas">${"★".repeat(l.avaliacao)}${"☆".repeat(5 - l.avaliacao)}</span>`
                : `<span class="rotulo">${esc(l.autor || "")}</span>`
            }
          </button>`
        )
        .join("")}</div>`;
  };

  $("#painel-leitura").innerHTML =
    blocoAtual() +
    `<div class="par-leitura">${blocoObjetivo()}${blocoRitmo()}</div>` +
    blocoIdeias() +
    blocoProximas() +
    blocoColecao() +
    blocoEstatisticas() +
    blocoBiblioteca();

  /* ---------------------------------------------- a estante, se filtrada --- */
  const lista = todos
    .filter((l) => !generoEscolhido || l.genero === generoEscolhido)
    .filter((l) => !procura || `${l.titulo} ${l.autor} ${l.genero} ${l.resumo}`.toLowerCase().includes(procura))
    .sort((a, b) => b.atualizado_em - a.atualizado_em);

  const filtrado = procura || generoEscolhido;
  $("#lista-livros").innerHTML = !filtrado
    ? ""
    : lista.length
      ? `<div class="cabecalho-lista"><span class="rotulo">${
          generoEscolhido ? esc(generoEscolhido) : "Resultados"
        } · ${lista.length}</span></div>` +
        lista
          .map(
            (l) => `<button class="livro com-fundo" data-livro="${esc(l.id)}">
              <img class="fundo-livro" src="${esc(nomeFundo(l.titulo))}" alt="" loading="lazy"
                data-capa="${esc(imagemLivro(l))}" onerror="recuarFundo(this)">
              <span class="veu"></span>
              <span class="rotulo estado-livro" data-estado="${esc(l.estado)}">${esc(
              ESTADOS_LIVRO[l.estado] || l.estado
            )}</span>
              <h4>${esc(l.titulo || "Sem título")}</h4>
              ${l.autor ? `<p>${esc(l.autor)}</p>` : ""}
              ${l.paginas ? `<p class="rotulo">${percentagemLivro(l)}% · ${l.pagina || 0}/${l.paginas}</p>` : ""}
            </button>`
          )
          .join("")
      : vazio("Nada encontrado", procura ? "Não há livros com esse termo." : `Ainda não tens livros em ${generoEscolhido}.`);
}

$("#painel-leitura").addEventListener("click", (e) => {
  const ficha = e.target.closest("[data-genero]");
  if (ficha) {
    generoEscolhido = generoEscolhido === ficha.dataset.genero ? "" : ficha.dataset.genero;
    return desenharLivros();
  }

  const nota = e.target.closest("[data-nota]");
  if (nota) return abrirFolha("nota-editar", notaParaFolha(estado.biblioteca.notas[nota.dataset.nota]));

  const ir = e.target.closest("[data-ir]");
  if (ir) return irPara(ir.dataset.ir);

  if (e.target.closest("#btn-escolher-livro")) return abrirLivro(null);

  if (e.target.closest("#btn-meta")) {
    const valor = prompt("Quantos livros queres ler este ano?", metaLivros());
    const n = Number(valor);
    if (n > 0) localStorage.setItem(META_CHAVE, String(Math.min(999, Math.round(n))));
    return desenharLivros();
  }

  const livro = e.target.closest("[data-livro]");
  if (livro) abrirLivro(estado.biblioteca.livros[livro.dataset.livro]);
});

/** A folha de nota recebe sempre os mesmos campos; fica num sítio só. */
const notaParaFolha = (n) => ({
  id: n.id,
  frente: n.titulo,
  verso: n.texto,
  origem: n.origem,
  etiqueta: n.etiqueta,
});

$("#lista-livros").addEventListener("click", (e) => {
  const alvo = e.target.closest("[data-livro]");
  if (alvo) abrirLivro(estado.biblioteca.livros[alvo.dataset.livro]);
});

function abrirLivro(livro) {
  livroAberto = livro || {
    id: id(),
    titulo: "",
    autor: "",
    estado: "a_ler",
    // O género escolhido na biblioteca entra já preenchido no livro novo.
    genero: generoEscolhido || "",
    paginas: 0,
    pagina: 0,
    avaliacao: 0,
    foto: "",
    resumo: "",
    criado_em: Date.now(),
    apagado: false,
  };
  porTexto("#livro-rotulo", livro ? "Editar livro" : "Novo livro");
  porTexto(
    "#livro-sub",
    livro ? "Atualiza o que mudou desde a última sessão." : "Cada livro conta uma história."
  );
  porValor("#livro-titulo", livroAberto.titulo);
  porValor("#livro-autor", livroAberto.autor);
  porValor("#livro-genero", livroAberto.genero || "");
  porValor("#livro-pagina", livroAberto.pagina || "");
  porValor("#livro-paginas", livroAberto.paginas || "");
  porValor("#livro-resumo", livroAberto.resumo);
  porValor("#livro-foto", "");
  porTexto("#livro-capa-aviso", "");
  const apagar = $("#livro-apagar");
  if (apagar) apagar.style.display = livro ? "" : "none";
  const procurar = $("#livro-capa-procurar");
  if (procurar) {
    procurar.textContent = "Procurar capa";
    procurar.disabled = false;
  }
  capaRemovida = false;
  marcarEstrelas(livroAberto.avaliacao || 0);
  marcarEstadoLivro(livroAberto.estado);
  pintarCapaFicha();
  pintarProgressoFicha();
  pintarContaFicha();
  $("#folha-livro").showModal();
  // O corpo pode ficar rolado da vez anterior.
  const corpo = $(".corpo-ficha");
  if (corpo) corpo.scrollTop = 0;
}

/** A capa na ficha: a imagem quando existe, a inicial do título quando não. */
function pintarCapaFicha() {
  const caixa = $("#livro-capa");
  if (!caixa) return;
  const url = imagemLivro(livroAberto);
  const inicial = (livroAberto?.titulo || $("#livro-titulo").value || "?").trim().charAt(0).toUpperCase();
  caixa.innerHTML = url
    ? `<img src="${esc(url)}" alt="" onerror="this.remove()">`
    : esc(inicial || "?");
  const remover = $("#livro-capa-remover");
  if (remover) remover.disabled = !url;
}

/**
 * Encolhe a fotografia antes de a guardar. O que sai da câmara do telefone
 * tem megabytes; a biblioteca inteira viaja num pedido de 512 KB e vive num
 * valor de 4 MB. Uma capa a 420px de largura chega para o quadrado da ficha e
 * para os cartões, e a qualidade vai descendo até caber no orçamento.
 */
const LARGURA_CAPA = 420;
const PESO_CAPA = 120 * 1024; // já em base64

function encolherFoto(ficheiro) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("leitura"));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("imagem"));
      img.onload = () => {
        const escala = Math.min(1, LARGURA_CAPA / img.width);
        const tela = document.createElement("canvas");
        tela.width = Math.max(1, Math.round(img.width * escala));
        tela.height = Math.max(1, Math.round(img.height * escala));
        tela.getContext("2d").drawImage(img, 0, 0, tela.width, tela.height);
        let dados = "";
        for (const q of [0.72, 0.62, 0.52, 0.42, 0.32]) {
          dados = tela.toDataURL("image/jpeg", q);
          if (dados.length <= PESO_CAPA) break;
        }
        dados.length <= PESO_CAPA ? resolve(dados) : reject(new Error("grande"));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(ficheiro);
  });
}

/* Tocar no quadrado da capa abre a galeria: é o gesto que se tenta primeiro. */
$("#livro-capa")?.addEventListener("click", () => $("#livro-foto").click());
$("#livro-capa-foto")?.addEventListener("click", () => $("#livro-foto").click());

$("#livro-foto")?.addEventListener("change", async (e) => {
  const ficheiro = e.target.files?.[0];
  e.target.value = ""; // escolher a mesma fotografia outra vez tem de contar
  if (!ficheiro || !livroAberto) return;
  const aviso = $("#livro-capa-aviso");
  aviso.textContent = "A preparar a fotografia…";
  try {
    livroAberto.foto = await encolherFoto(ficheiro);
    capaRemovida = false;
    aviso.textContent = "";
    pintarCapaFicha();
  } catch {
    aviso.textContent = "Não deu para usar essa fotografia.";
  }
});

/** O anel e a linha "de N páginas" seguem os campos enquanto se escreve. */
function pintarProgressoFicha() {
  const anel = $("#livro-anel");
  if (!anel) return;
  const pagina = Math.max(0, Number($("#livro-pagina")?.value) || 0);
  const paginas = Math.max(0, Number($("#livro-paginas")?.value) || 0);
  const pct = paginas > 0 ? Math.min(100, Math.round((pagina / paginas) * 100)) : 0;
  // 263.9 é o perímetro do círculo de raio 42 desenhado no HTML.
  anel.style.strokeDashoffset = String(263.9 * (1 - pct / 100));
  const pctAlvo = $("#livro-pct");
  if (pctAlvo) pctAlvo.textContent = `${pct}%`;
  const de = $("#livro-de");
  if (de) de.textContent = paginas ? `de ${paginas} páginas` : "total de páginas por indicar";
}

function pintarContaFicha() {
  const conta = $("#livro-conta");
  if (!conta) return;
  const n = $("#livro-resumo")?.value.length || 0;
  conta.textContent = n === 1 ? "1 caráter" : `${n} carateres`;
}

$("#livro-pagina")?.addEventListener("input", pintarProgressoFicha);
$("#livro-paginas")?.addEventListener("input", pintarProgressoFicha);
$("#livro-resumo")?.addEventListener("input", pintarContaFicha);
$("#livro-fechar")?.addEventListener("click", () => $("#folha-livro").close());

/* A capa não se escreve à mão: procura-se, ou tira-se. */
$("#livro-capa-procurar")?.addEventListener("click", async (e) => {
  const b = e.currentTarget;
  const titulo = $("#livro-titulo").value.trim();
  if (!titulo || !livroAberto) return;
  capaRemovida = false;
  // A capa do catálogo não apaga uma fotografia escolhida à mão.
  livroAberto.foto = "";
  b.disabled = true;
  b.textContent = "A procurar…";
  const url = await buscarCapa(titulo, $("#livro-autor").value.trim());
  b.disabled = false;
  if (url) {
    livroAberto.capa = url;
    b.textContent = "Procurar outra";
    pintarCapaFicha();
  } else {
    b.textContent = "Sem capa no catálogo";
  }
});

$("#livro-capa-remover")?.addEventListener("click", () => {
  if (!livroAberto) return;
  livroAberto.capa = "";
  livroAberto.foto = "";
  capaRemovida = true;
  $("#livro-capa-aviso").textContent = "";
  pintarCapaFicha();
});

function marcarEstadoLivro(valor) {
  livroAberto.estado = valor;
  document
    .querySelectorAll("[data-livro-estado]")
    .forEach((b) => b.setAttribute("aria-current", b.dataset.livroEstado === valor));
}

document.querySelectorAll("[data-livro-estado]").forEach((b) =>
  b.addEventListener("click", () => marcarEstadoLivro(b.dataset.livroEstado))
);

function marcarEstrelas(valor) {
  if (livroAberto) livroAberto.avaliacao = valor;
  document
    .querySelectorAll("#livro-avaliacao [data-estrela]")
    .forEach((b) => b.setAttribute("aria-current", Number(b.dataset.estrela) <= valor));
}

// Tocar na estrela já marcada tira a avaliação.
$("#livro-avaliacao")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-estrela]");
  if (!b) return;
  const n = Number(b.dataset.estrela);
  marcarEstrelas(livroAberto?.avaliacao === n ? 0 : n);
});

$("#btn-livro-novo").addEventListener("click", () => abrirLivro(null));
$("#procura-livros").addEventListener("input", desenharLivros);


$("#livro-cancelar")?.addEventListener("click", () => $("#folha-livro").close());

$("#livro-guardar")?.addEventListener("click", () => {
  livroAberto.titulo = $("#livro-titulo").value.trim();
  livroAberto.autor = $("#livro-autor").value.trim();
  livroAberto.genero = $("#livro-genero").value.trim();
  // O avanço do marcador é o que alimenta o ritmo de leitura.
  const paginaAntes = livroAberto.pagina || 0;
  livroAberto.pagina = Math.max(0, Number($("#livro-pagina").value) || 0);
  livroAberto.paginas = Math.max(0, Number($("#livro-paginas").value) || 0);
  anotarLeitura(livroAberto.pagina - paginaAntes);
  livroAberto.resumo = $("#livro-resumo").value;
  // Capa: procura-se em segundo plano e o cartão atualiza-se quando chegar.
  if (!capaRemovida) procurarCapa(livroAberto);
  if (!livroAberto.titulo) return;
  alterar("livros", livroAberto);
  $("#folha-livro").close();
  desenharLivros();
});

$("#livro-apagar")?.addEventListener("click", () => {
  apagarItem("livros", livroAberto, livroAberto.titulo);
  $("#folha-livro").close();
  desenharLivros();
});

/* ----------------------------------------------------------------- tema --- */

/** "sistema" é a ausência do atributo: assim o @media volta a mandar. */
function aplicarTema(tema) {
  if (tema === "sistema") delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = tema;
  localStorage.setItem("venera:tema", tema);

  // A barra do Safari segue o fundo real, seja ele qual for.
  const fundo = getComputedStyle(document.documentElement).getPropertyValue("--tinta").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", fundo);

  document
    .querySelectorAll("[data-tema-opcao]")
    .forEach((b) => b.setAttribute("aria-current", b.dataset.temaOpcao === tema ? "true" : "false"));
}

document.querySelectorAll("[data-tema-opcao]").forEach((b) =>
  b.addEventListener("click", () => aplicarTema(b.dataset.temaOpcao))
);

aplicarTema(localStorage.getItem("venera:tema") || "sistema");

/* ------------------------------------------------------------ definições --- */

const avisoDef = (texto) => ($("#def-aviso").textContent = texto);

/** A cópia leva os apagados de propósito: senão restaurar ressuscitava-os. */
const copiaDeSeguranca = () => ({
  formato: "venera/1",
  exportado_em: new Date().toISOString(),
  notas: Object.values(estado.biblioteca.notas),
  cartoes: Object.values(estado.biblioteca.cartoes),
  livros: Object.values(estado.biblioteca.livros || {}),
  areas: Object.values(estado.biblioteca.areas || {}),
});

/**
 * No iPhone é a partilha que abre o "Guardar em Ficheiros"; o download só
 * funciona bem no computador. Tenta a partilha e cai para o download.
 */
async function entregarFicheiro(nome, texto, tipo) {
  const ficheiro = new File([texto], nome, { type: tipo });
  if (navigator.canShare?.({ files: [ficheiro] })) {
    try {
      await navigator.share({ files: [ficheiro], title: nome });
      return "guardado";
    } catch (erro) {
      if (erro.name === "AbortError") return "cancelado";
    }
  }
  const url = URL.createObjectURL(ficheiro);
  const ligacao = document.createElement("a");
  ligacao.href = url;
  ligacao.download = nome;
  ligacao.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "descarregado";
}

const carimbo = () => new Date().toISOString().slice(0, 10);

async function exportarJson() {
  const r = await entregarFicheiro(
    `venera-${carimbo()}.json`,
    JSON.stringify(copiaDeSeguranca(), null, 2),
    "application/json"
  );
  if (r !== "cancelado") localStorage.setItem("venera:ultima-copia", Date.now());
  desenharDefinicoes();
  avisoDef(r === "cancelado" ? "Cópia cancelada." : `Cópia ${r}.`);
}

async function exportarMarkdown() {
  const linhas = [`# Venera — ${carimbo()}`, ""];

  const notas = vivos("notas").sort((a, b) => b.atualizado_em - a.atualizado_em);
  if (notas.length) {
    linhas.push("## Notas", "");
    for (const n of notas) {
      linhas.push(`### ${n.titulo || "Sem título"}`, "");
      if (n.origem?.titulo) linhas.push(`*De: ${n.origem.titulo}*`, "");
      linhas.push(n.texto || "", "");
    }
  }

  const cartoes = vivos("cartoes").sort((a, b) => a.criado_em - b.criado_em);
  if (cartoes.length) {
    linhas.push("## Cartões", "");
    for (const c of cartoes) {
      linhas.push(`- **${c.frente}**`, `  ${c.verso}`, "");
    }
  }

  const r = await entregarFicheiro(`venera-${carimbo()}.md`, linhas.join("\n"), "text/markdown");
  avisoDef(r === "cancelado" ? "Exportação cancelada." : `Ficheiro ${r}.`);
}

async function importar(ficheiro) {
  let dados;
  try {
    dados = JSON.parse(await ficheiro.text());
  } catch {
    return avisoDef("Não consegui ler o ficheiro: não é JSON válido.");
  }
  if (!dados || !TIPOS.some((t) => Array.isArray(dados[t]))) {
    return avisoDef("Isto não parece uma cópia da Venera.");
  }

  let novos = 0;
  let recentes = 0;
  let ignorados = 0;
  for (const tipo of TIPOS) {
    for (const item of dados[tipo] || []) {
      if (!item?.id || typeof item.id !== "string") {
        ignorados++;
        continue;
      }
      const atual = estado.biblioteca[tipo][item.id];
      if (!atual) novos++;
      else if ((item.atualizado_em || 0) > (atual.atualizado_em || 0)) recentes++;
      else {
        ignorados++;
        continue;
      }
      // Não passa por alterar(): esse carimba a hora, e uma cópia antiga
      // passaria a parecer a versão mais recente. Guarda a hora original.
      estado.biblioteca[tipo][item.id] = item;
      estado.sujos.add(`${tipo}:${item.id}`);
    }
  }

  gravarLocal();
  agendarSync();
  desenharDefinicoes();
  avisoDef(`${novos} novos, ${recentes} atualizados, ${ignorados} já estavam em dia.`);
}

async function limparCache() {
  for (const nome of await caches.keys()) await caches.delete(nome);
  const registos = await navigator.serviceWorker?.getRegistrations?.();
  for (const r of registos || []) await r.unregister();
  avisoDef("Cache limpa. Fecha e volta a abrir a app.");
}

/**
 * A chave só existe neste aparelho: é escrita à mão uma vez e fica no
 * localStorage. Do lado do Cloudflare é um secret, e um secret não se volta a
 * ler — por isso, para ligar um segundo aparelho, o sítio de onde se copia a
 * chave é este.
 */
function alternarChaveExposta() {
  const painel = $("#def-chave-exposta");
  if (!painel.hidden) {
    painel.hidden = true;
    painel.innerHTML = "";
    return;
  }
  painel.innerHTML = estado.chave
    ? `<code>${esc(estado.chave)}</code>
       <div class="accoes">
         <button class="btn" data-tom="forte" id="def-copiar-chave">Copiar</button>
         <button class="btn" id="def-esconder-chave">Esconder</button>
       </div>
       <p class="nota">Escreve-a no outro aparelho, no ecrã “Liga a biblioteca”.
         É a mesma chave nos dois: quem a tiver lê e escreve a biblioteca toda.</p>`
    : `<p class="nota">Esta app não tem chave guardada.</p>`;
  painel.hidden = false;
}

async function copiarChave() {
  try {
    await navigator.clipboard.writeText(estado.chave);
    avisoDef("Chave copiada.");
  } catch {
    // Sem permissão para a área de transferência: toca-se na chave e copia-se
    // à mão, que o user-select: all já deixa selecionar de uma vez.
    avisoDef("Não deu para copiar. Toca na chave e escolhe Copiar.");
  }
}

function esquecerChave() {
  localStorage.removeItem("venera:chave");
  estado.chave = "";
  irPara("chave");
}

const REALCES = [
  ["latao", "var(--latao)"],
  ["indigo", "var(--indigo)"],
  ["rust", "var(--rust)"],
  ["sobe", "var(--sobe)"],
];

function aplicarRealce(nome) {
  const cor = (REALCES.find(([n]) => n === nome) || REALCES[0])[1];
  document.documentElement.style.setProperty("--realce", cor);
  localStorage.setItem("venera:realce", nome);
  $("#def-cores").innerHTML = REALCES.map(
    ([n, c]) =>
      `<button class="ponto-cor" data-realce="${n}" aria-current="${n === nome}" style="background:${c}" aria-label="${n}"></button>`
  ).join("");
}

function aplicarEscala(valor) {
  document.documentElement.style.setProperty("--escala", valor);
  localStorage.setItem("venera:escala", valor);
  document
    .querySelectorAll("[data-escala]")
    .forEach((b) => b.setAttribute("aria-current", b.dataset.escala === String(valor)));
}

function desenharDefinicoes() {
  const bytes = new Blob([JSON.stringify(estado.biblioteca)]).size;
  const n = (t) => vivos(t).length;

  // Singular e plural conforme a conta: "1 notas" dava má impressão logo ali.
  const conta = (t, um, muitos) => `${n(t)} ${n(t) === 1 ? um : muitos}`;
  $("#def-armazenamento").textContent = [
    `${(bytes / 1024).toFixed(1)} kB`,
    conta("notas", "nota", "notas"),
    conta("cartoes", "cartão", "cartões"),
    conta("livros", "livro", "livros"),
    conta("areas", "área", "áreas"),
  ].join(" · ");

  const ultima = Number(localStorage.getItem("venera:ultima-copia")) || 0;
  $("#def-ultima-copia").textContent = ultima
    ? new Date(ultima).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "nunca";

  const porEnviar = estado.sujos.size;
  $("#def-estado-sync").textContent = porEnviar ? `${porEnviar} por enviar` : "em dia";
  $("#def-estado-sync").style.color = porEnviar ? "var(--desce)" : "var(--sobe)";

  // A versão que interessa é a que está mesmo instalada, não a que eu escrevi.
  fetch("/sw.js", { cache: "no-store" })
    .then((r) => r.text())
    .then((t) => {
      const versao = t.match(/venera-v(\d+)/)?.[1];
      $("#def-versao").textContent = versao ? `Versão ${VERSAO_APP} · casca v${versao}` : `Versão ${VERSAO_APP}`;
    })
    .catch(() => ($("#def-versao").textContent = `Versão ${VERSAO_APP}`));
}

const VERSAO_APP = "1.1.0";

document.addEventListener("click", (e) => {
  const cor = e.target.closest("[data-realce]");
  if (cor) aplicarRealce(cor.dataset.realce);
  const escala = e.target.closest("[data-escala]");
  if (escala) aplicarEscala(escala.dataset.escala);
});

aplicarRealce(localStorage.getItem("venera:realce") || "latao");
aplicarEscala(localStorage.getItem("venera:escala") || "1");

$("#def-exportar").addEventListener("click", exportarJson);
$("#def-markdown").addEventListener("click", exportarMarkdown);
$("#def-importar").addEventListener("click", () => $("#def-ficheiro").click());
$("#def-ficheiro").addEventListener("change", (e) => {
  const ficheiro = e.target.files?.[0];
  if (ficheiro) importar(ficheiro);
  e.target.value = "";
});
$("#def-sincronizar").addEventListener("click", async () => {
  await sincronizar();
  desenharDefinicoes();
});
$("#def-cache").addEventListener("click", limparCache);
$("#def-ver-chave").addEventListener("click", alternarChaveExposta);
$("#def-chave-exposta").addEventListener("click", (e) => {
  if (e.target.closest("#def-copiar-chave")) return copiarChave();
  if (e.target.closest("#def-esconder-chave")) return alternarChaveExposta();
});
$("#def-esquecer").addEventListener("click", esquecerChave);

/* --------------------------------------------------------------- arranque --- */

async function ligar() {
  const chave = $("#campo-chave").value.trim();
  if (!chave) return ($("#aviso-chave").textContent = "Cola a chave para continuar.");
  $("#btn-chave").disabled = true;
  $("#aviso-chave").textContent = "";
  try {
    const r = await fetch("/api/chave", { headers: { Authorization: `Bearer ${chave}` } });
    if (!r.ok) throw new Error();
    estado.chave = chave;
    localStorage.setItem("venera:chave", chave);
    $("#campo-chave").value = "";
    irPara("noticias");
    sincronizar();
  } catch {
    $("#aviso-chave").textContent = "Chave recusada. Confirma que copiaste a chave da app, não a das rotinas.";
  } finally {
    $("#btn-chave").disabled = false;
  }
}

/* As marcas de leitura viviam só no aparelho. Sobem uma vez para a biblioteca,
   que sincroniza; o id é determinista, por isso não há duplicados mesmo que os
   dois aparelhos façam isto ao mesmo tempo. */
function migrarLeituras() {
  if (localStorage.getItem("venera:leituras-migradas")) return;
  localStorage.setItem("venera:leituras-migradas", "1");
  let antigas = {};
  try {
    antigas = JSON.parse(localStorage.getItem("venera:aulas-lidas") || "{}");
  } catch {
    return;
  }
  for (const [chave, quando] of Object.entries(antigas)) {
    if (!quando || estado.biblioteca.leituras[chave]) continue;
    alterar("leituras", { id: chave, lido: true, apagado: false });
  }
}
migrarLeituras();

contarRevisao();
if (estado.chave) {
  irPara("noticias");
  sincronizar();
} else {
  irPara("chave");
  marcarEstado("por ligar", "parado");
}

if ("serviceWorker" in navigator) {
  /**
   * Quando sai uma versão nova, o service worker antigo ainda serve a página
   * que já está aberta — daí a app parecer que não mudou até se abrir a
   * segunda vez. Assim que o novo assume, recarrega-se uma vez e acabou-se.
   */
  let recarregado = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (recarregado) return;
    recarregado = true;
    location.reload();
  });

  window.addEventListener("load", async () => {
    try {
      const registo = await navigator.serviceWorker.register("/sw.js");
      // O iPhone só procura versões novas de vez em quando; forçamos à entrada.
      registo.update();
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) registo.update();
      });
    } catch {
      /* sem service worker, a app funciona à mesma, só não fica offline */
    }
  });
}
