-- ===================== Reverter dos lembretes da Recuperação — SÓ PARA DESFAZER — NÃO CORRER AGORA =====================
-- Pára o cron e apaga o registo de lembretes enviados (só perde o histórico de avisos; as tomas e a medicação ficam).
select cron.unschedule('recup-lembretes') where exists (select 1 from cron.job where jobname = 'recup-lembretes');
drop table if exists public.recup_lembretes;
