# Pilote V3

Le fichier index.html fonctionne seul en mode démo. Les trois rôles et les données de test restent dans ce navigateur. Cloudflare sert uniquement ce fichier.

La variante connectée est réservée à Sites privé. Elle exige le contrôle des accès de la plateforme, ses en-têtes d’identité de confiance, la liaison D1 DB et le secret PILOT_OWNER correspondant au courriel du propriétaire. Ne pas exposer cet adaptateur directement sur Internet. Les fichiers SQL décrivent les migrations successives. Le catalogue initial est inclus dans le serveur et le HTML. Garder les deux jeux de données synchronisés.

Depuis la racine avec Node 24, les tests sont disponibles via `node pilot/test.mjs` et `node pilot/test-ui.cjs`. La commande `node pilot/build.mjs` assemble le Worker privé. La simulation de paiement ne contacte aucun opérateur. Les montants ne sont pas reversés. Ce pilote utilise un document versionné pour le stock et les commandes et doit évoluer avant un lancement public.
