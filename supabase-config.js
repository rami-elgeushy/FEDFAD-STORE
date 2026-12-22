// =========================================
// FADFAD - SUPABASE CONFIGURATION
// =========================================

const SUPABASE_URL = "https://ansawevqponfbbduaunk.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_-9_DQ4z6IAev84-A-qnjyQ_wUqU06Qn";

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Supabase connected successfully ❤️");