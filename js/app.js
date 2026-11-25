/* =====================================================================
   RADAR-CP v0.1 – app.js
   ---------------------------------------------------------------------
   Lógica da interface: login simulado, navegação entre telas, cadastro
   de pacientes, avaliação em tempo real (itens + escalas clínicas),
   jornada, relatório e gráficos (todos em SVG, sem bibliotecas externas).

   As regras clínicas (domínios, itens, fontes, escalas, pesos, faixas,
   gatilhos, condutas) NÃO ficam aqui: estão em js/dados.js.

   Armazenamento: somente localStorage deste navegador. Nada é enviado
   pela internet.
   ===================================================================== */
"use strict";

/* =====================================================================
   1. UTILITÁRIOS
   ===================================================================== */
const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => Array.from(raiz.querySelectorAll(seletor));

/* Escapa texto digitado pelo usuário antes de colocá-lo no HTML. */
function esc(texto) {
  return String(texto == null ? "" : texto).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function plural(n, singular, pluralTxt) {
  return n === 1 ? singular : pluralTxt;
}

/* --- Referências --------------------------------------------------- */
function refPorId(id) {
  return REFERENCIAS.find(r => r.id === id) || null;
}
/* "HUI et al., 2016; MURRAY et al., 2005" */
function citacoes(fontes) {
  return (fontes || []).map(id => { const r = refPorId(id); return r ? r.citacao : id; }).join("; ");
}
function fonteHtml(fontes, prefixo = "Fonte") {
  if (!fontes || !fontes.length) return "";
  return '<span class="fonte">' + prefixo + ": " + esc(citacoes(fontes)) + "</span>";
}
/* Todas as fontes de um domínio (itens, avisos, escalas, fonte geral),
   na ordem alfabética da lista REFERENCIAS. */
function fontesDoDominio(d) {
  const ids = new Set();
  if (d.fonteGeral) d.fonteGeral.fontes.forEach(f => ids.add(f));
  d.itens.forEach(i => {
    i.fontes.forEach(f => ids.add(f));
    if (i.aviso) i.aviso.fontes.forEach(f => ids.add(f));
  });
  d.escalas.forEach(e => ESCALAS_INFO[e].fontes.forEach(f => ids.add(f)));
  return REFERENCIAS.filter(r => ids.has(r.id));
}

/* --- Datas ---------------------------------------------------------
   Datas "simples" (sem hora) são guardadas como "AAAA-MM-DD".
   Datas com hora (avaliações) são guardadas em ISO completo.        */
function hoje() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function isoData(d) {
  const z = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
}
function diasAtras(n) {
  const d = hoje();
  d.setDate(d.getDate() - n);
  return d;
}
/* Converte "AAAA-MM-DD", ISO completo ou Date em Date (hora zerada). */
function paraData(valor) {
  if (!valor) return null;
  let d;
  if (valor instanceof Date) d = new Date(valor);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [a, m, dia] = valor.split("-").map(Number);
    d = new Date(a, m - 1, dia);
  } else d = new Date(valor);
  if (isNaN(d)) return null;
  d.setHours(0, 0, 0, 0);
  return d;
}
function diffDias(de, ate) {
  const a = paraData(de), b = paraData(ate);
  if (!a || !b) return null;
  return Math.round((b - a) / 86400000);
}
function fmtData(valor) {
  const d = paraData(valor);
  return d ? d.toLocaleDateString("pt-BR") : "—";
}
function fmtDataHora(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR") + " às " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/* =====================================================================
   2. ESTADO E ARMAZENAMENTO (localStorage)
   ===================================================================== */
const CHAVE_DADOS = "radarcp_v01_dados";
const CHAVE_SESSAO = "radarcp_v01_sessao";

let estado = { pacientes: [] };   // todos os pacientes fictícios
let sessao = null;                // profissional logado (simulado)
let armazenamentoOk = true;
let pacienteAtualId = null;       // paciente selecionado em Avaliação/Jornada

function carregar() {
  try {
    const dados = localStorage.getItem(CHAVE_DADOS);
    if (dados) estado = JSON.parse(dados);
    if (!estado || !Array.isArray(estado.pacientes)) estado = { pacientes: [] };
    const s = localStorage.getItem(CHAVE_SESSAO);
    sessao = s ? JSON.parse(s) : null;
  } catch (e) {
    armazenamentoOk = false;
    estado = { pacientes: [] };
  }
  estado.pacientes.forEach(garantirEstrutura);
}

function salvar() {
  try {
    localStorage.setItem(CHAVE_DADOS, JSON.stringify(estado));
    armazenamentoOk = true;
  } catch (e) {
    armazenamentoOk = false;
    toast("Não foi possível salvar neste navegador. Os dados serão perdidos ao fechar a página.", "erro");
  }
}

function salvarSessao() {
  try {
    if (sessao) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    else localStorage.removeItem(CHAVE_SESSAO);
  } catch (e) { /* sem armazenamento: a sessão vale só enquanto a página estiver aberta */ }
}

/* Garante que todo paciente tenha avaliações ordenadas e jornada completa. */
function garantirEstrutura(p) {
  if (!Array.isArray(p.avaliacoes)) p.avaliacoes = [];
  p.avaliacoes.sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora));
  if (!p.jornada) p.jornada = {};
  ETAPAS_JORNADA.forEach(e => {
    if (!p.jornada[e.id]) p.jornada[e.id] = { status: "pendente", data: "" };
  });
}

/* Avaliação salva com a lista de itens anterior (antes das fontes/escalas). */
function ehLegado(a) {
  return a.versaoItens !== VERSAO_ITENS;
}

function buscarPaciente(id) {
  return estado.pacientes.find(p => p.id === id) || null;
}
function pacienteAtual() {
  return buscarPaciente(pacienteAtualId);
}

/* =====================================================================
   3. SITUAÇÃO DO PACIENTE (derivada da última avaliação)
   ===================================================================== */
const NIVEL_NAO_AVALIADO = { id: "nao", rotulo: "Não avaliado", simbolo: "○", titulo: "aguardando triagem RADAR-CP", ordem: 0 };

function ultimaAvaliacao(p) {
  return p.avaliacoes.length ? p.avaliacoes[p.avaliacoes.length - 1] : null;
}

function situacao(p) {
  const ultima = ultimaAvaliacao(p);
  if (!ultima) return { nivel: "nao", pontuacao: null, ultima: null, vencida: false, proxima: null, diasAte: null };
  const prazo = NIVEIS[ultima.nivel].reavaliarEmDias;
  const proxima = paraData(ultima.dataHora);
  proxima.setDate(proxima.getDate() + prazo);
  const diasAte = diffDias(hoje(), proxima);
  return { nivel: ultima.nivel, pontuacao: ultima.pontuacao, ultima, vencida: diasAte < 0, proxima, diasAte };
}

function infoNivel(nivel) {
  return nivel === "nao" ? NIVEL_NAO_AVALIADO : NIVEIS[nivel];
}

/* Selo de nível: cor + símbolo + texto (nunca só a cor). */
function selo(nivel, completo = false, extraClasse = "") {
  const n = infoNivel(nivel);
  const texto = completo ? n.rotulo + " – " + n.titulo : n.rotulo;
  return '<span class="selo selo-' + n.id + " " + extraClasse + '"><span class="selo-simbolo" aria-hidden="true">' +
    n.simbolo + "</span>" + esc(texto) + "</span>";
}

function textoReavaliacao(s) {
  if (!s.ultima) return '<span class="tag-ok">Aguardando 1ª avaliação</span>';
  if (s.vencida) {
    const d = -s.diasAte;
    return '<span class="tag-vencida"><span aria-hidden="true">⚠</span> Vencida há ' + d + " " + plural(d, "dia", "dias") + "</span>";
  }
  if (s.diasAte === 0) return '<span class="tag-ok">Reavaliar hoje</span>';
  return '<span class="tag-ok">Até ' + fmtData(s.proxima) + "</span>";
}

/* Textos curtos das escalas (tabelas, relatório). */
function textoEcog(v) {
  return v == null ? "—" : String(v);
}
function textoFuncional(f) {
  return f && f.valor != null ? f.escala + " " + f.valor + "%" : "—";
}
function textoDistress(v) {
  return v == null ? "—" : v + "/10";
}

/* =====================================================================
   4. COMPONENTES DE INTERFACE: toast, modal, confirmação
   ===================================================================== */
function toast(mensagem, tipo = "sucesso") {
  const area = $("#toast");
  const el = document.createElement("div");
  el.className = "toast toast-" + tipo;
  el.textContent = mensagem;
  area.appendChild(el);
  setTimeout(() => {
    el.classList.add("saindo");
    setTimeout(() => el.remove(), 350);
  }, 4000);
}

/* Abre a janela de diálogo e devolve uma Promise com o valor do botão clicado. */
function abrirModal({ titulo, html, botoes, largo }) {
  return new Promise(resolve => {
    const dlg = $("#modal");
    dlg.classList.toggle("modal-largo", !!largo);
    $("#modalTitulo").textContent = titulo;
    $("#modalCorpo").innerHTML = html;
    const rodape = $("#modalRodape");
    rodape.innerHTML = "";
    (botoes || [{ texto: "Fechar", classe: "btn-secundario", valor: false }]).forEach(b => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn " + (b.classe || "btn-secundario");
      btn.textContent = b.texto;
      btn.addEventListener("click", () => fechar(b.valor));
      rodape.appendChild(btn);
    });
    function fechar(valor) {
      dlg.removeEventListener("cancel", aoCancelar);
      $("#modalFechar").onclick = null;
      if (dlg.open) dlg.close();
      resolve(valor);
    }
    function aoCancelar(e) { e.preventDefault(); fechar(false); }
    dlg.addEventListener("cancel", aoCancelar);
    $("#modalFechar").onclick = () => fechar(false);
    dlg.showModal();
  });
}

function confirmar(titulo, mensagem, textoOk = "Confirmar", perigo = false) {
  return abrirModal({
    titulo,
    html: "<p>" + mensagem + "</p>",
    botoes: [
      { texto: "Cancelar", classe: "btn-secundario", valor: false },
      { texto: textoOk, classe: perigo ? "btn-perigo-cheio" : "btn-primario", valor: true }
    ]
  });
}

function vazioHtml(titulo, texto, acoesHtml = "") {
  return '<div class="vazio"><h2>' + esc(titulo) + "</h2><p>" + esc(texto) + "</p>" +
    (acoesHtml ? '<div class="barra-acoes">' + acoesHtml + "</div>" : "") + "</div>";
}

const BOTAO_DEMO = '<button type="button" class="btn btn-primario" data-acao="carregar-demo">' +
  '<svg class="ic" aria-hidden="true"><use href="#i-banco"/></svg>Carregar 8 pacientes fictícios de demonstração</button>';

/* =====================================================================
   5. GRÁFICOS EM SVG
   ===================================================================== */
const CORES = { vermelho: "#b0202f", amarelo: "#d39500", verde: "#1d7a4c", nao: "#9aabb0" };

/* 5.1 Rosca (distribuição por nível) */
function graficoRosca(segmentos) {
  const total = segmentos.reduce((s, x) => s + x.valor, 0);
  const r = 62, circ = 2 * Math.PI * r;
  let acumulado = 0;
  let arcos = "";
  if (total === 0) {
    arcos = '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="#e3eaec" stroke-width="28"/>';
  } else {
    segmentos.filter(s => s.valor > 0).forEach(s => {
      const comp = circ * s.valor / total;
      arcos += '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="' + s.cor + '" stroke-width="28" ' +
        'stroke-dasharray="' + comp + " " + (circ - comp) + '" stroke-dashoffset="' + (-acumulado) + '" ' +
        'transform="rotate(-90 90 90)"><title>' + esc(s.rotulo) + ": " + s.valor + "</title></circle>";
      acumulado += comp;
    });
  }
  const descricao = segmentos.map(s => s.rotulo + ": " + s.valor).join(", ");
  const svg = '<svg class="rosca" viewBox="0 0 180 180" role="img" aria-label="Distribuição por nível de alerta – ' + esc(descricao) + '">' +
    arcos +
    '<text x="90" y="88" text-anchor="middle" font-size="30" font-weight="800" fill="#0b3540">' + total + "</text>" +
    '<text x="90" y="108" text-anchor="middle" font-size="11" fill="#526469">' + plural(total, "paciente", "pacientes") + "</text></svg>";
  const legenda = '<ul class="legenda">' + segmentos.map(s => {
    const pct = total ? Math.round(s.valor / total * 100) : 0;
    return "<li>" + selo(s.nivel) + '<span class="num">' + s.valor + " (" + pct + "%)</span></li>";
  }).join("") + "</ul>";
  return '<div class="rosca-wrap">' + svg + legenda + "</div>";
}

/* 5.2 Barras horizontais (domínios mais frequentes) */
function graficoBarras(linhas) {
  const L = 620, alturaLinha = 32, esq = 236, dir = 74;
  const A = linhas.length * alturaLinha + 8;
  const max = Math.max(1, ...linhas.map(l => l.valor));
  const largura = L - esq - dir;
  let conteudo = "";
  linhas.forEach((l, i) => {
    const y = 4 + i * alturaLinha;
    const w = largura * l.valor / max;
    conteudo +=
      '<text x="' + (esq - 10) + '" y="' + (y + 20) + '" text-anchor="end" font-size="12.5" fill="#1b2b30">' +
        '<tspan font-weight="800">' + l.codigo + "</tspan> " + esc(l.rotulo) + "</text>" +
      '<rect x="' + esq + '" y="' + (y + 6) + '" width="' + largura + '" height="18" rx="4" fill="#eef3f4"/>' +
      (l.valor > 0 ? '<rect x="' + esq + '" y="' + (y + 6) + '" width="' + w + '" height="18" rx="4" fill="#16798c"><title>' +
        l.codigo + ": " + l.valor + "</title></rect>" : "") +
      '<text x="' + (esq + largura + 8) + '" y="' + (y + 20) + '" font-size="12.5" font-weight="700" fill="#0b3540">' +
        l.valor + " (" + l.pct + "%)</text>";
  });
  return '<svg class="grafico" viewBox="0 0 ' + L + " " + A + '" role="img" aria-label="Frequência dos domínios presentes na última avaliação de cada paciente">' +
    conteudo + "</svg>";
}

/* 5.3 Radar (teia) com os 10 domínios.
   Cada eixo mostra a PROPORÇÃO de itens marcados no domínio (0 a 100%).
   detalhes = { D01: { proporcao, presente }, ... } */
function graficoRadar(detalhes) {
  const R = 100, n = DOMINIOS.length;
  const ang = i => (-90 + i * 360 / n) * Math.PI / 180;
  const ponto = (i, raio) => [Math.cos(ang(i)) * raio, Math.sin(ang(i)) * raio];
  const pts = lista => lista.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const algum = DOMINIOS.some(d => detalhes[d.codigo] && detalhes[d.codigo].proporcao > 0);

  let svg = "";
  // Anéis: 25%, 50%, 75%, 100%
  [0.25, 0.5, 0.75, 1].forEach(k => {
    svg += '<polygon class="anel" points="' + pts(DOMINIOS.map((d, i) => ponto(i, R * k))) + '"/>';
    svg += '<text class="rot-anel" x="3" y="' + (-R * k + 9).toFixed(1) + '">' + Math.round(k * 100) + "%</text>";
  });
  // Eixos
  DOMINIOS.forEach((d, i) => {
    const [x, y] = ponto(i, R);
    svg += '<line class="eixo" x1="0" y1="0" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>';
  });
  // Área (proporção de itens marcados)
  if (algum) {
    const area = DOMINIOS.map((d, i) => ponto(i, R * (detalhes[d.codigo] ? detalhes[d.codigo].proporcao : 0)));
    svg += '<polygon class="area" points="' + pts(area) + '"/>';
    DOMINIOS.forEach((d, i) => {
      const det = detalhes[d.codigo];
      if (!det || det.proporcao <= 0) return;
      const [x, y] = ponto(i, R * det.proporcao);
      svg += '<circle class="ponto" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.5"><title>' +
        d.codigo + " – " + esc(d.nome) + ": " + Math.round(det.proporcao * 100) + "% dos itens</title></circle>";
    });
  }
  // Rótulos (presente: negrito + ● + %)
  DOMINIOS.forEach((d, i) => {
    const det = detalhes[d.codigo] || { proporcao: 0, presente: false };
    const [x, y] = ponto(i, R + 18);
    const c = Math.cos(ang(i));
    const ancora = c > 0.3 ? "start" : (c < -0.3 ? "end" : "middle");
    const on = det.presente;
    svg += '<text class="rot' + (on ? " on" : "") + '" x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) +
      '" text-anchor="' + ancora + '">' + (on ? "● " : "") + d.codigo +
      (det.proporcao > 0 ? '<tspan class="rot-pct"> ' + Math.round(det.proporcao * 100) + "%</tspan>" : "") + "</text>";
  });

  const descricao = algum
    ? DOMINIOS.filter(d => detalhes[d.codigo] && detalhes[d.codigo].proporcao > 0)
        .map(d => d.codigo + " " + Math.round(detalhes[d.codigo].proporcao * 100) + "%").join("; ")
    : "nenhum item marcado";
  return '<svg class="radar" viewBox="-188 -134 376 268" role="img" aria-label="Gráfico radar – proporção de itens marcados por domínio: ' + esc(descricao) + '">' + svg + "</svg>" +
    '<p class="radar-legenda">Cada eixo = proporção de itens marcados no domínio (0 a 100%) · ● = domínio presente</p>';
}

/* Detalhes do radar para uma avaliação antiga (sem itens da versão atual):
   domínio presente = 100%, ausente = 0%. */
function detalhesLegado(a) {
  const det = {};
  DOMINIOS.forEach(d => {
    const p = a.dominios.includes(d.codigo);
    det[d.codigo] = { proporcao: p ? 1 : 0, presente: p, marcados: 0, total: 0 };
  });
  return det;
}
function detalhesDaAvaliacao(a) {
  return ehLegado(a) ? detalhesLegado(a) : calcularResultado(a).detalhes;
}

/* 5.4 Linha (evolução da pontuação) com faixas de nível ao fundo */
function graficoLinha(avaliacoes) {
  const L = 660, A = 270, m = { esq: 40, dir: 120, topo: 14, base: 46 };
  const li = L - m.esq - m.dir, ai = A - m.topo - m.base;
  const ymax = PONTUACAO_MAXIMA;
  const y = v => m.topo + ai - (v / ymax) * ai;
  const x = i => avaliacoes.length === 1 ? m.esq + li / 2 : m.esq + i * (li / (avaliacoes.length - 1));
  const corFaixa = { verde: "#e4f5ec", amarelo: "#fff1c7", vermelho: "#fde4e7" };
  const corTexto = { verde: "#0f4d2e", amarelo: "#573a00", vermelho: "#6e0f19" };

  let svg = "";
  FAIXAS.forEach(f => {
    const baixo = f.min === 0 ? 0 : f.min - 0.5;
    const alto = Math.min(f.max + 0.5, ymax);
    svg += '<rect x="' + m.esq + '" y="' + y(alto) + '" width="' + li + '" height="' + (y(baixo) - y(alto)) + '" fill="' + corFaixa[f.nivel] + '"/>';
    const n = NIVEIS[f.nivel];
    svg += '<text class="faixa-rot" x="' + (m.esq + li + 8) + '" y="' + ((y(alto) + y(baixo)) / 2 + 4) + '" style="fill:' + corTexto[f.nivel] + '">' +
      n.simbolo + " " + n.rotulo + " (" + f.min + (f.max === Infinity ? "+" : "–" + f.max) + ")</text>";
  });
  for (let v = 0; v <= ymax; v += 2) {
    svg += '<line x1="' + m.esq + '" x2="' + (m.esq + li) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#ffffff" stroke-opacity=".7"/>';
    svg += '<text x="' + (m.esq - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "</text>";
  }
  svg += '<text x="12" y="' + (m.topo + ai / 2) + '" transform="rotate(-90 12 ' + (m.topo + ai / 2) + ')" text-anchor="middle">Pontuação</text>';
  if (avaliacoes.length > 1) {
    svg += '<polyline fill="none" stroke="#0e5464" stroke-width="2.5" stroke-linejoin="round" points="' +
      avaliacoes.map((a, i) => x(i) + "," + y(a.pontuacao)).join(" ") + '"/>';
  }
  avaliacoes.forEach((a, i) => {
    const cx = x(i), cy = y(a.pontuacao), cor = CORES[a.nivel];
    const dica = "<title>" + fmtDataHora(a.dataHora) + " – " + a.pontuacao + " pontos – " + NIVEIS[a.nivel].rotulo +
      (a.gatilhos && a.gatilhos.length ? " (gatilho)" : "") + "</title>";
    let forma;
    if (a.nivel === "vermelho") forma = '<polygon points="' + cx + "," + (cy - 8) + " " + (cx + 7.5) + "," + (cy + 6) + " " + (cx - 7.5) + "," + (cy + 6) + '"';
    else if (a.nivel === "amarelo") forma = '<polygon points="' + cx + "," + (cy - 8) + " " + (cx + 7) + "," + cy + " " + cx + "," + (cy + 8) + " " + (cx - 7) + "," + cy + '"';
    else forma = '<circle cx="' + cx + '" cy="' + cy + '" r="6.5"';
    svg += forma + ' fill="' + cor + '" stroke="#fff" stroke-width="2">' + dica + (forma.startsWith("<circle") ? "</circle>" : "</polygon>");
    svg += '<text x="' + cx + '" y="' + (cy - 12) + '" text-anchor="middle" font-weight="800" style="fill:#0b3540">' + a.pontuacao + "</text>";
    const data = new Date(a.dataHora).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
    svg += '<text x="' + cx + '" y="' + (A - m.base + 18) + '" text-anchor="middle">' + data + "</text>";
  });
  svg += '<text x="' + (m.esq + li / 2) + '" y="' + (A - 6) + '" text-anchor="middle">Data da avaliação</text>';

  return '<svg class="grafico-linha" viewBox="0 0 ' + L + " " + A + '" role="img" aria-label="Evolução da pontuação: ' +
    avaliacoes.map(a => fmtData(a.dataHora) + " " + a.pontuacao + " pontos " + NIVEIS[a.nivel].rotulo).join("; ") + '">' + svg + "</svg>";
}

/* 5.5 Linha simples para ECOG ou distress (com linha de ponto de corte) */
function graficoLinhaSimples(avaliacoes, { titulo, valor, max, passo, limiar, rotuloLimiar, cor }) {
  const L = 360, A = 200, m = { esq: 34, dir: 14, topo: 16, base: 34 };
  const li = L - m.esq - m.dir, ai = A - m.topo - m.base;
  const y = v => m.topo + ai - (v / max) * ai;
  const x = i => avaliacoes.length === 1 ? m.esq + li / 2 : m.esq + i * (li / (avaliacoes.length - 1));
  const pontos = avaliacoes.map((a, i) => ({ i, a, v: valor(a) })).filter(p => p.v != null);

  let svg = '<rect x="' + m.esq + '" y="' + y(max) + '" width="' + li + '" height="' + (y(limiar) - y(max)) + '" fill="#fdecee"/>';
  for (let v = 0; v <= max; v += passo) {
    svg += '<line x1="' + m.esq + '" x2="' + (m.esq + li) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e3eaec"/>';
    svg += '<text x="' + (m.esq - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "</text>";
  }
  svg += '<line x1="' + m.esq + '" x2="' + (m.esq + li) + '" y1="' + y(limiar) + '" y2="' + y(limiar) + '" stroke="#b0202f" stroke-dasharray="5 4" stroke-width="1.5"/>';
  svg += '<text x="' + (m.esq + li - 4) + '" y="' + (y(limiar) - 5) + '" text-anchor="end" style="fill:#6e0f19;font-weight:700">' + esc(rotuloLimiar) + "</text>";
  if (pontos.length > 1) {
    svg += '<polyline fill="none" stroke="' + cor + '" stroke-width="2.5" stroke-linejoin="round" points="' +
      pontos.map(p => x(p.i) + "," + y(p.v)).join(" ") + '"/>';
  }
  pontos.forEach(p => {
    const acima = p.v >= limiar;
    svg += '<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="5.5" fill="' + (acima ? "#b0202f" : cor) + '" stroke="#fff" stroke-width="2"><title>' +
      fmtData(p.a.dataHora) + ": " + p.v + "</title></circle>";
    svg += '<text x="' + x(p.i) + '" y="' + (y(p.v) - 10) + '" text-anchor="middle" style="fill:#0b3540;font-weight:800">' + p.v + "</text>";
  });
  avaliacoes.forEach((a, i) => {
    svg += '<text x="' + x(i) + '" y="' + (A - 12) + '" text-anchor="middle">' +
      new Date(a.dataHora).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + "</text>";
  });
  const desc = pontos.length ? pontos.map(p => fmtData(p.a.dataHora) + ": " + p.v).join("; ") : "sem registros";
  return '<figure class="mini-grafico"><figcaption>' + esc(titulo) + "</figcaption>" +
    '<svg class="grafico-linha" viewBox="0 0 ' + L + " " + A + '" role="img" aria-label="' + esc(titulo) + ": " + esc(desc) + '">' + svg + "</svg>" +
    (pontos.length ? "" : '<p class="nota">Sem registros desta escala.</p>') + "</figure>";
}

/* =====================================================================
   6. LOGIN SIMULADO
   ===================================================================== */
function mostrarLogin() {
  $("#app").hidden = true;
  $("#telaLogin").hidden = false;
  $("#formLogin").reset();
  $("#loginErro").hidden = true;
  setTimeout(() => $("#loginNome").focus(), 50);
}

function mostrarApp() {
  $("#telaLogin").hidden = true;
  $("#app").hidden = false;
  $("#usuarioNome").textContent = sessao.nome;
  $("#usuarioDetalhe").textContent = sessao.perfil + " · " + sessao.registro;
  $("#usuarioIniciais").textContent = sessao.nome.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join("");
  $("#avisoArmazenamento").hidden = armazenamentoOk;
  irPara("painel");
}

function entrar(e) {
  e.preventDefault();
  const campos = {
    nome: $("#loginNome"), registro: $("#loginRegistro"), perfil: $("#loginPerfil"), senha: $("#loginSenha")
  };
  const faltando = Object.entries(campos).filter(([, el]) => !el.value.trim());
  Object.values(campos).forEach(el => el.removeAttribute("aria-invalid"));
  if (faltando.length) {
    faltando.forEach(([, el]) => el.setAttribute("aria-invalid", "true"));
    const nomes = { nome: "Nome", registro: "Registro profissional", perfil: "Perfil", senha: "Senha" };
    $("#loginErro").textContent = "Preencha: " + faltando.map(([k]) => nomes[k]).join(", ") + ".";
    $("#loginErro").hidden = false;
    faltando[0][1].focus();
    return;
  }
  // A senha NÃO é guardada: o login é apenas simulado.
  sessao = {
    nome: campos.nome.value.trim(),
    registro: campos.registro.value.trim(),
    perfil: campos.perfil.value,
    demonstracao: false,
    inicio: new Date().toISOString()
  };
  salvarSessao();
  mostrarApp();
}

function entrarDemonstracao() {
  sessao = {
    nome: "Usuário Demonstração",
    registro: "DEMO-0000",
    perfil: "Equipe multiprofissional",
    demonstracao: true,
    inicio: new Date().toISOString()
  };
  salvarSessao();
  mostrarApp();
}

async function sair() {
  if (avalTemAlteracoes()) {
    const ok = await confirmar("Sair sem salvar?", "Há uma avaliação em andamento que ainda não foi salva. Se sair agora, as marcações serão perdidas.", "Sair mesmo assim", true);
    if (!ok) return;
  }
  sessao = null;
  salvarSessao();
  aval = novoEstadoAval(null);
  pacienteAtualId = null;
  mostrarLogin();
}

/* =====================================================================
   7. NAVEGAÇÃO
   ===================================================================== */
let telaAtual = "painel";
const RENDER = {
  painel: renderPainel,
  pacientes: renderPacientes,
  avaliacao: renderAvaliacao,
  jornada: renderJornada,
  referencias: renderReferencias
};

function irPara(tela) {
  telaAtual = tela;
  $$(".tela").forEach(s => { s.hidden = s.id !== "tela-" + tela; });
  $$(".menu-item").forEach(b => {
    const ativo = b.dataset.tela === tela || (tela === "relatorio" && b.dataset.tela === relatorioVoltar);
    b.classList.toggle("ativo", ativo);
    if (ativo) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (RENDER[tela]) RENDER[tela]();
  window.scrollTo(0, 0);
  const h1 = $("#tela-" + tela + " h1");
  if (h1) h1.focus({ preventScroll: true });
}

/* Abre avaliação/jornada de um paciente, avisando se houver avaliação não salva. */
async function abrirPaciente(id, tela) {
  if (id !== pacienteAtualId && avalTemAlteracoes()) {
    const ok = await confirmar("Descartar avaliação não salva?", "A avaliação em andamento ainda não foi salva. Trocar de paciente vai descartar as marcações.", "Descartar e continuar", true);
    if (!ok) return;
  }
  if (id !== pacienteAtualId) aval = novoEstadoAval(id);
  pacienteAtualId = id;
  irPara(tela);
}

function preencherSeletorPaciente(sel) {
  const lista = [...estado.pacientes].sort((a, b) => a.codigo.localeCompare(b.codigo, "pt-BR"));
  sel.innerHTML = '<option value="">' + (lista.length ? "Selecione um paciente…" : "Nenhum paciente cadastrado") + "</option>" +
    lista.map(p => '<option value="' + p.id + '"' + (p.id === pacienteAtualId ? " selected" : "") + ">" +
      esc(p.codigo) + " – " + esc(p.tipoCancer) + ", " + p.idade + " anos</option>").join("");
  sel.disabled = !lista.length;
}

function resumoPacienteHtml(p, acoes = "") {
  return '<div class="paciente-resumo">' +
    '<span class="pr-codigo">' + esc(p.codigo) + "</span>" +
    '<span class="pr-item"><b>' + p.idade + " anos</b> · " + esc(p.sexo) + "</span>" +
    '<span class="pr-item">Câncer: <b>' + esc(p.tipoCancer) + "</b>" + (p.estadiamento ? " (" + esc(p.estadiamento) + ")" : "") + "</span>" +
    '<span class="pr-item">Tratamento: <b>' + esc(p.tratamento) + "</b></span>" +
    '<span class="pr-item">Setor: <b>' + esc(p.setor) + "</b></span>" +
    '<span class="pr-item">Responsável: <b>' + esc(p.responsavel) + "</b></span>" +
    (acoes ? '<div class="barra-acoes">' + acoes + "</div>" : "") +
    "</div>";
}

/* =====================================================================
   8. TELA: PAINEL
   ===================================================================== */
function kpiHtml(rotulo, valor, detalhe, classe = "") {
  return '<div class="kpi ' + classe + '"><div class="kpi-rotulo">' + rotulo + '</div><div class="kpi-valor">' + valor +
    '</div><div class="kpi-detalhe">' + esc(detalhe) + "</div></div>";
}

function renderPainel() {
  const dataExtenso = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  $("#dataHoje").textContent = dataExtenso.charAt(0).toUpperCase() + dataExtenso.slice(1);
  const alvo = $("#painelConteudo");
  const lista = estado.pacientes.map(p => ({ p, s: situacao(p) }));

  if (!lista.length) {
    alvo.innerHTML = vazioHtml("Nenhum paciente cadastrado",
      "Cadastre um paciente fictício ou carregue os 8 casos de demonstração para ver o painel funcionando.",
      BOTAO_DEMO + '<button type="button" class="btn btn-secundario" data-acao="ir" data-tela="pacientes">Ir para Pacientes</button>');
    return;
  }

  const cont = { vermelho: 0, amarelo: 0, verde: 0, nao: 0 };
  let vencidas = 0;
  lista.forEach(({ s }) => { cont[s.nivel]++; if (s.vencida) vencidas++; });

  const kpis = '<div class="grade-kpi">' +
    kpiHtml("Total de pacientes", lista.length, cont.nao ? cont.nao + " ainda sem avaliação" : "todos já avaliados") +
    kpiHtml('<span aria-hidden="true">▲</span> Alerta vermelho', cont.vermelho, NIVEIS.vermelho.titulo, "kpi-vermelho") +
    kpiHtml('<span aria-hidden="true">◆</span> Alerta amarelo', cont.amarelo, NIVEIS.amarelo.titulo, "kpi-amarelo") +
    kpiHtml('<span aria-hidden="true">●</span> Alerta verde', cont.verde, NIVEIS.verde.titulo, "kpi-verde") +
    kpiHtml('<span aria-hidden="true">⚠</span> Reavaliações vencidas', vencidas,
      vencidas ? "prazo de reavaliação ultrapassado" : "nenhuma pendência", vencidas ? "kpi-alerta" : "") +
    "</div>";

  const segmentos = [
    { nivel: "vermelho", rotulo: "Vermelho", valor: cont.vermelho, cor: CORES.vermelho },
    { nivel: "amarelo", rotulo: "Amarelo", valor: cont.amarelo, cor: CORES.amarelo },
    { nivel: "verde", rotulo: "Verde", valor: cont.verde, cor: CORES.verde }
  ];
  if (cont.nao) segmentos.push({ nivel: "nao", rotulo: "Não avaliado", valor: cont.nao, cor: CORES.nao });

  const avaliados = lista.filter(x => x.s.ultima);
  const freq = DOMINIOS.map(d => {
    const valor = avaliados.filter(x => x.s.ultima.dominios.includes(d.codigo)).length;
    return { codigo: d.codigo, rotulo: d.nomeCurto, valor, pct: avaliados.length ? Math.round(valor / avaliados.length * 100) : 0 };
  }).sort((a, b) => b.valor - a.valor || a.codigo.localeCompare(b.codigo));

  const prioridade = [...lista].sort((a, b) => {
    const pa = a.s.pontuacao == null ? -1 : a.s.pontuacao;
    const pb = b.s.pontuacao == null ? -1 : b.s.pontuacao;
    return pb - pa || infoNivel(b.s.nivel).ordem - infoNivel(a.s.nivel).ordem || a.p.codigo.localeCompare(b.p.codigo);
  });

  const itensPrioridade = prioridade.map(({ p, s }, i) =>
    "<li>" +
      '<span class="posicao" aria-label="Posição ' + (i + 1) + '">' + (i + 1) + "</span>" +
      "<div>" +
        '<div class="pri-linha1"><strong>' + esc(p.codigo) + "</strong>" + selo(s.nivel, true) + "</div>" +
        '<div class="pri-linha2">' + esc(p.tipoCancer) + " · " + p.idade + " anos · " + esc(p.setor) +
          (s.ultima ? " · Última avaliação: " + fmtData(s.ultima.dataHora) : "") + " · Reavaliação: " + textoReavaliacao(s) + "</div>" +
      "</div>" +
      '<div class="pri-pontos">' + (s.pontuacao == null ? '<span class="pri-num">—</span>' :
        '<span class="pri-num">' + s.pontuacao + "</span><small>de " + PONTUACAO_MAXIMA + " pontos</small>") + "</div>" +
      '<div class="pri-acoes">' +
        '<button type="button" class="btn btn-primario btn-pequeno" data-acao="avaliar" data-id="' + p.id + '">Avaliar</button>' +
        '<button type="button" class="btn btn-secundario btn-pequeno" data-acao="jornada" data-id="' + p.id + '">Jornada</button>' +
      "</div>" +
    "</li>").join("");

  alvo.innerHTML = kpis +
    '<div class="grade-2">' +
      '<div class="cartao"><h2>Distribuição por nível de alerta</h2>' + graficoRosca(segmentos) + "</div>" +
      '<div class="cartao"><h2>Domínios mais frequentes</h2><p class="nota">Considera a última avaliação de cada paciente avaliado (n = ' +
        avaliados.length + ").</p>" + graficoBarras(freq) + "</div>" +
    "</div>" +
    '<div class="cartao"><h2>Prioridade de hoje</h2><p class="nota">Pacientes ordenados pela pontuação da última avaliação (maior primeiro). ' +
      "Pacientes ainda não avaliados aparecem no fim da lista.</p>" +
      '<ol class="lista-prioridade">' + itensPrioridade + "</ol></div>";
}

/* =====================================================================
   9. TELA: PACIENTES
   ===================================================================== */
function renderPacientes() {
  $("#avisoArmazenamento").hidden = armazenamentoOk;
  const legados = estado.pacientes.reduce((n, p) => n + p.avaliacoes.filter(ehLegado).length, 0);
  $("#avisoLegado").hidden = legados === 0;
  $("#qtdLegado").textContent = legados;

  const termo = $("#filtroBusca").value.trim().toLowerCase();
  const nivel = $("#filtroNivel").value;
  const setor = $("#filtroSetor").value;

  const lista = estado.pacientes
    .map(p => ({ p, s: situacao(p) }))
    .filter(({ p, s }) =>
      (!termo || [p.codigo, p.tipoCancer, p.responsavel].join(" ").toLowerCase().includes(termo)) &&
      (!nivel || s.nivel === nivel) &&
      (!setor || p.setor === setor))
    .sort((a, b) => a.p.codigo.localeCompare(b.p.codigo, "pt-BR"));

  $("#contagemPacientes").textContent = "Mostrando " + lista.length + " de " + estado.pacientes.length + " " +
    plural(estado.pacientes.length, "paciente", "pacientes") + ".";

  const corpo = $("#tabelaPacientes");
  if (!estado.pacientes.length) {
    corpo.innerHTML = '<tr><td colspan="10" class="nota" style="text-align:center;padding:28px">Nenhum paciente cadastrado. ' +
      "Use “Novo paciente” ou “Carregar 8 pacientes fictícios de demonstração”.</td></tr>";
    return;
  }
  if (!lista.length) {
    corpo.innerHTML = '<tr><td colspan="10" class="nota" style="text-align:center;padding:28px">Nenhum paciente encontrado com esses filtros.</td></tr>';
    return;
  }
  corpo.innerHTML = lista.map(({ p, s }) =>
    "<tr>" +
      "<td><strong>" + esc(p.codigo) + "</strong></td>" +
      "<td>" + p.idade + " · " + esc(p.sexo) + "</td>" +
      "<td>" + esc(p.tipoCancer) + (p.estadiamento ? " <span class=\"nota\">(" + esc(p.estadiamento) + ")</span>" : "") + "</td>" +
      "<td>" + esc(p.setor) + "</td>" +
      "<td>" + esc(p.responsavel) + "</td>" +
      "<td>" + (s.ultima ? fmtData(s.ultima.dataHora) : "—") + "</td>" +
      '<td class="num">' + (s.pontuacao == null ? "—" : s.pontuacao + "/" + PONTUACAO_MAXIMA) + "</td>" +
      "<td>" + selo(s.nivel) + "</td>" +
      "<td>" + textoReavaliacao(s) + "</td>" +
      '<td class="acoes">' +
        '<button type="button" class="btn btn-primario btn-pequeno" data-acao="avaliar" data-id="' + p.id + '">Avaliar</button>' +
        '<button type="button" class="btn btn-secundario btn-pequeno" data-acao="jornada" data-id="' + p.id + '">Jornada</button>' +
        '<button type="button" class="btn btn-perigo btn-pequeno" data-acao="excluir" data-id="' + p.id + '" aria-label="Excluir ' + esc(p.codigo) + '">' +
          '<svg class="ic" aria-hidden="true"><use href="#i-lixo"/></svg></button>' +
      "</td>" +
    "</tr>").join("");
}

function abrirFormularioPaciente() {
  const painel = $("#painelNovo");
  $("#formPaciente").reset();
  $("#pacienteErro").hidden = true;
  $$("#formPaciente [aria-invalid]").forEach(el => el.removeAttribute("aria-invalid"));
  $("#pResponsavel").value = sessao ? sessao.nome : "";
  $("#pDiagnostico").max = isoData(hoje());
  painel.hidden = false;
  painel.scrollIntoView({ behavior: "smooth", block: "start" });
  $("#pCodigo").focus({ preventScroll: true });
}

async function salvarPaciente(e) {
  e.preventDefault();
  const campos = {
    codigo: $("#pCodigo"), idade: $("#pIdade"), sexo: $("#pSexo"), tipoCancer: $("#pTipo"),
    estadiamento: $("#pEstadiamento"), dataDiagnostico: $("#pDiagnostico"), tratamento: $("#pTratamento"),
    setor: $("#pSetor"), responsavel: $("#pResponsavel")
  };
  const erros = [];
  Object.values(campos).forEach(el => el.removeAttribute("aria-invalid"));
  const marcar = (el, msg) => { el.setAttribute("aria-invalid", "true"); erros.push({ el, msg }); };

  const codigo = campos.codigo.value.trim();
  if (!codigo) marcar(campos.codigo, "informe o código/iniciais");
  else if (estado.pacientes.some(p => p.codigo.toLowerCase() === codigo.toLowerCase())) marcar(campos.codigo, "já existe um paciente com esse código");
  const idade = Number(campos.idade.value);
  if (!campos.idade.value || !Number.isInteger(idade) || idade < 18 || idade > 120) marcar(campos.idade, "idade deve ser um número inteiro entre 18 e 120 (pacientes adultos)");
  ["sexo", "tipoCancer", "tratamento", "setor"].forEach(k => { if (!campos[k].value) marcar(campos[k], "selecione " + campos[k].labels[0].textContent.replace(" *", "").toLowerCase()); });
  const dataDiag = campos.dataDiagnostico.value;
  if (!dataDiag) marcar(campos.dataDiagnostico, "informe a data do diagnóstico");
  else if (paraData(dataDiag) > hoje()) marcar(campos.dataDiagnostico, "a data do diagnóstico não pode ser no futuro");
  if (!campos.responsavel.value.trim()) marcar(campos.responsavel, "informe o profissional responsável");

  if (erros.length) {
    $("#pacienteErro").textContent = "Corrija: " + erros.map(x => x.msg).join("; ") + ".";
    $("#pacienteErro").hidden = false;
    erros[0].el.focus();
    return;
  }

  const semTratamento = campos.tratamento.value === "Sem tratamento modificador";
  const p = {
    id: uid(),
    demo: false,
    codigo,
    idade,
    sexo: campos.sexo.value,
    tipoCancer: campos.tipoCancer.value,
    estadiamento: campos.estadiamento.value.trim(),
    dataDiagnostico: dataDiag,
    tratamento: campos.tratamento.value,
    setor: campos.setor.value,
    responsavel: campos.responsavel.value.trim(),
    criadoEm: new Date().toISOString(),
    avaliacoes: [],
    jornada: {}
  };
  garantirEstrutura(p);
  p.jornada.diagnostico = { status: "concluida", data: dataDiag };
  p.jornada.tratamento = { status: semTratamento ? "concluida" : "andamento", data: "" };

  estado.pacientes.push(p);
  salvar();
  $("#painelNovo").hidden = true;
  renderPacientes();
  toast("Paciente " + codigo + " cadastrado.");

  const avaliarAgora = await abrirModal({
    titulo: "Paciente cadastrado",
    html: "<p><strong>" + esc(codigo) + "</strong> foi cadastrado. Deseja iniciar a avaliação RADAR agora?</p>",
    botoes: [
      { texto: "Depois", classe: "btn-secundario", valor: false },
      { texto: "Avaliar agora", classe: "btn-primario", valor: true }
    ]
  });
  if (avaliarAgora) abrirPaciente(p.id, "avaliacao");
}

async function excluirPaciente(id) {
  const p = buscarPaciente(id);
  if (!p) return;
  const ok = await confirmar("Excluir paciente?",
    "O paciente <strong>" + esc(p.codigo) + "</strong> e todas as suas " + p.avaliacoes.length + " avaliação(ões) serão apagados deste navegador. Esta ação não pode ser desfeita.",
    "Excluir", true);
  if (!ok) return;
  estado.pacientes = estado.pacientes.filter(x => x.id !== id);
  if (pacienteAtualId === id) { pacienteAtualId = null; aval = novoEstadoAval(null); }
  salvar();
  renderPacientes();
  toast("Paciente excluído.");
}

/* Monta o registro completo de uma avaliação (usado ao salvar e na demonstração). */
function montarRegistro(entrada, extras) {
  const r = calcularResultado(entrada);
  return Object.assign({
    id: uid(),
    versaoItens: VERSAO_ITENS,
    itens: entrada.itens.slice(),
    ecog: entrada.ecog,
    funcional: entrada.funcional && entrada.funcional.valor != null ? { escala: entrada.funcional.escala, valor: entrada.funcional.valor } : null,
    esas: entrada.esas ? Object.assign({}, entrada.esas) : null,
    distress: entrada.distress,
    distressProblemas: (entrada.distressProblemas || []).slice(),
    dominios: r.dominios,
    pontuacao: r.pontuacao,
    nivel: r.nivel,
    gatilhos: r.gatilhos,
    motivo: r.motivo
  }, extras);
}

/* Cria um paciente completo a partir da especificação em PACIENTES_DEMO. */
function criarPacienteDemo(spec) {
  const avaliacoes = spec.avaliacoes.map((a, i) => {
    const d = diasAtras(a.diasAtras);
    d.setHours(8 + i, 15 + i * 7, 0, 0);
    return montarRegistro(
      { itens: a.itens, ecog: a.ecog, funcional: a.funcional, esas: a.esas, distress: a.distress, distressProblemas: a.problemas || [] },
      { dataHora: d.toISOString(), profissional: spec.responsavel, registro: "DEMO", perfil: a.perfil, observacoes: a.obs || "" }
    );
  });
  const jornada = {};
  ETAPAS_JORNADA.forEach((etapa, i) => {
    const [status, dias] = spec.jornada[i];
    jornada[etapa.id] = { status, data: dias == null ? "" : isoData(diasAtras(dias)) };
  });
  const p = {
    id: uid(), demo: true, codigo: spec.codigo, idade: spec.idade, sexo: spec.sexo,
    tipoCancer: spec.tipoCancer, estadiamento: spec.estadiamento,
    dataDiagnostico: isoData(diasAtras(spec.diagnosticoDiasAtras)),
    tratamento: spec.tratamento, setor: spec.setor, responsavel: spec.responsavel,
    criadoEm: new Date().toISOString(), avaliacoes, jornada
  };
  garantirEstrutura(p);
  return p;
}

async function carregarDemo() {
  const existentes = estado.pacientes.filter(p => p.demo).length;
  if (existentes) {
    const ok = await confirmar("Recarregar demonstração?",
      "Já existem " + existentes + " pacientes de demonstração. Eles serão substituídos pelos 8 casos atualizados (itens com fontes, ECOG, KPS/PPS, ESAS-r e distress). Pacientes cadastrados por você não serão alterados.",
      "Recarregar");
    if (!ok) return;
    const idsDemo = new Set(estado.pacientes.filter(p => p.demo).map(p => p.id));
    if (idsDemo.has(pacienteAtualId)) { pacienteAtualId = null; aval = novoEstadoAval(null); }
    estado.pacientes = estado.pacientes.filter(p => !p.demo);
  }
  PACIENTES_DEMO.forEach(spec => estado.pacientes.push(criarPacienteDemo(spec)));
  salvar();
  toast("8 pacientes fictícios de demonstração carregados.");
  if (RENDER[telaAtual]) RENDER[telaAtual]();
}

async function apagarTudo() {
  if (!estado.pacientes.length) { toast("Não há dados de teste para apagar.", "info"); return; }
  const ok = await confirmar("Apagar todos os dados de teste?",
    "Todos os <strong>" + estado.pacientes.length + " pacientes</strong> e suas avaliações serão apagados deste navegador. Esta ação não pode ser desfeita.",
    "Apagar tudo", true);
  if (!ok) return;
  estado = { pacientes: [] };
  pacienteAtualId = null;
  aval = novoEstadoAval(null);
  salvar();
  renderPacientes();
  toast("Todos os dados de teste foram apagados.");
}

/* =====================================================================
   10. TELA: AVALIAÇÃO RADAR (tela principal)
   ===================================================================== */
/* Estado da avaliação em andamento (não salva até clicar em "Salvar"). */
function novoEstadoAval(pacienteId) {
  return {
    pacienteId,
    itens: new Set(),
    ecog: null,
    funcional: { escala: "KPS", valor: null },
    esas: null,
    distress: null,
    problemas: new Set(),
    obs: "",
    salvaId: null, salvaEm: null, alterada: false, ultimoNivel: null,
    abertos: new Set(["D01"])
  };
}
let aval = novoEstadoAval(null);

function entradaAtual() {
  return {
    itens: [...aval.itens],
    ecog: aval.ecog,
    funcional: { escala: aval.funcional.escala, valor: aval.funcional.valor },
    esas: aval.esas ? Object.assign({}, aval.esas) : null,
    distress: aval.distress,
    distressProblemas: [...aval.problemas]
  };
}

function avalTemAlteracoes() {
  return aval.alterada && (aval.itens.size > 0 || aval.ecog != null || aval.funcional.valor != null ||
    aval.esas != null || aval.distress != null || aval.problemas.size > 0 || aval.obs.trim() !== "");
}

function esasZerado() {
  const o = {};
  ESAS.sintomas.forEach(s => { o[s.id] = 0; });
  return o;
}

/* --- 10.1 HTML das escalas clínicas -------------------------------- */
function htmlEcog() {
  return '<div class="instrumento" id="inst-ecog">' +
    '<div class="inst-cab"><div><h4>' + ECOG.nome + '</h4><span class="inst-sub">Seleção única · ECOG 3 ou 4 torna o domínio presente</span></div>' +
      '<button type="button" class="btn-limpar" data-limpar="ecog">Limpar</button></div>' +
    fonteHtml(ECOG.fontes) +
    '<fieldset class="ecog-grade"><legend class="sr-only">Escala ECOG – escolha um nível</legend>' +
    ECOG.niveis.map(n =>
      '<label class="ecog-op ecog-' + n.valor + (n.valor >= ECOG.limiarPresente ? " ecog-corte" : "") + '">' +
        '<input type="radio" name="ecog" value="' + n.valor + '"' + (aval.ecog === n.valor ? " checked" : "") + ">" +
        '<span class="ecog-num">' + n.valor + "</span>" +
        '<span class="ecog-desc">' + esc(n.texto) + "</span>" +
      "</label>").join("") +
    "</fieldset>" +
    '<p class="inst-msg" id="msg-ecog" aria-live="polite"></p></div>';
}

function htmlFuncional() {
  const f = aval.funcional;
  return '<div class="instrumento" id="inst-funcional">' +
    '<div class="inst-cab"><div><h4>' + ESCALA_FUNCIONAL.nome + '</h4><span class="inst-sub">Opcional · valor ≤ ' + ESCALA_FUNCIONAL.limiarPresente + "% torna o domínio presente</span></div>" +
      '<button type="button" class="btn-limpar" data-limpar="funcional">Limpar</button></div>' +
    '<span class="fonte">Fontes: KARNOFSKY; BURCHENAL, 1949 (KPS); ANDERSON et al., 1996 (PPS)</span>' +
    '<fieldset class="segmentado"><legend class="sr-only">Escolha a escala</legend>' +
      Object.keys(ESCALA_FUNCIONAL.opcoes).map(k =>
        '<label><input type="radio" name="funcEscala" value="' + k + '"' + (f.escala === k ? " checked" : "") + ">" +
        "<span>" + esc(ESCALA_FUNCIONAL.opcoes[k].nome) + "</span></label>").join("") +
    "</fieldset>" +
    '<fieldset class="func-valores"><legend class="sr-only">Valor da escala, em porcentagem</legend>' +
      ESCALA_FUNCIONAL.valores.map(v =>
        '<label class="chip' + (v <= ESCALA_FUNCIONAL.limiarPresente ? " chip-corte" : "") + '">' +
          '<input type="radio" name="funcValor" value="' + v + '"' + (f.valor === v ? " checked" : "") + "><span>" + v + "%</span></label>").join("") +
    "</fieldset>" +
    '<div class="func-regua" aria-hidden="true"><span>100% · melhor desempenho</span><span class="func-regua-corte">≤ 50% · domínio presente</span><span>10%</span></div>' +
    '<p class="inst-msg" id="msg-funcional" aria-live="polite"></p></div>';
}

function htmlEsas() {
  const ativo = !!aval.esas;
  return '<div class="instrumento" id="inst-esas">' +
    '<div class="inst-cab"><div><h4>' + ESAS.nome + '</h4><span class="inst-sub">Opcional · sintoma físico com nota ≥ ' + ESAS.limiarPresente + " torna o domínio presente</span></div></div>" +
    fonteHtml(ESAS.fontes) +
    '<label class="alternar"><input type="checkbox" id="esasAtivo"' + (ativo ? " checked" : "") + "><span>Aplicar a ESAS-r nesta avaliação</span></label>" +
    '<div class="esas-lista" id="esasLista"' + (ativo ? "" : " hidden") + ">" +
      '<div class="esas-escala" aria-hidden="true"><span class="c-ausente">0 ausente</span><span class="c-leve">1–3 leve</span><span class="c-moderado">4–6 moderado</span><span class="c-intenso">7–10 intenso</span></div>' +
      ESAS.sintomas.map(s => {
        const v = ativo ? aval.esas[s.id] : 0;
        return '<div class="esas-linha" id="esas-linha-' + s.id + '">' +
          '<label for="esas-' + s.id + '">' + esc(s.nome) + (s.fisico ? ' <small>físico</small>' : "") + "</label>" +
          '<input type="range" id="esas-' + s.id + '" data-esas="' + s.id + '" min="0" max="10" step="1" value="' + v + '">' +
          '<output class="esas-valor" for="esas-' + s.id + '">' + v + "</output>" +
          '<span class="esas-classe"></span>' +
        "</div>";
      }).join("") +
      '<p class="nota">0 = sem o sintoma · 10 = pior possível. Para bem-estar: 0 = melhor bem-estar · 10 = pior bem-estar.</p>' +
    "</div>" +
    '<p class="inst-msg" id="msg-esas" aria-live="polite"></p></div>';
}

function htmlDistress() {
  const segs = [];
  for (let v = 10; v >= 0; v--) {
    const zona = v >= 7 ? "z-alto" : (v >= DISTRESS.limiarPresente ? "z-medio" : "z-baixo");
    segs.push('<label class="termo-seg ' + zona + '" data-valor="' + v + '">' +
      '<input type="radio" name="distress" value="' + v + '"' + (aval.distress === v ? " checked" : "") + ">" +
      '<span class="termo-num">' + v + "</span></label>");
  }
  return '<div class="instrumento" id="inst-distress">' +
    '<div class="inst-cab"><div><h4>' + DISTRESS.nome + '</h4><span class="inst-sub">Nota ≥ ' + DISTRESS.limiarPresente + " = distress significativo e domínio presente</span></div>" +
      '<button type="button" class="btn-limpar" data-limpar="distress">Limpar</button></div>' +
    fonteHtml(DISTRESS.fontes) +
    '<div class="termo-wrap">' +
      '<fieldset class="termometro"><legend class="sr-only">Termômetro de distress: de 0 (sem sofrimento) a 10 (sofrimento extremo)</legend>' +
        '<div class="termo-tubo">' + segs.join("") + "</div>" +
        '<div class="termo-bulbo" aria-hidden="true"><span id="termoValor">–</span></div>' +
      "</fieldset>" +
      '<div class="termo-lado">' +
        '<p class="termo-ancora"><b>10</b> Sofrimento extremo</p>' +
        '<p class="termo-pergunta">Quanto sofrimento a pessoa sentiu na última semana, incluindo hoje?</p>' +
        '<p class="inst-msg" id="msg-distress" aria-live="polite"></p>' +
        '<p class="termo-ancora"><b>0</b> Sem sofrimento</p>' +
      "</div>" +
    "</div>" +
    '<fieldset class="problemas"><legend>Lista de problemas – fontes do sofrimento</legend>' +
      DISTRESS.problemas.map(pr =>
        '<label class="chip chip-check"><input type="checkbox" data-problema="' + pr.id + '"' + (aval.problemas.has(pr.id) ? " checked" : "") + "><span>" + esc(pr.nome) + "</span></label>").join("") +
      fonteHtml(DISTRESS.fontes) +
      '<p class="nota">Complementa o termômetro: identifica as fontes do sofrimento, mas não torna o domínio presente sozinha.</p>' +
    "</fieldset></div>";
}

const HTML_ESCALA = { ecog: htmlEcog, funcional: htmlFuncional, esas: htmlEsas, distress: htmlDistress };

/* --- 10.2 Cartão (acordeão) de cada domínio ------------------------ */
function htmlItem(d, i) {
  const marcado = aval.itens.has(i.id);
  let extra = "";
  if (i.aviso) extra += '<span class="item-aviso">⚠ ' + esc(i.aviso.texto) + " (" + esc(citacoes(i.aviso.fontes)) + ")</span>";
  if (d.codigo === "D08") {
    extra += i.gatilho
      ? '<span class="item-tag tag-gatilho">▲ Dispara o gatilho 1 (vermelho)</span>'
      : '<span class="item-tag">Torna o domínio presente; não dispara gatilho</span>';
  }
  return '<li><label class="item' + (marcado ? " marcado" : "") + '">' +
    '<input type="checkbox" data-item="' + i.id + '" value="' + i.id + '"' + (marcado ? " checked" : "") + ">" +
    '<span class="item-corpo"><span class="item-texto">' + esc(i.texto) + "</span>" + extra + fonteHtml(i.fontes) + "</span>" +
    "</label></li>";
}

function cartaoDominioHtml(d) {
  const aberto = aval.abertos.has(d.codigo);
  const def = esc(d.definicao);
  const fonteGeral = d.fonteGeral
    ? '<p class="fonte-geral">Fonte geral: ' + esc(citacoes(d.fonteGeral.fontes)) + (d.fonteGeral.nota ? " (" + esc(d.fonteGeral.nota) + ")" : "") + "</p>"
    : "";
  const escalas = d.escalas.length
    ? '<div class="escalas">' + d.escalas.map(e => HTML_ESCALA[e]()).join("") +
      '<p class="nota">Cada escala conta como 1 item marcado quando atinge o ponto de corte.</p></div>'
    : "";
  return '<section class="dominio' + (aberto ? " aberto" : "") + '" id="dom-' + d.codigo + '">' +
    '<div class="dominio-cab">' +
      '<h3 class="dominio-h"><button type="button" class="dominio-alternar" data-codigo="' + d.codigo + '" aria-expanded="' + aberto + '" aria-controls="corpo-' + d.codigo + '">' +
        '<span class="dominio-seta" aria-hidden="true">▸</span>' +
        '<span class="dominio-codigo">' + d.codigo + "</span>" +
        '<span class="dominio-titulo"><span class="dominio-nome">' + esc(d.nome) + "</span>" +
          '<span class="dominio-meta"><span class="dominio-peso">Peso ' + d.peso + '</span><span class="dominio-contador" id="cont-' + d.codigo + '"></span></span></span>' +
        '<span class="dominio-selo" id="selo-' + d.codigo + '"></span>' +
      "</button></h3>" +
      '<button type="button" class="btn-info" data-acao="info-dominio" data-codigo="' + d.codigo + '" aria-label="Definição e referências do domínio ' + d.codigo + '">i</button>' +
    "</div>" +
    '<div class="dominio-corpo" id="corpo-' + d.codigo + '"' + (aberto ? "" : " hidden") + ">" +
      '<p class="dominio-def">' + def + "</p>" + fonteGeral + escalas +
      '<fieldset class="dominio-itens-fs"><legend>Itens do domínio' + (d.escalas.length ? " (marque os que se aplicam)" : "") + "</legend>" +
        '<ul class="dominio-itens">' + d.itens.map(i => htmlItem(d, i)).join("") + "</ul></fieldset>" +
    "</div></section>";
}

function alternarDominio(codigo, abrir) {
  const sec = document.getElementById("dom-" + codigo);
  if (!sec) return;
  const aberto = abrir == null ? !aval.abertos.has(codigo) : abrir;
  if (aberto) aval.abertos.add(codigo); else aval.abertos.delete(codigo);
  sec.classList.toggle("aberto", aberto);
  sec.querySelector(".dominio-alternar").setAttribute("aria-expanded", String(aberto));
  sec.querySelector(".dominio-corpo").hidden = !aberto;
}

/* --- 10.3 Montagem da tela ----------------------------------------- */
function renderAvaliacao() {
  preencherSeletorPaciente($("#avalPaciente"));
  const alvo = $("#avaliacaoConteudo");
  const p = pacienteAtual();

  if (!estado.pacientes.length) {
    alvo.innerHTML = vazioHtml("Nenhum paciente cadastrado", "Para avaliar, cadastre um paciente fictício ou carregue a demonstração.",
      BOTAO_DEMO + '<button type="button" class="btn btn-secundario" data-acao="ir" data-tela="pacientes">Ir para Pacientes</button>');
    return;
  }
  if (!p) {
    alvo.innerHTML = vazioHtml("Selecione um paciente", "Escolha o paciente no campo “Paciente”, acima, para iniciar a avaliação RADAR.");
    return;
  }
  if (aval.pacienteId !== p.id) aval = novoEstadoAval(p.id);

  const ultima = ultimaAvaliacao(p);
  let acoes;
  if (!ultima) acoes = '<span class="nota">Primeira avaliação deste paciente.</span>';
  else if (ehLegado(ultima)) acoes = '<span class="nota">A última avaliação (' + fmtData(ultima.dataHora) + ") usa a lista de itens anterior e não pode ser copiada.</span>";
  else acoes = '<button type="button" class="btn btn-secundario btn-pequeno" id="btnCopiarUltima"><svg class="ic" aria-hidden="true"><use href="#i-copiar"/></svg>Copiar dados da última avaliação (' + fmtData(ultima.dataHora) + ")</button>";

  alvo.innerHTML = resumoPacienteHtml(p, acoes) +
    '<div class="resumo-fixo" id="resumoFixo"></div>' +
    '<div class="aval-grade">' +
      "<div>" +
        '<p class="etiqueta-provisoria">' + esc(ETIQUETA_PROVISORIA) + "</p>" +
        '<div class="barra-dominios"><span class="nota">Clique no nome do domínio para abrir ou fechar. Cada item mostra a sua fonte.</span>' +
          '<div class="barra-acoes"><button type="button" class="btn btn-secundario btn-pequeno" id="btnExpandir">Expandir todos</button>' +
          '<button type="button" class="btn btn-secundario btn-pequeno" id="btnRecolher">Recolher todos</button></div></div>' +
        '<div class="dominios-lista">' + DOMINIOS.map(cartaoDominioHtml).join("") + "</div>" +
        '<div class="cartao">' +
          '<div class="campo"><label for="avalObs">Observações clínicas</label>' +
          '<textarea id="avalObs" maxlength="2000" placeholder="Registre informações relevantes (somente dados fictícios).">' + esc(aval.obs) + "</textarea></div>" +
          '<div class="barra-acoes">' +
            '<button type="button" class="btn btn-verde btn-grande" id="btnSalvarAval"><svg class="ic" aria-hidden="true"><use href="#i-salvar"/></svg>Salvar avaliação</button>' +
            '<button type="button" class="btn btn-primario btn-grande" id="btnRelatorio"><svg class="ic" aria-hidden="true"><use href="#i-relatorio"/></svg>Gerar relatório</button>' +
            '<button type="button" class="btn btn-secundario" id="btnLimparAval">Limpar marcações</button>' +
            '<span class="status-salvo" id="statusSalvo" aria-live="polite"></span>' +
          "</div>" +
        "</div>" +
      "</div>" +
      '<aside class="aval-resultado" id="painelResultado" aria-label="Resultado em tempo real"><div id="resultadoVivo"></div></aside>' +
    "</div>";

  aval.ultimoNivel = null; // não anunciar o nível ao abrir a tela
  atualizarAoVivo(false);
}

/* --- 10.4 Atualização das escalas (visual) ------------------------- */
function atualizarEscalasUI(r) {
  // ECOG
  const msgEcog = $("#msg-ecog");
  if (msgEcog) {
    $$('#inst-ecog .ecog-op').forEach(op => op.classList.toggle("sel", op.querySelector("input").checked));
    if (aval.ecog == null) { msgEcog.className = "inst-msg"; msgEcog.textContent = "ECOG não registrado."; }
    else if (aval.ecog >= ECOG.limiarPresente) {
      msgEcog.className = "inst-msg msg-presente";
      msgEcog.textContent = "✓ ECOG " + aval.ecog + ": torna o domínio presente e conta para o gatilho 2 (se D01 estiver presente).";
    } else if (aval.ecog === ECOG.valorAtencao) {
      msgEcog.className = "inst-msg msg-atencao";
      msgEcog.textContent = "⚠ Atenção: capacidade funcional reduzida (ECOG 2). Sozinho, não torna o domínio presente.";
    } else { msgEcog.className = "inst-msg"; msgEcog.textContent = "ECOG " + aval.ecog + ": não torna o domínio presente."; }
  }
  // KPS / PPS
  const msgF = $("#msg-funcional");
  if (msgF) {
    $$('#inst-funcional .chip').forEach(c => c.classList.toggle("sel", c.querySelector("input").checked));
    const f = aval.funcional;
    if (f.valor == null) { msgF.className = "inst-msg"; msgF.textContent = f.escala + " não registrado (opcional)."; }
    else if (f.valor <= ESCALA_FUNCIONAL.limiarPresente) { msgF.className = "inst-msg msg-presente"; msgF.textContent = "✓ " + f.escala + " " + f.valor + "%: torna o domínio presente."; }
    else { msgF.className = "inst-msg"; msgF.textContent = f.escala + " " + f.valor + "%: acima do ponto de corte (≤ " + ESCALA_FUNCIONAL.limiarPresente + "%)."; }
  }
  // ESAS-r
  const msgE = $("#msg-esas");
  if (msgE) {
    if (!aval.esas) { msgE.className = "inst-msg"; msgE.textContent = "ESAS-r não aplicada (opcional)."; }
    else {
      ESAS.sintomas.forEach(s => {
        const v = aval.esas[s.id];
        const c = classificarEsas(v);
        const linha = document.getElementById("esas-linha-" + s.id);
        if (!linha) return;
        linha.querySelector(".esas-valor").textContent = v;
        const cl = linha.querySelector(".esas-classe");
        cl.textContent = c.rotulo + (s.fisico && v >= ESAS.limiarPresente ? " ▲" : "");
        cl.className = "esas-classe c-" + c.id;
        linha.classList.toggle("intenso", s.fisico && v >= ESAS.limiarPresente);
        linha.querySelector("input").setAttribute("aria-valuetext", v + " – " + c.rotulo);
      });
      const intensos = ESAS.sintomas.filter(s => r.esasIntensos.includes(s.id));
      if (intensos.length) {
        msgE.className = "inst-msg msg-presente";
        msgE.textContent = "✓ Sintomas físicos com nota ≥ " + ESAS.limiarPresente + ": " + intensos.map(s => s.nome + " (" + aval.esas[s.id] + ")").join(", ") + ". O domínio está presente.";
      } else {
        msgE.className = "inst-msg";
        msgE.textContent = "Nenhum sintoma físico com nota ≥ " + ESAS.limiarPresente + ".";
      }
    }
  }
  // Distress
  const msgD = $("#msg-distress");
  if (msgD) {
    $$('#inst-distress .termo-seg').forEach(seg => {
      const v = Number(seg.dataset.valor);
      seg.classList.toggle("cheio", aval.distress != null && v <= aval.distress);
      seg.classList.toggle("sel", aval.distress === v);
    });
    $("#termoValor").textContent = aval.distress == null ? "–" : aval.distress;
    const bulbo = $("#inst-distress .termo-bulbo");
    bulbo.className = "termo-bulbo" + (aval.distress == null ? "" : aval.distress >= 7 ? " z-alto" : aval.distress >= DISTRESS.limiarPresente ? " z-medio" : " z-baixo");
    $$('#inst-distress .chip-check').forEach(c => c.classList.toggle("sel", c.querySelector("input").checked));
    if (aval.distress == null) { msgD.className = "inst-msg"; msgD.textContent = "Distress não registrado."; }
    else if (aval.distress >= DISTRESS.limiarPresente) { msgD.className = "inst-msg msg-presente"; msgD.textContent = "✓ Distress significativo (" + aval.distress + "/10): torna o domínio presente."; }
    else { msgD.className = "inst-msg"; msgD.textContent = "Distress " + aval.distress + "/10: abaixo do ponto de corte (≥ " + DISTRESS.limiarPresente + ")."; }
  }
}

/* --- 10.5 Painel de resultado -------------------------------------- */
function htmlResultado(r) {
  const n = NIVEIS[r.nivel];
  const pct = r.pontuacao / r.maximo * 100;
  const faixaAm = FAIXAS.find(f => f.nivel === "amarelo").min;
  const faixaVm = FAIXAS.find(f => f.nivel === "vermelho").min;
  const pos = v => (v / r.maximo * 100).toFixed(2) + "%";

  const semaforo = ["vermelho", "amarelo", "verde"].map(id =>
    '<div class="luz luz-' + id + (id === r.nivel ? " acesa" : "") + '">' +
      '<span class="luz-circulo" aria-hidden="true">' + NIVEIS[id].simbolo + "</span>" +
      "<span>" + NIVEIS[id].rotulo + (id === r.nivel ? " ✓" : "") + "</span></div>").join("");

  const gatilhos = r.gatilhos.length
    ? '<div class="gatilhos"><strong><span aria-hidden="true">⚠</span> Gatilho ativado</strong><ul>' +
        r.gatilhos.map(id => { const g = GATILHOS.find(x => x.id === id); return "<li><b>" + esc(g.nome) + ".</b> " + esc(g.descricao) + "</li>"; }).join("") +
        "</ul><p>Gatilhos levam diretamente ao nível vermelho, independentemente da pontuação.</p></div>"
    : "";

  const alertas = r.alertas.length
    ? '<div class="alerta-ecog">' + r.alertas.map(a => "<p>⚠ " + esc(a) + "</p>").join("") + "</div>" : "";

  const contrib = r.dominios.length
    ? '<ul class="contrib">' + DOMINIOS.filter(d => r.dominios.includes(d.codigo)).map(d => {
        const det = r.detalhes[d.codigo];
        return "<li><span>" + d.codigo + " – " + esc(d.nomeCurto) + ' <small class="nota">(' + det.marcados + "/" + det.total + ")</small></span><b>+" + d.peso + "</b></li>";
      }).join("") + "</ul>"
    : '<p class="nota">Nenhum domínio presente até agora.</p>';

  return '<div class="res">' +
    "<h2>Resultado em tempo real</h2>" +
    '<div class="res-pontos"><span class="res-num">' + r.pontuacao + '</span><span class="res-max">de ' + r.maximo + " pontos</span></div>" +
    '<div class="barra-pontos" role="progressbar" aria-label="Pontuação" aria-valuemin="0" aria-valuemax="' + r.maximo + '" aria-valuenow="' + r.pontuacao + '" aria-valuetext="' + r.pontuacao + " de " + r.maximo + ' pontos">' +
      '<div class="barra-preench nivel-' + r.nivel + '" style="width:' + pct + '%"></div>' +
      '<span class="barra-marca" style="left:' + pos(faixaAm) + '"></span>' +
      '<span class="barra-marca" style="left:' + pos(faixaVm) + '"></span>' +
    "</div>" +
    '<div class="barra-legenda" aria-hidden="true"><span style="left:0">0</span><span style="left:' + pos(faixaAm) + '">' + faixaAm +
      '</span><span style="left:' + pos(faixaVm) + '">' + faixaVm + '</span><span style="left:100%">' + r.maximo + "</span></div>" +
    '<div class="semaforo" role="img" aria-label="Semáforo de alerta: nível ' + n.rotulo + '">' + semaforo + "</div>" +
    '<div class="res-nivel nivel-bloco-' + r.nivel + '"><strong><span aria-hidden="true">' + n.simbolo + "</span> " + n.rotulo.toUpperCase() + ": " + esc(n.titulo) + "</strong>" +
      "<p><b>Motivo:</b> " + esc(r.motivo) + "</p></div>" +
    gatilhos + alertas +
    "<h3>Domínios que contribuíram</h3>" + contrib +
    "<h3>Gráfico radar</h3>" + graficoRadar(r.detalhes) +
    "<h3>Conduta sugerida</h3>" + '<p class="conduta">' + esc(n.conduta) + "</p>" +
    '<p class="etiqueta-provisoria" style="margin:14px 0 0">' + esc(ETIQUETA_PROVISORIA) + "</p>" +
    "</div>";
}

/* Atualiza cabeçalhos dos domínios, escalas, painel de resultado e barra fixa. */
function atualizarAoVivo(anunciar = true) {
  const r = calcularResultado(entradaAtual());
  DOMINIOS.forEach(d => {
    const det = r.detalhes[d.codigo];
    const sec = document.getElementById("dom-" + d.codigo);
    if (!sec) return;
    sec.classList.toggle("presente", det.presente);
    $("#cont-" + d.codigo).textContent = det.marcados + " de " + det.total + " itens marcados";
    $("#selo-" + d.codigo).innerHTML = det.presente
      ? '<span class="selo selo-presente"><span aria-hidden="true">✓</span>Presente</span>'
      : '<span class="selo selo-ausente"><span aria-hidden="true">○</span>Ausente</span>';
  });
  $$("#avaliacaoConteudo .item").forEach(label => {
    label.classList.toggle("marcado", label.querySelector("input").checked);
  });
  atualizarEscalasUI(r);
  const painel = $("#resultadoVivo");
  if (painel) painel.innerHTML = htmlResultado(r);
  const fixo = $("#resumoFixo");
  if (fixo) {
    fixo.innerHTML = "<strong>" + r.pontuacao + " / " + r.maximo + " pontos</strong>" + selo(r.nivel, true) +
      (r.gatilhos.length ? '<span class="tag-vencida">⚠ Gatilho</span>' : "") +
      '<a href="#painelResultado">Ver resultado completo ↓</a>';
  }
  if (anunciar && aval.ultimoNivel && r.nivel !== aval.ultimoNivel) {
    $("#anuncio").textContent = "Nível de alerta mudou para " + NIVEIS[r.nivel].rotulo + ": " + NIVEIS[r.nivel].titulo + ". Pontuação " + r.pontuacao + ".";
  }
  aval.ultimoNivel = r.nivel;
  atualizarStatusSalvo();
  return r;
}

function atualizarStatusSalvo() {
  const el = $("#statusSalvo");
  if (!el) return;
  if (aval.salvaId && !aval.alterada) {
    el.textContent = "✓ Avaliação salva em " + fmtDataHora(aval.salvaEm);
    el.className = "status-salvo ok";
  } else if (avalTemAlteracoes()) {
    el.textContent = "Avaliação em andamento – ainda não salva";
    el.className = "status-salvo";
  } else {
    el.textContent = "";
  }
}

function registrarMudanca() {
  aval.alterada = true;
  atualizarAoVivo();
}

/* --- 10.6 Salvar, relatório, copiar, limpar ------------------------ */
async function salvarAvaliacao() {
  const p = pacienteAtual();
  if (!p) return;
  if (aval.salvaId && !aval.alterada) {
    toast("Esta avaliação já foi salva. Altere as marcações para registrar uma nova.", "info");
    return;
  }
  const entrada = entradaAtual();
  const r = calcularResultado(entrada);
  if (r.dominios.length === 0 && aval.itens.size === 0) {
    const ok = await confirmar("Salvar sem domínios presentes?",
      "Nenhum item foi marcado e nenhuma escala atingiu o ponto de corte. A avaliação será registrada com 0 pontos (nível verde).", "Salvar mesmo assim");
    if (!ok) return;
  }
  const registro = montarRegistro(entrada, {
    dataHora: new Date().toISOString(),
    profissional: sessao.nome, registro: sessao.registro, perfil: sessao.perfil,
    observacoes: aval.obs.trim()
  });
  p.avaliacoes.push(registro);
  garantirEstrutura(p);

  // Atualiza a jornada automaticamente (pode ser editada depois)
  const hojeIso = isoData(hoje());
  if (p.jornada.triagem.status !== "concluida") p.jornada.triagem = { status: "concluida", data: hojeIso };
  if (r.nivel === "vermelho" && p.jornada.sinalizacao.status !== "concluida") {
    p.jornada.sinalizacao = { status: "concluida", data: hojeIso };
  }

  salvar();
  aval.salvaId = registro.id;
  aval.salvaEm = registro.dataHora;
  aval.alterada = false;
  atualizarStatusSalvo();
  toast("Avaliação salva: " + r.pontuacao + " pontos – nível " + NIVEIS[r.nivel].rotulo + ".");
}

/* Objeto usado no relatório a partir da avaliação em andamento. */
function avaliacaoEmAndamento() {
  const salva = Boolean(aval.salvaId && !aval.alterada);
  return montarRegistro(entradaAtual(), {
    dataHora: salva ? aval.salvaEm : new Date().toISOString(),
    profissional: sessao.nome, registro: sessao.registro, perfil: sessao.perfil,
    observacoes: aval.obs.trim(), salva
  });
}

function copiarUltima() {
  const ultima = ultimaAvaliacao(pacienteAtual());
  if (!ultima || ehLegado(ultima)) return;
  aval.itens = new Set(ultima.itens);
  aval.ecog = ultima.ecog == null ? null : ultima.ecog;
  aval.funcional = ultima.funcional ? { escala: ultima.funcional.escala, valor: ultima.funcional.valor } : { escala: "KPS", valor: null };
  aval.esas = ultima.esas ? Object.assign({}, ultima.esas) : null;
  aval.distress = ultima.distress == null ? null : ultima.distress;
  aval.problemas = new Set(ultima.distressProblemas || []);
  aval.alterada = true;
  DOMINIOS.forEach(d => { if (calcularResultado(entradaAtual()).detalhes[d.codigo].presente) aval.abertos.add(d.codigo); });
  renderAvaliacao();
  aval.alterada = true;
  atualizarStatusSalvo();
  toast("Dados da avaliação de " + fmtData(ultima.dataHora) + " copiados. Revise antes de salvar.", "info");
}

function infoDominio(codigo) {
  const d = DOMINIOS.find(x => x.codigo === codigo);
  if (!d) return;
  const pesoTxt = d.votos
    ? "Peso " + d.peso + ": " + d.votos + " votos de prioridade na 1ª rodada de especialistas."
    : "Peso " + d.peso + " (demais domínios, sem votação de prioridade para peso maior).";
  const gat = GATILHOS.filter(g => g.dominios.includes(d.codigo));
  const escalasTxt = d.escalas.map(e => "<li><b>" + esc(ESCALAS_INFO[e].nome) + "</b> – " + fonteHtml(ESCALAS_INFO[e].fontes) + "</li>").join("");
  const html =
    "<h3>Definição</h3><p>" + esc(d.definicao) + "</p>" +
    (d.fonteGeral ? "<p><b>Fonte geral:</b> " + esc(citacoes(d.fonteGeral.fontes)) + (d.fonteGeral.nota ? " (" + esc(d.fonteGeral.nota) + ")" : "") + "</p>" : "") +
    "<h3>Itens e fontes</h3><ul class=\"lista-itens-fonte\">" + d.itens.map(i => "<li>" + esc(i.texto) + "<br>" + fonteHtml(i.fontes) +
      (i.aviso ? '<br><span class="item-aviso">⚠ ' + esc(i.aviso.texto) + " (" + esc(citacoes(i.aviso.fontes)) + ")</span>" : "") + "</li>").join("") + "</ul>" +
    (escalasTxt ? "<h3>Escalas (contam como 1 item no ponto de corte)</h3><ul>" + escalasTxt + "</ul>" : "") +
    "<p class=\"nota\">O domínio é considerado <strong>presente</strong> quando pelo menos 1 item é marcado ou uma escala atinge o ponto de corte.</p>" +
    "<h3>Peso na pontuação</h3><p>" + esc(pesoTxt) + "</p>" +
    (gat.length ? "<h3>Gatilhos relacionados</h3><ul>" + gat.map(g => "<li><b>" + esc(g.nome) + "</b> – " + esc(g.descricao) + " Leva diretamente ao nível vermelho.</li>").join("") + "</ul>" : "") +
    "<h3>Referências completas</h3><ol class=\"lista-refs\">" + fontesDoDominio(d).map(r => "<li>" + esc(r.texto) + "</li>").join("") + "</ol>";
  abrirModal({ titulo: d.codigo + " – " + d.nome, html, largo: true });
}

/* =====================================================================
   11. RELATÓRIO (impressão / PDF)
   ===================================================================== */
let relatorioVoltar = "avaliacao";

function abrirRelatorio(p, a, origem) {
  relatorioVoltar = origem;
  $("#relatorioConteudo").innerHTML = htmlRelatorio(p, a);
  irPara("relatorio");
}

/* Bloco com os instrumentos clínicos registrados na avaliação. */
function htmlInstrumentosRelatorio(a) {
  const ecogNivel = a.ecog != null ? ECOG.niveis.find(n => n.valor === a.ecog) : null;
  const linhas = [];
  linhas.push("<div><dt>ECOG</dt><dd>" + (ecogNivel ? "<strong>" + a.ecog + "</strong> – " + esc(ecogNivel.texto) +
    (a.ecog >= ECOG.limiarPresente ? " <b>(torna D02 presente)</b>" : a.ecog === ECOG.valorAtencao ? " <b>(atenção: capacidade funcional reduzida)</b>" : "") : "Não registrado") + "</dd></div>");
  linhas.push("<div><dt>KPS / PPS</dt><dd>" + (a.funcional && a.funcional.valor != null
    ? "<strong>" + a.funcional.escala + " " + a.funcional.valor + "%</strong>" + (a.funcional.valor <= ESCALA_FUNCIONAL.limiarPresente ? " <b>(≤ 50%: torna D02 presente)</b>" : "")
    : "Não registrado") + "</dd></div>");
  linhas.push("<div><dt>Termômetro de distress</dt><dd>" + (a.distress != null
    ? "<strong>" + a.distress + "/10</strong>" + (a.distress >= DISTRESS.limiarPresente ? " – <b>distress significativo (torna D04 presente)</b>" : "") +
      (a.distressProblemas && a.distressProblemas.length ? "<br>Fontes do sofrimento: " + a.distressProblemas.map(id => { const pr = DISTRESS.problemas.find(x => x.id === id); return pr ? pr.nome : id; }).join(", ") : "")
    : "Não registrado") + "</dd></div>");

  let esas = '<p class="nota">ESAS-r não aplicada.</p>';
  if (a.esas) {
    esas = '<div class="tabela-wrap"><table class="tabela-esas"><caption class="sr-only">ESAS-r</caption><thead><tr><th scope="col">Sintoma</th><th scope="col">Nota</th><th scope="col">Classificação</th></tr></thead><tbody>' +
      ESAS.sintomas.map(s => {
        const v = a.esas[s.id];
        const c = classificarEsas(v);
        const destaque = s.fisico && v >= ESAS.limiarPresente;
        return "<tr" + (destaque ? ' class="linha-intensa"' : "") + "><td>" + esc(s.nome) + (s.fisico ? ' <small class="nota">físico</small>' : "") + '</td><td class="num">' + v +
          "</td><td>" + c.rotulo + (destaque ? " ▲ (torna D03 presente)" : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  return '<dl class="rel-dados rel-instrumentos">' + linhas.join("") + "</dl><h4>Escala de Edmonton – ESAS-r</h4>" + esas;
}

function htmlRelatorio(p, a) {
  const n = NIVEIS[a.nivel];
  const legado = ehLegado(a);
  const proxima = paraData(a.dataHora);
  proxima.setDate(proxima.getDate() + n.reavaliarEmDias);
  const marcados = new Set(a.itens || []);
  const presentes = DOMINIOS.filter(d => a.dominios.includes(d.codigo));
  const detalhes = detalhesDaAvaliacao(a);
  const dado = (rotulo, valor) => "<div><dt>" + rotulo + "</dt><dd>" + valor + "</dd></div>";

  const dominiosHtml = presentes.length
    ? '<ul class="rel-dominios">' + presentes.map(d => {
        const det = detalhes[d.codigo];
        let sub = "";
        if (!legado) {
          sub = "<ul>" + d.itens.filter(i => marcados.has(i.id)).map(i => "<li>" + esc(i.texto) + " " + fonteHtml(i.fontes) + "</li>").join("") +
            (det.escalas || []).map(e => "<li>" + esc(ESCALAS_INFO[e].nome) + " " + fonteHtml(ESCALAS_INFO[e].fontes) + "</li>").join("") + "</ul>";
        }
        return "<li><strong>" + d.codigo + " – " + esc(d.nome) + "</strong> (+" + d.peso + (legado ? "" : "; " + det.marcados + " de " + det.total + " itens") + ")" + sub + "</li>";
      }).join("") + "</ul>"
    : "<p>Nenhum domínio presente.</p>";

  return '<article class="relatorio">' +
    '<header class="rel-cab"><svg aria-hidden="true"><use href="#logo-radar"/></svg>' +
      "<div><h2>RADAR-CP – Relatório de triagem</h2><p>Rastreamento e Apoio à Decisão em Cuidados Paliativos Oncológicos · v" + VERSAO + "</p></div></header>" +
    '<p class="aviso aviso-amarelo"><span><strong>PROTÓTIPO DE TESTE PARA PESQUISA (PPGITS/UFS).</strong> Não utilizar com dados reais de pacientes. Não substitui o julgamento clínico.</span></p>' +
    (a.salva === false ? '<p class="aviso aviso-vermelho"><span><strong>Avaliação ainda não salva</strong> – relatório gerado a partir das marcações atuais.</span></p>' : "") +
    (legado ? '<p class="aviso aviso-azul"><span>Avaliação registrada com a <strong>lista de itens anterior</strong>: são mostrados apenas os domínios presentes e a pontuação originais.</span></p>' : "") +

    "<h3>Paciente (fictício)</h3><dl class=\"rel-dados\">" +
      dado("Código / iniciais", esc(p.codigo)) +
      dado("Idade / sexo", p.idade + " anos · " + esc(p.sexo)) +
      dado("Tipo de câncer", esc(p.tipoCancer) + (p.estadiamento ? " – estadiamento " + esc(p.estadiamento) : "")) +
      dado("Data do diagnóstico", fmtData(p.dataDiagnostico)) +
      dado("Tratamento atual", esc(p.tratamento)) +
      dado("Setor", esc(p.setor)) +
      dado("Profissional responsável", esc(p.responsavel)) +
    "</dl>" +

    "<h3>Avaliação</h3><dl class=\"rel-dados\">" +
      dado("Data e hora", fmtDataHora(a.dataHora)) +
      dado("Avaliador(a)", esc(a.profissional) + " – " + esc(a.perfil) + " (" + esc(a.registro) + ")") +
      dado("Pontuação", "<strong>" + a.pontuacao + " de " + PONTUACAO_MAXIMA + " pontos</strong>") +
      dado("Próxima reavaliação", "até " + fmtData(proxima) + " (" + n.reavaliarEmDias + " dias)") +
    "</dl>" +

    "<h3>Nível de alerta</h3>" +
    '<div class="res-nivel nivel-bloco-' + a.nivel + '"><strong><span aria-hidden="true">' + n.simbolo + "</span> " + n.rotulo.toUpperCase() + ": " + esc(n.titulo) + "</strong>" +
      "<p><b>Motivo:</b> " + esc(a.motivo) + "</p></div>" +

    (legado ? "" : "<h3>Escalas clínicas</h3>" + htmlInstrumentosRelatorio(a)) +

    '<div class="rel-duas"><div>' +
      "<h3>Domínios presentes (" + presentes.length + " de " + DOMINIOS.length + ")</h3>" + dominiosHtml +
      (a.gatilhos && a.gatilhos.length ? "<h3>Gatilhos ativados</h3><ul class=\"rel-dominios\">" +
        a.gatilhos.map(id => { const g = GATILHOS.find(x => x.id === id); return g ? "<li><strong>" + esc(g.nome) + "</strong> – " + esc(g.descricao) + "</li>" : ""; }).join("") + "</ul>" : "") +
    "</div><div><h3>Gráfico radar</h3>" + graficoRadar(detalhes) + "</div></div>" +

    "<h3>Conduta sugerida</h3><p class=\"conduta\">" + esc(n.conduta) + "</p>" +
    "<h3>Observações clínicas</h3><p>" + (a.observacoes ? esc(a.observacoes).replace(/\n/g, "<br>") : "<span class=\"nota\">Sem observações.</span>") + "</p>" +
    '<p class="etiqueta-provisoria">' + esc(ETIQUETA_PROVISORIA) + "</p>" +
    '<p class="nota">' + esc(FRASE_VALIDACAO_ITENS) + "</p>" +
    '<div class="assinatura">' + esc(a.profissional) + " – " + esc(a.registro) + "</div>" +
    '<p class="nota" style="margin-top:20px">Relatório gerado em ' + fmtDataHora(new Date().toISOString()) +
      " pelo RADAR-CP v" + VERSAO + " – protótipo de teste para pesquisa (PPGITS/UFS). Não utilizar com dados reais de pacientes. Não substitui o julgamento clínico.</p>" +
    "</article>";
}

/* =====================================================================
   12. TELA: JORNADA DO PACIENTE
   ===================================================================== */
/* Etapa atual = etapa "em andamento" mais avançada depois da última concluída;
   se não houver, a primeira pendente depois da última concluída. */
function etapaAtual(p) {
  const st = ETAPAS_JORNADA.map(e => p.jornada[e.id].status);
  const ultConcl = st.lastIndexOf("concluida");
  for (let i = st.length - 1; i > ultConcl; i--) if (st[i] === "andamento") return i;
  for (let i = ultConcl + 1; i < st.length; i++) if (st[i] === "pendente") return i;
  const andamento = st.lastIndexOf("andamento");
  return andamento >= 0 ? andamento : st.length - 1;
}

function indicadorSinalizacaoEncaminhamento(p) {
  const si = p.jornada.sinalizacao, en = p.jornada.encaminhamento;
  if (si.status !== "concluida" || !si.data) return { valor: "—", detalhe: "Sem sinalização registrada.", classe: "" };
  if (en.status === "concluida" && en.data) {
    const d = diffDias(si.data, en.data);
    if (d < 0) return { valor: "?", detalhe: "Verifique as datas: o encaminhamento está antes da sinalização.", classe: "kpi-alerta" };
    return { valor: d, detalhe: "Sinalização em " + fmtData(si.data) + " → encaminhamento em " + fmtData(en.data) + ".", classe: "" };
  }
  const desde = diffDias(si.data, hoje());
  return {
    valor: "Aguardando", menor: true,
    detalhe: desde + " " + plural(desde, "dia", "dias") + " desde a sinalização, sem encaminhamento concluído.",
    classe: desde > NIVEIS.vermelho.reavaliarEmDias ? "kpi-alerta" : ""
  };
}

function renderJornada() {
  preencherSeletorPaciente($("#jornPaciente"));
  const alvo = $("#jornadaConteudo");
  const p = pacienteAtual();
  if (!estado.pacientes.length) {
    alvo.innerHTML = vazioHtml("Nenhum paciente cadastrado", "Cadastre um paciente fictício ou carregue a demonstração para ver a jornada.", BOTAO_DEMO);
    return;
  }
  if (!p) {
    alvo.innerHTML = vazioHtml("Selecione um paciente", "Escolha o paciente no campo “Paciente”, acima, para ver a jornada.");
    return;
  }
  garantirEstrutura(p);
  const s = situacao(p);
  const atual = etapaAtual(p);
  const ind = indicadorSinalizacaoEncaminhamento(p);

  const alerta = s.vencida
    ? '<p class="aviso aviso-vermelho" role="alert"><span><strong>⚠ Reavaliação vencida.</strong> A última avaliação (' + fmtData(s.ultima.dataHora) +
      ", nível " + NIVEIS[s.nivel].rotulo.toLowerCase() + ") previa reavaliação até " + fmtData(s.proxima) + " – há " + (-s.diasAte) + " " +
      plural(-s.diasAte, "dia", "dias") + ' de atraso. <button type="button" class="link" data-acao="avaliar" data-id="' + p.id + '">Reavaliar agora</button></span></p>'
    : "";

  const kpis = '<div class="grade-kpi">' +
    '<div class="kpi ' + ind.classe + '"><div class="kpi-rotulo">Tempo entre a sinalização e o encaminhamento (dias)</div>' +
      '<div class="kpi-valor' + (ind.menor ? " menor" : "") + '">' + ind.valor + '</div><div class="kpi-detalhe">' + esc(ind.detalhe) + "</div></div>" +
    kpiHtml("Avaliações realizadas", p.avaliacoes.length, p.avaliacoes.length ? "primeira em " + fmtData(p.avaliacoes[0].dataHora) : "nenhuma ainda") +
    '<div class="kpi"><div class="kpi-rotulo">Situação atual</div><div class="kpi-valor menor">' +
      (s.pontuacao == null ? "—" : s.pontuacao + " pts") + '</div><div class="kpi-detalhe">' + selo(s.nivel) + "</div></div>" +
    '<div class="kpi ' + (s.vencida ? "kpi-alerta" : "") + '"><div class="kpi-rotulo">Próxima reavaliação</div><div class="kpi-valor menor">' +
      (s.proxima ? fmtData(s.proxima) : "—") + '</div><div class="kpi-detalhe">' + textoReavaliacao(s) + "</div></div>" +
    "</div>";

  const opcoesStatus = atualStatus => Object.entries(STATUS_ETAPA).map(([id, st]) =>
    '<option value="' + id + '"' + (id === atualStatus ? " selected" : "") + ">" + st.simbolo + " " + st.rotulo + "</option>").join("");

  const linhaTempo = '<ol class="linha-tempo">' + ETAPAS_JORNADA.map((e, i) => {
    const j = p.jornada[e.id];
    const st = STATUS_ETAPA[j.status];
    const ehAtual = i === atual;
    return '<li class="etapa ' + j.status + (ehAtual ? " atual" : "") + '"' + (ehAtual ? ' aria-current="step"' : "") + ">" +
      '<div class="etapa-marcador" aria-hidden="true">' + (j.status === "concluida" ? "✓" : i + 1) + "</div>" +
      '<div class="etapa-cartao">' +
        (ehAtual ? '<span class="etapa-atual-tag">ETAPA ATUAL</span>' : "") +
        '<div class="etapa-nome">' + (i + 1) + ". " + esc(e.nome) + "</div>" +
        '<div class="etapa-status-txt">' + st.simbolo + " " + st.rotulo + (j.data ? " · " + fmtData(j.data) : "") + "</div>" +
        '<label for="st-' + e.id + '">Status</label>' +
        '<select id="st-' + e.id + '" data-etapa="' + e.id + '" data-campo="status">' + opcoesStatus(j.status) + "</select>" +
        '<label for="dt-' + e.id + '">Data</label>' +
        '<input type="date" id="dt-' + e.id + '" data-etapa="' + e.id + '" data-campo="data" value="' + esc(j.data) + '">' +
      "</div></li>";
  }).join("") + "</ol>";

  const historico = [...p.avaliacoes].reverse();
  const tabela = historico.length
    ? '<div class="tabela-wrap"><table><caption class="sr-only">Histórico de avaliações</caption><thead><tr>' +
        '<th scope="col">Data e hora</th><th scope="col">Profissional</th><th scope="col">Pontos</th><th scope="col">Nível</th>' +
        '<th scope="col">ECOG</th><th scope="col">KPS/PPS</th><th scope="col">Distress</th><th scope="col">ESAS-r ≥ 7</th>' +
        '<th scope="col">Domínios presentes</th><th scope="col">Gatilhos</th><th scope="col">Observações</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead><tbody>' +
        historico.map(a => {
          const legado = ehLegado(a);
          const intensos = !legado && a.esas ? esasIntensos(a.esas).map(x => x.nome).join(", ") : "";
          return "<tr>" +
            "<td>" + fmtDataHora(a.dataHora) + (legado ? '<br><span class="nota">lista de itens anterior</span>' : "") + "</td>" +
            "<td>" + esc(a.profissional) + '<br><span class="nota">' + esc(a.perfil) + "</span></td>" +
            '<td class="num">' + a.pontuacao + "</td>" +
            "<td>" + selo(a.nivel) + "</td>" +
            '<td class="num">' + (legado ? "—" : textoEcog(a.ecog)) + "</td>" +
            "<td>" + (legado ? "—" : textoFuncional(a.funcional)) + "</td>" +
            '<td class="num">' + (legado ? "—" : textoDistress(a.distress)) + "</td>" +
            "<td>" + (legado ? "—" : (a.esas ? (intensos || "nenhum") : "não aplicada")) + "</td>" +
            "<td>" + (a.dominios.length ? a.dominios.join(", ") : "—") + "</td>" +
            "<td>" + (a.gatilhos && a.gatilhos.length ? a.gatilhos.join(", ") : "—") + "</td>" +
            "<td>" + (a.observacoes ? esc(a.observacoes) : "—") + "</td>" +
            '<td class="acoes"><button type="button" class="btn btn-secundario btn-pequeno" data-acao="relatorio-historico" data-id="' + p.id + '" data-avaliacao="' + a.id + '">' +
              '<svg class="ic" aria-hidden="true"><use href="#i-relatorio"/></svg>Relatório</button></td>' +
          "</tr>";
        }).join("") + "</tbody></table></div>"
    : '<p class="nota">Nenhuma avaliação registrada.</p>';

  const avalEscalas = p.avaliacoes.map(a => ehLegado(a) ? Object.assign({}, a, { ecog: null, distress: null }) : a);
  const miniGraficos = p.avaliacoes.length
    ? '<div class="mini-graficos">' +
        graficoLinhaSimples(avalEscalas, { titulo: "ECOG (0 a 4)", valor: a => a.ecog, max: 4, passo: 1, limiar: ECOG.limiarPresente, rotuloLimiar: "ECOG ≥ 3", cor: "#0e5464" }) +
        graficoLinhaSimples(avalEscalas, { titulo: "Termômetro de distress (0 a 10)", valor: a => a.distress, max: 10, passo: 2, limiar: DISTRESS.limiarPresente, rotuloLimiar: "Distress ≥ 4", cor: "#1f7f5a" }) +
      "</div><p class=\"nota\">Faixa rosada = a partir do ponto de corte (o domínio fica presente). Pontos vermelhos = no ponto de corte ou acima.</p>"
    : '<p class="nota">Os gráficos aparecem após a primeira avaliação.</p>';

  alvo.innerHTML = resumoPacienteHtml(p,
      '<button type="button" class="btn btn-primario btn-pequeno" data-acao="avaliar" data-id="' + p.id + '">Nova avaliação RADAR</button>') +
    alerta + kpis +
    '<div class="cartao"><h2>Linha do tempo do cuidado</h2><p class="nota">Altere o status e a data de cada etapa; as mudanças são salvas na hora. ' +
      "Ao salvar uma avaliação, a etapa “Triagem” é concluída e, se o nível for vermelho, a “Sinalização” também.</p>" + linhaTempo + "</div>" +
    '<div class="cartao"><h2>Evolução da pontuação</h2>' +
      (p.avaliacoes.length ? graficoLinha(p.avaliacoes) +
        '<p class="nota">Formas dos pontos: ● verde · ◆ amarelo · ▲ vermelho. Um ▲ abaixo da faixa vermelha indica nível vermelho por gatilho.</p>'
        : '<p class="nota">O gráfico aparece após a primeira avaliação.</p>') + "</div>" +
    '<div class="cartao"><h2>Evolução do ECOG e do distress</h2>' + miniGraficos + "</div>" +
    '<div class="cartao"><h2>Histórico de avaliações</h2>' + tabela + "</div>";
}

function alterarEtapa(e) {
  const el = e.target;
  if (!el.dataset || !el.dataset.etapa) return;
  const p = pacienteAtual();
  if (!p) return;
  const etapa = p.jornada[el.dataset.etapa];
  etapa[el.dataset.campo] = el.value;
  if (el.dataset.campo === "status" && el.value === "concluida" && !etapa.data) etapa.data = isoData(hoje());
  if (el.dataset.campo === "data" && el.value && paraData(el.value) > hoje()) {
    toast("Atenção: a data informada está no futuro.", "info");
  }
  salvar();
  const idFoco = el.id;
  renderJornada();
  const novo = document.getElementById(idFoco);
  if (novo) novo.focus();
  toast("Jornada atualizada.");
}

/* =====================================================================
   13. TELA: REFERÊNCIAS E METODOLOGIA
   ===================================================================== */
function renderReferencias() {
  $("#refMaximo").textContent = PONTUACAO_MAXIMA;
  $("#refEtiqueta").textContent = ETIQUETA_PROVISORIA;
  $("#fraseValidacao").textContent = FRASE_VALIDACAO_ITENS;
  $("#listaReferencias").innerHTML = REFERENCIAS.map(r => "<li>" + esc(r.texto) + "</li>").join("");
  $("#tabelaPesos").innerHTML = "<caption class=\"sr-only\">Pesos dos domínios</caption><thead><tr><th scope=\"col\">Domínio</th><th scope=\"col\">Nome</th>" +
    "<th scope=\"col\">Itens + escalas</th><th scope=\"col\">Votos de prioridade</th><th scope=\"col\">Peso</th></tr></thead><tbody>" +
    DOMINIOS.map(d => "<tr><td><strong>" + d.codigo + "</strong></td><td>" + esc(d.nome) + '</td><td class="num">' + d.itens.length +
      (d.escalas.length ? " + " + d.escalas.length : "") + "</td><td>" +
      (d.votos ? d.votos : "demais") + '</td><td class="num">' + d.peso + "</td></tr>").join("") +
    '<tr><td colspan="4"><strong>Pontuação máxima</strong></td><td class="num">' + PONTUACAO_MAXIMA + "</td></tr></tbody>";
  $("#resumoRegra").innerHTML =
    '<ul class="regra-lista">' + FAIXAS.map(f => {
      const n = NIVEIS[f.nivel];
      const faixa = f.max === Infinity ? f.min + " ou mais pontos" : f.min + " a " + f.max + " pontos";
      return "<li>" + selo(f.nivel, true) + "<span><strong>" + faixa + (f.nivel === "vermelho" ? " ou qualquer gatilho" : f.nivel === "verde" ? ", sem gatilho" : "") +
        "</strong> → " + esc(n.conduta) + "</span></li>";
    }).join("") + "</ul>" +
    "<p><strong>Gatilhos</strong> (levam direto ao vermelho):</p><ul>" +
    GATILHOS.map(g => "<li><strong>" + esc(g.nome) + "</strong> – " + esc(g.descricao) + "</li>").join("") + "</ul>" +
    "<p><strong>Escalas</strong> (cada uma conta como 1 item quando atinge o ponto de corte): " +
    Object.values(ESCALAS_INFO).map(e => esc(e.nome) + " (" + esc(citacoes(e.fontes)) + ")").join("; ") +
    ". ECOG 2 gera apenas uma mensagem de atenção.</p>";
}

/* =====================================================================
   14. EVENTOS E INICIALIZAÇÃO
   ===================================================================== */
function opcoes(lista, primeiro) {
  return (primeiro ? '<option value="">' + primeiro + "</option>" : "") +
    lista.map(v => '<option value="' + esc(v) + '">' + esc(v) + "</option>").join("");
}

function preencherListas() {
  $("#loginPerfil").innerHTML = opcoes(LISTAS.perfis, "Selecione…");
  $("#pSexo").innerHTML = opcoes(LISTAS.sexos, "Selecione…");
  $("#pTipo").innerHTML = opcoes(LISTAS.tiposCancer, "Selecione…");
  $("#pTratamento").innerHTML = opcoes(LISTAS.tratamentos, "Selecione…");
  $("#pSetor").innerHTML = opcoes(LISTAS.setores, "Selecione…");
  $("#filtroSetor").innerHTML = opcoes(LISTAS.setores, "Todos os setores");
  $("#filtroNivel").innerHTML = '<option value="">Todos os níveis</option>' +
    ["vermelho", "amarelo", "verde", "nao"].map(id => {
      const n = infoNivel(id);
      return '<option value="' + id + '">' + n.simbolo + " " + n.rotulo + "</option>";
    }).join("");
}

/* Trata mudanças nos campos da tela de avaliação. */
function aoMudarAvaliacao(e) {
  const el = e.target;
  if (el.dataset.item) {
    if (el.checked) aval.itens.add(el.value); else aval.itens.delete(el.value);
  } else if (el.name === "ecog") {
    aval.ecog = Number(el.value);
  } else if (el.name === "funcEscala") {
    aval.funcional.escala = el.value;
  } else if (el.name === "funcValor") {
    aval.funcional.valor = Number(el.value);
  } else if (el.id === "esasAtivo") {
    aval.esas = el.checked ? esasZerado() : null;
    $("#esasLista").hidden = !el.checked;
    $$("#esasLista input[type=range]").forEach(r => { r.value = 0; });
  } else if (el.name === "distress") {
    aval.distress = Number(el.value);
  } else if (el.dataset.problema) {
    if (el.checked) aval.problemas.add(el.dataset.problema); else aval.problemas.delete(el.dataset.problema);
  } else {
    return;
  }
  registrarMudanca();
}

function limparEscala(qual) {
  if (qual === "ecog") {
    aval.ecog = null;
    $$('#inst-ecog input[name="ecog"]').forEach(i => { i.checked = false; });
  } else if (qual === "funcional") {
    aval.funcional.valor = null;
    $$('#inst-funcional input[name="funcValor"]').forEach(i => { i.checked = false; });
  } else if (qual === "distress") {
    aval.distress = null;
    $$('#inst-distress input[name="distress"]').forEach(i => { i.checked = false; });
  }
  registrarMudanca();
}

function ligarEventos() {
  // Login
  $("#formLogin").addEventListener("submit", entrar);
  $("#btnDemo").addEventListener("click", entrarDemonstracao);
  $("#btnSair").addEventListener("click", sair);

  // Menu
  $$(".menu-item").forEach(b => b.addEventListener("click", () => irPara(b.dataset.tela)));

  // Pacientes
  $("#btnNovoPaciente").addEventListener("click", abrirFormularioPaciente);
  $("#btnCancelarPaciente").addEventListener("click", () => { $("#painelNovo").hidden = true; });
  $("#formPaciente").addEventListener("submit", salvarPaciente);
  $("#btnApagarTudo").addEventListener("click", apagarTudo);
  ["#filtroBusca", "#filtroNivel", "#filtroSetor"].forEach(sel => {
    $(sel).addEventListener("input", renderPacientes);
  });

  // Seletores de paciente (Avaliação e Jornada)
  $("#avalPaciente").addEventListener("change", async e => {
    const novo = e.target.value || null;
    if (avalTemAlteracoes()) {
      const ok = await confirmar("Descartar avaliação não salva?",
        "A avaliação em andamento ainda não foi salva. Trocar de paciente vai descartar as marcações.", "Descartar e trocar", true);
      if (!ok) { e.target.value = pacienteAtualId || ""; return; }
    }
    pacienteAtualId = novo;
    aval = novoEstadoAval(novo);
    renderAvaliacao();
  });
  $("#jornPaciente").addEventListener("change", async e => {
    const novo = e.target.value || null;
    // Não descarta, sem avisar, uma avaliação em andamento de outro paciente
    if (novo !== pacienteAtualId && avalTemAlteracoes()) {
      const ok = await confirmar("Descartar avaliação não salva?",
        "A avaliação em andamento ainda não foi salva. Trocar de paciente vai descartar as marcações.", "Descartar e trocar", true);
      if (!ok) { e.target.value = pacienteAtualId || ""; return; }
    }
    if (novo !== pacienteAtualId) aval = novoEstadoAval(novo);
    pacienteAtualId = novo;
    renderJornada();
  });

  // Avaliação: itens, escalas e observações (delegação de eventos)
  const conteudoAval = $("#avaliacaoConteudo");
  conteudoAval.addEventListener("change", aoMudarAvaliacao);
  conteudoAval.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.esas && aval.esas) {
      aval.esas[el.dataset.esas] = Number(el.value);
      registrarMudanca();
    } else if (el.id === "avalObs") {
      aval.obs = el.value;
      aval.alterada = true;
      atualizarStatusSalvo();
    }
  });
  conteudoAval.addEventListener("click", async e => {
    const alvo = e.target.closest("button");
    if (!alvo) return;
    if (alvo.classList.contains("dominio-alternar")) alternarDominio(alvo.dataset.codigo);
    else if (alvo.dataset.limpar) limparEscala(alvo.dataset.limpar);
    else if (alvo.id === "btnExpandir") DOMINIOS.forEach(d => alternarDominio(d.codigo, true));
    else if (alvo.id === "btnRecolher") DOMINIOS.forEach(d => alternarDominio(d.codigo, false));
    else if (alvo.id === "btnSalvarAval") salvarAvaliacao();
    else if (alvo.id === "btnRelatorio") abrirRelatorio(pacienteAtual(), avaliacaoEmAndamento(), "avaliacao");
    else if (alvo.id === "btnCopiarUltima") copiarUltima();
    else if (alvo.id === "btnLimparAval") {
      if (!avalTemAlteracoes() && !aval.salvaId) return;
      const ok = await confirmar("Limpar marcações?", "Todas as marcações, escalas e observações desta avaliação serão removidas.", "Limpar");
      if (!ok) return;
      const abertos = aval.abertos;
      aval = novoEstadoAval(aval.pacienteId);
      aval.abertos = abertos;
      renderAvaliacao();
    }
  });

  // Jornada: status e datas das etapas
  $("#jornadaConteudo").addEventListener("change", alterarEtapa);

  // Relatório
  $("#btnVoltarRelatorio").addEventListener("click", () => irPara(relatorioVoltar));
  $("#btnImprimirRelatorio").addEventListener("click", () => window.print());

  // Ações gerais (botões com data-acao em qualquer tela)
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-acao]");
    if (!b) return;
    const acao = b.dataset.acao;
    if (acao === "carregar-demo") carregarDemo();
    else if (acao === "ir") irPara(b.dataset.tela);
    else if (acao === "avaliar") abrirPaciente(b.dataset.id, "avaliacao");
    else if (acao === "jornada") abrirPaciente(b.dataset.id, "jornada");
    else if (acao === "excluir") excluirPaciente(b.dataset.id);
    else if (acao === "info-dominio") infoDominio(b.dataset.codigo);
    else if (acao === "relatorio-historico") {
      const p = buscarPaciente(b.dataset.id);
      const a = p && p.avaliacoes.find(x => x.id === b.dataset.avaliacao);
      if (a) abrirRelatorio(p, Object.assign({}, a, { salva: true }), "jornada");
    }
  });

  // Aviso ao fechar a página com avaliação não salva
  window.addEventListener("beforeunload", e => {
    if (sessao && avalTemAlteracoes()) { e.preventDefault(); e.returnValue = ""; }
  });
}

function iniciar() {
  carregar();
  preencherListas();
  ligarEventos();
  if (sessao) mostrarApp(); else mostrarLogin();
}

iniciar();
