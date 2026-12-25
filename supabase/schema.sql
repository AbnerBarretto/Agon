-- ============================================================================
-- AGON — Schema PostgreSQL para Supabase (Persistência em Nuvem + Offline Sync)
-- Execute este script no SQL Editor do seu painel Supabase
-- ============================================================================

-- 1. Tabela de Perfis de Usuário (credenciais gerenciadas exclusivamente pelo Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  current_streak_days INTEGER DEFAULT 0,
  highest_streak_days INTEGER DEFAULT 0,
  misses_this_week INTEGER DEFAULT 0,
  current_week_number INTEGER DEFAULT 1,
  current_year INTEGER DEFAULT 2026,
  last_workout_date TEXT,
  privacy_accepted_at TIMESTAMPTZ,
  privacy_policy_version TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Garante compatibilidade caso a tabela profiles já existisse de uma versão anterior
-- Minimização LGPD (Art. 6º, III): remove coluna legada password_hash caso não seja mais utilizada
ALTER TABLE public.profiles DROP COLUMN IF EXISTS password_hash;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_streak_days INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS highest_streak_days INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS misses_this_week INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_week_number INTEGER DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_year INTEGER DEFAULT 2026;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_workout_date TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS privacy_accepted_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS privacy_policy_version TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 2. Tabela de Rotinas e Fichas de Treino
CREATE TABLE IF NOT EXISTS public.routines (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  days JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_routines_user_id ON public.routines(user_id);

-- 3. Tabela de Sessões de Treino Realizadas
CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  routine_id TEXT,
  routine_day_id TEXT,
  routine_name TEXT,
  day_name TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  cardios JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_volume_kg NUMERIC NOT NULL DEFAULT 0,
  user_bodyweight_kg NUMERIC,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_date ON public.workout_sessions(user_id, date DESC);

-- 4. Tabela de Histórico de Peso Corporal
CREATE TABLE IF NOT EXISTS public.bodyweight_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  weight_kg NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_bodyweight_user_date ON public.bodyweight_logs(user_id, date DESC);

-- 5. Tabela de Exercícios Personalizados
CREATE TABLE IF NOT EXISTS public.custom_exercises (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  primary_muscles JSONB NOT NULL DEFAULT '[]'::jsonb,
  secondary_muscles JSONB DEFAULT '[]'::jsonb,
  category TEXT NOT NULL,
  equipment TEXT,
  default_sets INTEGER DEFAULT 3,
  default_reps INTEGER DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Segurança: Row Level Security (RLS) isolado por usuário autenticado (auth.uid)
-- Obrigatório antes de publicar na Google Play Store!
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bodyweight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_exercises ENABLE ROW LEVEL SECURITY;

-- Remove políticas públicas antigas (inseguras) caso existam
DROP POLICY IF EXISTS "Allow public access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow public access to routines" ON public.routines;
DROP POLICY IF EXISTS "Allow public access to workout_sessions" ON public.workout_sessions;
DROP POLICY IF EXISTS "Allow public access to bodyweight_logs" ON public.bodyweight_logs;
DROP POLICY IF EXISTS "Allow public access to custom_exercises" ON public.custom_exercises;

DROP POLICY IF EXISTS "Users manage own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users manage own routines" ON public.routines;
DROP POLICY IF EXISTS "Users manage own sessions" ON public.workout_sessions;
DROP POLICY IF EXISTS "Users manage own bodyweight" ON public.bodyweight_logs;
DROP POLICY IF EXISTS "Users manage own custom exercises" ON public.custom_exercises;

-- Políticas estritas: cada usuário só lê, cria, altera e apaga os próprios dados
CREATE POLICY "Users manage own profile" ON public.profiles
  FOR ALL USING (auth.uid()::text = id) WITH CHECK (auth.uid()::text = id);

CREATE POLICY "Users manage own routines" ON public.routines
  FOR ALL USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users manage own sessions" ON public.workout_sessions
  FOR ALL USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users manage own bodyweight" ON public.bodyweight_logs
  FOR ALL USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users manage own custom exercises" ON public.custom_exercises
  FOR ALL USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);

-- ============================================================================
-- RPC de Exclusão de Conta (Exigência obrigatória da Google Play Store)
-- Permite que o próprio usuário autenticado apague todos os seus dados e conta
-- ============================================================================
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.workout_sessions WHERE user_id = uid::text;
  DELETE FROM public.routines WHERE user_id = uid::text;
  DELETE FROM public.bodyweight_logs WHERE user_id = uid::text;
  DELETE FROM public.custom_exercises WHERE user_id = uid::text;
  DELETE FROM public.profiles WHERE id = uid::text;
  DELETE FROM auth.users WHERE id = uid;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_user_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_user_account() TO authenticated;

