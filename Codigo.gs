/**
 * CARTÃO FIDELIDADE (Google Apps Script)
 *
 * Sistema de fidelidade para uma loja de doces: o cliente consulta os
 * pontos pelo telefone ou pelo código do cartão, e a loja gerencia
 * clientes, pontos e trocas de prêmio em uma área administrativa.
 *
 * A senha do administrador NÃO fica no código. Defina a propriedade de
 * script SENHA_ADMIN em Configurações do projeto > Propriedades do script.
 */

const CONFIG = {
  nomeLoja: 'Nome da Loja',
  fuso: 'America/Sao_Paulo',
  premios: [
    { nome: 'Prêmio 1', custo: 15 },
    { nome: 'Prêmio 2', custo: 30 },
    { nome: 'Prêmio 3', custo: 45 }
  ]
};

/* ---------- planilha de dados ---------- */

// Cria a planilha na primeira execução e guarda o ID nas propriedades.
function planilha() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('ID_PLANILHA');
  if (!id) {
    const ss = SpreadsheetApp.create('Cartão Fidelidade - ' + CONFIG.nomeLoja);
    id = ss.getId();
    props.setProperty('ID_PLANILHA', id);
    const clientes = ss.getSheets()[0];
    clientes.setName('Clientes');
    clientes.getRange('A:A').setNumberFormat('@');
    clientes.getRange('C:C').setNumberFormat('@');
    clientes.appendRow(['Telefone', 'Nome', 'Cartão', 'Pontos']);
    const trocas = ss.insertSheet('Trocas');
    trocas.getRange('A:A').setNumberFormat('@');
    trocas.getRange('B:B').setNumberFormat('@');
    trocas.appendRow(['Data', 'Telefone', 'Nome', 'Prêmio', 'Pontos descontados']);
  }
  return SpreadsheetApp.openById(id);
}

// Execute uma vez para criar a planilha de dados.
function setup() { planilha(); }

function abaClientes() { return planilha().getSheetByName('Clientes'); }
function abaTrocas() { return planilha().getSheetByName('Trocas'); }
function soDigitos(x) { return String(x).replace(/\D/g, ''); }

function clientes() {
  return abaClientes().getDataRange().getValues().slice(1).map(function (l, i) {
    return {
      linha: i + 2,
      tel: soDigitos(l[0]),
      nome: String(l[1]),
      cartao: String(l[2]),
      pontos: Number(l[3]) || 0
    };
  });
}

function autenticar(senha) {
  const esperada = PropertiesService.getScriptProperties().getProperty('SENHA_ADMIN');
  if (!esperada) throw new Error('Defina a propriedade SENHA_ADMIN nas configurações do projeto');
  if (senha !== esperada) throw new Error('Senha incorreta');
}

/* ---------- consulta pública ---------- */

function consultar(valor) {
  const digitos = soDigitos(valor);
  const texto = String(valor).trim().toLowerCase();
  const cliente = clientes().find(function (c) {
    return (digitos.length >= 8 && c.tel === digitos) ||
      (c.cartao && c.cartao.toLowerCase() === texto);
  });
  return cliente ? { nome: cliente.nome, pontos: cliente.pontos } : null;
}

/* ---------- administração ---------- */

function ultimasTrocas() {
  const mapa = {};
  abaTrocas().getDataRange().getDisplayValues().slice(1).forEach(function (l) {
    const tel = soDigitos(l[1]);
    (mapa[tel] = mapa[tel] || []).push(l[3] + ' ' + String(l[0]).slice(0, 5));
  });
  return mapa;
}

function admListar(senha) {
  autenticar(senha);
  const trocas = ultimasTrocas();
  return clientes().map(function (c) {
    c.trocas = (trocas[c.tel] || []).slice(-3).join(' · ');
    return c;
  });
}

function admCadastrar(senha, nome, tel, cartao) {
  autenticar(senha);
  tel = soDigitos(tel);
  cartao = String(cartao || '').trim();
  if (!nome || tel.length < 8) throw new Error('Informe nome e telefone com DDD');
  const lista = clientes();
  if (lista.some(function (c) { return c.tel === tel; })) {
    throw new Error('Telefone já cadastrado');
  }
  if (cartao && lista.some(function (c) {
    return c.cartao.toLowerCase() === cartao.toLowerCase();
  })) {
    throw new Error('Código de cartão já cadastrado');
  }
  abaClientes().appendRow([tel, nome, cartao, 0]);
}

// Executa uma alteração de pontos com trava, para evitar conflito
// quando duas pessoas usam a área administrativa ao mesmo tempo.
function alterarCliente(senha, tel, fn) {
  autenticar(senha);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cliente = clientes().find(function (c) { return c.tel === soDigitos(tel); });
    if (!cliente) throw new Error('Cliente não encontrado');
    fn(cliente, abaClientes());
  } finally {
    lock.releaseLock();
  }
}

function admPontos(senha, tel, delta) {
  if (delta !== 1 && delta !== -1) throw new Error('Variação de pontos inválida');
  alterarCliente(senha, tel, function (cliente, aba) {
    aba.getRange(cliente.linha, 4).setValue(Math.max(0, cliente.pontos + delta));
  });
}

function admTrocar(senha, tel, indicePremio) {
  alterarCliente(senha, tel, function (cliente, aba) {
    const premio = CONFIG.premios[indicePremio];
    if (!premio) throw new Error('Prêmio inválido');
    if (cliente.pontos < premio.custo) throw new Error('Saldo insuficiente');
    aba.getRange(cliente.linha, 4).setValue(cliente.pontos - premio.custo);
    const data = Utilities.formatDate(new Date(), CONFIG.fuso, 'dd/MM/yyyy HH:mm');
    abaTrocas().appendRow([data, cliente.tel, cliente.nome, premio.nome, premio.custo]);
  });
}

/* ---------- página ---------- */

function doGet() {
  const template = HtmlService.createTemplateFromFile('Index');
  template.CONFIG = CONFIG;
  return template.evaluate()
    .setTitle('Cartão Fidelidade - ' + CONFIG.nomeLoja)
    .addMetaTag('viewport', 'width=device-width,initial-scale=1');
}
