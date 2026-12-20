/**
 * Repo path: auth-guard.js  (3c-game-loader, root)
 * 3C Game Loader — Admin Auth Guard v1.0
 * ─────────────────────────────────────────────────────────────────────
 * Protects the ADMIN pages only. Players never load this file: the
 * games (game.html, landing, consent) stay public and unaffected.
 *
 * Sign-in: GitHub through Supabase (project Aurion 3C Mascot), the same
 * "Anica-blip Tools Auth" OAuth app as the other 3C tools. Supabase is
 * used for login only: no scores, no game data.
 * Owner only: signing in is not enough. After sign-in the guard asks the
 * database function is_owner(); anyone else is signed out of this app.
 * Fails closed: if the session or the owner check cannot be read, the
 * page stays hidden and the visitor is sent to the login page.
 *
 * HOW IT IS WIRED IN (every admin page, at the very top of <head>,
 * before all other scripts):
 *
 *   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>
 *   <script src="PATH/TO/auth-guard.js"></script>
 *
 * Sign out button: call  GameLoaderAuth.signOut()
 * Only the public anon key is in this file (allowed by the Standard);
 * no secret, no owner email.
 * ─────────────────────────────────────────────────────────────────────
 * Designed and Built with ❤️ by Claude (Anthropic) × Chef Anica
 * 3C Thread To Success™ Cooking Lab 🧪👨‍🍳
 */

// ─── CONFIG ────────────────────────────────────────────────────────────
const AUTH_CONFIG = {
  supabaseUrl: 'https://cgxjqsbrditbteqhdyus.supabase.co',
  supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNneGpxc2JyZGl0YnRlcWhkeXVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTExMTY1ODEsImV4cCI6MjA2NjY5MjU4MX0.xUDy5ic-r52kmRtocdcW8Np9-lczjMZ6YKPXc03rIG4',
  storageKey:  'sb-game-loader-login',
  loginPage:   'https://anica-blip.github.io/3c-game-loader/login.html'
};
// ───────────────────────────────────────────────────────────────────────

// Hide the page at once so protected content never flashes
document.documentElement.style.visibility = 'hidden';

(function () {
  const client = supabase.createClient(AUTH_CONFIG.supabaseUrl, AUTH_CONFIG.supabaseKey, {
    auth: { storageKey: AUTH_CONFIG.storageKey }
  });

  function redirectToLogin(reason) {
    const next = encodeURIComponent(window.location.href);
    const sep  = AUTH_CONFIG.loginPage.includes('?') ? '&' : '?';
    window.location.replace(
      `${AUTH_CONFIG.loginPage}${sep}next=${next}${reason ? '&reason=' + reason : ''}`
    );
  }

  // Public helper for the Sign out button on admin pages
  window.GameLoaderAuth = {
    signOut: async function () {
      try { await client.auth.signOut({ scope: 'local' }); } catch (e) { /* leave anyway */ }
      window.location.replace(AUTH_CONFIG.loginPage + '?reason=signed_out');
    }
  };

  // Session ends (expiry or sign-out in another tab): back to login with a clear message
  client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') redirectToLogin('expired');
  });

  (async function guardPage() {
    try {
      const { data: { session } } = await client.auth.getSession();

      // No session: send to login
      if (!session) { redirectToLogin(); return; }

      // Signed in is not enough: it must be the owner's account.
      const { data: isOwner, error: ownerError } = await client.rpc('is_owner');
      if (ownerError || isOwner !== true) {
        await client.auth.signOut({ scope: 'local' });
        redirectToLogin('not_owner');
        return;
      }

      // Owner session: reveal the page
      document.documentElement.style.visibility = 'visible';
    } catch (err) {
      console.error('[auth-guard] Error:', err);
      redirectToLogin();
    }
  })();
})();
