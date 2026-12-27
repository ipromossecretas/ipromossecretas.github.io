// Leitura do export do WhatsApp e números da conversa. Roda 100% no navegador.
const LINHA = /^\u200e?\[?(\d{1,2})\/(\d{1,2})\/(\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\]?\s*(?:-\s)?(.*)$/;

// Telegram (result.json) e Instagram/Messenger (message_1.json)
function lerJson(d) {
  const latin = s => { try { return decodeURIComponent(escape(s)); } catch { return s; } }; // a Meta exporta acentos quebrados
  return (d.messages || []).map(m => m.sender_name
    ? { autor: latin(m.sender_name), texto: latin(m.content || '<mídia>'), data: new Date(m.timestamp_ms) }
    : m.type === 'message' && m.from
      ? { autor: m.from, texto: [].concat(m.text).map(t => t.text ?? t).join('') || '<mídia>', data: new Date(m.date) }
      : null).filter(Boolean).sort((a, b) => a.data - b.data);
}

function lerConversa(texto) {
  if (texto.trimStart().startsWith('{')) { try { return lerJson(JSON.parse(texto)); } catch { return []; } }
  const brutas = [];
  let atual = null;
  for (const linha of texto.replace(/\r/g, '').replace(/[\u200e\u200f]/g, '').split('\n')) {
    const m = linha.match(LINHA);
    if (!m) { if (atual) atual.texto += '\n' + linha; continue; }
    const resto = m[8], corte = resto.indexOf(': ');
    if (corte < 1) { atual = null; continue; } // aviso do sistema
    brutas.push(atual = { p: [+m[1], +m[2], +m[3]], h: +m[4], min: +m[5], ampm: m[7], autor: resto.slice(0, corte), texto: resto.slice(corte + 2) });
  }
  // dia/mês é o padrão no Brasil; só inverte se o arquivo provar o contrário
  const mesPrimeiro = brutas.some(b => b.p[1] > 12) && !brutas.some(b => b.p[0] > 12);
  return brutas.map(b => {
    const [a, c, ano] = b.p;
    let h = b.h;
    if (b.ampm) { h %= 12; if (/^p/i.test(b.ampm)) h += 12; }
    return { autor: b.autor, texto: b.texto.trim(), data: new Date(ano < 100 ? 2000 + ano : ano, (mesPrimeiro ? a : c) - 1, mesPrimeiro ? c : a, h, b.min) };
  });
}

const mediana = v => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

function calcular(msgs) {
  const porAutor = new Map();
  const de = n => porAutor.get(n) || porAutor.set(n, { nome: n, msgs: 0, letras: 0, perguntas: 0, carinho: 0, inicios: 0, respostas: [], meses: {} }).get(n);
  let anterior = null;
  for (const m of msgs) {
    const p = de(m.autor);
    p.msgs++;
    p.letras += m.texto.length;
    if (m.texto.includes('?')) p.perguntas++;
    if (/❤|😍|🥰|😘|💕|💖|saudade|te amo|linda|lindo|meu amor/i.test(m.texto)) p.carinho++;
    const mes = m.data.getFullYear() + '-' + String(m.data.getMonth() + 1).padStart(2, '0');
    p.meses[mes] = (p.meses[mes] || 0) + 1;
    const min = anterior ? (m.data - anterior.data) / 60000 : Infinity;
    if (min > 360) p.inicios++;                                  // 6h de silêncio = conversa nova
    else if (anterior.autor !== m.autor) p.respostas.push(min);
    anterior = m;
  }
  const inicios = [...porAutor.values()].reduce((s, p) => s + p.inicios, 0);
  return [...porAutor.values()].sort((a, b) => b.msgs - a.msgs).map(p => ({
    nome: p.nome, mensagens: p.msgs,
    parte: Math.round(100 * p.msgs / msgs.length),
    tamanho: Math.round(p.letras / p.msgs),
    perguntas: Math.round(100 * p.perguntas / p.msgs),
    carinho: Math.round(100 * p.carinho / p.msgs),
    iniciou: inicios ? Math.round(100 * p.inicios / inicios) : 0,
    resposta: mediana(p.respostas),
    meses: p.meses,
  }));
}

// Veredito grátis: só compara números, sem IA.
function previa(pessoas) {
  if (pessoas.length !== 2) return `São ${pessoas.length} pessoas. ${pessoas[0].nome} é quem mais fala (${pessoas[0].parte}% das mensagens).`;
  const [a, b] = pessoas;
  const pontos = p => p.iniciou + p.parte + Math.min(p.perguntas * 2, 100) + Math.min(p.tamanho, 100);
  const [mais, menos] = pontos(a) >= pontos(b) ? [a, b] : [b, a];
  const dif = pontos(mais) - pontos(menos);
  if (dif < 30) return 'Pelos números, está equilibrado. Se tem algo estranho, está no que foi dito, e não em quanto.';
  return `Pelos números, ${mais.nome} está puxando mais essa conversa do que ${menos.nome}${dif > 90 ? ', e a diferença é grande' : ''}.`;
}

// Troca nomes, telefones, e-mails, CPFs e links antes de qualquer texto sair do aparelho.
function anonimizar(msgs, nomes) {
  const rotulo = new Map(nomes.map((n, i) => [n, 'Pessoa ' + String.fromCharCode(65 + i)]));
  const partes = nomes.flatMap(n => [n, ...n.split(/\s+/)].filter(x => x.length > 2).map(x => [x, rotulo.get(n)])).sort((a, b) => b[0].length - a[0].length);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return msgs.map(m => {
    let t = m.texto.replace(/https?:\/\/\S+/g, '[link]').replace(/\S+@\S+\.\S+/g, '[email]')
      .replace(/\d{3}\.?\d{3}\.?\d{3}-\d{2}/g, '[cpf]').replace(/\+?\d[\d\s().-]{7,}\d/g, '[número]');
    for (const [x, r] of partes) t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${esc(x)}(?![\\p{L}\\p{N}])`, 'giu'), r);
    const d = m.data, z = n => String(n).padStart(2, '0');
    return `[${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}] ${rotulo.get(m.autor)}: ${t}`;
  });
}

// Fica com as mensagens mais recentes que cabem no limite e informa quantas entraram.
function recorte(linhas, limite = 600000) {
  let total = 0, i = linhas.length;
  while (i > 0 && total + linhas[i - 1].length + 1 <= limite) total += linhas[--i].length + 1;
  return { texto: linhas.slice(i).join('\n'), usadas: linhas.length - i, total: linhas.length };
}

if (typeof module !== 'undefined') module.exports = { lerConversa, calcular, previa, anonimizar, recorte };
