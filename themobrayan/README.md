# Themobrayan Thinks

Análise de conversas de relacionamento. Implementação própria, inspirada na categoria de apps como o What Brandon Thinks.

- **Sem configurar nada:** prévia grátis, números da conversa e "copiar pedido" para colar numa IA.
- **Com o Worker:** relatório completo dentro do app.

## Custo por análise (estimativa)

Uma conversa longa manda até 600 mil caracteres, algo como 150 a 200 mil tokens: cerca de US$ 1 por relatório no modelo padrão. Conversas curtas custam centavos.

## Ligar a IA (Cloudflare Workers)

A conta da API é paga por uso. Defina um limite de gasto no painel antes.

```sh
cd themobrayan/worker
npm install
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put CODIGO     # senha longa que você entrega a quem pode usar
npx wrangler deploy
```

Depois, cole a URL do deploy em `themobrayan/config.js`.

`MODELO` em `wrangler.toml` troca o modelo. O padrão `claude-opus-5-6` custa US$ 4 / US$ 20 por milhão de tokens (entrada/saída) e exige retenção de dados de 30 dias na conta da API. `claude-sonnet-5-6` custa metade.

## Antes de abrir ao público

Falta: política de privacidade (LGPD: a conversa tem dados de terceiros), termos de uso, restrição de idade, limite de uso por pessoa e cobrança.
