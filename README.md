# Forward Deployed Engineering | Operações B2B

**[Abrir o portfólio de @alisonasato](https://alisonasato.github.io/)** · [Testar o FDE Desk](https://alisonasato.github.io/fde-desk/)

**A entrega de um webhook retornou um erro 504. O cliente pede o reenvio. Como saber se a operação já aconteceu?**

Neste protótipo, acompanho o chamado `TCK-98412` da investigação ao fechamento. A API reconhece repetições, o copiloto apresenta a evidência ao analista e o pipeline de dados confere se o destino recebeu o evento `evt_7721a`.

O [case de triagem](cases/02-agente-rag-operacional/README.md) relata uma queda de **18 para 4 minutos** por ticket elegível e **82% de adoção** dos rascunhos. Os cases de integração e conciliação são simulações que estendem esse cenário.

**[Testar o FDE Desk online](https://alisonasato.github.io/fde-desk/)** · [Código no GitHub](https://github.com/alisonasato/fde-desk) · [Ler o case principal](cases/02-agente-rag-operacional/README.md) · [Consultar o runbook](ops-artifacts/runbook-incidentes.md)

Na [simulação de reenvio](https://alisonasato.github.io/fde-desk/?conversa=ATD-98412), acompanhe os dois lados da conversa, confira a fonte e decida se o webhook pode ser reenviado. As sugestões e os registros da demonstração pública ficam no navegador. Use apenas dados fictícios.

> Para apresentar sem internet, baixe a [versão offline](demo.html) e abra-a no navegador. Todas as ações dessa versão acontecem em memória. Recarregar a página restaura o estado inicial.

[![Tela do copiloto com a regra vigente, a consulta ao destino e a proposta de reenvio aguardando aprovação](preview.png)](demo.html)

## O que cada case demonstra

| Case | Decisão em campo | Evidência para avaliar |
| --- | --- | --- |
| [01 · Integração de API](cases/01-integracao-api/README.md) | Como aceitar um evento repetido sem criar outro trabalho na fila? | [ADR sobre fila e idempotência](cases/01-integracao-api/adr-001-fila-idempotencia.md) e teste de conflito de conteúdo |
| [02 · Copiloto de operações](cases/02-agente-rag-operacional/README.md) | Quando orientar, pedir aprovação ou suspender a ação? | [Critérios de avaliação e proteção](cases/02-agente-rag-operacional/evals-e-guardrails.md), fontes e proposta em JSON |
| [03 · Pipeline de conciliação](cases/03-pipeline-etl-automacao/README.md) | O registro final reflete o que o destino confirmou? | Lote reproduzível, linha em quarentena e nova execução sem alterações |

## Demonstração em três minutos

1. Em **Integração de API**, repita o evento e depois altere o conteúdo. Confira os códigos `200` e `409`. A fila mantém um único trabalho original.
2. Em **Conciliação ETL**, processe o lote inicial. Três dos quatro eventos têm confirmação. O quarto é o evento do chamado.
3. Em **Copiloto de triagem**, confira a regra vigente e a consulta operacional. Inspecione o JSON e aprove o reenvio simulado. A confirmação do destino cria uma nova versão do evento.
4. Volte à conciliação. Processe a atualização e rode o mesmo lote de novo. A cobertura passa para **4 de 4** e a última execução altera **zero registros**.
5. Experimente **ERP indisponível** ou **Política sem fonte** no copiloto. Em **Testes**, execute as 18 verificações locais. O registro de operações pode ser exportado em JSON.

## Impacto e limites da evidência

No Case 02, os tempos médios são aproximados e a adoção considera os rascunhos enviados com pouca ou nenhuma edição. O relato anonimizado não inclui a janela de medição, os volumes brutos nem o critério de edição mínima.

Os Cases 01 e 03, o [postmortem](ops-artifacts/postmortem-exemplo.md) e os dados da demonstração são cenários sintéticos construídos para explorar a mesma decisão operacional. Os testes locais exercitam regras em JavaScript. A arquitetura proposta inclui serviços externos que a demonstração simula.

## Da descoberta ao plantão

- **Com o suporte**, observar uma triagem completa, medir o tempo ativo e identificar quais decisões precisam de uma fonte vigente.
- **Com o parceiro de integração**, acordar a identidade do evento, o significado da confirmação e como consultar uma entrega incerta.
- **Com a operação**, validar o relatório de exceções, o responsável por cada pendência e os critérios para interromper reenvios.

O [runbook de incidentes](ops-artifacts/runbook-incidentes.md) descreve como agir durante uma falha. O [postmortem de exemplo](ops-artifacts/postmortem-exemplo.md) acompanha uma indisponibilidade do ERP desde a detecção até o teste de regressão.

## Atualizar o site

O GitHub Pages publica a raiz da branch `main`. Os cases e documentos usam os arquivos Markdown como fonte. Para gerar novamente as páginas HTML, use Node.js 22.13 ou superior e execute na raiz do repositório os comandos abaixo.

```sh
npm --prefix site install --ignore-scripts
npm --prefix site run build
python -m http.server 8080 --bind 127.0.0.1
```

Confira a prévia em `http://127.0.0.1:8080/`. Inclua no commit os arquivos HTML gerados junto com as alterações de conteúdo. A página inicial é composta em `site/build.cjs`, e os estilos ficam em `assets/style.css`. O [FDE Desk](https://github.com/alisonasato/fde-desk) é publicado separadamente.
