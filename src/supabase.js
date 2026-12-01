const { createClient } = require("@supabase/supabase-js");

function createSupabaseClients(config) {
  const authOptions = {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false
    }
  };

  return {
    publicClient: createClient(config.supabaseUrl, config.supabaseAnonKey, authOptions),
    serviceClient: createClient(config.supabaseUrl, config.supabaseServiceRoleKey, authOptions)
  };
}

module.exports = { createSupabaseClients };
