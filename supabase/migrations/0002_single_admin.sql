-- ============================================================================
-- CK BOOKS — Single Global Admin Enforcement (0002_single_admin.sql)
-- Guarantees at the PostgreSQL database level that ONLY ONE account in the
-- entire platform can ever hold role = 'admin'.
-- ============================================================================

-- Prevent a second row from ever being promoted to 'admin'
CREATE UNIQUE INDEX IF NOT EXISTS idx_single_global_admin
  ON public.profiles (role)
  WHERE role = 'admin';

-- Prevent normal users from changing their own role column via client API
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND current_user = 'authenticated' THEN
    RAISE EXCEPTION 'Only the database administrator can change account roles.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();
