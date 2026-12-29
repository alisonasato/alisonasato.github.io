[Portfólio](../README.md) / Operações · [Postmortem de exemplo](postmortem-exemplo.md)

# Runbook de incidentes

**Escopo do exercício.** Integração, copiloto e conciliação. Os limites e papéis abaixo são propostas para um piloto. O protótipo local não opera serviços externos.

## Primeiros cinco minutos

1. Registrar horário com fuso, cliente, serviço, identificador do evento, ticket e última versão implantada. Manter o relato compartilhado livre de corpos de requisição e dados pessoais.
2. Verificar se há efeito indevido, possibilidade de duplicação ou dados de outro cliente. Se houver, **suspender as escritas do escopo afetado** e preservar as evidências. Se o escopo for incerto, ampliar a suspensão.
3. Nomear uma pessoa para coordenar o incidente e outra para atualizar suporte e operação. Separar a contagem de tickets, a de eventos únicos e a de tentativas.
4. Correlacionar o aceite da API, o comando na fila, o recibo no destino e o fato no relatório. Uma confirmação requer evidência do destino.

| Severidade proposta | Acionamento | Coordenação e comunicação |
| --- | --- | --- |
| P1 | Efeito indevido, dados cruzados entre clientes ou perda de rastreabilidade | Plantonista suspende o fluxo, aciona liderança e responsáveis por privacidade quando aplicável, atualiza a cada 15 min |
| P2 | Rascunhos bloqueados, fila acima de 5 min ou fechamento comprometido | Responsável pelo serviço coordena a mitigação e atualiza a cada 30 min |
| P3 | Falha isolada recuperável com o fluxo manual | Suporte registra evidência e acompanha até a resolução |

## A · Erro 504 ou fila acumulada

- **Diagnosticar.** Buscar a chave do cliente e evento na entrada e na outbox. Conferir tentativas, idade da fila, resposta do parceiro e validade da deduplicação.
- **Conter.** Pausar a entrega ao destino afetado se houver risco de duplicidade. Preservar a fila. Não reenviar em massa.
- **Decidir.** Com recibo, registrar a confirmação e ir para a conciliação. Com ausência confirmada e referência idempotente válida, obter aprovação para uma proposta. Com estado desconhecido, manter o bloqueio e acionar o parceiro.
- **Recuperar.** Revalidar o estado, processar um evento de controle autorizado e conferir o recibo. Aumentar o volume gradualmente. Recuar se houver efeito duplicado ou crescimento contínuo da fila.

Consulta ilustrativa, somente leitura, para as tabelas do [ADR 001](../cases/01-integracao-api/adr-001-fila-idempotencia.md). Usar parâmetros vinculados pelo cliente SQL.

```sql
SELECT e.event_id, e.received_at, o.command_id, o.state
FROM inbound_event AS e
LEFT JOIN delivery_outbox AS o
    ON o.tenant_id = e.tenant_id AND o.event_id = e.event_id
WHERE e.tenant_id = :tenant_id AND e.event_id = :event_id
ORDER BY o.command_id;
```

## B · ERP lento ou ticket sem rascunho

- Comparar P95 do primeiro rascunho, tempo de consulta ao ERP e volume pendente. Verificar se as duas etapas estão esperando o mesmo worker.
- Ativar o modo documental. Mostrar que a consulta continua pendente e suspender ações que dependem do ERP. Direcionar urgências ao fluxo manual.
- Se o problema surgiu após uma alteração, restaurar a última versão validada que separa consulta e rascunho. Manter pendências identificadas para retomada.
- Testar um chamado com resposta tardia. O diagnóstico deve aparecer uma vez, anexado ao ticket correto, sem substituir a edição do analista. Confirmar P95 abaixo de 4,5 s por duas janelas de 5 min com tráfego antes da retomada.

## C · Fonte vencida ou resposta sem suporte

- Guardar identificadores dos trechos, versão da base e horário da consulta. Conferir cliente, permissões, início e fim da vigência.
- Desativar a coleção afetada, invalidar o cache correspondente e encaminhar essas perguntas para revisão humana. Se houver indício de exposição entre clientes, tratar como P1.
- Restaurar a última coleção validada. Executar os testes de versão antiga, política ausente e isolamento. Solicitar revisão das respostas afetadas ao responsável pelo conteúdo.

## D · Relatório divergente

- Fixar o último fechamento válido. Comparar entradas com eventos válidos, cópias, versões superadas e linhas isoladas. Identificar o lote e a posição de leitura.
- Recibos conflitantes na mesma versão exigem revisão da fonte. Corrigir por nova versão rastreável. A quarentena deve manter identificação de origem e motivo.
- Reprocessar em área de validação. Conferir contagens, amostrar recibos e repetir o lote. A segunda execução deve produzir zero alterações. Só então publicar e avançar o marcador.

## Comunicação e encerramento

> **Exemplo de atualização, 14h20 BRT.** A consulta ao ERP está lenta. O suporte já pode consultar o manual e preparar respostas. Reenvios que dependem da consulta continuam suspensos. A equipe de integrações está validando a retomada. Próxima atualização às 14h50 BRT.

Encerrar quando o fluxo de controle passar, cada evento afetado tiver recibo ou pendência atribuída, e a equipe de suporte conhecer as restrições restantes. Registrar impacto, linha do tempo, evidências, responsáveis e prazos no [postmortem](postmortem-exemplo.md).
