[Portfólio](../../README.md) / Case 03 · [Runbook](../../ops-artifacts/runbook-incidentes.md)

# Pipeline de conciliação de entregas

**Cenário simulado · Engenharia de dados e automação**  
Arquitetura proposta com Python, PostgreSQL, agendamento de lotes e uma visão de exceções para a operação.

## A pergunta do fechamento

O suporte aprovou o reenvio. A fila avançou. **Quais eventos têm confirmação do destino?** Contar tentativas como se fossem entregas mascara pendências e infla o volume quando o mesmo arquivo é processado duas vezes.

A unidade do relatório é um evento por cliente. Cada confirmação precisa de um recibo. Uma aprovação isolada mantém o evento pendente. A versão no ETL acompanha o estado da entrega, independentemente da versão do pedido enviado à API.

## Fluxo de dados

```mermaid
flowchart TD
    A["Eventos da integração e recibos"] --> B["Área bruta com origem e versão"]
    B --> C{"Contrato válido?"}
    C -->|Não| D["Quarentena com motivo e origem"]
    C -->|Sim| E["Remover repetições e ordenar versões"]
    E --> F["Atualizar apenas versões superiores"]
    F --> G["Visão de confirmados e pendentes"]
    G --> H["Validar totais e publicar o fechamento"]
```

- **Extrair.** Ler mudanças por posição de ingestão. Reler uma janela de sobreposição para capturar atrasos. Avançar o marcador somente após o commit do lote aceito.
- **Transformar.** Validar cliente, ID, versão, estado e recibo. Colapsar cópias idênticas. Duas linhas discordantes na mesma versão interrompem a publicação até revisão.
- **Carregar.** Manter uma linha por `(tenant_id, event_id)`. Uma versão inferior nunca sobrescreve a confirmação mais recente. Preservar no histórico as versões já vistas.
- **Entregar.** Publicar totais e motivos de exceção. O suporte recebe as pendências, e o responsável pela origem recebe as linhas em quarentena.

## Lote reproduzível

Todos os registros abaixo pertencem ao cliente fictício `org_demo`. O sétimo chega somente após a confirmação simulada do reenvio no [Case 02](../02-agente-rag-operacional/README.md).

| Linha | Evento | Versão | Situação | Tratamento |
| --- | --- | --- | --- | --- |
| 01 | `evt_7718a` | 1 | Confirmado · `rcp_718` | Inserir |
| 02 | `evt_7719a` | 1 | Confirmado · `rcp_719` | Inserir |
| 03 | `evt_7719a` | 1 | Confirmado · `rcp_719` | Cópia da linha 02 |
| 04 | `evt_7720a` | 1 | Confirmado · `rcp_720` | Inserir |
| 05 | `evt_7721a` | 1 | Pendente | Manter na lista de investigação |
| 06 | Ausente | 1 | Pendente | Isolar por falta de ID |
| 07 | `evt_7721a` | 2 | Confirmado · `rcp_721` | Atualizar a linha existente |

**Balanço inicial.** Seis entradas equivalem a quatro eventos, uma cópia e uma linha inválida. Há três confirmações em quatro eventos válidos, ou 75%.

**Após o recibo.** Sete entradas equivalem a quatro eventos, uma cópia, uma linha inválida e uma versão superada. A cobertura chega a 100% dos quatro eventos válidos. A linha em quarentena continua aberta e impede declarar a origem totalmente conciliada.

## Regra de atualização

A etapa anterior ao SQL garante no máximo uma linha por chave no lote e rejeita versões conflitantes. No banco, a atualização é condicional.

```sql
INSERT INTO delivery_fact AS f
    (tenant_id, event_id, version, delivery_state, receipt_id)
SELECT tenant_id, event_id, version, delivery_state, receipt_id
FROM latest_valid_delivery
ON CONFLICT (tenant_id, event_id) DO UPDATE
SET version = EXCLUDED.version,
    delivery_state = EXCLUDED.delivery_state,
    receipt_id = EXCLUDED.receipt_id
WHERE EXCLUDED.version > f.version;
```

O relatório consulta a tabela de fatos após a validação das contagens. Se houver quebra de contrato em massa ou divergência de totais, manter a última visão válida identificada com o horário de atualização e avisar a operação.

## Critérios de aceite do exercício

| Experimento | Resultado esperado |
| --- | --- |
| Processar as seis linhas iniciais em uma base vazia | 4 inserções, 1 duplicata, 1 linha em quarentena |
| Aprovar o reenvio e processar de novo | 1 atualização, 0 inserções, recibo `rcp_721` |
| Repetir o mesmo lote | 0 alterações nos fatos e nenhuma nova exceção para a mesma linha |
| Receber a versão 1 depois da versão 2 | Preservar o recibo da versão 2 |

Na [demonstração local](../../demo.html), o lote inteiro cabe em memória. A implantação incremental exigiria medir o atraso entre fonte e relatório, o volume de rejeições por motivo e a idade da pendência mais antiga. Os percentuais acima descrevem apenas o lote sintético.

[Voltar ao fluxo da API](../01-integracao-api/README.md) · [Tratar um incidente de conciliação](../../ops-artifacts/runbook-incidentes.md)
