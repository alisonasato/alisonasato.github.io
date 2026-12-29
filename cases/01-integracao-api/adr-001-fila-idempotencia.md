[Portfólio](../../README.md) / [Case 01](README.md) / ADR 001

# ADR 001 · Aceite durável e reenvio idempotente

**Decisão proposta para o protótipo** · A equipe de integração e a operação do parceiro dividem a responsabilidade pela entrega.

## Contexto

O ERP pode repetir uma chamada se perder o recibo de entrada. O broker pode reenviar uma mensagem. O destino pode processar uma operação e perder a conexão antes da resposta. Apenas a primeira situação se resolve deduplicando requisições na borda.

## Decisão

Gravar evento e trabalho de saída na mesma transação. Publicar a partir da outbox, consumir com tolerância à repetição e conciliar respostas incertas antes de tentar outro envio.

| Identidade | Exemplo no cenário | O que protege |
| --- | --- | --- |
| Entrada | `org_demo / evt_7721a` | Uma publicação original por evento do cliente |
| Autorização de reenvio | `org_demo / retry-TCK-98412` | Dois cliques na mesma aprovação produzem um comando |
| Efeito no destino | `org_demo / evt_7721a` | O parceiro reconhece a entrega original e qualquer reenvio como o mesmo efeito |

Para a demonstração, existe uma proposta por ticket. Em produção, cada nova proposta imutável recebe identidade própria, vinculada ao evento, versão e parâmetros aprovados. A referência enviada ao parceiro continua estável. O servidor compara o conteúdo canônico dos campos de negócio e rejeita divergências na mesma chave.

```sql
CREATE TABLE inbound_event (
    tenant_id text NOT NULL,
    event_id text NOT NULL,
    business_payload jsonb NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, event_id)
);

CREATE TABLE delivery_outbox (
    tenant_id text NOT NULL,
    event_id text NOT NULL,
    command_id text NOT NULL,
    state text NOT NULL DEFAULT 'pending',
    PRIMARY KEY (tenant_id, command_id),
    FOREIGN KEY (tenant_id, event_id)
        REFERENCES inbound_event (tenant_id, event_id)
);
```

O comando original usa `initial:<event_id>`. A API tenta inserir o evento com `ON CONFLICT DO NOTHING RETURNING`. Quando há inserção, grava a outbox antes de confirmar a transação. Se outra requisição já venceu, a API lê o registro vencedor e compara os dados. Uma simples consulta antes de inserir deixaria duas chamadas concorrentes passarem juntas.

## Alternativas consideradas

| Alternativa | Vantagem | Risco que pesou na decisão |
| --- | --- | --- |
| Entrega síncrona ao parceiro | Caminho curto para baixo volume | Uma lentidão externa consome o prazo da API de entrada |
| Publicação direta depois do commit | Poucas tabelas | Uma queda entre commit e publicação perde o trabalho |
| Outbox com consumidor idempotente | Permite retomada e auditoria | Exige publicador, limpeza, métricas de atraso e conciliação |

## Consequências e testes de falha

- **Queda após o commit.** O publicador retoma a linha pendente. O cliente pode obter o recibo repetindo a mesma chave.
- **Queda após publicar.** Se o broker receber duas mensagens, o worker consulta o estado do comando e usa a mesma referência externa.
- **Timeout com resultado incerto.** O worker consulta o parceiro. Sem consulta confiável ou garantia de deduplicação, bloqueia o reenvio e aciona o [runbook](../../ops-artifacts/runbook-incidentes.md).
- **Mudança durante a aprovação.** Uma confirmação recebida enquanto o analista revisava invalida a proposta. O executor relê o estado sob controle de concorrência antes de criar o comando.
- **Retenção.** O prazo das chaves deve cobrir a maior janela de repetição acordada com origem e destino. A expiração precisa de teste antes do piloto.

Reavaliar a decisão se o parceiro perder a capacidade de consultar entregas, se a retenção ficar menor que a janela de repetição ou se o atraso da outbox ultrapassar o orçamento operacional.
