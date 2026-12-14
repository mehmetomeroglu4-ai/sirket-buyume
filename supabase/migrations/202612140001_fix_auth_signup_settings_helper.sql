-- FinSözlük: fix auth signup gate after moving the settings helper into private.
-- The helper is intentionally private; the auth.users trigger must call that schema.
-- Previously this trigger called public.fsz_site_setting_bool(), which no longer existed
-- and caused Supabase Auth to reject every new account with "Database error saving new user".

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
