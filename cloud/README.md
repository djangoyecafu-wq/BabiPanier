# BabiPanier V11 et V12 — recette privée indépendante

Depuis la racine, Node 24, exécuter `node cloud/test.mjs`. Le test utilise SQLite, des identités de test signées localement et une mémoire temporaire pour les photos. Il ne contacte aucun service. Le Worker est généré dans cloud/out. L’ancien pilote reste inchangé.

## Déploiement strictement séparé
- Créer une base D1 vide babipanier-recette et un compartiment R2 privé babipanier-recette-photos, après vérification de la facturation. Ne jamais utiliser les données du pilote. Remplacer le champ database_id dans la configuration de recette.
- Depuis cloud, appliquer les quatre migrations 0000 à 0003 de ../pilot avec Wrangler D1. Vérifier la liste avant application. Exclure staging/schema.sql.
- Publier uniquement ce Worker depuis cloud, sans route sur le domaine public existant. Configurer Access sur le nom exact du Worker avec authentification par code e-mail et liste explicite des testeurs. Aucune règle de contournement. Variables TEAM_DOMAIN (origine HTTPS cloudflareaccess.com sans barre finale), ACCESS_AUD (audience de l’application), PILOT_OWNER (adresse privée du fondateur, secret Workers). En l’absence de signature valide, la page et les API refusent les requêtes. Le rôle fondateur dépend de l’adresse vérifiée et configurée.
- Vérifier le refus hors liste, la déconnexion, puis le parcours de trois comptes distincts sur téléphones. Utiliser uniquement des données de test. Vérifier les photos JPEG, les réservations concurrentes, le retrait et le retour du stock après annulation. Aucun paiement, SMS ou trajet réel.

## Limites
Les profils sont individuels et le catalogue partagé est enregistré dans une seule ligne D1 avec révision conditionnelle. Tout conflit exige une actualisation. Ce stockage convient à une petite recette et doit être normalisé avant montée en charge. Actualisation toutes les dix secondes hors formulaire ou dialogue actif. Le rôle de commerçant nécessite une validation manuelle. Supprimer son profil ne supprime pas les commandes passées ni l’identité Access. Avant le lancement, définir les règles de conservation et de suppression, contrôler les images et réaliser les essais en conditions réelles.
