const SUPABASE_URL = 'https://gjkyuiovacsoemwbzozx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdqa3l1aW92YWNzb2Vtd2J6b3p4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMjU3NjksImV4cCI6MjA5NjYwMTc2OX0._bnYzrwAR2j4tVob8masW1h7CxcldbaypnCAW-LvtBY';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function requireAdmin(redirectTo = 'login.html') {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) {
    location.href = redirectTo;
    return false;
  }

  const { data: isAdmin, error: adminError } = await supabaseClient.rpc('is_admin');

  if (adminError || isAdmin !== true) {
    await supabaseClient.auth.signOut();
    alert('Нет доступа к админке. Войдите под админ-аккаунтом.');
    location.href = redirectTo;
    return false;
  }

  return true;
}
