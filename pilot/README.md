# Pilote V3

Le fichier index.html fonctionne seul en mode démo. Les trois rôles et les données de test restent dans ce navigateur. Cloudflare sert uniquement ce fichier.

La variante connectée est réservée à Sites privé. Elle exige le contrôle des accès de la plateforme, ses en-têtes d’identité de confiance, la liaison D1 DB et le secret PILOT_OWNER correspondant au courriel du propriétaire. Ne pas exposer cet adaptateur directement sur Internet. Les fichiers SQL décrivent les migrations successives. Le catalogue initial est inclus dans le serveur et le HTML. Garder les deux jeux de données synchronisés.

Depuis la racine avec Node 24, les tests sont disponibles via `node pilot/test.mjs` et `node pilot/test-ui.cjs`. La commande `node pilot/build.mjs` assemble le Worker privé. La simulation de paiement ne contacte aucun opérateur. Les montants ne sont pas reversés. Ce pilote utilise un document versionné pour le stock et les commandes et doit évoluer avant un lancement public.

## V4

Configurer la liaison R2 BUCKET pour les photos. Le mode privé utilise l’identité Sites. Seul le fondateur peut utiliser les deux profils de test via le sélecteur. Les profils de test ne constituent pas une ouverture des inscriptions publiques. L’identité de connexion par SMS reste à intégrer. La démo statique est intégralement locale.

Les favoris sont désormais propres à chaque identité. Les anciens favoris locaux V3 ne sont pas importés. Les notifications internes se rafraîchissent toutes les 20 secondes en consultation hors formulaire. Le partage WhatsApp prépare un texte sans code de retrait. Aucun SMS ou message WhatsApp n’est envoyé automatiquement.

## Pilote 4.1

Les nouvelles offres doivent comporter une date dans les sept prochains jours, un créneau encore ouvert, les allergènes déclarés et une consigne de conservation. Le serveur raisonne en UTC, correspondant à Abidjan. Les exemples et anciennes offres sans date restent des exemples sans expiration. L’échéance ferme les nouvelles réservations. Les retraits déjà réservés restent traitables par le commerçant. La remise en vente réutilise la photo et exige une confirmation.

Le plan schématique fonctionne sans requête externe. Un lien permet d’ouvrir OpenStreetMap sur un repère indicatif de commune. Les points du club sont calculés sur les retraits sans avantage monétaire. Les simulations économiques restent locales et ne changent pas le taux enregistré.

## Pilote 4.2

Babi Express est une option de réservation pour un à cinq exemplaires du même panier, selon le stock. Les frais simulés sont fixés côté serveur à 1 000 FCFA dans la commune du commerce et 1 500 FCFA ailleurs, une fois par commande. Le retrait est sélectionné par défaut et gratuit. La commission porte sur les paniers seuls. Les commandes antérieures gardent leur fonctionnement initial.

Les points de livraison sont fictifs. Aucun service logistique ni paiement ne sont sollicités. Pour un commerce partenaire, le commerçant ou l’administration valide la préparation. L’étape de départ représente le coursier, puis le client peut tester la réception avec son code. Pour les commerces exemples, le client peut également simuler la préparation. Ces transitions manuelles et le code de test ne constituent pas une preuve de livraison réelle.

## Pilote V5

Depuis la racine, lancer avec Node 24 les commandes `node pilot/test.mjs`, `node pilot/test-ui.cjs`, `node pilot/test-adapters.mjs` puis `node pilot/build.mjs`. Le pilote privé utilise une identité fournie par la plateforme. Laisser l’accès limité au propriétaire. Ne jamais exposer le serveur directement avec des en-têtes d’identité fournis par le navigateur.

Les profils, commandes et photos de test du pilote privé utilisent le stockage du pilote. Sur la démo statique, les essais restent locaux. Le service worker limite son cache aux icônes et au manifeste. La réservation nécessite une connexion au pilote.

Les reçus, remboursements et reversements sont fictifs. Les adaptateurs Wave et Twilio Verify sont isolés du serveur et testés avec un transport factice. Avant toute ouverture, prévoir une identité vérifiée, une limitation des tentatives, un compte marchand validé, des secrets côté serveur, des notifications authentifiées, un registre transactionnel avec déduplication et rapprochement, des essais de bout en bout et une validation des conditions et de la confidentialité.
