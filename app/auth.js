// =============================================================
//  auth.js — BTS Larache × Supabase Authentication
// =============================================================

const SUPABASE_URL  = 'https://rxzelywvxqkezswpqwmu.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ4emVseXd2eHFrZXpzd3Bxd211Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzNDI5MDIsImV4cCI6MjA5MDkxODkwMn0.qynrf6bX2O2KbEfGHJ68nig6Zjj4Aa8p8HxZhjJSpGY';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);

// ──────────────────────────────────────────────────────────────
//  Helpers
// ──────────────────────────────────────────────────────────────

function showAlert(msg, type = 'error') {
  let el = document.getElementById('bts-alert');
  if (!el) {
    el = document.createElement('div');
    el.id = 'bts-alert';
    const form = document.querySelector('.contact-form');
    if (form) form.insertBefore(el, form.firstChild);
  }
  el.className = `form-alert form-alert--${type}`;
  el.innerHTML = msg;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  if (!btn.dataset.original) btn.dataset.original = btn.textContent;
  if (loading) {
    btn.innerHTML = '<span class="btn-spinner"></span> Chargement…';
  } else {
    btn.textContent = btn.dataset.original;
  }
}

function translateError(msg) {
  if (msg.includes('Invalid login credentials'))  return 'Email ou mot de passe incorrect.';
  if (msg.includes('Email not confirmed'))         return "Confirmez d'abord votre email.";
  if (msg.includes('User already registered'))    return 'Cet email est déjà utilisé.';
  if (msg.includes('Password should be'))         return 'Le mot de passe doit contenir au moins 6 caractères.';
  if (msg.includes('Unable to validate'))         return 'Adresse email invalide.';
  if (msg.includes('signup_disabled'))            return 'Les inscriptions sont temporairement désactivées.';
  if (msg.includes('email_not_confirmed'))        return "Vérifiez votre email avant de vous connecter.";
  return msg;
}

// ──────────────────────────────────────────────────────────────
//  Nav — afficher session utilisateur
// ──────────────────────────────────────────────────────────────

async function updateNav() {
  const { data: { session } } = await db.auth.getSession();
  const navLinks = document.querySelector('.nav__links');
  if (!navLinks) return;

  const cta = navLinks.querySelector('.nav__link--cta');

  if (session) {
    const user = session.user;
    const meta = user.user_metadata || {};
    const displayName = meta.username || user.email.split('@')[0];

    // Remplacer le bouton Inscription par le nom d'utilisateur
    if (cta) {
      cta.textContent = '👤 ' + displayName;
      cta.removeAttribute('href');
      cta.style.cursor = 'default';
      cta.title = user.email;
    }

    // Ajouter bouton Déconnexion
    if (!navLinks.querySelector('.nav__link--logout')) {
      const logout = document.createElement('a');
      logout.className = 'nav__link nav__link--logout';
      logout.textContent = 'Déconnexion';
      logout.href = '#';
      logout.addEventListener('click', async (e) => {
        e.preventDefault();
        logout.textContent = '…';
        await db.auth.signOut();
        const isApp = window.location.pathname.includes('/app/');
        window.location.href = isApp ? '../index.html' : 'index.html';
      });
      navLinks.appendChild(logout);
    }
  }
}

// ──────────────────────────────────────────────────────────────
//  Page : Inscription
// ──────────────────────────────────────────────────────────────

function initSignup() {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    setLoading(btn, true);

    const username = (document.getElementById('username')?.value || '').trim();
    const email    = (document.getElementById('email')?.value    || '').trim();
    const password =  document.getElementById('password')?.value || '';
    const gender   = form.querySelector('input[name="gender"]:checked')?.value || '';
    const country  = document.getElementById('country')?.value || '';

    if (!username || !email || !password) {
      showAlert('⚠️ Veuillez remplir tous les champs obligatoires.');
      setLoading(btn, false);
      return;
    }

    const { error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: { username, gender, country }
      }
    });

    setLoading(btn, false);

    if (error) {
      showAlert('❌ ' + translateError(error.message));
    } else {
      showAlert(
        '✅ Compte créé avec succès !<br>Vérifiez votre boîte email pour confirmer votre inscription.',
        'success'
      );
      form.reset();

      // Redirection vers login après 3s
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 3000);
    }
  });
}

// ──────────────────────────────────────────────────────────────
//  Page : Connexion
// ──────────────────────────────────────────────────────────────

function initLogin() {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    setLoading(btn, true);

    // Le champ s'appelle "username" mais contient l'email
    const email    = (document.getElementById('username')?.value || '').trim();
    const password =  document.getElementById('password')?.value || '';

    if (!email || !password) {
      showAlert('⚠️ Veuillez remplir tous les champs.');
      setLoading(btn, false);
      return;
    }

    const { error } = await db.auth.signInWithPassword({ email, password });

    setLoading(btn, false);

    if (error) {
      showAlert('❌ ' + translateError(error.message));
    } else {
      showAlert('✅ Connexion réussie ! Redirection…', 'success');
      setTimeout(() => {
        window.location.href = '../index.html';
      }, 1000);
    }
  });
}

// ──────────────────────────────────────────────────────────────
//  Init principal
// ──────────────────────────────────────────────────────────────

(async () => {
  const path = window.location.pathname;

  // Si déjà connecté et sur une page auth → rediriger
  const { data: { session } } = await db.auth.getSession();
  if (session && (path.includes('login') || path.includes('signup'))) {
    window.location.href = '../index.html';
    return;
  }

  // Mettre à jour la nav
  await updateNav();

  // Init selon la page
  if (path.includes('signup')) initSignup();
  if (path.includes('login'))  initLogin();
})();
