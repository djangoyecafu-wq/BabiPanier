# BabiPanier — version publique pilote

Module séparé de la recette privée (`cloud/`, derrière Cloudflare Access) et du
site démo statique. Aucun déploiement public sans validation finale d'Arnaud.

## Ce que contient ce module

- `worker.mjs` — Worker Cloudflare autonome : catalogue public, inscription
  client/commerçant par e-mail ou mobile ivoirien + mot de passe (PBKDF2,
  sessions cookie HttpOnly, limitation des tentatives), rôles recalculés côté
  serveur (fondateur via `FOUNDER_ID`, équipe/Christ via `STAFF_IDS`, jamais
  visibles ni modifiables par le navigateur), validation commerçant avant
  publication, paniers avec cases allergènes/conservation, réservation retrait
  uniquement, code de retrait révélé seulement après paiement confirmé.
- Paiement pilote Wave manuel : réservation bloquée 30 minutes, montant exact
  + référence de commande, confirmation par l'équipe après vérification dans
  l'historique Wave (référence de transaction unique, jamais sur capture
  client), expiration automatique et libération du stock.
- Règles affichées et appliquées : remboursement intégral si le commerçant
  annule une commande payée, avoir au premier non-retrait du pilote, commission
  15 %, prix cible 1 000–1 500 FCFA.
- `html.mjs` — interface PWA mobile (manifeste + service worker servis par le
  Worker), parcours client, commerçant et équipe.
- `schema.sql` — schéma D1 normalisé (users, sessions, shops, offers, orders,
  audit), à appliquer uniquement sur la nouvelle base de production.
- `test.mjs` — parcours complet automatisé sur SQLite en mémoire :
  `node public/test.mjs`.
- `wrangler.example.jsonc` — configuration du nouveau Worker `babipanier-app`
  et de la nouvelle base D1 `babipanier-prod`, à compléter au déploiement.

## Limites assumées du pilote

- Pas de vérification e-mail/SMS à l'inscription (aucun coût) : un compte peut
  être créé avec un identifiant non vérifié. Le garde-fou est la validation
  manuelle des commerçants par Christ/Arnaud et la confirmation manuelle des
  paiements. Ajouter OTP téléphone ou e-mail avant montée en charge.
- Mot de passe oublié assisté (30 décembre 2026) : demande depuis la page de
  connexion (réponse générique, sans révéler si le compte existe), code
  temporaire à usage unique généré par l'équipe (fondateur/Christ) dans son
  espace, haché côté serveur, valable 1 heure, 5 essais maximum, transmis
  par WhatsApp ou en personne après vérification d'identité. Aucun envoi
  e-mail/SMS automatique au pilote ; passer à un OTP e-mail/téléphone avant
  montée en charge. La table `reset_requests` est créée par le Worker si
  elle n'existe pas encore (pas de migration manuelle D1 nécessaire).
- Photos de paniers non incluses dans ce module (la recette les gère) : à
  ajouter via R2 ou D1 après le premier pilote si les commerçants le demandent.
- Reversements commerçants manuels, suivi dans les commandes du commerce
  (net = montant − commission 15 %).
- Avoir de non-retrait enregistré sur le compte, déduction manuelle au pilote.

## Déploiement (après validation d'Arnaud uniquement)

1. Créer la base D1 `babipanier-prod` et le Worker `babipanier-app` dans le
   compte Cloudflare d'Arnaud (plan gratuit suffisant au pilote).
2. Copier `wrangler.example.jsonc` en `wrangler.jsonc`, renseigner l'ID D1,
   `FOUNDER_ID` (identifiant d'Arnaud), `STAFF_IDS` (identifiant de Christ),
   `WAVE_NUMBER` et/ou `WAVE_PAYMENT_LINK`.
3. Appliquer `schema.sql` sur la base de production.
4. Déployer depuis `public/` (`npx wrangler deploy`), vérifier l'URL
   `babipanier-app.<sous-domaine>.workers.dev`.
5. Test réel avec Christ : il crée son compte, Arnaud vérifie le rôle équipe,
   inscription d'un commerce test, validation, panier, réservation, paiement
   Wave réel à petit montant, confirmation, retrait avec code.
6. Seulement ensuite : Christ inscrit les commerçants directement pendant ses
   visites et les valide sur place avec eux.
