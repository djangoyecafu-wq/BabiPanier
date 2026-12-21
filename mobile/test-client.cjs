const vm=require('vm'),assert=require('assert'),html=require('fs').readFileSync(__dirname+'/www/index.html','utf8'),storage=new Map()
function load(location){
const elements={},document={querySelector:s=>elements[s]??={style:{},options:[{},{},{},{}],insertAdjacentHTML(){},value:'',add(){},showModal(){this.open=true},close(){this.open=false}}}
const ctx=vm.createContext({fetch(){throw Error('Network disabled')},location,document,crypto,setTimeout,clearTimeout,Option:class{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},scrollTo(){}})
vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx)
return s=>vm.runInContext(s,ctx)
}
let run=load()
const count=n=>assert.equal(run("($('#list').innerHTML.match(/<article>/g)||[]).length"),n)
count(12)
run("$('#city').value='Cocody';render()");count(3)
run("$('#q').value='attieke';render()");count(1)
run('toggle(fav,1)');run=load();run('go(1)');count(1)
run("go(0);detail(1);reserve(1);go(2)")
assert(run("extra.innerHTML.includes('Code de retrait')"))
assert(run("person==='buyer'&&!state.admin&&!state.founder&&$('#persona').hidden"))
assert(run("!$('#switch').innerHTML.includes('Admin')"))
run("go(3)")
assert(run("!extra.innerHTML.includes('Commerçant')&&!extra.innerHTML.includes('Gérer mes paniers')"))
for(const n of [4,5]){run('go('+n+')');assert.equal(run('page'),0)}
assert(run("typeof changeRole==='undefined'"))
console.log('Client local OK')
