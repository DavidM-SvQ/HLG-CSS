-- ============================================================================
-- Fantasy Ciclismo HLG — Esquema y Políticas de Seguridad (RLS) para Supabase
-- Script idempotente: puedes ejecutarlo directamente en el SQL Editor de Supabase
-- ============================================================================

-- 1. Tabla de Administradores (fuente de verdad para permisos de escritura)
CREATE TABLE IF NOT EXISTS public.admins (
    email TEXT PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- Inserta el administrador principal (puedes añadir otros correos aquí o desde Table Editor)
INSERT INTO public.admins (email)
VALUES ('davidmv1985@gmail.com')
ON CONFLICT (email) DO NOTHING;

-- Función auxiliar segura para comprobar si el usuario autenticado es administrador
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.role() = 'authenticated'
    AND EXISTS (
      SELECT 1
      FROM public.admins a
      WHERE lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

DROP POLICY IF EXISTS "Admins can read admins table" ON public.admins;
CREATE POLICY "Admins can read admins table"
  ON public.admins
  FOR SELECT
  USING (public.is_admin());

-- 2. Tabla principal de ficheros sincronizados (global_files)
CREATE TABLE IF NOT EXISTS public.global_files (
    id TEXT PRIMARY KEY,
    data JSONB,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.global_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public access to global files" ON public.global_files;
DROP POLICY IF EXISTS "Public read non-admin global files" ON public.global_files;
DROP POLICY IF EXISTS "Admin insert global files" ON public.global_files;
DROP POLICY IF EXISTS "Admin update global files" ON public.global_files;
DROP POLICY IF EXISTS "Admin delete global files" ON public.global_files;

-- Lectura pública solo para datos deportivos; documentos internos solo para admin
CREATE POLICY "Public read non-admin global files"
  ON public.global_files
  FOR SELECT
  USING (
    id NOT IN ('google_sheets_urls', 'ideas_tracker_rich', 'published_races')
    OR public.is_admin()
  );

CREATE POLICY "Admin insert global files"
  ON public.global_files
  FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin update global files"
  ON public.global_files
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin delete global files"
  ON public.global_files
  FOR DELETE
  USING (public.is_admin());

-- 3. Tabla de Analíticas (analytics_events)
CREATE TABLE IF NOT EXISTS public.analytics_events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    event_name TEXT NOT NULL,
    event_data JSONB DEFAULT '{}'::jsonb,
    session_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Asegurar columnas si existía una versión antigua de la tabla
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS event_name TEXT;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS event_data JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS session_id TEXT;

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name_created_at
  ON public.analytics_events (event_name, created_at DESC);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read all" ON public.analytics_events;
DROP POLICY IF EXISTS "Insert for all" ON public.analytics_events;
DROP POLICY IF EXISTS "Public insert access" ON public.analytics_events;
DROP POLICY IF EXISTS "Admin read access" ON public.analytics_events;
DROP POLICY IF EXISTS "Admin delete analytics" ON public.analytics_events;

-- Visitantes pueden registrar eventos con validación de tamaño; solo admin lee o borra
CREATE POLICY "Public insert access"
  ON public.analytics_events
  FOR INSERT
  WITH CHECK (
    event_name IS NOT NULL
    AND char_length(event_name) BETWEEN 1 AND 100
    AND (session_id IS NULL OR char_length(session_id) <= 128)
  );

CREATE POLICY "Admin read access"
  ON public.analytics_events
  FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admin delete analytics"
  ON public.analytics_events
  FOR DELETE
  USING (public.is_admin());

-- RPC de agregación en servidor para AdminAnalyticsView (sin límite de 1.000 filas en cliente)
CREATE OR REPLACE FUNCTION public.get_analytics_summary(
  p_start TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_end TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_exclude_admin BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  WITH filtered AS (
    SELECT event_name, event_data, session_id
    FROM public.analytics_events
    WHERE (p_start IS NULL OR created_at >= p_start)
      AND (p_end IS NULL OR created_at <= p_end)
      AND (NOT p_exclude_admin OR COALESCE((event_data ->> 'is_admin')::boolean, false) = false)
  ),
  totals AS (
    SELECT
      COUNT(*)::int AS total_events,
      COUNT(DISTINCT session_id)::int AS unique_sessions
    FROM filtered
  ),
  tab_visits AS (
    SELECT
      event_data ->> 'publicTab' AS tab,
      COUNT(*)::int AS vistas
    FROM filtered
    WHERE event_name = 'page_view'
      AND event_data ->> 'page' = 'app_navigation'
      AND NULLIF(event_data ->> 'publicTab', '') IS NOT NULL
    GROUP BY 1
    ORDER BY 2 DESC
  ),
  team_visits AS (
    SELECT
      event_data ->> 'selectedTeam' AS name,
      COUNT(*)::int AS vistas
    FROM filtered
    WHERE event_name = 'page_view'
      AND event_data ->> 'page' = 'app_navigation'
      AND NULLIF(event_data ->> 'selectedTeam', '') IS NOT NULL
    GROUP BY 1
    ORDER BY 2 DESC
    LIMIT 10
  ),
  race_clasificacion AS (
    SELECT
      event_data ->> 'selectedRace' AS name,
      COUNT(*)::int AS vistas
    FROM filtered
    WHERE event_name = 'page_view'
      AND event_data ->> 'page' = 'app_navigation'
      AND (
        event_data ->> 'publicTab' IN ('resultados', 'race')
        OR event_data ->> 'baseTab' IN ('resultados', 'race')
      )
      AND NULLIF(event_data ->> 'selectedRace', '') IS NOT NULL
    GROUP BY 1
    ORDER BY 2 DESC
    LIMIT 10
  ),
  race_startlist AS (
    SELECT
      event_data ->> 'selectedRace' AS name,
      COUNT(*)::int AS vistas
    FROM filtered
    WHERE event_name = 'page_view'
      AND event_data ->> 'page' = 'app_navigation'
      AND (
        event_data ->> 'publicTab' = 'startlist'
        OR event_data ->> 'baseTab' = 'startlist'
      )
      AND NULLIF(event_data ->> 'selectedRace', '') IS NOT NULL
    GROUP BY 1
    ORDER BY 2 DESC
    LIMIT 10
  ),
  cyclist_visits AS (
    SELECT
      COALESCE(
        NULLIF(event_data ->> 'entityName', ''),
        NULLIF(event_data ->> 'selectedCyclist', '')
      ) AS name,
      COUNT(*)::int AS vistas
    FROM filtered
    WHERE (
        (event_name = 'entity_view' AND event_data ->> 'entityType' = 'cyclist')
        OR (event_name = 'page_view' AND NULLIF(event_data ->> 'selectedCyclist', '') IS NOT NULL)
      )
      AND COALESCE(
        NULLIF(event_data ->> 'entityName', ''),
        NULLIF(event_data ->> 'selectedCyclist', '')
      ) IS NOT NULL
    GROUP BY 1
    ORDER BY 2 DESC
    LIMIT 10
  ),
  exports_agg AS (
    SELECT
      event_data ->> 'item' AS name,
      COUNT(*) FILTER (WHERE event_data ->> 'type' = 'image_copy')::int AS image_copy,
      COUNT(*) FILTER (WHERE event_data ->> 'type' = 'text_copy')::int AS text_copy,
      COUNT(*) FILTER (WHERE event_data ->> 'type' = 'image_download')::int AS image_download,
      COUNT(*)::int AS total
    FROM filtered
    WHERE event_name = 'export'
      AND NULLIF(event_data ->> 'item', '') IS NOT NULL
    GROUP BY 1
    ORDER BY 5 DESC
  )
  SELECT jsonb_build_object(
    'uniqueSessions', (SELECT unique_sessions FROM totals),
    'totalEvents', (SELECT total_events FROM totals),
    'tabVisits', COALESCE((SELECT jsonb_agg(jsonb_build_object('tab', tab, 'vistas', vistas)) FROM tab_visits), '[]'::jsonb),
    'teamVisits', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', name, 'vistas', vistas)) FROM team_visits), '[]'::jsonb),
    'cyclistVisits', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', name, 'vistas', vistas)) FROM cyclist_visits), '[]'::jsonb),
    'raceClasificacionVisits', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', name, 'vistas', vistas)) FROM race_clasificacion), '[]'::jsonb),
    'raceStartlistVisits', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', name, 'vistas', vistas)) FROM race_startlist), '[]'::jsonb),
    'exports', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', name, 'image_copy', image_copy, 'text_copy', text_copy, 'image_download', image_download, 'total', total)) FROM exports_agg), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_analytics_summary(TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_analytics_summary(TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE, BOOLEAN) TO authenticated;

-- 4. Tablas relacionales heredadas (aseguradas para evitar escritura anónima)
CREATE TABLE IF NOT EXISTS public.equipos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    equipo_completo TEXT UNIQUE NOT NULL,
    equipo_breve TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ciclistas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nombre TEXT UNIQUE NOT NULL,
    pais TEXT,
    equipo TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.carreras (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nombre TEXT UNIQUE NOT NULL,
    categoria TEXT,
    fecha DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.puntos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    categoria TEXT NOT NULL,
    tipo TEXT NOT NULL,
    posicion INTEGER NOT NULL,
    puntos INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(categoria, tipo, posicion)
);

CREATE TABLE IF NOT EXISTS public.elecciones (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ciclista TEXT NOT NULL,
    nombre_tg TEXT,
    nombre_equipo TEXT,
    edad INTEGER,
    ronda INTEGER,
    pais TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(ciclista)
);

CREATE TABLE IF NOT EXISTS public.resultados (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    carrera TEXT NOT NULL,
    ciclista TEXT NOT NULL,
    tipo TEXT NOT NULL,
    posicion INTEGER NOT NULL,
    etapa TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['equipos', 'ciclistas', 'carreras', 'puntos', 'elecciones', 'resultados']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Public read all" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Insert for all" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Admin write all" ON public.%I;', tbl);
    EXECUTE format('CREATE POLICY "Public read all" ON public.%I FOR SELECT USING (true);', tbl);
    EXECUTE format(
      'CREATE POLICY "Admin write all" ON public.%I FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());',
      tbl
    );
  END LOOP;
END $$;

-- 5. Tabla de Crónicas y Previas IA en caché (ai_narratives)
CREATE TABLE IF NOT EXISTS public.ai_narratives (
    id TEXT PRIMARY KEY,
    season TEXT NOT NULL,
    race_name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('chronicle', 'preview')),
    content TEXT NOT NULL,
    tone TEXT DEFAULT 'periodistica',
    model TEXT,
    generated_by TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_narratives_season_kind
  ON public.ai_narratives (season, kind, updated_at DESC);

ALTER TABLE public.ai_narratives ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read ai narratives" ON public.ai_narratives;
DROP POLICY IF EXISTS "Admin insert ai narratives" ON public.ai_narratives;
DROP POLICY IF EXISTS "Admin update ai narratives" ON public.ai_narratives;
DROP POLICY IF EXISTS "Admin delete ai narratives" ON public.ai_narratives;

-- Todos los mánagers pueden leer al instante las crónicas y previas guardadas; solo admin escribe o borra
CREATE POLICY "Public read ai narratives"
  ON public.ai_narratives
  FOR SELECT
  USING (true);

CREATE POLICY "Admin insert ai narratives"
  ON public.ai_narratives
  FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin update ai narratives"
  ON public.ai_narratives
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin delete ai narratives"
  ON public.ai_narratives
  FOR DELETE
  USING (public.is_admin());

-- Recarga la caché de PostgREST
NOTIFY pgrst, 'reload schema';
