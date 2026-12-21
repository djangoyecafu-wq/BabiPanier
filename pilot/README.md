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

## Pilote privé V5.1

Le fondateur ouvre Admin → Gérer mon équipe. Deux adresses personnelles peuvent être enregistrées, avec les droits choisis sur les dossiers, les offres, le suivi et le support. Les droits ne donnent pas accès au site privé lui-même. Ne jamais donner des droits d’édition du projet ou de la base aux collaborateurs. Le site doit fournir une identité et une adresse authentifiées. La démo publique reste locale, sans gestion des comptes.

Chaque collaborateur demande une session depuis Équipe. Le fondateur appelle la personne sur un numéro déjà connu, saisit les six caractères affichés par celle-ci et vérifie les droits. Demande valable dix minutes, puis huit heures de session maximum. La première validation associe le compte à son identifiant. Une modification des droits termine la session. En cas de perte du téléphone, fermer la session depuis Admin. Pour un départ, retirer le membre et son autorisation de visite sur le site.

Cette approbation humaine complète la connexion de la plateforme. Elle ne garantit pas une authentification multifacteur du fournisseur, en particulier pour le fondateur. Avant ouverture, imposer la MFA auprès du fournisseur d’identité. Les droits sont recalculés à chaque requête. Les données déjà affichées peuvent rester visibles jusqu’à actualisation. Le journal conserve les 200 dernières actions enregistrées dans le pilote, sans garantie d’archivage permanent.

## Pilote V7

Les évolutions de la V5.2 à la V7 sont regroupées sur une seule branche issue de la V5.1. Le pilote conserve la même base. Les tables supplémentaires de staging sont réservées à des tests isolés.

- V5.2. Les clients voient le statut de chaque offre, le montant économisé hors livraison et des filtres rapides. Le fondateur peut masquer les exemples dans Admin. Cette action est réversible et bloque aussi la réservation des exemples côté serveur. Les commandes passées restent visibles.
- V5.3. Les profils privés reposent toujours sur la connexion de la plateforme. Le module séparé staging/services.mjs prépare une identité par téléphone, la vérification d’un code à usage unique et un cookie limité à une heure. Il exige un limiteur externe. Aucune inscription publique, aucun envoi de SMS. Prévoir des routes protégées, des contrôles d’origine, les durées de conservation, la suppression des données et la vérification du fournisseur avant activation.
- V5.4. Le registre de test Wave déduplique les commandes et les transactions et compare la réponse du prestataire au montant attendu. La fonction de lecture de commande doit provenir d’un service serveur avec réservation de stock. Aucun branchement au panier réel. Il reste à gérer les notifications authentifiées, les expirations de stock, les annulations, les remboursements et les incidents de rapprochement avant tout encaissement. La table invoices ne déclenche aucun versement.
- V5.5. Le code de parrainage s’échange entre deux profils déjà autorisés au pilote. Un point pour chacun au premier retrait du filleul, une seule fois. Un badge fictif coûte cinq points. Les alertes filtrent les offres dans la cloche du navigateur. Les préférences sont stockées sur l’appareil. Aucun push externe.
- V6. Le répertoire mobile prépare une démonstration locale Capacitor pour iOS et Android. Depuis mobile, npm run build crée les ressources sans accès réseau. Une fois les dépendances disponibles, npm run android et npm run ios génèrent les projets sur des machines équipées des SDK. Vérifier les appareils et les liens externes, personnaliser les icônes et les identifiants, signer et valider avant distribution. Ne jamais présenter cette démo comme le pilote synchronisé.
- V7. Le modèle de régression compare trois à sept créneaux antérieurs du même commerce et de la même catégorie par proximité du prix, du nom, de l’heure et du jour de semaine. Il estime les quantités récupérées, sans mesurer la demande perdue à rupture. Il exclut les offres bloquées et masquées. Évaluer l’erreur sur des ventes réelles futures avant de s’appuyer sur ces estimations. Les exemples fictifs restent séparés de l’historique.

Tests depuis la racine avec Node 24

    node pilot/test.mjs
    node pilot/test-ui.cjs
    node pilot/test-adapters.mjs
    node pilot/staging/test.mjs
    node pilot/build.mjs
    node mobile/build.mjs

## Audit V7.1

Exécuter `bash pilot/run-checks.sh` depuis la racine avec Node 24. Les tests isolent les identités, SQLite et les fichiers de test. Le scénario connecté reconstruit le Worker et contrôle les écrans sur un DOM simulé. Le paquet mobile réutilise les tests de l’interface web.

- Client. Retour à l’offre après création du profil, reçu cohérent avec le mode de remise, protection des notes et réclamations déjà envoyées.
- Pro. Un compte ne peut plus réserver sa propre offre partenaire. Le calcul du montant en attente utilise un indicateur de litige. Le message du client reste privé.
- Équipe. Autorisations déléguées limitées à l’action visée. Motif requis pour renvoyer un dossier. Mise à jour concurrente et fin de session traitées côté interface.
- Serveur. Limite de taille en lecture et gestion des demandes mal formées.

Avant ouverture, vérifier Safari iOS et Android sur appareils, les trois identités réelles, les photos du terrain, la restauration des données, les limites de charge et la gestion des sessions du fournisseur. Les flux SMS et Wave restent isolés. Ces essais ne constituent pas une certification de sécurité.

## Pilote privé V7.2 — inscriptions sur invitation

L’authentification est celle de Sites : chaque testeur utilise son propre
compte ChatGPT. Le profil, les favoris, le dossier commerçant et les commandes
sont associés à l’identifiant Sites, pas au navigateur. Les parcours Client
et Commerçant sont des préférences d’accueil, pas des droits. Un commerçant
doit toujours déposer son dossier et obtenir sa validation avant publication.
Aucun collaborateur ne reçoit de droit administratif via cette inscription.

Déploiement sur un environnement de test privé uniquement :

1. Conserver l’autorisation Sites au mode privé et utiliser une base de test
   séparée. Ne jamais exposer directement le Worker ni faire confiance à des
   en-têtes transmis par un navigateur. Les deux en-têtes d’identité doivent
   être renseignés et protégés par Sites.
2. Appliquer les migrations dans l’ordre `0000_clients.sql`, `0001_pilot.sql`,
   `0002_enrollment.sql` sur une base neuve. Pour une base privée existante,
   sauvegarder et appliquer uniquement la migration `0002_enrollment.sql` ;
   les profils existants ne sont pas supprimés, et leur premier consentement
   à la V7.2 ne sera daté qu’au prochain enregistrement.
3. Définir `PILOT_OWNER` et, pour les testeurs invités côté Sites,
   `PILOT_ENROLLMENT_EMAILS` (adresses autorisées séparées par une virgule,
   côté serveur uniquement, jamais dans le dépôt). Sans liste, seul le
   propriétaire passe le contrôle applicatif. Retirer un testeur des deux
   listes pour mettre fin à son accès, sans supprimer son historique.
4. Exécuter `bash pilot/run-checks.sh` (Node 24). Puis, sur les appareils de
   test, créer un compte Client et un compte Commerçant distincts. Reprendre
   chaque profil sur un second navigateur connecté au même compte, vérifier
   qu’un compte non invité est refusé et qu’un dossier en attente ne peut pas
   publier. Ne pas utiliser les profils de démonstration du fondateur comme
   preuve de validation de l’authentification réelle.

Aucun SMS ni paiement réel. L’inscription publique, l’activation des
collaborateurs et la validation sur les téléphones sont hors de ce brouillon.

## V7.3 — Équipe Paris et Abidjan

Appliquer en plus la migration 0003_profile_version.sql. Le profil dispose d’une version à renvoyer lors de sa modification ou suppression. Un conflit renvoie 409 et le client recharge les informations enregistrées.

Le site reste privé. En plus de l’accès visiteur nominatif dans Sites, le serveur exige une adresse autorisée par PILOT_ENROLLMENT_EMAILS pour les testeurs ou un membre enregistré explicitement par le fondateur pour l’équipe. Garder les adresses de l’équipe hors de la liste des testeurs si une révocation doit couper tout accès applicatif. Retirer également les droits de visite dans Sites lors d’un départ.

Depuis Admin → Gérer mon équipe, le fondateur peut enregistrer ensemble les deux adresses distinctes lorsque la liste est vide. Aucune invitation automatique. L’onglet Équipe s’ouvre pour ces membres, qui demandent ensuite une session. Le fondateur contrôle le code par téléphone avant validation. Les alertes sont internes à l’application. Une adresse enregistrée ne donne aucune autorisation financière. Les essais réalisés sous Node 24 utilisent des identités fictives. Vérifier les comptes et les appareils réels avant d’élargir le pilote.

## V8 — Pré-lancement privé

Dans Admin, Essai terrain affiche les indicateurs cumulés du pilote. Préparer la répétition nécessite une offre partenaire disponible. Le serveur bloque ensuite les nouvelles commandes de démonstration sur les douze exemples, la livraison et les modes Mobile Money. Les retraits sont fictifs. Terminer la répétition restaure le réglage précédent sans supprimer les commandes.

Essai recommandé avec trois comptes autorisés

1. Un commerçant dépose son dossier. Une personne habilitée le valide. Le commerçant publie deux paniers sur un créneau futur.
2. Le fondateur lance la répétition. Un client réserve puis annule. Vérifier le retour du stock à deux.
3. Réserver à nouveau, tester le refus d’un code erroné, puis faire valider le bon code au commerçant. Contrôler le reçu et la baisse du stock à un.
4. Signaler une difficulté et vérifier son traitement par Opérations. Le fondateur contrôle le journal puis termine la répétition.

Si les chiffres divergent, arrêter la répétition et conserver les références de test. Ne pas accepter de fonds. Le registre de préproduction peut reprendre une session Wave connue après une interruption en vérifiant côté serveur sa référence, sa devise et son montant. Aucune route publique de paiement. Vérifier le compte marchand et les notifications du prestataire, les remboursements, la logistique, les conditions commerciales, les appareils et les accès avant toute ouverture.

## V8.1 — Suivi des essais

Dans Admin, Prospection permet au fondateur et aux membres disposant du droit de vérification des commerces de suivre une enseigne par commune. Indiquer uniquement le nom commercial et l’agence. Aucun renseignement personnel. La cloche affiche les relances à échéance lors de la consultation de l’application. Aucun envoi automatique. Le bouton de présentation ouvre un texte pour les visites. Une fiche de prospection ne donne aucun accès et ne valide aucun commerce.

Chaque nouvelle répétition crée un bilan dans Admin. Les commandes antérieures restent dans les totaux généraux. Le rattachement se fait à la réservation. Après la fin de la séance, un retrait, une annulation ou une réclamation met à jour son bilan.

## V8.2 — Kit terrain

Sur la démo statique, ajouter #demo à l’adresse de prévisualisation pour ouvrir uniquement la présentation locale. Les trois parcours sont indépendants des commandes et du stock. Le lien ne donne aucun droit sur le pilote privé.

Dans le pilote privé, Admin → Prospection propose la démonstration, un message pour Wave et un bilan par enseigne. L’équipe autorisée à vérifier les commerces peut également enregistrer les résultats de visite. Un refus clôt la fiche et enlève la relance. Aucun envoi automatique.

## V8.3 — Marcory

La tournée privée présente cinq pistes à vérifier. Les membres habilités peuvent ouvrir la source, appeler et enregistrer une fiche. Aucun envoi automatique ni publication au catalogue. Conserver les indices des pistes déjà enregistrées.

## V10 — Candidat privé
Dans Prospection, attribuer chaque fiche à Terrain 1, Terrain 2 ou Fondateur. Ces libellés organisent le travail et ne donnent aucun droit. Les objectifs sont cumulés, les étapes déclaratives. Les deux dernières vérifications exigent une simulation du refus et un essai iPhone. Pour compter un essai, choisir Souhaite un essai, Essai terminé et la huitième étape. Une clôture sans suite remet la progression à zéro.
Le bilan des commandes de répétition est distinct des déclarations terrain. Aucun passage automatique en production. Pas de paiement, SMS ou livraison réels.
