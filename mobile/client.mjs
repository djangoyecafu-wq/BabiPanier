import {customer} from '../cloud/customer.mjs'
import './build.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path=new URL('www/index.html',import.meta.url)
let html=readFileSync(path,'utf8')
function edit(pattern,value){
 const next=html.replace(pattern,value)
 assert.notEqual(next,html,'Structure inattendue '+pattern)
 html=next
}
customer(edit)
edit(/const person=.*\n/,"const person='buyer'\n")
edit(/function chooseRole\(\)[\s\S]*?\/\/ Régression/,"// Régression")
edit('founder:true,rev:s.rev','founder:false,rev:s.rev')
edit('function go(i){','function go(i){if(i>3)i=0;')
edit(/function switcher\(\)\{[\s\S]*?\n\}/,`function switcher(){
 $('#persona').hidden=true
 $('#switch').innerHTML='<small style="padding:8px;color:#07543e">Bêta client · Tout est simulé</small>'
 updateCount()
 $('#bar span').textContent='Essai sur cet appareil · Aucun paiement'
}`)
edit(/function getStarted\(\)\{[\s\S]*?\n\}/,`function getStarted(){
 show('<div class="body"><h2>Bienvenue à Abidjan</h2><p>Choisis ta commune, ajoute un favori et simule un retrait. Les commerces sont fictifs. Aucun débit, aucun déplacement. Utilise uniquement des informations fictives.</p>'+action('Explorer','begin(0)')+'</div>')
}`)
edit("['Client','Commerçant'],journey", "['Client'],journey")
edit(/<h3>Espace commerçant<\/h3>.*?go\(4\)'\)\+'/,'')
edit("memberPanel()+box('<h3>Sur mon téléphone", "box('<h3>Sur mon téléphone")
edit("link('Installer BabiPanier','installHelp()')+",'')
edit("function rules(){",`function rules(){show('<div class="body"><h2>Essai local</h2><p>Les favoris, le profil fictif et les essais restent sur cet appareil. Aucun achat ni livraison. Ne saisis aucune donnée personnelle.</p></div>')}
function pilotRules(){`)
edit(/bp21/g,'bpClientTest1')
edit(' if(busy){if(!quiet)'," if(body&&['apply','review','publish','fee','member','visit'].includes(body.op))return\n if(busy){if(!quiet)")
edit('V10 · DÉMO LOCALE','BÊTA · PANIERS FICTIFS')
assert(html.includes('const cloud=false')&&!html.includes('const cloud=true'))
writeFileSync(path,html)
