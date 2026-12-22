# BabiPanier V11 et V12 — recette privée indépendante

Depuis la racine, Node 24, exécuter `node cloud/test.mjs`. Le test utilise SQLite, des identités de test signées localement et des photos binaires de test en base. Il ne contacte aucun service. Le Worker est généré dans cloud/out. L’ancien pilote reste inchangé.

## Configuration de Workers Builds

Pour le Worker de test `babipanier-recette` uniquement, sélectionner la branche `feature/v12-cloudflare-prive`, le répertoire racine `/cloud`, la commande de build `test -f bootstrap.mjs` et la commande de déploiement `npx wrangler deploy`. Garder les builds d’aperçu désactivés. Vérifier que Cloudflare Access couvre tout le trafic de ce Worker avant les essais.

Après un changement de branche, vérifier le nom du Worker, la branche et le commit dans le nouveau journal. Ne pas relancer un ancien build de `main`. Un aperçu du Worker public `babipanier` ne confirme pas le déploiement de la recette.

## Déploiement strictement séparé
- La liaison DB cible babipanier-recette. Utiliser uniquement cette base de test dédiée. Les photos JPEG sont enregistrées dans D1.
- Ouvrir la racine du Worker avec le compte fondateur vérifié avant les autres testeurs. Sur base vide, les trois tables sont créées en un lot. Une base partiellement initialisée nécessite une vérification manuelle. Ne pas rejouer les migrations 0000 à 0004 après cette initialisation automatique.
- Publier uniquement ce Worker depuis cloud, sans route sur le domaine public existant. Configurer Access sur le nom exact du Worker avec authentification par code e-mail et liste explicite des testeurs. Aucune règle de contournement. Variables TEAM_DOMAIN (origine HTTPS cloudflareaccess.com sans barre finale), ACCESS_AUD (audience de l’application), PILOT_OWNER (adresse privée du fondateur, secret Workers). En l’absence de signature valide, la page et les API refusent les requêtes. Le rôle fondateur dépend de l’adresse vérifiée et configurée.
- Vérifier le refus hors liste, la déconnexion, puis le parcours de trois comptes distincts sur téléphones. Utiliser uniquement des données de test. Vérifier les photos JPEG, les réservations concurrentes, le retrait et le retour du stock après annulation. Aucun paiement, SMS ou trajet réel.

## Limites
Les profils sont individuels et le catalogue partagé est enregistré dans une seule ligne D1 avec révision conditionnelle. Tout conflit exige une actualisation. Ce stockage convient à une petite recette et doit être normalisé avant montée en charge. Actualisation toutes les dix secondes hors formulaire ou dialogue actif. Le rôle de commerçant nécessite une validation manuelle. Supprimer son profil ne supprime pas les commandes passées ni l’identité Access. Avant le lancement, définir les règles de conservation et de suppression, contrôler les images et réaliser les essais en conditions réelles.

## Photos de test
La photo est limitée à moins de 450 000 caractères en base64. Les octets sont séparés du catalogue dans offer_photos. Un lot D1 associe le stock et la photo. Une révision concurrente ne laisse pas de photo orpheline. En cas de panne, actualiser la liste avant de republier. Évaluer le volume de photos et prévoir une politique de purge avant tout déploiement à grande échelle.
