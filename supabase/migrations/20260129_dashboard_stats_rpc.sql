-- Dashboard stats RPC function
-- Returns counts only for better performance
CREATE OR REPLACE FUNCTION get_dashboard_stats()
RETURNS JSON AS $$
BEGIN
  RETURN json_build_object(
    'companies', (SELECT COUNT(*) FROM company),
    'contacts', (SELECT COUNT(*) FROM contact),
    'quotes', (SELECT COUNT(*) FROM quote),
    'acceptedQuotes', (SELECT COUNT(*) FROM quote WHERE status = 'approved')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
