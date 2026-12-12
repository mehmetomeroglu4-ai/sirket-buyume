-- FinSozluk security audit hardening (2026-12-12)
-- Records the manual Supabase hardening verified during the read-only audit.
-- Safe to re-run: REVOKE/GRANT and CREATE OR REPLACE are idempotent.

-- Remove non-row-level privileges from client roles on all audited public tables.
-- The 14 tables below were checked after the REVOKE; anon/authenticated have
-- no TRUNCATE, TRIGGER or REFERENCES privileges on them.
REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLE
  public.topics,
  public.comments,
  public.likes,
  public.favorites,
  public.community_reports,
  public.admin_audit_logs,
  public.community_follows,
  public.community_profiles,
  public.profiles,
  public.reports,
  public.site_announcements,
  public.site_banners,
  public.site_glossary_terms,
  public.site_settings
FROM anon, authenticated;

-- Allow authenticated users to submit reports and read only rows permitted by RLS.
GRANT INSERT, SELECT ON TABLE public.community_reports TO authenticated;

-- Moderators/admins can update only moderation fields; RLS still restricts rows.
GRANT UPDATE (status, reviewed_at)
ON TABLE public.community_reports
TO authenticated;

-- Keep the financial-history eligibility check available only to signed-in users.
REVOKE ALL ON FUNCTION public.is_verified_financial_history_member()
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_verified_financial_history_member()
TO authenticated;

-- Restrict the feature-gate helper to the three keys used by community RLS.
-- The empty search_path prevents object shadowing; the table is schema-qualified.
CREATE OR REPLACE FUNCTION public.fsz_site_setting_bool(
  p_key text,
  p_default boolean
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN p_key IN (
      'community_comments_enabled',
      'community_posting_enabled',
      'member_only_community'
    )
    THEN COALESCE(
      (
        SELECT (s.value #>> '{}')::boolean
        FROM public.site_settings AS s
        WHERE s.key = p_key
      ),
      p_default
    )
    ELSE p_default
  END;
$function$;

-- Preserve the intended RLS call paths without granting EXECUTE to PUBLIC.
REVOKE ALL ON FUNCTION public.fsz_site_setting_bool(text, boolean)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.fsz_site_setting_bool(text, boolean)
TO anon, authenticated;
