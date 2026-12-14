// Point d'entrée : prépare la synchronisation de campagne (si Firebase est configuré),
// puis lance l'application.
import { firebaseConfig } from './firebase-config.js';

if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  await import('./sync.css');
  const { startSync } = await import('./sync.js');
  await startSync();
}
await import('./src.js');
