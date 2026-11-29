-- Permite diferenciar obras encerradas de obras arquivadas.
ALTER TABLE obras
  ADD COLUMN IF NOT EXISTS data_encerramento TIMESTAMP WITH TIME ZONE;

ALTER TABLE obras
  DROP CONSTRAINT IF EXISTS obras_status_check;

ALTER TABLE obras
  ADD CONSTRAINT obras_status_check
  CHECK (status IN ('ativa', 'arquivada', 'encerrada'));
