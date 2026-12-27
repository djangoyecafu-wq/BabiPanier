#!/usr/bin/env python3
"""Build manuel de l'AAB BabiPanier (TWA), sans Gradle ni réseau Java.

Utile dans l'environnement Muse où Java n'a pas d'accès réseau direct :
les dépendances AAR/JAR et bundletool sont téléchargés par curl, puis
aapt2 + javac + d8 + bundletool assemblent le bundle localement.
En CI GitHub Actions, préférer ./gradlew bundleRelease (voir README).

Variables d'environnement requises :
  JAVA_HOME, ANDROID_HOME (sdk avec platforms/android-35, build-tools/35.0.0)
  DEPS_DIR  dossier contenant les AAR/JAR + bundletool-all-*.jar
  KEYSTORE, KEYSTORE_PASSWORD_FILE, KEY_ALIAS (défaut babipanier-upload)
  OUT_AAB   chemin de sortie (défaut ./babipanier-1.0.0.aab)
"""
import os, subprocess, sys, zipfile, shutil, glob

ROOT = os.path.dirname(os.path.abspath(__file__))
JAVA = os.path.join(os.environ['JAVA_HOME'], 'bin')
SDK = os.environ['ANDROID_HOME']
BT = os.path.join(SDK, 'build-tools', '35.0.0')
ANDROID_JAR = os.path.join(SDK, 'platforms', 'android-35', 'android.jar')
DEPS = os.environ['DEPS_DIR']
WORK = os.path.join(ROOT, 'build-manual')
OUT = os.environ.get('OUT_AAB', os.path.join(ROOT, 'babipanier-1.0.0.aab'))

def run(cmd, **kw):
    shown = ['***' if i and cmd[i-1] in ('-storepass', '-keypass') else c
             for i, c in enumerate(cmd)]
    print('+', ' '.join(shown[:6]), '...' if len(shown) > 6 else '')
    env = dict(os.environ, PATH=JAVA + ':' + os.environ.get('PATH', ''))
    r = subprocess.run(cmd, capture_output=True, text=True, env=env, **kw)
    if r.returncode:
        print(r.stdout[-3000:]); print(r.stderr[-3000:]); sys.exit(r.returncode)
    return r

shutil.rmtree(WORK, ignore_errors=True)
os.makedirs(WORK + '/libs'); os.makedirs(WORK + '/gen'); os.makedirs(WORK + '/dex')

# 1) Décompresser les AAR, collecter classes.jar, res/, packages R
class_jars, res_dirs, packages = [], [], []
for aar in sorted(glob.glob(DEPS + '/*.aar')):
    name = os.path.basename(aar)[:-4]
    dest = os.path.join(WORK, 'libs', name)
    zipfile.ZipFile(aar).extractall(dest)
    if os.path.exists(dest + '/classes.jar'):
        class_jars.append(dest + '/classes.jar')
    if os.path.isdir(dest + '/res'):
        res_dirs.append(dest + '/res')
    # package de la librairie depuis son AndroidManifest (texte dans les AAR)
    man = dest + '/AndroidManifest.xml'
    if os.path.exists(man):
        txt = open(man, encoding='utf-8', errors='ignore').read()
        import re
        m = re.search(r'package="([^"]+)"', txt)
        if m: packages.append(m.group(1))
for jar in sorted(glob.glob(DEPS + '/*.jar')):
    if 'bundletool' not in jar:
        class_jars.append(jar)
print('packages R:', packages)

# 2) Compiler les ressources (app + librairies)
compiled = []
app_res = os.path.join(ROOT, 'app/src/main/res')
for i, res in enumerate(res_dirs + [app_res]):  # app en dernier : ses valeurs gagnent
    out = f'{WORK}/res{i}.zip'
    run([BT + '/aapt2', 'compile', '--dir', res, '-o', out])
    compiled.append(out)

# 3) Link proto-format -> module base + R.java
# aapt2 manuel exige l'attribut package (Gradle l'injecte via namespace)
manifest_src = open(os.path.join(ROOT, 'app/src/main/AndroidManifest.xml')).read()
manifest_tmp = WORK + '/AndroidManifest.xml'
open(manifest_tmp, 'w').write(manifest_src.replace(
    '<manifest ', '<manifest package="com.babipanier.app" ', 1))
run([BT + '/aapt2', 'link', '--proto-format',
     '-o', WORK + '/base.zip',
     '--manifest', manifest_tmp,
     '-I', ANDROID_JAR,
     '--java', WORK + '/gen',
     '--extra-packages', ':'.join(packages),
     '--auto-add-overlay',
     '--min-sdk-version', '23', '--target-sdk-version', '35',
     '--version-code', '1', '--version-name', '1.0.0',
     '-R', compiled[-1]] + compiled[:-1])  # app en overlay : ses valeurs gagnent

# 4) Compiler les R.java
r_java = glob.glob(WORK + '/gen/**/*.java', recursive=True)
os.makedirs(WORK + '/rclasses')
run([JAVA + '/javac', '-cp', ANDROID_JAR, '-d', WORK + '/rclasses'] + r_java)

# 5) Dexer librairies + R
run([JAVA + '/jar', 'cf', WORK + '/r.jar', '-C', WORK + '/rclasses', '.'])
run([BT + '/d8', '--lib', ANDROID_JAR, '--min-api', '23',
     '--output', WORK + '/dex'] + class_jars + [WORK + '/r.jar'])

# 6) Restructurer en module bundletool + injecter les dex
#    manifest/AndroidManifest.xml, dex/, res/, resources.pb
with zipfile.ZipFile(WORK + '/base.zip') as zin, \
     zipfile.ZipFile(WORK + '/module.zip', 'w', zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        name = ('manifest/AndroidManifest.xml'
                if item.filename == 'AndroidManifest.xml' else item.filename)
        zout.writestr(name, data)
    for dex in sorted(glob.glob(WORK + '/dex/*.dex')):
        zout.write(dex, 'dex/' + os.path.basename(dex))

# 7) Bundle + signature clé d'upload
bundletool = glob.glob(DEPS + '/bundletool-all-*.jar')[0]
config = os.path.join(WORK, 'BundleConfig.json')
open(config, 'w').write('{"optimizations":{"splits_config":{"split_dimension":'
    '[{"value":"ABI","negate":true},{"value":"SCREEN_DENSITY","negate":true},'
    '{"value":"LANGUAGE","negate":true}]},'
    '"uncompress_dex_files":{"enabled":true}}}')
unsigned = WORK + '/unsigned.aab'
run([JAVA + '/java', '-jar', bundletool, 'build-bundle',
     '--modules=' + WORK + '/module.zip', '--output=' + unsigned,
     '--config=' + config])
pw = open(os.environ['KEYSTORE_PASSWORD_FILE']).read().strip()
shutil.copy(unsigned, OUT)
run([JAVA + '/jarsigner', '-keystore', os.environ['KEYSTORE'],
     '-storepass', pw, '-keypass', pw,
     '-sigalg', 'SHA256withRSA', '-digestalg', 'SHA-256',
     OUT, os.environ.get('KEY_ALIAS', 'babipanier-upload')])
run([JAVA + '/jarsigner', '-verify', OUT])
run([JAVA + '/java', '-jar', bundletool, 'validate', '--bundle=' + OUT])
print('AAB signé prêt :', OUT, os.path.getsize(OUT), 'octets')
