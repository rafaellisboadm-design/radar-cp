/* =====================================================================
   RADAR-CP v0.2 – dados.js
   ---------------------------------------------------------------------
   Este arquivo reúne TUDO o que é conteúdo clínico/metodológico da
   ferramenta: referências, domínios, itens (com suas fontes), escalas
   clínicas, pesos, faixas de pontuação, gatilhos, condutas sugeridas,
   etapas da jornada, listas dos formulários e pacientes fictícios.

   Para ajustar a regra (pesos, pontos de corte, gatilhos, condutas),
   altere SOMENTE este arquivo. A tela (js/app.js) se adapta sozinha.

   PRINCÍPIO: nenhum item é inventado. Cada item tem a sua FONTE
   (ids da lista REFERENCIAS), extraída da revisão de literatura.

   ATENÇÃO: pesos e pontos de corte são PROVISÓRIOS (ver ETIQUETA_PROVISORIA).
   ===================================================================== */
"use strict";

const VERSAO = "0.2";

/* Versão da lista de itens. Avaliações salvas com outra versão (antigas)
   continuam no histórico com a pontuação original, mas seus itens não
   são reinterpretados. */
const VERSAO_ITENS = 2;

/* ---------------------------------------------------------------------
   1. REFERÊNCIAS (ABNT, em ordem alfabética – texto como fornecido)
   ---------------------------------------------------------------------
   id      – usado nos itens (campo "fontes")
   citacao – forma curta exibida abaixo de cada item ("Fonte: ...")
   texto   – referência completa
   --------------------------------------------------------------------- */
const REFERENCIAS = [
  { id: "anderson", citacao: "ANDERSON et al., 1996", texto: "ANDERSON, F. et al. Palliative performance scale (PPS): a new tool. Journal of Palliative Care, v. 12, n. 1, p. 5-11, 1996." },
  { id: "arends", citacao: "ARENDS et al., 2017", texto: "ARENDS, J. et al. ESPEN guidelines on nutrition in cancer patients. Clinical Nutrition, v. 36, n. 1, p. 11-48, 2017." },
  { id: "balboni", citacao: "BALBONI et al., 2022", texto: "BALBONI, T. A. et al. Spirituality in serious illness and health. JAMA, v. 328, n. 2, p. 184-197, 2022." },
  { id: "bernacki", citacao: "BERNACKI; BLOCK, 2014", texto: "BERNACKI, R. E.; BLOCK, S. D. Communication about serious illness care goals: a review and synthesis of best practices. JAMA Internal Medicine, v. 174, n. 12, p. 1994-2003, 2014." },
  { id: "pncp", citacao: "BRASIL, 2024", texto: "BRASIL. Ministério da Saúde. Portaria GM/MS nº 3.681, de 7 de maio de 2024. Institui a Política Nacional de Cuidados Paliativos (PNCP) no âmbito do Sistema Único de Saúde (SUS). Diário Oficial da União: seção 1, Brasília, DF, 2024." },
  { id: "bruera", citacao: "BRUERA et al., 1991", texto: "BRUERA, E. et al. The Edmonton Symptom Assessment System (ESAS): a simple method for the assessment of palliative care patients. Journal of Palliative Care, v. 7, n. 2, p. 6-9, 1991." },
  { id: "bustamante", citacao: "BUSTAMANTE-FERMOSEL et al., 2026", texto: "BUSTAMANTE-FERMOSEL, A. et al. Screening tools for the early identification of palliative care needs in patients with advanced chronic conditions: an updated systematic review. Journal of Clinical Medicine, v. 15, n. 3, 919, 2026." },
  { id: "clark", citacao: "CLARK et al., 2020", texto: "CLARK, D. et al. How are palliative care services developing worldwide to address the unmet need for care? In: CONNOR, S. R. (ed.). Global atlas of palliative care. 2. ed. London: Worldwide Hospice Palliative Care Alliance, 2020. p. 45-58." },
  { id: "downar", citacao: "DOWNAR et al., 2017", texto: "DOWNAR, J. et al. The \"surprise question\" for predicting death in seriously ill patients: a systematic review and meta-analysis. Canadian Medical Association Journal, v. 189, n. 13, p. E484-E493, 2017." },
  { id: "earle", citacao: "EARLE et al., 2008", texto: "EARLE, C. C. et al. Aggressiveness of cancer care near the end of life: is it a quality-of-care issue? Journal of Clinical Oncology, v. 26, n. 23, p. 3860-3866, 2008." },
  { id: "fearon", citacao: "FEARON et al., 2011", texto: "FEARON, K. et al. Definition and classification of cancer cachexia: an international consensus. The Lancet Oncology, v. 12, n. 5, p. 489-495, 2011." },
  { id: "girgis", citacao: "GIRGIS et al., 2013", texto: "GIRGIS, A. et al. Physical, psychosocial, relationship, and economic burden of caring for people with cancer: a review. Journal of Oncology Practice, v. 9, n. 4, p. 197-202, 2013." },
  { id: "gsf", citacao: "GOLD STANDARDS FRAMEWORK CENTRE, 2025", texto: "GOLD STANDARDS FRAMEWORK CENTRE. GSF Proactive Identification Guidance (PIG). Shrewsbury: The Gold Standards Framework Centre CIO, 2025." },
  { id: "necpal", citacao: "GÓMEZ-BATISTE et al., 2013", texto: "GÓMEZ-BATISTE, X. et al. Identifying patients with chronic conditions in need of palliative care in the general population: development of the NECPAL tool and preliminary prevalence rates in Catalonia. BMJ Supportive & Palliative Care, v. 3, n. 3, p. 300-308, 2013." },
  { id: "goni", citacao: "GONI-FUSTE et al., 2021", texto: "GONI-FUSTE, B. et al. What defines the comprehensive assessment of needs in palliative care? An integrative systematic review. Palliative Medicine, v. 35, n. 4, p. 651-669, 2021." },
  { id: "handforth", citacao: "HANDFORTH et al., 2015", texto: "HANDFORTH, C. et al. The prevalence and outcomes of frailty in older cancer patients: a systematic review. Annals of Oncology, v. 26, n. 6, p. 1091-1101, 2015." },
  { id: "hart", citacao: "HART et al., 2024", texto: "HART, N. H. et al. Survivorship care for people affected by advanced or metastatic cancer: MASCC-ASCO standards and practice recommendations. Supportive Care in Cancer, v. 32, n. 5, 313, 2024." },
  { id: "spict", citacao: "HIGHET et al., 2014", texto: "HIGHET, G. et al. Development and evaluation of the Supportive and Palliative Care Indicators Tool (SPICT): a mixed-methods study. BMJ Supportive & Palliative Care, v. 4, n. 3, p. 285-290, 2014." },
  { id: "hui", citacao: "HUI et al., 2016", texto: "HUI, D. et al. Referral criteria for outpatient palliative cancer care: a systematic review. The Oncologist, v. 21, n. 7, p. 895-901, 2016." },
  { id: "karagkounis", citacao: "KARAGKOUNIS et al., 2026", texto: "KARAGKOUNIS, C. et al. Evaluating palliative care needs in patients with advanced non-malignant chronic conditions: an umbrella review of needs assessment tools. Healthcare, v. 14, n. 1, 46, 2026." },
  { id: "karnofsky", citacao: "KARNOFSKY; BURCHENAL, 1949", texto: "KARNOFSKY, D. A.; BURCHENAL, J. H. The clinical evaluation of chemotherapeutic agents in cancer. In: MACLEOD, C. M. (ed.). Evaluation of chemotherapeutic agents. New York: Columbia University Press, 1949. p. 191-205." },
  { id: "mitchell", citacao: "MITCHELL et al., 2011", texto: "MITCHELL, A. J. et al. Prevalence of depression, anxiety, and adjustment disorder in oncological, haematological, and palliative-care settings: a meta-analysis of 94 interview-based studies. The Lancet Oncology, v. 12, n. 2, p. 160-174, 2011." },
  { id: "molin", citacao: "MOLIN et al., 2019", texto: "MOLIN, Y. et al. PALLIA-10, a screening tool to identify patients needing palliative care referral in comprehensive cancer centers: a prospective multicentric study (PREPA-10). Cancer Medicine, v. 8, n. 6, p. 2950-2961, 2019." },
  { id: "murray", citacao: "MURRAY et al., 2005", texto: "MURRAY, S. A. et al. Illness trajectories and palliative care. BMJ, v. 330, n. 7498, p. 1007-1011, 2005." },
  { id: "ncp", citacao: "NATIONAL CONSENSUS PROJECT FOR QUALITY PALLIATIVE CARE, 2018", texto: "NATIONAL CONSENSUS PROJECT FOR QUALITY PALLIATIVE CARE. Clinical practice guidelines for quality palliative care. 4. ed. Richmond, VA: National Coalition for Hospice and Palliative Care, 2018." },
  { id: "ocallaghan", citacao: "O'CALLAGHAN et al., 2014", texto: "O'CALLAGHAN, A. et al. Can we predict which hospitalised patients are in their last year of life? A prospective cross-sectional study of the Gold Standards Framework Prognostic Indicator Guidance as a screening tool in the acute hospital setting. Palliative Medicine, v. 28, n. 8, p. 1046-1052, 2014." },
  { id: "oken", citacao: "OKEN et al., 1982", texto: "OKEN, M. M. et al. Toxicity and response criteria of the Eastern Cooperative Oncology Group. American Journal of Clinical Oncology, v. 5, n. 6, p. 649-655, 1982." },
  { id: "oms", citacao: "ORGANIZAÇÃO MUNDIAL DA SAÚDE, 2020", texto: "ORGANIZAÇÃO MUNDIAL DA SAÚDE. Palliative care: fact sheet. Genebra: OMS, 2020." },
  { id: "polit", citacao: "POLIT; BECK; OWEN, 2007", texto: "POLIT, D. F.; BECK, C. T.; OWEN, S. V. Is the CVI an acceptable indicator of content validity? Appraisal and recommendations. Research in Nursing & Health, v. 30, n. 4, p. 459-467, 2007." },
  { id: "puchalski", citacao: "PUCHALSKI et al., 2009", texto: "PUCHALSKI, C. et al. Improving the quality of spiritual care as a dimension of palliative care: the report of the Consensus Conference. Journal of Palliative Medicine, v. 12, n. 10, p. 885-904, 2009." },
  { id: "riba", citacao: "RIBA et al., 2023", texto: "RIBA, M. B. et al. Distress management, version 2.2023, NCCN Clinical Practice Guidelines in Oncology. Journal of the National Comprehensive Cancer Network, v. 21, n. 5, p. 450-457, 2023." },
  { id: "sampaio", citacao: "SAMPAIO; MOTTA; CALDAS, 2019", texto: "SAMPAIO, S. G. S. M.; MOTTA, L. B.; CALDAS, C. P. Medication and pain control: experience of a Brazilian palliative care referral center. Revista Brasileira de Cancerologia, v. 65, n. 2, e-13365, 2019." },
  { id: "sanders", citacao: "SANDERS et al., 2024", texto: "SANDERS, J. J. et al. Palliative care for patients with cancer: ASCO guideline update. Journal of Clinical Oncology, v. 42, n. 19, p. 2336-2357, 2024." },
  { id: "sudore", citacao: "SUDORE et al., 2017", texto: "SUDORE, R. L. et al. Defining advance care planning for adults: a consensus definition from a multidisciplinary Delphi panel. Journal of Pain and Symptom Management, v. 53, n. 5, p. 821-832, 2017." },
  { id: "teunissen", citacao: "TEUNISSEN et al., 2007", texto: "TEUNISSEN, S. C. C. M. et al. Symptom prevalence in patients with incurable cancer: a systematic review. Journal of Pain and Symptom Management, v. 34, n. 1, p. 94-104, 2007." },
  { id: "viladot", citacao: "VILADOT et al., 2023", texto: "VILADOT, M. et al. Validation study of the PALCOM scale of complexity of palliative care needs: a cohort study in advanced cancer patients. Cancers, v. 15, n. 16, 4182, 2023." },
  { id: "wang", citacao: "WANG, T. et al., 2018", texto: "WANG, T. et al. Unmet care needs of advanced cancer patients and their informal caregivers: a systematic review. BMC Palliative Care, v. 17, n. 1, 96, 2018." },
  { id: "wright", citacao: "WRIGHT et al., 2008", texto: "WRIGHT, A. A. et al. Associations between end-of-life discussions, patient mental health, medical care near death, and caregiver bereavement adjustment. JAMA, v. 300, n. 14, p. 1665-1673, 2008." },
  { id: "zafar", citacao: "ZAFAR; ABERNETHY, 2013", texto: "ZAFAR, S. Y.; ABERNETHY, A. P. Financial toxicity, part I: a new name for a growing problem. Oncology, Williston Park, v. 27, n. 2, p. 80-81, 149, 2013." }
];

/* Frase exibida na tela de Referências e Metodologia. */
const FRASE_VALIDACAO_ITENS = "Os domínios foram validados por especialistas; os itens de cada domínio são indicadores operacionais extraídos da revisão de literatura que fundamenta o RADAR-CP e ainda serão submetidos a validação.";

/* ---------------------------------------------------------------------
   2. ESCALAS CLÍNICAS
   ---------------------------------------------------------------------
   Cada escala que atinge o seu ponto de corte conta como 1 "item
   marcado" do domínio a que pertence e torna o domínio PRESENTE.
   --------------------------------------------------------------------- */

/* 2.1 ECOG – domínio D02 (seleção única) */
const ECOG = {
  nome: "Escala ECOG",
  fontes: ["oken"],
  limiarPresente: 3,   // ECOG 3 ou 4 -> domínio presente e conta para o gatilho 2
  valorAtencao: 2,     // ECOG 2 -> mensagem de atenção (não torna o domínio presente)
  niveis: [
    { valor: 0, texto: "Totalmente ativo; capaz de realizar todas as atividades sem restrição." },
    { valor: 1, texto: "Restrito em atividades fisicamente extenuantes, mas deambula e realiza trabalhos leves ou sedentários." },
    { valor: 2, texto: "Deambula e é capaz de todo o autocuidado, mas não consegue trabalhar; fora do leito mais de 50% do tempo em que está acordado." },
    { valor: 3, texto: "Autocuidado apenas limitado; confinado ao leito ou à cadeira mais de 50% do tempo em que está acordado." },
    { valor: 4, texto: "Completamente incapaz; não realiza autocuidado; totalmente confinado ao leito ou à cadeira." }
  ]
};

/* 2.2 KPS ou PPS – domínio D02 (escala complementar opcional) */
const ESCALA_FUNCIONAL = {
  nome: "Escala complementar: KPS ou PPS",
  opcoes: {
    KPS: { nome: "KPS – Karnofsky Performance Status", fontes: ["karnofsky"] },
    PPS: { nome: "PPS – Palliative Performance Scale", fontes: ["anderson"] }
  },
  valores: [100, 90, 80, 70, 60, 50, 40, 30, 20, 10],
  limiarPresente: 50   // valor ≤ 50% -> domínio presente
};

/* 2.3 ESAS-r – domínio D03 (opcional) */
const ESAS = {
  nome: "Escala de Edmonton – ESAS-r",
  fontes: ["bruera"],
  limiarPresente: 7,   // qualquer sintoma FÍSICO com nota ≥ 7 -> domínio presente
  sintomas: [
    { id: "dor",        nome: "Dor",              fisico: true },
    { id: "cansaco",    nome: "Cansaço",          fisico: true },
    { id: "sonolencia", nome: "Sonolência",       fisico: true },
    { id: "nausea",     nome: "Náusea",           fisico: true },
    { id: "apetite",    nome: "Falta de apetite", fisico: true },
    { id: "faltaAr",    nome: "Falta de ar",      fisico: true },
    { id: "depressao",  nome: "Depressão",        fisico: false },
    { id: "ansiedade",  nome: "Ansiedade",        fisico: false },
    { id: "bemEstar",   nome: "Bem-estar",        fisico: false }
  ],
  classes: [
    { id: "ausente",  rotulo: "Ausente",  min: 0, max: 0 },
    { id: "leve",     rotulo: "Leve",     min: 1, max: 3 },
    { id: "moderado", rotulo: "Moderado", min: 4, max: 6 },
    { id: "intenso",  rotulo: "Intenso",  min: 7, max: 10 }
  ]
};

/* 2.4 Termômetro de distress – domínio D04 */
const DISTRESS = {
  nome: "Termômetro de distress",
  fontes: ["riba"],
  limiarPresente: 4,   // nota ≥ 4 -> "Distress significativo" e domínio presente
  problemas: [         // lista de problemas: fontes do sofrimento (não conta sozinha)
    { id: "fisicos",     nome: "Físicos" },
    { id: "emocionais",  nome: "Emocionais" },
    { id: "sociais",     nome: "Sociais" },
    { id: "espirituais", nome: "Espirituais" },
    { id: "praticos",    nome: "Práticos" }
  ]
};

function classificarEsas(valor) {
  return ESAS.classes.find(c => valor >= c.min && valor <= c.max);
}

/* Sintomas FÍSICOS do ESAS-r com nota ≥ limiar. */
function esasIntensos(esas) {
  if (!esas) return [];
  return ESAS.sintomas.filter(s => s.fisico && Number(esas[s.id]) >= ESAS.limiarPresente);
}

/* ---------------------------------------------------------------------
   3. DOMÍNIOS E ITENS
   ---------------------------------------------------------------------
   codigo, nome, nomeCurto, peso, votos (soma das duas rodadas Delphi, 15 especialistas),
   definicao  – definição operacional (versão final, após a 2ª rodada Delphi)
   fonteGeral – fonte geral do domínio (quando informada)
   escalas    – escalas do domínio (cada uma conta como 1 item quando
                atinge o ponto de corte): "ecog", "funcional", "esas", "distress"
   itens      – { id, texto, fontes, aviso?, gatilho? }
   --------------------------------------------------------------------- */
const DOMINIOS = [
  {
    codigo: "D01", nome: "Trajetória da doença e prognóstico", nomeCurto: "Trajetória/prognóstico",
    peso: 3, votos: 11,
    definicao: "Mudanças na evolução clínica que indicam progressão da doença, perda de resposta ou refratariedade ao tratamento e prognóstico desfavorável, como progressão tumoral documentada, necessidade de múltiplas linhas de tratamento, complicações da doença e deterioração clínica progressiva.",
    fonteGeral: null, escalas: [],
    itens: [
      { id: "D01-1", texto: "Progressão tumoral documentada (clínica ou em exame de imagem)", fontes: ["hui", "murray"] },
      { id: "D01-2", texto: "Perda de resposta às terapias antineoplásicas", fontes: ["hui"] },
      { id: "D01-3", texto: "Necessidade de múltiplas linhas de tratamento", fontes: ["hui"] },
      { id: "D01-4", texto: "Tratamento oncológico com finalidade apenas de controle de sintomas, ou paciente frágil demais para o tratamento oncológico", fontes: ["spict"] },
      { id: "D01-5", texto: "Complicações relacionadas à doença", fontes: ["hui", "murray"] },
      { id: "D01-6", texto: "Deterioração clínica progressiva", fontes: ["spict", "gsf"] },
      { id: "D01-7", texto: "Pergunta surpresa: “Eu NÃO me surpreenderia se este paciente morresse nos próximos 12 meses”", fontes: ["necpal", "gsf"],
        aviso: { texto: "Acurácia moderada; não usar isoladamente", fontes: ["downar"] } }
    ]
  },
  {
    codigo: "D02", nome: "Funcionalidade (capacidade funcional)", nomeCurto: "Funcionalidade",
    peso: 3, votos: 11,
    definicao: "Grau de autonomia para atividades cotidianas e de autocuidado.",
    fonteGeral: { fontes: ["hui"], nota: "escalas ECOG, KPS e PPS" },
    escalas: ["ecog", "funcional"],
    itens: [
      { id: "D02-1", texto: "Piora funcional progressiva nos últimos meses", fontes: ["spict"] },
      { id: "D02-2", texto: "Dependência de outras pessoas para o cuidado", fontes: ["spict"] },
      { id: "D02-3", texto: "Perda funcional associada à progressão da doença (e não apenas redução transitória pelo tratamento)", fontes: ["bustamante", "karagkounis"] }
    ]
  },
  {
    codigo: "D03", nome: "Sintomas físicos persistentes ou não controlados", nomeCurto: "Sintomas físicos",
    peso: 2, votos: 8,
    definicao: "Sintomas físicos que persistem ou não respondem ao manejo habitual, decorrentes da doença ou do tratamento, incluindo toxicidades e efeitos adversos de medicamentos. A dor deve ser compreendida na perspectiva da dor total, em articulação com o domínio psicológico e emocional (D04).",
    fonteGeral: { fontes: ["teunissen"], nota: "" },
    escalas: ["esas"],
    itens: [
      { id: "D03-1", texto: "Dor", fontes: ["teunissen"] },
      { id: "D03-2", texto: "Dispneia", fontes: ["teunissen"] },
      { id: "D03-3", texto: "Fadiga", fontes: ["teunissen"] },
      { id: "D03-4", texto: "Anorexia/inapetência", fontes: ["teunissen"] },
      { id: "D03-5", texto: "Náuseas", fontes: ["teunissen"] },
      { id: "D03-6", texto: "Delirium", fontes: ["teunissen"] },
      { id: "D03-7", texto: "Dor não controlada apesar do uso de opioides", fontes: ["sampaio"] },
      { id: "D03-8", texto: "Sintomas de moderada ou alta intensidade persistentes apesar do tratamento", fontes: ["sampaio", "spict"] },
      { id: "D03-9", texto: "Sintomas refratários ao manejo habitual", fontes: ["teunissen"] },
      { id: "D03-10", texto: "Sintomas que comprometem a qualidade de vida, a funcionalidade ou a adesão ao tratamento", fontes: ["teunissen"] }
    ]
  },
  {
    codigo: "D04", nome: "Necessidades psicológicas e emocionais", nomeCurto: "Psicológico/emocional",
    peso: 1, votos: 3,
    definicao: "Sofrimento psicológico e emocional (distress), como ansiedade, sintomas depressivos, medo da progressão da doença e desesperança, que demanda atenção da equipe e pode intensificar os sintomas físicos.",
    fonteGeral: null,
    escalas: ["distress"],
    itens: [
      { id: "D04-1", texto: "Ansiedade", fontes: ["mitchell"] },
      { id: "D04-2", texto: "Sintomas depressivos", fontes: ["mitchell"] },
      { id: "D04-3", texto: "Sofrimento de ajustamento à doença (transtorno de ajustamento)", fontes: ["mitchell"] },
      { id: "D04-4", texto: "Medo da progressão da doença", fontes: ["mitchell", "riba"] },
      { id: "D04-5", texto: "Desesperança", fontes: ["riba"] }
    ]
  },
  {
    codigo: "D05", nome: "Necessidades sociais, familiares e do cuidador", nomeCurto: "Social/familiar/cuidador",
    peso: 1, votos: 4,
    definicao: "Fragilidade da rede de apoio, conflitos familiares, vulnerabilidades socioeconômicas e habitacionais e sobrecarga do cuidador que comprometem o cuidado do paciente.",
    fonteGeral: null, escalas: [],
    itens: [
      { id: "D05-1", texto: "Fragilidade ou ausência da rede de apoio familiar", fontes: ["wang", "clark"] },
      { id: "D05-2", texto: "Sobrecarga física, psicológica, relacional ou econômica do cuidador", fontes: ["girgis"] },
      { id: "D05-3", texto: "Vulnerabilidade socioeconômica ou habitacional que compromete o cuidado", fontes: ["wang"] },
      { id: "D05-4", texto: "Toxicidade financeira (custos do tratamento comprometem a renda ou o acesso ao cuidado)", fontes: ["zafar"] },
      { id: "D05-5", texto: "Vulnerabilidade social ou risco sociofamiliar", fontes: ["molin", "viladot"] },
      { id: "D05-6", texto: "Conflitos familiares relacionados ao planejamento do cuidado", fontes: ["wang"] }
    ]
  },
  {
    codigo: "D06", nome: "Necessidades espirituais, existenciais e éticas", nomeCurto: "Espiritual/existencial/ético",
    peso: 1, votos: 1,
    definicao: "Reúne dois componentes: (1) necessidades espirituais e existenciais, relacionadas à busca de sentido, às crenças, aos valores, à esperança e às questões suscitadas pela proximidade da morte; e (2) questões éticas e conflitos de valores, como dilemas sobre a limitação de suporte terapêutico, conflitos entre paciente, família e equipe e o respeito à autonomia do paciente.",
    fonteGeral: null, escalas: [],
    itens: [
      { id: "D06-1", texto: "Sofrimento espiritual identificado em rastreamento", fontes: ["puchalski"] },
      { id: "D06-2", texto: "Busca de sentido, propósito ou conexão", fontes: ["ncp"] },
      { id: "D06-3", texto: "Crenças e valores abalados pelo adoecimento", fontes: ["ncp"] },
      { id: "D06-4", texto: "Questões existenciais diante da proximidade da morte", fontes: ["oms"] },
      { id: "D06-5", texto: "Necessidade de apoio para decisões de fim de vida alinhadas aos valores do paciente", fontes: ["balboni"] },
      { id: "D06-6", texto: "Conflito de valores entre paciente, família e equipe", fontes: ["goni"] },
      { id: "D06-7", texto: "Dilema ético sobre limitação de suporte terapêutico", fontes: ["goni"] }
    ]
  },
  {
    codigo: "D07", nome: "Comunicação, objetivos do cuidado e tomada de decisão", nomeCurto: "Comunicação/objetivos",
    peso: 1, votos: 3,
    definicao: "Necessidade de comunicação sobre diagnóstico e prognóstico, de definição dos objetivos do cuidado e de planejamento antecipado de cuidados, bem como dificuldades ou conflitos na tomada de decisão compartilhada entre paciente, família e equipe.",
    fonteGeral: null, escalas: [],
    itens: [
      { id: "D07-1", texto: "Necessidade de conversa sobre a doença grave e o prognóstico", fontes: ["bernacki"] },
      { id: "D07-2", texto: "Objetivos do cuidado ainda não definidos", fontes: ["bernacki", "hart"] },
      { id: "D07-3", texto: "Ausência de planejamento antecipado de cuidados", fontes: ["sudore"] },
      { id: "D07-4", texto: "Valores e preferências do paciente sobre cuidados futuros não conhecidos ou não registrados", fontes: ["sudore"] },
      { id: "D07-5", texto: "Fim de vida ainda não discutido com o paciente com câncer avançado", fontes: ["wright"] },
      { id: "D07-6", texto: "Dificuldades de comunicação entre equipe, paciente e família", fontes: ["wang"] },
      { id: "D07-7", texto: "Conflito ou dificuldade na tomada de decisão compartilhada", fontes: ["hart"] }
    ]
  },
  {
    codigo: "D08", nome: "Desejo ou preferência do paciente/família", nomeCurto: "Desejo paciente/família",
    peso: 1, votos: 3,
    definicao: "Manifestação expressa do paciente ou de seus familiares do desejo de receber cuidados paliativos, de priorizar o conforto e a qualidade de vida ou de não prosseguir com intervenções que não ofereçam benefício clínico, incluindo as preferências registradas em diretivas antecipadas de vontade.",
    fonteGeral: null, escalas: [],
    /* gatilho: true -> o item dispara o Gatilho 1 (vermelho). */
    itens: [
      { id: "D08-1", texto: "Paciente solicita cuidados paliativos", fontes: ["spict"], gatilho: true },
      { id: "D08-2", texto: "Família solicita cuidados paliativos ou acompanhamento especializado", fontes: ["molin"], gatilho: true },
      { id: "D08-3", texto: "Necessidade de cuidados paliativos percebida pela equipe", fontes: ["necpal"], gatilho: false },
      { id: "D08-4", texto: "Desejo de priorizar o conforto e a qualidade de vida", fontes: ["sanders"], gatilho: true },
      { id: "D08-5", texto: "Opção por reduzir ou interromper o tratamento modificador da doença", fontes: ["spict"], gatilho: true }
    ]
  },
  {
    codigo: "D09", nome: "Comorbidades, fragilidade e risco nutricional", nomeCurto: "Comorbidades/fragilidade",
    peso: 1, votos: 1,
    definicao: "Presença de múltiplas doenças associadas, fragilidade, perda de peso não intencional, baixo peso, redução de massa muscular ou risco nutricional identificado por rastreamento, condições que aumentam a vulnerabilidade clínica do paciente.",
    fonteGeral: null, escalas: [],
    itens: [
      { id: "D09-1", texto: "Múltiplas comorbidades (multimorbidade)", fontes: ["spict", "necpal"] },
      { id: "D09-2", texto: "Fragilidade ou pré-fragilidade", fontes: ["handforth"] },
      { id: "D09-3", texto: "Intolerância ou toxicidade importante à quimioterapia associada à fragilidade", fontes: ["handforth"] },
      { id: "D09-4", texto: "Perda de peso não intencional > 5% em 6 meses", fontes: ["fearon"] },
      { id: "D09-5", texto: "Perda contínua de massa muscular / caquexia", fontes: ["fearon"] },
      { id: "D09-6", texto: "Risco nutricional identificado em rastreamento", fontes: ["arends"] },
      { id: "D09-7", texto: "Síndromes geriátricas (ex.: quedas, úlceras por pressão, disfagia)", fontes: ["necpal"] }
    ]
  },
  {
    codigo: "D10", nome: "Hospitalizações, atendimentos de urgência e instabilidade clínica", nomeCurto: "Hospitalizações/urgência",
    peso: 1, votos: 0,
    definicao: "Internações não planejadas, atendimentos recorrentes em serviços de urgência e emergência e episódios de deterioração clínica aguda nos últimos meses, incluindo internações por toxicidade do tratamento oncológico ou por efeitos adversos de medicamentos, que indicam instabilidade da condição de saúde do paciente.",
    fonteGeral: null, escalas: [],
    itens: [
      { id: "D10-1", texto: "Internação(ões) não planejada(s) recente(s)", fontes: ["spict", "necpal"] },
      { id: "D10-2", texto: "Atendimentos recorrentes em urgência/emergência", fontes: ["necpal", "earle"] },
      { id: "D10-3", texto: "Episódio de deterioração clínica aguda", fontes: ["spict"] },
      { id: "D10-4", texto: "Internação hospitalar com critérios do GSF-PIG", fontes: ["ocallaghan"] },
      { id: "D10-5", texto: "Admissão em UTI em fase avançada da doença", fontes: ["earle"] },
      { id: "D10-6", texto: "Quimioterapia em fase avançada com piora clínica (risco de cuidado agressivo no fim da vida)", fontes: ["earle"] }
    ]
  }
];

/* Nome e fontes de cada escala (usado na tela e no relatório). */
const ESCALAS_INFO = {
  ecog:      { nome: "ECOG ≥ " + ECOG.limiarPresente, fontes: ECOG.fontes },
  funcional: { nome: "KPS/PPS ≤ " + ESCALA_FUNCIONAL.limiarPresente + "%", fontes: ["karnofsky", "anderson"] },
  esas:      { nome: "ESAS-r: sintoma físico ≥ " + ESAS.limiarPresente, fontes: ESAS.fontes },
  distress:  { nome: "Distress ≥ " + DISTRESS.limiarPresente, fontes: DISTRESS.fontes }
};

/* Pontuação máxima possível = soma de todos os pesos (hoje: 15). */
const PONTUACAO_MAXIMA = DOMINIOS.reduce((soma, d) => soma + d.peso, 0);

/* ---------------------------------------------------------------------
   4. NÍVEIS DE ALERTA (cor + símbolo + texto)
   --------------------------------------------------------------------- */
const NIVEIS = {
  verde: {
    id: "verde", rotulo: "Verde", simbolo: "●", ordem: 1, reavaliarEmDias: 90,
    titulo: "Sem sinalização no momento",
    conduta: "Manter acompanhamento habitual; reavaliar em 90 dias ou se houver mudança clínica."
  },
  amarelo: {
    id: "amarelo", rotulo: "Amarelo", simbolo: "◆", ordem: 2, reavaliarEmDias: 30,
    titulo: "Atenção – necessidades paliativas emergentes",
    conduta: "Discutir o caso em reunião de equipe, abordar sintomas e necessidades identificadas, reavaliar em 30 dias."
  },
  vermelho: {
    id: "vermelho", rotulo: "Vermelho", simbolo: "▲", ordem: 3, reavaliarEmDias: 7,
    titulo: "Indicar avaliação pela equipe de cuidados paliativos",
    conduta: "Solicitar interconsulta/encaminhamento à equipe de cuidados paliativos, iniciar conversa sobre objetivos do cuidado e registrar em prontuário; reavaliar em até 7 dias."
  }
};

/* ---------------------------------------------------------------------
   5. FAIXAS DE PONTUAÇÃO (PROVISÓRIAS – pontos de corte a calibrar)
   --------------------------------------------------------------------- */
const FAIXAS = [
  { nivel: "verde",    min: 0, max: 3,        descricao: "verde (0 a 3 pontos)" },
  { nivel: "amarelo",  min: 4, max: 6,        descricao: "amarela (4 a 6 pontos)" },
  { nivel: "vermelho", min: 7, max: Infinity, descricao: "vermelha (7 ou mais pontos)" }
];

/* ---------------------------------------------------------------------
   6. GATILHOS (levam DIRETO ao vermelho, qualquer que seja a pontuação)
   ---------------------------------------------------------------------
   verificar(dominiosPresentes, itensMarcados, entrada)
   --------------------------------------------------------------------- */
const ITENS_GATILHO_D08 = DOMINIOS.find(d => d.codigo === "D08").itens.filter(i => i.gatilho);

const GATILHOS = [
  {
    id: "G1",
    nome: "Gatilho 1 – D08: solicitação ou preferência do paciente/família",
    dominios: ["D08"],
    descricao: "Marcado pelo menos um destes itens de D08: " +
      ITENS_GATILHO_D08.map(i => "“" + i.texto + "”").join("; ") +
      ". O item “Necessidade de cuidados paliativos percebida pela equipe” torna o domínio presente, mas não dispara o gatilho.",
    verificar: (dominios, itens, entrada) => ITENS_GATILHO_D08.some(i => itens.has(i.id))
  },
  {
    id: "G2",
    nome: "Gatilho 2 – D01 presente + ECOG ≥ 3",
    dominios: ["D01", "D02"],
    descricao: "Trajetória da doença e prognóstico (D01) presente associada a ECOG 3 ou 4 na escala do domínio D02.",
    verificar: (dominios, itens, entrada) => dominios.includes("D01") && entrada.ecog != null && entrada.ecog >= ECOG.limiarPresente
  }
];

/* ---------------------------------------------------------------------
   7. CÁLCULO DO RESULTADO
   ---------------------------------------------------------------------
   Entrada (objeto):
     { itens: [ids], ecog: 0-4|null, funcional: {escala, valor}|null,
       esas: {dor: 0-10, ...}|null, distress: 0-10|null }
   Saída:
     { dominios, detalhes, criterios, pontuacao, maximo, gatilhos,
       nivel, motivo, alertas, esasIntensos }
   Regra:
     - domínio PRESENTE se ≥ 1 item marcado ou escala no ponto de corte;
     - pontuação = soma dos pesos dos domínios presentes;
     - algum gatilho -> vermelho; senão, nível pela faixa de pontuação.
   --------------------------------------------------------------------- */
function criteriosEscalas(entrada) {
  const f = entrada.funcional;
  return {
    ecog: entrada.ecog != null && entrada.ecog >= ECOG.limiarPresente,
    funcional: !!(f && f.valor != null && f.valor <= ESCALA_FUNCIONAL.limiarPresente),
    esas: esasIntensos(entrada.esas).length > 0,
    distress: entrada.distress != null && entrada.distress >= DISTRESS.limiarPresente
  };
}

function calcularResultado(entrada) {
  if (Array.isArray(entrada)) entrada = { itens: entrada };
  entrada = entrada || {};
  const marcados = new Set(entrada.itens || []);
  const criterios = criteriosEscalas(entrada);

  const detalhes = {};
  DOMINIOS.forEach(d => {
    const itensMarcados = d.itens.filter(i => marcados.has(i.id)).length;
    const escalasAtingidas = d.escalas.filter(e => criterios[e]);
    const total = d.itens.length + d.escalas.length;
    const n = itensMarcados + escalasAtingidas.length;
    detalhes[d.codigo] = { marcados: n, total, proporcao: total ? n / total : 0, presente: n > 0, escalas: escalasAtingidas };
  });

  const presentes = DOMINIOS.filter(d => detalhes[d.codigo].presente);
  const dominios = presentes.map(d => d.codigo);
  const pontuacao = presentes.reduce((soma, d) => soma + d.peso, 0);
  const faixa = FAIXAS.find(f => pontuacao >= f.min && pontuacao <= f.max);
  const gatilhos = GATILHOS.filter(g => g.verificar(dominios, marcados, entrada));

  let nivel, motivo;
  if (gatilhos.length > 0) {
    nivel = "vermelho";
    motivo = "Gatilho ativado (" + gatilhos.map(g => g.nome).join("; ") + "). ";
    motivo += faixa.nivel === "vermelho"
      ? "A pontuação (" + pontuacao + ") também está na faixa " + faixa.descricao + "."
      : "Pela pontuação (" + pontuacao + ") o nível seria " + NIVEIS[faixa.nivel].rotulo.toLowerCase() + ", mas o gatilho leva diretamente ao vermelho.";
  } else {
    nivel = faixa.nivel;
    motivo = "Pontuação " + pontuacao + " na faixa " + faixa.descricao + ", sem gatilho ativado.";
  }

  const alertas = [];
  if (entrada.ecog === ECOG.valorAtencao) alertas.push("Atenção: capacidade funcional reduzida (ECOG " + ECOG.valorAtencao + ").");

  return {
    dominios, detalhes, criterios, pontuacao, maximo: PONTUACAO_MAXIMA,
    gatilhos: gatilhos.map(g => g.id), nivel, motivo, alertas,
    esasIntensos: esasIntensos(entrada.esas).map(s => s.id)
  };
}

/* Etiqueta exibida junto a toda pontuação. */
const ETIQUETA_PROVISORIA = "Pontuação provisória – pesos baseados na prioridade atribuída pelos especialistas na 1ª rodada Delphi; pontos de corte a calibrar.";

/* ---------------------------------------------------------------------
   8. JORNADA DO PACIENTE
   --------------------------------------------------------------------- */
const ETAPAS_JORNADA = [
  { id: "diagnostico",        nome: "Diagnóstico" },
  { id: "tratamento",         nome: "Tratamento oncológico" },
  { id: "triagem",            nome: "Triagem RADAR-CP" },
  { id: "sinalizacao",        nome: "Sinalização" },
  { id: "encaminhamento",     nome: "Encaminhamento aos cuidados paliativos" },
  { id: "primeira_avaliacao", nome: "Primeira avaliação pela equipe de CP" },
  { id: "acompanhamento",     nome: "Acompanhamento compartilhado" },
  { id: "reavaliacao",        nome: "Reavaliação" }
];

const STATUS_ETAPA = {
  concluida: { rotulo: "Concluída",    simbolo: "✓" },
  andamento: { rotulo: "Em andamento", simbolo: "◐" },
  pendente:  { rotulo: "Pendente",     simbolo: "○" }
};

/* ---------------------------------------------------------------------
   9. LISTAS DOS FORMULÁRIOS
   --------------------------------------------------------------------- */
const LISTAS = {
  perfis: ["Médico", "Enfermeiro", "Equipe multiprofissional", "Gestor"],
  sexos: ["Feminino", "Masculino", "Outro / não informado"],
  tiposCancer: ["Mama", "Pulmão", "Colorretal", "Próstata", "Estômago", "Colo do útero", "Cabeça e pescoço", "Hematológico", "Outro"],
  tratamentos: ["Quimioterapia", "Radioterapia", "Cirurgia", "Imunoterapia", "Hormonioterapia", "Sem tratamento modificador"],
  setores: ["Ambulatório", "Enfermaria", "Quimioterapia", "Radioterapia", "Urgência"]
};

/* ---------------------------------------------------------------------
   10. PACIENTES FICTÍCIOS DE DEMONSTRAÇÃO
   ---------------------------------------------------------------------
   Datas relativas ao dia de hoje ("diasAtras").
   Cada avaliação: itens, ecog, funcional {escala, valor}, esas, distress,
   problemas (lista de problemas do termômetro), obs.
   jornada: [status, diasAtras] na ordem de ETAPAS_JORNADA.
   --------------------------------------------------------------------- */
function esasDemo(dor, cansaco, sonolencia, nausea, apetite, faltaAr, depressao, ansiedade, bemEstar) {
  return { dor, cansaco, sonolencia, nausea, apetite, faltaAr, depressao, ansiedade, bemEstar };
}

const PACIENTES_DEMO = [
  {
    codigo: "DEMO-01 (M.A.S.)", idade: 67, sexo: "Feminino", tipoCancer: "Mama", estadiamento: "IV",
    diagnosticoDiasAtras: 900, tratamento: "Quimioterapia", setor: "Ambulatório", responsavel: "Dra. Ana Demo (fictícia)",
    avaliacoes: [
      { diasAtras: 120, perfil: "Médico", itens: ["D03-1"], ecog: 1, funcional: { escala: "KPS", valor: 80 },
        esas: esasDemo(4, 3, 1, 0, 2, 0, 1, 2, 3), distress: 3, problemas: ["fisicos"],
        obs: "Dor lombar controlada parcialmente com analgesia comum." },
      { diasAtras: 60, perfil: "Enfermeiro", itens: ["D01-1", "D03-1"], ecog: 2, funcional: { escala: "KPS", valor: 60 },
        esas: esasDemo(5, 5, 2, 1, 3, 1, 4, 5, 5), distress: 6, problemas: ["fisicos", "emocionais"],
        obs: "Progressão hepática na última imagem." },
      { diasAtras: 5, perfil: "Médico", itens: ["D01-1", "D01-3", "D01-7", "D02-2", "D03-1", "D03-7", "D05-2"], ecog: 3, funcional: { escala: "PPS", valor: 40 },
        esas: esasDemo(8, 7, 4, 2, 6, 3, 5, 6, 7), distress: 7, problemas: ["fisicos", "emocionais", "praticos"],
        obs: "Falha de 3ª linha. Dor apesar de morfina. Filha relata exaustão." }
    ],
    jornada: [["concluida", 900], ["andamento", 880], ["concluida", 120], ["concluida", 5], ["concluida", 3], ["andamento", 1], ["pendente", null], ["pendente", null]]
  },
  {
    codigo: "DEMO-02 (J.P.L.)", idade: 54, sexo: "Masculino", tipoCancer: "Pulmão", estadiamento: "IIIA",
    diagnosticoDiasAtras: 200, tratamento: "Imunoterapia", setor: "Quimioterapia", responsavel: "Dr. Bruno Demo (fictício)",
    avaliacoes: [
      { diasAtras: 50, perfil: "Médico", itens: ["D03-2"], ecog: 1, funcional: null,
        esas: esasDemo(0, 3, 1, 0, 1, 5, 1, 2, 2), distress: 2, problemas: [],
        obs: "Dispneia aos médios esforços." },
      { diasAtras: 20, perfil: "Equipe multiprofissional", itens: ["D03-2", "D09-1", "D10-1"], ecog: 1, funcional: { escala: "KPS", valor: 80 },
        esas: null, distress: 3, problemas: ["fisicos"],
        obs: "Internação por pneumonite, já resolvida." }
    ],
    jornada: [["concluida", 200], ["andamento", 190], ["concluida", 50], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null]]
  },
  {
    codigo: "DEMO-03 (R.S.T.)", idade: 72, sexo: "Masculino", tipoCancer: "Próstata", estadiamento: "III",
    diagnosticoDiasAtras: 1500, tratamento: "Hormonioterapia", setor: "Ambulatório", responsavel: "Dr. Carlos Demo (fictício)",
    avaliacoes: [
      { diasAtras: 200, perfil: "Médico", itens: ["D09-1"], ecog: 0, funcional: null, esas: null, distress: 1, problemas: [],
        obs: "Diabetes e hipertensão compensados." },
      { diasAtras: 110, perfil: "Enfermeiro", itens: ["D06-2", "D09-1"], ecog: 1, funcional: null, esas: null, distress: 3, problemas: ["espirituais"],
        obs: "Relata questionamentos sobre o sentido da doença." }
    ],
    jornada: [["concluida", 1500], ["andamento", 1400], ["concluida", 200], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null]]
  },
  {
    codigo: "DEMO-04 (C.M.R.)", idade: 45, sexo: "Feminino", tipoCancer: "Colo do útero", estadiamento: "IIIC",
    diagnosticoDiasAtras: 300, tratamento: "Radioterapia", setor: "Radioterapia", responsavel: "Enf. Débora Demo (fictícia)",
    avaliacoes: [
      { diasAtras: 70, perfil: "Enfermeiro", itens: ["D04-1"], ecog: 1, funcional: null, esas: null, distress: 5, problemas: ["emocionais"],
        obs: "Ansiedade importante antes das sessões." },
      { diasAtras: 45, perfil: "Equipe multiprofissional", itens: ["D03-1", "D04-1", "D05-1"], ecog: 1, funcional: { escala: "KPS", valor: 70 },
        esas: esasDemo(5, 4, 2, 1, 2, 0, 3, 6, 5), distress: 6, problemas: ["emocionais", "sociais", "praticos"],
        obs: "Mora sozinha, sem rede de apoio. Dor pélvica." }
    ],
    jornada: [["concluida", 300], ["andamento", 100], ["concluida", 70], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null]]
  },
  {
    codigo: "DEMO-05 (A.F.N.)", idade: 61, sexo: "Masculino", tipoCancer: "Colorretal", estadiamento: "IV",
    diagnosticoDiasAtras: 400, tratamento: "Quimioterapia", setor: "Enfermaria", responsavel: "Dra. Elisa Demo (fictícia)",
    avaliacoes: [
      { diasAtras: 90, perfil: "Médico", itens: ["D03-1"], ecog: 1, funcional: null, esas: null, distress: 2, problemas: [],
        obs: "Dor abdominal leve." },
      { diasAtras: 40, perfil: "Médico", itens: ["D02-1", "D03-1"], ecog: 2, funcional: { escala: "KPS", valor: 60 }, esas: null, distress: 3, problemas: ["fisicos"],
        obs: "Perda de autonomia progressiva." },
      { diasAtras: 15, perfil: "Equipe multiprofissional", itens: ["D02-1", "D03-1", "D07-1", "D08-3"], ecog: 2, funcional: { escala: "KPS", valor: 60 },
        esas: esasDemo(4, 6, 3, 2, 5, 1, 2, 3, 5), distress: 3, problemas: ["fisicos", "praticos"],
        obs: "Equipe percebe necessidade de CP; família pede conversa sobre prognóstico." }
    ],
    jornada: [["concluida", 400], ["andamento", 380], ["concluida", 90], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null], ["pendente", null]]
  },
  {
    codigo: "DEMO-06 (L.B.O.)", idade: 78, sexo: "Feminino", tipoCancer: "Estômago", estadiamento: "IV",
    diagnosticoDiasAtras: 700, tratamento: "Sem tratamento modificador", setor: "Enfermaria", responsavel: "Dr. Fábio Demo (fictício)",
    avaliacoes: [
      { diasAtras: 30, perfil: "Médico", itens: ["D01-4", "D09-4"], ecog: 2, funcional: { escala: "PPS", valor: 60 }, esas: null, distress: 3, problemas: [],
        obs: "Paciente frágil para nova linha. Perda de 8 kg." },
      { diasAtras: 12, perfil: "Médico", itens: ["D01-4", "D01-6", "D08-2", "D08-4", "D09-4", "D09-5", "D10-1"], ecog: 4, funcional: { escala: "PPS", valor: 30 },
        esas: esasDemo(3, 6, 5, 2, 6, 2, 3, 4, 6), distress: 5, problemas: ["fisicos", "emocionais"],
        obs: "Acamada. Família solicita CP e deseja priorizar conforto." }
    ],
    jornada: [["concluida", 700], ["concluida", 40], ["concluida", 30], ["concluida", 12], ["andamento", null], ["pendente", null], ["pendente", null], ["pendente", null]]
  },
  {
    codigo: "DEMO-07 (P.H.C.)", idade: 58, sexo: "Masculino", tipoCancer: "Cabeça e pescoço", estadiamento: "IVA",
    diagnosticoDiasAtras: 500, tratamento: "Radioterapia", setor: "Radioterapia", responsavel: "Dra. Gabriela Demo (fictícia)",
    avaliacoes: [
      { diasAtras: 100, perfil: "Médico", itens: ["D03-4", "D09-4"], ecog: 1, funcional: null, esas: null, distress: 3, problemas: ["fisicos"],
        obs: "Odinofagia e perda de peso." },
      { diasAtras: 55, perfil: "Equipe multiprofissional", itens: ["D03-4", "D05-3", "D09-4"], ecog: 1, funcional: null, esas: null, distress: 3, problemas: ["praticos"],
        obs: "Dificuldade de transporte para as sessões." },
      { diasAtras: 25, perfil: "Enfermeiro", itens: ["D03-4", "D05-3", "D09-4"], ecog: 2, funcional: { escala: "KPS", valor: 70 }, esas: null, distress: 7, problemas: ["emocionais", "praticos"],
        obs: "Distress elevado." },
      { diasAtras: 3, perfil: "Médico", itens: ["D01-1", "D03-4", "D05-3", "D05-4", "D09-4", "D09-5", "D10-2"], ecog: 2, funcional: { escala: "KPS", valor: 60 },
        esas: esasDemo(6, 6, 3, 3, 8, 2, 5, 6, 7), distress: 7, problemas: ["fisicos", "emocionais", "praticos"],
        obs: "Recidiva local. Três idas à urgência no mês. Gastos com transporte comprometem a renda." }
    ],
    jornada: [["concluida", 500], ["andamento", 120], ["concluida", 100], ["concluida", 3], ["concluida", 1], ["pendente", null], ["pendente", null], ["pendente", null]]
  },
  {
    codigo: "DEMO-08 (V.L.S.)", idade: 39, sexo: "Feminino", tipoCancer: "Hematológico", estadiamento: "Não se aplica",
    diagnosticoDiasAtras: 60, tratamento: "Quimioterapia", setor: "Urgência", responsavel: "Dr. Hugo Demo (fictício)",
    avaliacoes: [
      { diasAtras: 35, perfil: "Médico", itens: ["D10-3"], ecog: 1, funcional: null, esas: null, distress: 3, problemas: [],
        obs: "Neutropenia febril tratada." },
      { diasAtras: 5, perfil: "Equipe multiprofissional", itens: ["D08-1", "D10-3"], ecog: 1, funcional: { escala: "KPS", valor: 80 }, esas: null, distress: 3, problemas: ["emocionais"],
        obs: "Paciente solicita acompanhamento para controle de sintomas e qualidade de vida." }
    ],
    jornada: [["concluida", 60], ["andamento", 55], ["concluida", 35], ["concluida", 5], ["concluida", 4], ["concluida", 2], ["andamento", 2], ["pendente", null]]
  }
];
