# Arquitetura da solução

A aplicação foi dividida em partes pequenas para facilitar a leitura e a manutenção:

- **Rotas:** recebem as requisições HTTP.
- **Controller:** valida a entrada e monta a resposta da API.
- **Schema:** define os campos aceitos e o formato de saída.
- **Prompt:** reúne as regras de classificação usadas pela IA.
- **Serviço Gemini:** envia o prompt à Gemini Developer API e trata falhas de conexão, autenticação e limite de requisições.
- **Serviço de classificação:** interpreta e valida o JSON retornado pelo modelo.
- **n8n:** recebe a mensagem por webhook, chama a API e encaminha o resultado para uma fila lógica.

## Caminho de uma mensagem

```mermaid
sequenceDiagram
    participant C as Cliente ou sistema de origem
    participant N as n8n
    participant A as API Express
    participant G as Gemini API
    C->>N: POST /webhook/triagem-mensagens
    N->>N: Organiza os campos recebidos
    N->>A: POST /api/v1/messages/classify
    A->>A: Valida a entrada
    A->>G: Envia mensagem e prompt estruturado
    G-->>A: Classificação em JSON
    A->>A: Valida o JSON de saída
    A-->>N: Categoria, prioridade e setor
    N->>N: Seleciona a fila do setor
    N-->>C: Resultado do encaminhamento
```

## Contrato da classificação

| Campo | Valores ou finalidade |
|---|---|
| `category` | `duvida`, `reclamacao`, `solicitacao`, `elogio`, `outro` |
| `priority` | `baixa`, `media`, `alta`, `urgente` |
| `department` | `atendimento`, `financeiro`, `suporte`, `comercial`, `logistica`, `gestao` |
| `sentiment` | `positivo`, `neutro`, `negativo` |
| `summary` | Resumo objetivo da mensagem |
| `suggestedReply` | Sugestão de resposta, sem afirmar que a demanda foi resolvida |
| `confidence` | Confiança estimada entre 0 e 1 |
| `requiresHuman` | Indica quando uma pessoa deve revisar o caso |
| `tags` | Até oito palavras-chave |

A classificação é uma sugestão automatizada. Casos urgentes, do setor de gestão ou com confiança abaixo de 0,55 são marcados para revisão humana por uma regra adicional na API.
