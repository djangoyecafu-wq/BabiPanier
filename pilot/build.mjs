import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const html=readFileSync('index.html','utf8').replace('const cloud=false','const cloud=true')
const assets=Object.fromEntries(['icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest','sw.js'].map(file=>['/'+file,[file.endsWith('.png')?'image/png':file==='sw.js'?'text/javascript':'application/manifest+json',readFileSync(file).toString('base64')]]))
mkdirSync('dist/server',{recursive:true})
writeFileSync('dist/server/index.js',readFileSync('pilot/server.mjs','utf8')+'\nconst assets='+JSON.stringify(assets)+';\nconst html='+JSON.stringify(html)+';\n')
