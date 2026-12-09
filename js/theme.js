/* =========================================================
   AURA — theme.js
   Applies the owner's custom color choices (set from the admin
   dashboard's Settings tab) on top of the default palette.
   Safe no-op if Supabase isn't configured yet, or if no custom
   colors have been saved — the built-in palette is used as-is.
   ========================================================= */
(async function applyCustomTheme(){
  if (typeof SUPABASE_CONFIGURED === "undefined" || !SUPABASE_CONFIGURED) return;
  try{
    const headers = { apikey: SUPABASE_ANON_KEY };
    if (SUPABASE_ANON_KEY && SUPABASE_ANON_KEY.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
    }
    const res = await fetch(`${SUPABASE_URL}/rest/v1/site_settings?select=*&id=eq.1`, { headers });
    if(!res.ok) return;
    const rows = await res.json();
    const s = rows && rows[0];
    if(!s) return;
    const root = document.documentElement.style;
    if(s.color_ivory) root.setProperty("--ivory", s.color_ivory);
    if(s.color_beige) root.setProperty("--beige", s.color_beige);
    if(s.color_rose)  root.setProperty("--rose", s.color_rose);
    if(s.color_brown) root.setProperty("--brown", s.color_brown);
  }catch(e){ /* keep default palette */ }
})();
