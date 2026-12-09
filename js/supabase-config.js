/* =========================================================
   AURA — Supabase Configuration
   =========================================================
   This project is connected to the AURA Supabase project.
   Both the storefront and /admin read these two values.
   ========================================================= */

const SUPABASE_URL = "https://ogsbausvscgbnqicmevk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_99z6suMVMQdFoM4cRLthVA_3ZpJs8JJ";

const SUPABASE_CONFIGURED =
  SUPABASE_URL.startsWith("http") &&
  !!SUPABASE_ANON_KEY &&
  SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY";
