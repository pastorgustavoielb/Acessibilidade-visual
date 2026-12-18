// Funções compartilhadas entre a página de preparação e a de leitura.

// ---------- Interpretação do texto da liturgia ----------
// Regras:
//  - Linhas com apenas "---" separam slides.
//  - Se não houver "---", cada bloco separado por linha em branco vira um slide.
//  - Linha começando com "#" é um título de seção (ex.: "# Confissão de pecados").
//  - "P:", "C:", "L:", "T:", "Todos:" marcam quem fala.
function interpretarLiturgia(texto) {
  const limpo = texto.replace(/\r\n?/g, "\n").trim();
  if (!limpo) return [];
  const blocos = /^\s*-{3,}\s*$/m.test(limpo)
    ? limpo.split(/^\s*-{3,}\s*$/m)
    : limpo.split(/\n\s*\n/);
  return blocos.map((b) => b.trim()).filter(Boolean);
}

// ---------- Codificação da liturgia no link ----------
function bytesParaBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlParaBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function transformar(bytes, stream) {
  const resp = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await resp.arrayBuffer());
}

async function codificarLiturgia(dados) {
  const json = new TextEncoder().encode(JSON.stringify(dados));
  if (typeof CompressionStream !== "undefined") {
    const z = await transformar(json, new CompressionStream("gzip"));
    return "z" + bytesParaBase64Url(z);
  }
  return "j" + bytesParaBase64Url(json);
}

async function decodificarLiturgia(codigo) {
  const tipo = codigo[0];
  let bytes = base64UrlParaBytes(codigo.slice(1));
  if (tipo === "z") bytes = await transformar(bytes, new DecompressionStream("gzip"));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// ---------- Leitura de arquivos .pptx (sem bibliotecas externas) ----------
async function lerZip(buffer) {
  const dv = new DataView(buffer);
  const u8 = new Uint8Array(buffer);
  let fim = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { fim = i; break; }
  }
  if (fim < 0) throw new Error("Arquivo não parece ser um .pptx válido.");
  const total = dv.getUint16(fim + 10, true);
  let p = dv.getUint32(fim + 16, true);
  const arquivos = {};
  const dec = new TextDecoder();
  for (let n = 0; n < total; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const metodo = dv.getUint16(p + 10, true);
    const tamComp = dv.getUint32(p + 20, true);
    const tamNome = dv.getUint16(p + 28, true);
    const tamExtra = dv.getUint16(p + 30, true);
    const tamCom = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const nome = dec.decode(u8.subarray(p + 46, p + 46 + tamNome));
    arquivos[nome] = { metodo, tamComp, local };
    p += 46 + tamNome + tamExtra + tamCom;
  }
  return {
    nomes: Object.keys(arquivos),
    async texto(nome) {
      const a = arquivos[nome];
      if (!a) return null;
      const ini = a.local + 30 + dv.getUint16(a.local + 26, true) + dv.getUint16(a.local + 28, true);
      let dados = u8.subarray(ini, ini + a.tamComp);
      if (a.metodo === 8) dados = await transformar(dados, new DecompressionStream("deflate-raw"));
      return dec.decode(dados);
    },
  };
}

async function extrairTextoPptx(buffer) {
  const zip = await lerZip(buffer);
  const slides = zip.nomes
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));
  const parser = new DOMParser();
  const A = "http://schemas.openxmlformats.org/drawingml/2006/main";
  const P = "http://schemas.openxmlformats.org/presentationml/2006/main";
  const resultado = [];
  for (const nome of slides) {
    const xml = parser.parseFromString(await zip.texto(nome), "application/xml");
    const linhas = [];
    // Percorre as caixas de texto; a caixa de título do slide vira "# Título".
    const caixas = [...xml.getElementsByTagNameNS(P, "sp")];
    for (const caixa of caixas.length ? caixas : [xml.documentElement]) {
      const ph = caixa.getElementsByTagNameNS(P, "ph")[0];
      const ehTitulo = ph && /^(title|ctrTitle)$/.test(ph.getAttribute("type") || "");
      const partes = [];
      for (const par of caixa.getElementsByTagNameNS(A, "p")) {
        let linha = "";
        for (const no of par.getElementsByTagNameNS(A, "*")) {
          if (no.localName === "t") linha += no.textContent;
          else if (no.localName === "br") linha += "\n";
        }
        partes.push(linha);
      }
      const t = partes.join("\n").trim();
      if (!t) continue;
      linhas.push(ehTitulo ? "# " + t.replace(/\s*\n\s*/g, " ") : t);
    }
    const texto = linhas.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    if (texto) resultado.push(texto);
  }
  return resultado;
}
