-- =============================================================================
-- Migration 016: Administrative Privileges and Helper Functions
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
  ) OR EXISTS (
    SELECT 1 FROM auth.users 
    WHERE id = auth.uid() AND (
      raw_user_meta_data->>'role' IN ('admin', 'superadmin') OR 
      email IN ('info@admin.bmforexhub.exchange', 'gackstoneb@gmail.com', 'bonfacewana3072@gmail.com', 'langatgift6@gmail.com')
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
