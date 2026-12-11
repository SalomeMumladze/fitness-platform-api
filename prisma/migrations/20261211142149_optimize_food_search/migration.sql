CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS food_translations_name_trgm_idx
ON public.food_translations
USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS foods_brand_trgm_idx
ON public.foods
USING GIN (brand gin_trgm_ops);

CREATE INDEX IF NOT EXISTS food_translations_aliases_idx
ON public.food_translations
USING GIN (aliases);

CREATE INDEX IF NOT EXISTS foods_active_created_at_idx
ON public.foods ("createdAt" DESC, id ASC)
WHERE "isActive" = true;