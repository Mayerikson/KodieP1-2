# Fluxo n8n

O arquivo importável está em `n8n/workflows/classificacao-mensagens.json`.

## O que o fluxo faz

1. Recebe uma mensagem pelo node **Receber mensagem** (Webhook).
2. Organiza mensagem, dados do cliente e origem em **Preparar entrada** (Edit Fields).
3. Envia os dados para a API no node **Classificar mensagem** (HTTP Request).
4. Usa **Separar por setor** (Switch) para identificar o departamento retornado pela API.
5. Define a fila lógica correspondente: Atendimento, Financeiro, Suporte, Comercial, Logística, Gestão ou Triagem manual.
6. Retorna a classificação e a fila escolhida pelo node **Responder ao webhook**.

## Importar e executar

1. Inicie os serviços com `docker compose up --build -d`.
2. Abra `http://localhost:5678` e conclua a configuração inicial do n8n.
3. Em **Workflows**, escolha **Import from File** e selecione `n8n/workflows/classificacao-mensagens.json`.
4. Salve e ative o workflow.
5. Envie um POST para `http://localhost:5678/webhook/triagem-mensagens` com o JSON de exemplo do README.
6. Consulte a execução no n8n e confira a fila definida no resultado.

O endereço `http://api:3000` usado pelo HTTP Request é o nome do serviço da API dentro da rede do Docker Compose. Se o n8n estiver fora dessa rede, ajuste a URL do node para o endereço em que a API estiver acessível.

## Corpo esperado pelo webhook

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

## Evidências solicitadas no desafio

O fluxo JSON documenta a configuração dos nodes, mas as capturas de tela precisam ser feitas depois da importação e de uma execução real no ambiente n8n. Consulte `docs/evidencias/README.md` para a lista de imagens a registrar. Não foram incluídas imagens simuladas como se fossem execuções reais.
