const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
const git=(...args)=>run('git',args)
function check(...args){try{git(...args);return true}catch{return false}}
function update(){
 const desktop=process.argv[2]||path.join(run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; [Environment]::GetFolderPath('DesktopDirectory')"]),'calibre')
 if(!fs.existsSync(desktop)||!fs.existsSync(path.join(desktop,'.git')))throw Error('Dépôt Git introuvable dans '+desktop)
 process.chdir(desktop)
 const branch=git('branch','--show-current')
 if(!branch||git('rev-parse','--show-prefix'))throw Error('Ouvre une branche locale dans le dépôt Calibre.')
 console.log(process.cwd(),branch)
 if(git('status','--porcelain'))throw Error('Modifications locales détectées. Termine ou mets de côté ton travail avant la mise à jour.')
 if(!fs.existsSync('public/index.html')||!fs.readFileSync('public/index.html','utf8').includes('Calibre'))throw Error('Structure différente. Le fichier public/index.html de Calibre est requis.')
 if(fs.existsSync('public/studio.js')&&fs.readFileSync('public/index.html','utf8').includes('studio.js'))return console.log('Interface Studio déjà présente. Aucun changement.')
 git('var','GIT_AUTHOR_IDENT');git('var','GIT_COMMITTER_IDENT')
 const patch=['v11.patch','v10.patch'].map(f=>path.join(__dirname,f)).find(f=>check('apply','--check','--index',f))
 if(!patch)throw Error('Version incompatible ou conflit. Aucun fichier modifié. Consulte le dossier Calibre fourni.')
 const paths=git('apply','--numstat',patch).split('\n').map(s=>s.split('\t').at(-1).trim())
 if(!paths.every(f=>/^public\/(app\.css|app\.js|index\.html|material\.js|pickup\.js|search\.js|studio\.css|studio\.js)$/.test(f)))throw Error('Fichiers inattendus.')
 const test='test-liste.cjs'
 const refresh=fs.existsSync(test)&&fs.readFileSync(test,'utf8').includes("'material.js','app.js'")&&fs.readFileSync(test,'utf8').includes("state.fees[context(L)]=1500")
 git('apply','--index',patch)
 if(refresh){
  const old=fs.readFileSync(test,'utf8')
  const fixed=old.replace("'material.js','app.js'","'material.js','studio.js','app.js'").replace("value:'',addEventListener","value:'',showModal(){this.open=true},close(){this.open=false},addEventListener").replace("classList:{toggle(){}}","classList:{toggle(){},add(){},remove(){}}")
  fs.writeFileSync(test,fixed);paths.push(test)
 }
 console.log(git('commit','--only','-m','Calibre : comparaison, liste latérale et optimisation des achats','--',...paths))
 console.log('Commit local créé. Aucun envoi effectué.')
 console.log(git('status','-sb'))
 if(check('rev-parse','--verify','@{upstream}'))console.log('Dans ce dépôt, lance git push')
 else console.log('Vérifie git remote -v et configure la branche distante avant le premier push.')
}
try{update()}catch(e){console.error(e.stderr?.toString()||e.message);process.exitCode=1}
