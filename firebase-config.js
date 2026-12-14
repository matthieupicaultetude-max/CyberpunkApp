// Configuration Firebase du projet (console Firebase → Paramètres du projet → Vos applications → Web).
// Ces valeurs ne sont pas secrètes : elles sont publiées avec le site. La protection repose sur
// l'authentification anonyme, les règles de firestore.rules et le code de campagne.
// Tant que apiKey est vide, l'application fonctionne comme avant, sans synchronisation.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
