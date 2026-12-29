[Portfólio](../README.md) / Operações · [Runbook](runbook-incidentes.md)

# Postmortem · O ERP lento bloqueou a triagem

**Exercício fictício · P2 · Recuperado**  
O [Case 02](../cases/02-agente-rag-operacional/README.md) relata timeouts de consultas acima de 8 segundos. Todos os horários, volumes, passos de resposta e responsáveis deste exercício são ilustrativos. Os horários usam BRT.

## Resumo e impacto

Das **14h05 às 14h32**, 18 dos 72 tickets recebidos ficaram inicialmente sem rascunho. O suporte tratou seis manualmente. Os outros 12 receberam rascunhos após a ativação do modo documental. A conciliação das 18 consultas terminou às 14h42. No exercício, nenhuma alteração externa ocorreu durante o bloqueio.

O problema foi a dependência entre duas tarefas. Uma resposta baseada no manual podia ser preparada de imediato, mas o worker aguardava a situação do pedido no ERP antes de gravar qualquer conteúdo no CRM.

## Linha do tempo

| Horário | Evidência e decisão |
| --- | --- |
| 14h05 | Primeiras consultas acima de 8 s. O worker encerra o processamento antes de persistir o rascunho |
| 14h09 | O suporte identifica tickets vazios e informa o plantonista. Tempo até detecção de 4 min |
| 14h12 | O plantonista classifica P2 e suspende ações dependentes da consulta |
| 14h20 | A equipe confirma que a recuperação de documentos está saudável. Seis tickets seguem pelo atendimento manual |
| 14h22 | Ativado o modo documental. Os 12 tickets restantes recebem rascunhos com aviso de diagnóstico pendente |
| 14h32 | A operação valida duas janelas consecutivas de 5 min dentro da meta para rascunhos. O ERP volta a responder |
| 14h42 | As 18 consultas são conciliadas. A equipe preserva os seis atendimentos já concluídos e valida a retomada das ações |

**Tempo até a recuperação da triagem:** 27 min. **Tempo até a conciliação completa:** 37 min. A distinção evita encerrar o acompanhamento das pendências assim que a interface volta a responder.

## Causa e fatores contribuintes

Uma chamada síncrona ao ERP estava no caminho obrigatório de gravação do primeiro rascunho. Quando o tempo de espera acabava, o processo perdia também a parte documental que já poderia ter sido entregue.

- O monitor acompanhava o tempo da requisição completa, sem identificar tickets que nunca receberam o primeiro texto.
- Os testes usavam um ERP que respondia antes do limite em todas as execuções.
- A recuperação precisava distinguir chamados editados ou concluídos daqueles ainda sem atendimento.

## Correção de arquitetura

Persistir o rascunho documental e enfileirar a consulta separadamente em Redis. Ao receber o diagnóstico, conferir cliente, ticket e versão. Adicionar uma nota vinculada à consulta, preservando o texto do analista. Uma resposta tardia nunca libera automaticamente uma proposta antiga.

## Plano de prevenção

| Ação | Responsável | Prazo após o incidente | Critério de conclusão |
| --- | --- | --- | --- |
| Separar os workers e persistir o estado pendente | Engenharia de integração | D+2 | Com ERP atrasado em 10 s, o rascunho segue a meta de P95 < 4,5 s e nenhuma ação é liberada |
| Medir tickets sem primeiro rascunho | Plataforma | D+3 | Uma falha injetada aciona o alerta mesmo sem latência final registrada |
| Deduplicar notas de diagnóstico | Engenharia de produto | D+5 | Duas respostas iguais geram uma nota e preservam uma edição humana |
| Ensaiar o modo documental com o suporte | Operações | D+7 | Plantonista executa o [procedimento B](runbook-incidentes.md) e explica as pendências |

**Teste para a próxima revisão.** Na [demonstração](../demo.html), selecione **ERP indisponível**. Confira que o analista recebe orientação e que a ação permanece bloqueada. O teste de latência com um serviço real fica para o ambiente de integração.
