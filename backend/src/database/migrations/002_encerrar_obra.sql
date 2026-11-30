-- Permite diferenciar obras encerradas de obras arquivadas.
ALTER TABLE obras
  ADD COLUMN IF NOT EXISTS data_encerramento TIMESTAMP WITH TIME ZONE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE t.relname = 'obras'
      AND c.conname = 'obras_status_check'
      AND pg_get_constraintdef(c.oid) ILIKE '%encerrada%'
  ) THEN
    ALTER TABLE obras DROP CONSTRAINT IF EXISTS obras_status_check;
    ALTER TABLE obras
      ADD CONSTRAINT obras_status_check
      CHECK (status IN ('ativa', 'arquivada', 'encerrada'));
  END IF;
END $$;
