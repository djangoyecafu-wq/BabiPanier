import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=p=>new URL(p,import.meta.url)
const html=readFileSync(file('../index.html'),'utf8')
 .replace("if('serviceWorker' in navigator","if(false&&'serviceWorker' in navigator")
 .replace('V7.3 · ESSAI','V7.3 · DÉMO LOCALE')
 .replace('function installHelp(){','function installHelp(){toast("Application de test installée. Les données restent sur ce téléphone.")}\nfunction webInstallHelp(){')
 .replace('function locate(){','function locate(){toast("Choisis ta commune pour cette démo mobile.")}\nfunction webLocate(){')
 .replace('function share(id){','function share(id){toast("Partage désactivé sur le pilote local.")}\nfunction webShare(id){')
assert(html.includes('const cloud=false')&&html.includes('<head>')&&html.includes('DÉMO LOCALE')&&!html.includes('const cloud=true'))
mkdirSync(file('www/'),{recursive:true})
for(const asset of ['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'])copyFileSync(file('../'+asset),file('www/'+asset))
writeFileSync(file('www/index.html'),html)
console.log('Bundle Capacitor local généré')
