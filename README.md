# Cartão Fidelidade

Em um programa de fidelidade de uma loja de doces, o cliente precisa saber
quantos pontos tem e quanto falta para ganhar um prêmio. No balcão, a loja
precisa registrar os pontos e acompanhar as trocas.

O cliente consulta o saldo pelo telefone ou pelo código do cartão, sem depender
do balcão para saber seu progresso. A loja cadastra clientes, ajusta os pontos
e registra as trocas em uma área administrativa, com histórico de resgates.

O projeto usa Google Apps Script para servir a aplicação web e Google Sheets
para armazenar os dados.

> Versão de portfólio: nome da loja, prêmios e senha são configuráveis.
> Nenhum dado real de cliente faz parte deste repositório.

## Telas

| Consulta do cliente | Área administrativa |
| --- | --- |
| ![Consulta de pontos](docs/consulta.png) | ![Área administrativa](docs/admin.png) |

*Prints com dados fictícios.*

## O que ele faz

**Consulta do cliente**
- Busca por telefone ou código do cartão
- Saldo de pontos e barra de progresso até o próximo prêmio
- Lista de prêmios e quantos pontos faltam para cada um

**Área administrativa (com senha)**
- Cadastro de cliente: nome, telefone e código do cartão (opcional)
- Busca e filtro de clientes por nome, telefone ou cartão
- Lançar e retirar pontos
- Registrar troca de prêmio, com desconto dos pontos e histórico da troca

**Dados**
- Planilha do Google criada automaticamente na primeira execução, com as
  abas `Clientes` e `Trocas`
- O ID da planilha fica nas propriedades do script, não no código

## Tecnologias

Google Apps Script puro, sem bibliotecas externas:

- `HtmlService` — página web (HTML, CSS e JavaScript vanilla, mobile-first)
- `SpreadsheetApp` — planilha como banco de dados
- `PropertiesService` — configuração e ID da planilha
- `LockService` — evita conflito em alterações simultâneas
- `google.script.run` — comunicação entre a página e o servidor

## Configuração

No topo do código ficam as configurações da loja:

```js
const CONFIG = {
  nomeLoja: 'Nome da Loja',
  premios: [
    { pontos: 15, nome: 'Prêmio 1' },
    { pontos: 30, nome: 'Prêmio 2' },
    { pontos: 45, nome: 'Prêmio 3' },
  ],
};
```

A senha do administrador **não** fica no código: ela é lida das propriedades
do script (`PropertiesService`), então cada loja define a sua sem expor nada
no repositório.

## Como implantar

1. Crie um projeto em [script.google.com](https://script.google.com).
2. Cole `Codigo.gs` no arquivo de código e crie um arquivo HTML chamado `Index` com o conteúdo de `Index.html`. Ajuste `CONFIG` (nome da loja e prêmios) no topo do código.
3. Em Configurações do projeto > Propriedades do script, crie a propriedade `SENHA_ADMIN` com a senha da loja.
4. Execute a função de setup uma vez para criar a planilha de dados.
5. Implante como aplicativo da web e compartilhe o link com a loja.

## Limitações conhecidas

- A consulta pública por telefone mostra nome e saldo de quem souber o
  número. Para uma loja pequena foi uma troca consciente por simplicidade;
  em escala maior, o ideal é exigir o código do cartão ou um PIN.
- A senha do admin é simples e sem limite de tentativas — adequada para o
  balcão, não para um sistema exposto a público amplo.
- A planilha inteira é lida a cada chamada: funciona bem para uma loja
  pequena, mas não é um banco de dados para milhares de clientes.
