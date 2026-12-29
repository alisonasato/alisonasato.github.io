[Portfólio](../../README.md) / Case 02 · [Avaliações e guardrails](evals-e-guardrails.md)

# Copiloto de operações e triagem técnica

**[Testar o atendimento online](https://alisonasato.github.io/fde-desk/)** · [Testar a aprovação de reenvio](https://alisonasato.github.io/fde-desk/?conversa=ATD-98412) · [Consultar o código](https://github.com/alisonasato/fde-desk)

Na demonstração pública, o navegador simula o ERP e sugere respostas com base no manual e no histórico. A versão Docker permite testar a integração com Gemini, FastAPI e PostgreSQL com pgvector.

**IA aplicada · RAG e agente com aprovação humana**  
Relato de produção anonimizado, reproduzido aqui em um sandbox local. A arquitetura do projeto original usa Python, FastAPI, PostgreSQL com pgvector, Redis, APIs OpenAI ou Anthropic e Docker.

## A decisão que consumia o tempo do analista

Um cliente pede que a equipe reenvie um webhook. Para responder, o analista consulta o manual da integração, procura incidentes parecidos, verifica a situação no ERP e tenta descobrir se o destino já recebeu o evento. Na operação B2B descrita, cruzar essas fontes consumia **15 a 25 minutos por chamado**.

O primeiro objetivo foi reduzir o tempo de investigação sem transferir ao modelo a decisão de efetuar uma mudança. O copiloto usa geração aumentada por recuperação (RAG) para localizar trechos do manual e redigir uma resposta com fontes. O agente consulta o estado do pedido e prepara uma ação quando as regras permitem. O analista continua responsável pelo envio da resposta. Reenvios, alterações de status e créditos passam por autorização específica.

## Da pergunta ao rascunho

```mermaid
flowchart TD
    A["Ticket no CRM"] --> B["Identificar cliente e mascarar dados pessoais"]
    B --> C["Classificar intenção"]
    C --> D["Filtrar acesso e vigência"]
    D --> E["Busca híbrida e reordenação"]
    E --> F["Rascunho com fonte ou abstenção"]
    C -->|Diagnóstico operacional| G["Consultar ERP e destino em segundo plano"]
    G --> H["Anexar evidência ao chamado"]
    F --> I["Revisão do analista"]
    H --> I
    H --> J{"Ação elegível pelas regras?"}
    J -->|Não| K["Manter bloqueio e explicar motivo"]
    J -->|Sim| L{"Aprovação humana"}
    L -->|Rejeitada| M["Registrar decisão para avaliação"]
    L -->|Aprovada| N["Revalidar e executar comando idempotente"]
```

### Três escolhas de engenharia

1. **Preservar termos exatos.** Um código como `ERR_4022` é uma pista valiosa. A busca lexical com BM25 localiza o código, e a busca vetorial recupera descrições equivalentes. A reordenação considera apenas documentos autorizados e vigentes.
2. **Separar consulta de alteração.** A consulta ao ERP tem escopo de leitura. O serviço de regras valida o tipo de ação, o estado atual e os limites aplicáveis. A confiança do modelo serve para diagnóstico. Somente o executor autorizado pode gravar uma alteração.
3. **Retirar a espera do ERP do caminho do rascunho.** O analista pode ler uma orientação documental enquanto a fila Redis processa o diagnóstico. A ausência da resposta externa fica visível e bloqueia ações dependentes dela.

## Um chamado de ponta a ponta

No exemplo `TCK-98412`, o manual de integração v3, seção 4.2, orienta o procedimento de retentativa. O registro operacional informa o erro 504 das 14h12. **O manual explica a regra e o registro sustenta o fato.** O sandbox acrescenta uma consulta simulada ao destino que confirma a ausência de entrega e o suporte à deduplicação.

```json
{
  "ticket_id": "TCK-98412",
  "intent": "reprocessamento_webhook",
  "confidence": 0.93,
  "draft_response": "Identificamos falha 504 no endpoint de destino às 14:12. O reenvio já foi preparado e aguarda liberação.",
  "citations": [
    {
      "doc": "manual-integracao-v3.pdf",
      "section": "4.2 Retentativas",
      "chunk_id": "chk_109"
    }
  ],
  "proposed_action": {
    "tool": "trigger_webhook_retry",
    "requires_human_approval": true,
    "params": {
      "event_id": "evt_7721a",
      "idempotency_key": "retry-TCK-98412"
    }
  }
}
```

O contrato acima representa a proposta antes da decisão. O executor obtém a identidade do cliente e as permissões do contexto autenticado. Se o destino já tiver confirmado a entrega, a proposta perde validade. Uma rejeição encerra a proposta e preserva o histórico.

## Incidentes que mudaram o projeto

| Falha relatada | O que o analista via | Correção e prova de regressão |
| --- | --- | --- |
| Um manual obsoleto subia no ranking | Orientações conflitantes sobre a política atual | Exigir metadados na ingestão e aplicar o filtro de vigência antes de reordenar. Testar uma versão antiga com pontuação maior |
| Consultas ao ERP acima de 8 s esgotavam o tempo do worker | Ticket sem rascunho | Separar a consulta via fila Redis. O relato indica rascunho documental em cerca de 2 s, com diagnóstico posterior. Testar indisponibilidade e retorno tardio |

O [postmortem de exemplo](../../ops-artifacts/postmortem-exemplo.md) transforma o segundo incidente em exercício de plantão com uma linha do tempo sintética.

## Resultados relatados e próximos critérios

| Indicador | Resultado informado | Como reproduzir a medição em um piloto |
| --- | --- | --- |
| Tempo médio operacional | Cerca de **18 min para 4 min** por ticket elegível | Somar minutos de trabalho ativo e dividir pelo número de tickets elegíveis em cada período, segmentando por intenção |
| Adoção | **82%** dos rascunhos enviados com pouca ou nenhuma edição | Dividir os envios aceitos pelo total de rascunhos gerados, com critério de edição definido antes do piloto |
| Reutilização | Ingestão, mascaramento e avaliações empacotados em um template interno | Medir o tempo para incluir uma nova base e rodar a mesma suíte de regressão |

Os tempos arredondados representam aproximadamente **14 minutos poupados por ticket**. O relato original indica redução de 77%. Como os valores de partida são aproximados e não há amostra bruta, a comparação deve ser lida como estimativa.

Para expandir o uso, começar em modo de observação, registrar divergências com o analista e liberar uma intenção por vez. Qualquer efeito sem autorização suspende as escritas. O atendimento documental pode seguir se a base continuar confiável.

[Experimentar o copiloto](../../demo.html) · [Ver as avaliações](evals-e-guardrails.md) · [Conferir a entrega no ETL](../03-pipeline-etl-automacao/README.md)
