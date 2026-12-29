[Portfólio](../../README.md) / Case 01 · [Decisão de arquitetura](adr-001-fila-idempotencia.md)

# Integração de API com fila e idempotência

**Cenário simulado · Integrações e confiabilidade**  
Arquitetura proposta com FastAPI, PostgreSQL, fila de mensagens e worker Python.

## O problema na operação

Às 14h12, o destino devolve `504` para o evento `evt_7721a`. O ERP de origem também pode repetir a publicação quando perde a resposta do integrador. Para o suporte, as duas situações parecem iguais. A primeira exige investigar a entrega externa. A segunda é uma repetição na entrada da API.

A pergunta para o parceiro foi formulada como critério de aceite. **Se o mesmo evento chegar três vezes, quantos trabalhos originais ficam registrados?** Para o mesmo cliente e conteúdo, a resposta esperada é um.

## Contrato de entrada

O servidor identifica o cliente pela credencial autenticada. No exemplo, o contexto é `org_demo`. O corpo traz apenas os campos de negócio.

```http
POST /v1/events HTTP/1.1
Content-Type: application/json
Idempotency-Key: evt_7721a

{"event_id":"evt_7721a","type":"order.updated","order_id":"ped_418","version":1}
```

| Condição | Resposta proposta | Efeito persistente |
| --- | --- | --- |
| Chave nova e corpo válido | `202 Accepted` | Evento e trabalho original gravados na mesma transação |
| Mesma chave e conteúdo equivalente | `200 OK` | Devolve o identificador do trabalho existente |
| Mesma chave e conteúdo diferente | `409 Conflict` | Preserva o original e registra o conflito |
| Chave ausente ou diferente do ID no corpo | `422 Unprocessable Content` | Recusa antes de enfileirar |

O recibo `202` indica que o integrador assumiu responsabilidade pelo evento. A confirmação do destino tem registro próprio.

## Caminho do evento

```mermaid
flowchart TD
    A["ERP de origem"] --> B["API valida a identidade e o corpo"]
    B --> C{"Chave já registrada?"}
    C -->|Sim| D["Comparar conteúdo e devolver 200 ou 409"]
    C -->|Não| E["Transação com evento e outbox"]
    E --> F["Publicador, fila e worker"]
    F --> G{"Resultado no destino"}
    G -->|Recibo válido| H["Registrar confirmação"]
    G -->|Incerto| I["Consultar destino e abrir triagem"]
    G -->|Falhas esgotadas| J["Isolar na fila de exceções"]
```

A tabela de saída transacional, ou *outbox*, mantém o trabalho recuperável se o publicador cair depois da gravação. Uma restrição única em `(tenant_id, event_id)` resolve a disputa entre requisições simultâneas. O consumidor precisa tolerar mensagens repetidas, inclusive quando cai depois de enviar a requisição.

### O que fazer com o 504

1. Marcar a entrega como **incerta**. Registrar tentativa, destino, horário e ID de correlação.
2. Consultar o destino pela referência estável do evento. Se houver recibo, anexá-lo e conciliar.
3. Com ausência confirmada e deduplicação garantida pelo parceiro, preparar uma proposta de reenvio para o [copiloto](../02-agente-rag-operacional/README.md).
4. Sem uma resposta conclusiva, manter a entrega em investigação. Ao esgotar o limite de consultas, encaminhar o evento para a fila de exceções com o motivo.

## Como validar

Na [demonstração](../../demo.html), selecione **Integração de API**. A primeira entrada já foi aceita. Repita a publicação, depois envie a versão alterada com a mesma chave. A contagem de trabalhos originais deve continuar em **1**. O teste local cobre as decisões de entrada em memória. Concorrência, falhas do broker e retomada do worker exigem testes com infraestrutura.

| Indicador do piloto | Cálculo | Critério proposto |
| --- | --- | --- |
| Trabalhos originais duplicados | Chaves com mais de um trabalho original | 0 |
| Eventos aceitos sem trilha | Recibos de entrada sem evento ou sem trabalho correspondente | 0 |
| Tempo até o aceite | P95 da chegada à confirmação da transação | Abaixo de 500 ms na carga acordada |
| Idade da fila | Tempo desde o trabalho pendente mais antigo | Investigar acima de 5 min |

**Implantação proposta.** Primeiro, espelhar o tráfego de um parceiro sem enviar ao destino. Comparar os identificadores com o fluxo atual. Depois, habilitar um único consumidor por parceiro. Para reverter, pausar a publicação, conciliar trabalhos em trânsito e transferir a responsabilidade ao fluxo anterior com as mesmas chaves.

[ADR 001 · Por que fila e idempotência?](adr-001-fila-idempotencia.md) · [Runbook de incidentes](../../ops-artifacts/runbook-incidentes.md)
