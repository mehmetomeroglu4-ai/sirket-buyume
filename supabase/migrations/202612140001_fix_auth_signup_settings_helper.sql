-- FinSözlük: fix auth signup gate after the settings helper was moved into private.
-- The helper is intentionally private; the auth.users trigger must call that schema.
-- Previously the trigger called public.fsz_site_setting_bool(), which did not exist
-- in production and caused Supabase Auth to reject every new account.

CREATE OR REPLACE FUNCTION private.fsz_site_setting_bool(p_key text, p_default boolean)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN p_key IN (
      'community_comments_enabled',
      'community_posting_enabled',
      'member_only_community',
      'member_registration_enabled',
      'google_login_enabled'
    )
    THEN COALESCE(
      (SELECT (s.value #>> '{}')::boolean
       FROM public.site_settings AS s
       WHERE s.key = p_key),
      p_default
    )
    ELSE p_default
  END;
$function$;

REVOKE ALL ON FUNCTION private.fsz_site_setting_bool(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.fsz_site_setting_bool(text, boolean) TO postgres;

CREATE OR REPLACE FUNCTION public.fsz_enforce_auth_signup_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_provider text;
BEGIN
  IF NOT private.fsz_site_setting_bool('member_registration_enabled', true) THEN
    RAISE EXCEPTION 'Yeni üye kaydı şu anda kapalı.';
  END IF;

  v_provider := COALESCE(NEW.raw_app_meta_data ->> 'provider', '');

  IF v_provider = 'google'
     AND NOT private.fsz_site_setting_bool('google_login_enabled', true) THEN
    RAISE EXCEPTION 'Google ile kayıt şu anda kapalı.';
  END IF;

  RETURN NEW;
END;
$function$;
