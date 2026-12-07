-- Migration: Support high-precision decimal percentages (e.g. 66.67%, 33.33%, 33.3333%) for corte and task weights
alter table public.uni_subjects
  alter column corte_1_weight type numeric(7,4),
  alter column corte_2_weight type numeric(7,4),
  alter column corte_3_weight type numeric(7,4);

alter table public.uni_tasks
  alter column corte_weight_percent type numeric(7,4),
  alter column weight_percent type numeric(7,4);
