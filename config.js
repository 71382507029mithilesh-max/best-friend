/**
 * Optional Cloud Backend Configuration (Supabase)
 *
 * Out of the box, "Find My Best Friend" saves quizzes and responses in your
 * browser's localStorage so links keep working after page refreshes with zero setup.
 *
 * To let friends open your link on ANY phone/device AND send their scores back
 * to your Creator Results page:
 *   1. Create a free project at https://supabase.com
 *   2. Run `supabase-schema.sql` in the Supabase SQL Editor
 *   3. Paste your Project URL and anon public key below
 */
window.APP_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: ""
};
