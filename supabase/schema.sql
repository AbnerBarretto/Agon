-- ==============================================================================
-- AGON (Elite Workout Tracker) - Schema Oficial para o Supabase
-- Execute este script no menu "SQL Editor" do seu painel Supabase
-- ==============================================================================

-- 1. Tabela de Perfis de Usuário (vinculada ao auth.users do Supabase)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  current_streak_days INTEGER NOT NULL DEFAULT 0,
  highest_streak_days INTEGER NOT NULL DEFAULT 0,
  misses_this_week INTEGER NOT NULL DEFAULT 0,
  current_week_number INTEGER,
  current_year INTEGER,
  last_workout_date TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabela de Rotinas
CREATE TABLE IF NOT EXISTS public.routines (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  days JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabela de Sessões de Treino Finalizadas
CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabela de Pesagem Corporal (Bodyweight Logs)
CREATE TABLE IF NOT EXISTS public.bodyweight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  weight_kg NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_date UNIQUE (user_id, date)
);

-- 5. Tabela de Exercícios Customizados
CREATE TABLE IF NOT EXISTS public.custom_exercises (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  primary_muscles TEXT[] NOT NULL,
  secondary_muscles TEXT[] DEFAULT '{}',
  category TEXT NOT NULL,
  equipment TEXT,
  default_sets INTEGER NOT NULL DEFAULT 3,
  default_reps INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tabela de Cardios Customizados
CREATE TABLE IF NOT EXISTS public.custom_cardios (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  default_duration_minutes NUMERIC NOT NULL DEFAULT 20,
  default_distance_km NUMERIC,
  default_intensity TEXT NOT NULL DEFAULT 'moderado',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- HABILITAÇÃO DE ROW LEVEL SECURITY (RLS)
-- Garante que cada usuário acesse exclusivamente os seus próprios dados
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bodyweight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_cardios ENABLE ROW LEVEL SECURITY;

-- Políticas para Profiles
CREATE POLICY "Permitir leitura de perfil proprio" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Permitir atualizacao de perfil proprio" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Permitir criacao de perfil proprio" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Políticas para Routines
CREATE POLICY "Permitir acesso completo a rotinas proprias" ON public.routines
  FOR ALL USING (auth.uid() = user_id);

-- Políticas para Workout Sessions
CREATE POLICY "Permitir acesso completo a sessoes proprias" ON public.workout_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Políticas para Bodyweight Logs
CREATE POLICY "Permitir acesso completo a pesagens proprias" ON public.bodyweight_logs
  FOR ALL USING (auth.uid() = user_id);

-- Políticas para Custom Exercises
CREATE POLICY "Permitir acesso completo a exercicios customizados proprios" ON public.custom_exercises
  FOR ALL USING (auth.uid() = user_id);

-- Políticas para Custom Cardios
CREATE POLICY "Permitir acesso completo a cardios customizados proprios" ON public.custom_cardios
  FOR ALL USING (auth.uid() = user_id);

-- ==============================================================================
-- TRIGGER AUTOMÁTICO PARA CRIAÇÃO DE PERFIL
-- Cria automaticamente o perfil público ao registrar um usuário via Supabase Auth
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id, 
    email, 
    name, 
    current_streak_days, 
    highest_streak_days, 
    misses_this_week, 
    current_week_number, 
    current_year, 
    created_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    0,
    0,
    0,
    EXTRACT(WEEK FROM NOW())::integer,
    EXTRACT(YEAR FROM NOW())::integer,
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
