// Pages légales publiques BabiPanier : confidentialité (requise par
// Google Play) et Digital Asset Links (vérification TWA Android).
// L'empreinte ci-dessous est celle de la clé d'upload Play. Après la
// création de l'application dans Play Console, ajouter aussi l'empreinte
// SHA-256 de la clé de signature Play (Play App Signing) dans ce tableau,
// sinon l'application Android affichera la barre d'adresse du navigateur.
export const assetLinks=[{
  relation:['delegate_permission/common.handle_all_urls'],
  target:{
    namespace:'android_app',
    package_name:'com.babipanier.app',
    sha256_cert_fingerprints:[
      '12:DE:92:89:C2:08:01:F8:D2:E8:C7:49:95:D2:BF:70:69:79:82:72:0B:5F:3E:48:52:D0:62:DB:CD:B3:FD:03'
    ]
  }
}]

export const privacyHtml=`<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>BabiPanier · Politique de confidentialité</title>
<meta name="description" content="Politique de confidentialité de BabiPanier, paniers surprise anti-gaspillage à Abidjan.">
<style>
body{font-family:system-ui,sans-serif;margin:0;background:#f9faf5;color:#12352a}
header{background:#07553e;color:#fff;padding:16px}header b{font-size:24px}
main{max-width:720px;margin:auto;padding:16px;line-height:1.55}
.card{background:#fff;border:1px solid #dce5dc;border-radius:16px;padding:16px;margin:12px 0}
a{color:#076447}
</style></head><body>
<header><b>BabiPanier</b><div>Paniers surprise anti-gaspillage à Abidjan</div></header>
<main>
<section class="card">
<h1>Politique de confidentialité</h1>
<p>Dernière mise à jour : 27 décembre 2026.</p>
<p>BabiPanier permet de réserver des paniers surprise d'invendus alimentaires à prix réduit chez des commerçants d'Abidjan, avec retrait sur place. Cette page explique quelles données nous traitons, pourquoi, et comment exercer tes droits. Contact : <a href="mailto:djangoyecafu@gmail.com">djangoyecafu@gmail.com</a>.</p>

<h2>Données que nous traitons</h2>
<ul>
<li><b>Compte</b> : e-mail ou numéro mobile ivoirien servant d'identifiant, nom, type de compte (client ou commerçant), numéro de téléphone si tu le fournis. Ton mot de passe n'est jamais conservé en clair : seule une empreinte hachée est stockée.</li>
<li><b>Commerce</b> (commerçants) : nom du commerce, quartier, commune, numéro Wave/WhatsApp, statut de validation, paniers publiés (nom, description, prix, stock, créneau de retrait, allergènes, conservation).</li>
<li><b>Commandes</b> : panier réservé, quantité, montant, statut, code de retrait, référence de la transaction Wave après vérification du paiement par l'équipe, historique des retraits, annulations, remboursements et non-retraits.</li>
<li><b>Sécurité</b> : tentatives de connexion (identifiant, adresse IP, horodatage) pour limiter les abus, journal d'audit des actions de l'équipe (validation de commerce, confirmation de paiement, remboursement), cookie de session strictement nécessaire à ta connexion.</li>
</ul>
<p>Nous ne demandons jamais ton code secret Wave ou Orange Money, ni tes coordonnées bancaires. Le paiement pilote se fait par Wave en dehors de l'application, avec la référence de ta commande.</p>

<h2>Pourquoi ces données</h2>
<ul>
<li>Créer et sécuriser ton compte, te connecter.</li>
<li>Afficher les paniers, gérer ta réservation, ton paiement vérifié manuellement, ton retrait avec code.</li>
<li>Valider les commerçants, reverser leur part, traiter remboursements et avoirs.</li>
<li>Prévenir la fraude et les abus, tenir une trace des actions sensibles.</li>
</ul>

<h2>Partage</h2>
<p>Nous ne vendons pas tes données et nous n'affichons pas de publicité. Tes données sont hébergées chez notre prestataire technique Cloudflare (application et base de données). Le commerçant chez qui tu retires un panier voit les informations nécessaires au retrait de ta commande. L'équipe BabiPanier accède aux données nécessaires à la validation des commerces, à la confirmation des paiements Wave et au support.</p>

<h2>Conservation</h2>
<p>Les données de compte et de commandes sont conservées le temps de ton utilisation du service et des obligations comptables et de preuve liées aux paiements. Les tentatives de connexion et journaux de sécurité sont conservés pour une durée limitée. Tu peux demander la suppression de ton compte et de tes données à l'adresse de contact ci-dessus ; certaines traces de transactions peuvent être conservées si la loi l'exige.</p>

<h2>Tes droits</h2>
<p>Tu peux demander l'accès à tes données, leur rectification ou leur suppression, en écrivant à <a href="mailto:djangoyecafu@gmail.com">djangoyecafu@gmail.com</a> depuis l'identifiant de ton compte. Nous répondons dans un délai raisonnable.</p>

<h2>Enfants</h2>
<p>BabiPanier s'adresse aux personnes en mesure de payer et de retirer un panier chez un commerçant. Si tu penses qu'un enfant nous a transmis des données sans autorisation, contacte-nous pour suppression.</p>

<h2>Modifications</h2>
<p>Cette politique peut évoluer avec le service, par exemple quand le paiement Wave automatisé remplacera la vérification manuelle. La version en vigueur est celle publiée sur cette page, avec sa date de mise à jour.</p>

<p><a href="/">Retour à BabiPanier</a></p>
</section>
</main></body></html>`
