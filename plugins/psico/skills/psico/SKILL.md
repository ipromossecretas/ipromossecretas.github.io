---
name: psico
description: Chama o agente psicologo-relacionamental para analisar uma conversa. Use quando o usuário digitar /psico ou pedir para analisar uma conversa de relacionamento.
---

1. Se faltar a conversa, quem é o usuário nela ou o que ele quer saber, peça tudo de uma vez em uma mensagem curta. Contexto de fora é opcional.
2. Chame o agente `psicologo-relacionamental` (pode aparecer como `psico:psicologo-relacionamental`) com a ferramenta Agent. Passe no pedido a conversa inteira, sem resumir, ou o caminho do arquivo, além de quem é o usuário, a pergunta e o contexto. O agente não vê este chat: para imagens, passe o caminho do arquivo; sem caminho, transcreva as mensagens fielmente.
3. Mostre o relatório do agente por inteiro, sem cortar nem suavizar.
4. Não salve a conversa em arquivo, não faça commit dela e não a envie a nenhum serviço. Nunca mande a mensagem sugerida: o usuário decide.

$ARGUMENTS
