# Triagem Inteligente de Mensagens

Projeto desenvolvido para o desafio técnico **KODIE — IA e Automação**. A proposta é reduzir o trabalho manual de leitura e encaminhamento de mensagens recebidas por uma pequena empresa.

## 1. Apresentação da ideia

Em empresas que recebem mensagens por diferentes canais, dúvidas, reclamações e pedidos acabam chegando misturados. Alguém precisa ler cada mensagem, entender o assunto e decidir quem deve atender. A ideia deste projeto surgiu desse processo: usar IA para fazer uma primeira leitura e deixar o encaminhamento mais organizado.

## 2. Problema escolhido

Foi escolhido o caso **4.1 — Classificação de Mensagens** do desafio. O problema é a falta de um processo padronizado para identificar o assunto de cada contato e encaminhá-lo ao setor responsável.

## 3. Solução proposta

A API recebe a mensagem e, opcionalmente, os dados do cliente. Um prompt orienta o modelo de IA a identificar categoria, prioridade, setor e sentimento, além de produzir um resumo e uma sugestão de resposta. Antes de devolver o resultado, a aplicação valida o JSON com um schema. O n8n recebe as mensagens por webhook, chama a API e seleciona uma fila lógica conforme o setor identificado.

A classificação apoia a equipe, mas não substitui a análise humana. Casos urgentes, do setor de gestão ou com confiança abaixo de 0,55 são encaminhados para revisão humana por uma regra adicional na API.

## 4. Tecnologias utilizadas

- Node.js 22 e Express 4 para a API.
- Gemini Developer API, usando o modelo `gemini-3.1-flash-lite` para interpretar as mensagens.
- Validação de dados com schemas explícitos na própria aplicação.
- n8n para receber mensagens e automatizar o encaminhamento.
- Docker Compose para iniciar a API e o n8n no mesmo ambiente.
- Node.js Test Runner para os testes automatizados.

## 5. Funcionamento do sistema

```text
Mensagem recebida
       |
       v
Webhook do n8n
       |
       v
Preparação dos campos
       |
       v
API Express -----> Gemini API / gemini-3.1-flash-lite
       |                    |
       |<---- JSON validado -|
       v
Switch do n8n (setor)
       |
       v
Fila lógica + resposta do webhook
```

### Classificações possíveis

| Campo | Opções |
|---|---|
| Categoria | `duvida`, `reclamacao`, `solicitacao`, `elogio`, `outro` |
| Prioridade | `baixa`, `media`, `alta`, `urgente` |
| Setor | `atendimento`, `financeiro`, `suporte`, `comercial`, `logistica`, `gestao` |
| Sentimento | `positivo`, `neutro`, `negativo` |

A resposta também inclui `summary`, `suggestedReply`, `confidence`, `requiresHuman` e `tags`.

### Endpoint principal

`POST /api/v1/messages/classify`

Exemplo de entrada:

```json
{
  "message": "Meu pedido está atrasado e ainda não recebi uma previsão.",
  "customer": {
    "name": "Maria",
    "email": "maria@example.com"
  },
  "source": "site"
}
```

Exemplo de resposta (ilustrativo; a classificação real depende da mensagem enviada ao modelo):

```json
{
  "success": true,
  "requestId": "identificador-da-requisicao",
  "data": {
    "category": "reclamacao",
    "priority": "alta",
    "department": "logistica",
    "sentiment": "negativo",
    "summary": "Cliente relata atraso no pedido e falta de previsão de entrega.",
    "suggestedReply": "Vamos verificar o status do pedido e buscar uma atualização para você.",
    "confidence": 0.91,
    "requiresHuman": false,
    "tags": ["pedido", "atraso", "entrega"]
  }
}
```

## 6. Como executar

### Requisitos

- Node.js 22 ou superior e npm; ou Docker com Docker Compose.
- Uma chave da Gemini API criada no Google AI Studio para executar classificações reais. O modelo padrão é `gemini-3.1-flash-lite`; a disponibilidade e os limites gratuitos dependem do projeto e da cota exibida no AI Studio.

### Execução local

1. Clone o repositório e entre na pasta do projeto.
2. Instale as dependências:

   ```bash
   npm install
   ```

3. Copie `.env.example` para `.env` e preencha `GEMINI_API_KEY`.
4. Inicie a API:

   ```bash
   npm start
   ```

5. A API ficará disponível em `http://localhost:3000`.

Teste de saúde:

```bash
curl http://localhost:3000/health
```

Teste de classificação:

```bash
curl -X POST http://localhost:3000/api/v1/messages/classify \
  -H "Content-Type: application/json" \
  -d '{"message":"Meu pedido está atrasado e preciso de uma previsão de entrega.","source":"teste"}'
```

Sem `GEMINI_API_KEY`, a API inicia e o endpoint `/health` informa que a IA não está configurada. A rota de classificação retorna HTTP 503 até que a chave seja adicionada.

### Execução com Docker Compose

1. Copie `.env.example` para `.env`.
2. Informe a chave `GEMINI_API_KEY` e altere `N8N_ENCRYPTION_KEY` para uma chave aleatória própria.
3. Inicie os serviços:

   ```bash
   docker compose up --build -d
   ```

4. API: `http://localhost:3000/health`.
5. n8n: `http://localhost:5678`.
6. Importe `n8n/workflows/classificacao-mensagens.json` no n8n, salve e ative o fluxo.

Para encerrar:

```bash
docker compose down
```

Para encerrar e remover também os dados persistidos do n8n:

```bash
docker compose down -v
```

O último comando apaga o volume local do n8n. Use-o somente se quiser reiniciar o ambiente do zero.

## 7. Testes

Execute:

```bash
npm test
```

Os testes verificam a validação dos campos de entrada, o contrato JSON esperado e a montagem da requisição para o Gemini usando uma resposta simulada. Eles não chamam a API externa, não consomem cota e não dependem de uma chave real.

## 8. Fluxo de automação e documentação visual

O fluxo exportado está em `n8n/workflows/classificacao-mensagens.json`. As instruções de importação e execução estão em [`docs/n8n.md`](docs/n8n.md). A lista de capturas exigidas está em [`docs/evidencias/README.md`](docs/evidencias/README.md).

As capturas de tela precisam ser feitas no ambiente n8n depois de uma execução real. O repositório não apresenta imagens simuladas como evidência.

## 9. Estrutura do projeto

```text
.
├── .github/workflows/ci.yml
├── docs/
│   ├── arquitetura.md
│   ├── n8n.md
│   └── evidencias/README.md
├── n8n/workflows/classificacao-mensagens.json
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── prompts/
│   ├── routes/
│   ├── schemas/
│   ├── services/
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## 10. Segurança e limites

- Chaves ficam em variáveis de ambiente; o arquivo `.env` não deve ser enviado ao GitHub.
- No nível gratuito do Gemini, consulte as condições de uso e privacidade do Google antes de enviar dados. Para demonstrações, use mensagens fictícias e não inclua dados pessoais reais de clientes.
- O endpoint aceita JSON com limite de tamanho e valida os campos antes de chamar a IA.
- A resposta do modelo também é validada antes de ser entregue ao n8n.
- A classificação é assistiva. A equipe deve revisar casos sensíveis, urgentes ou de baixa confiança.
- O fluxo encaminha para filas lógicas no próprio n8n. Integrações com e-mail, WhatsApp ou sistemas internos podem ser adicionadas depois, conforme as credenciais e os canais disponíveis.

## 11. Referências do desafio

A solução atende ao caso 4.1 e contempla os itens obrigatórios do enunciado: API Express, integração com IA, prompt estruturado, resposta JSON, fluxo n8n, integração API-automação, README e exportação do workflow. Docker Compose foi incluído como diferencial opcional.
