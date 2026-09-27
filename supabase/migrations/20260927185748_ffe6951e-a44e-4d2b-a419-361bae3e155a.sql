ALTER TABLE public.quizzes ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'quiz';
ALTER TABLE public.quizzes DROP CONSTRAINT IF EXISTS quizzes_kind_check;
ALTER TABLE public.quizzes ADD CONSTRAINT quizzes_kind_check CHECK (kind IN ('quiz','assignment'));
CREATE INDEX IF NOT EXISTS quizzes_kind_idx ON public.quizzes(kind);