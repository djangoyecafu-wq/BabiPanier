# BabiPanier Android (Google Play)

Application Android **Trusted Web Activity** : elle ouvre la PWA
https://babipanier.com en plein écran, sans barre d'adresse, une fois la
vérification Digital Asset Links réussie.

- Package définitif : `com.babipanier.app` (l'ancien `ci.babipanier.pilote`
  de `mobile/` était la démo locale simulée, jamais publiée)
- Nom affiché : BabiPanier · version 1.0.0 (versionCode 1)
- minSdk 23, targetSdk 35, icône existante du projet, splash aux couleurs
  de la marque (#07553e / #f9faf5)

## Vérification plein écran (important)

`https://babipanier.com/.well-known/assetlinks.json` (servi par
`public/legal.mjs`) contient l'empreinte SHA-256 de la **clé d'upload**.
Après création de l'app dans Play Console avec Play App Signing, Google
signe les APK livrés aux testeurs avec **sa** clé : il faut ajouter aussi
l'empreinte SHA-256 de la clé de signature Play (Play Console > Configuration
> Intégrité de l'application) dans le tableau `sha256_cert_fingerprints`,
redéployer le Worker, puis réinstaller l'app. Sans cela, l'app fonctionne
mais affiche la barre d'adresse Chrome.

## Build

Voie normale (CI GitHub Actions `android-aab.yml` ou machine avec réseau) :

```bash
cd android-twa
BABIPANIER_KEYSTORE=/chemin/babipanier-upload.jks \
BABIPANIER_KEYSTORE_PASSWORD=... BABIPANIER_KEY_PASSWORD=... \
./gradlew bundleRelease
# -> app/build/outputs/bundle/release/app-release.aab
```

Voie manuelle hors réseau Java (environnement Muse) :
`build-aab-manual.py` assemble l'AAB avec aapt2/javac/d8/bundletool à
partir de dépendances téléchargées par curl. Voir l'en-tête du script.

## Clé de signature

La clé d'upload (`babipanier-upload.jks`, alias `babipanier-upload`) et son
mot de passe sont conservés **hors dépôt**, dans
`hidden_files/play-signing/` du workspace, permissions 600. Ne jamais les
committer ni les partager dans un chat. Si la clé d'upload est perdue,
Google peut la réinitialiser (Play App Signing garde la clé finale), mais
c'est une procédure support : sauvegarder le fichier de façon sûre.
