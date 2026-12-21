// Adaptateur exclusivement pour Sites privé avec en-têtes authentifiés injectés par la plateforme.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const html=readFileSync('index.html','utf8').replace('const cloud=false','const cloud=true')
mkdirSync('dist/server',{recursive:true})
writeFileSync('dist/server/index.js',readFileSync('pilot/server.mjs','utf8')+'\nconst html='+JSON.stringify(html)+';\n')
