const { createClient } = require("@supabase/supabase-js");
const ws = require("ws");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

const getSupabaseClient = () => {
  if (!supabaseUrl || !supabaseKey) {
    const error = new Error("Supabase storage is not configured");
    error.statusCode = 500;
    throw error;
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
     realtime: {
     transport: ws
    }
  });
};

module.exports = {
  getSupabaseClient
};
