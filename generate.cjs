if(process.argv.length>2){require('./content/run.cjs')(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});}else{
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'..');
function fingerprint(){
 const status=execFileSync('git',['status','--porcelain','--untracked-files=all'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).split(/\r?\n/).filter(x=>!x.includes('media-mvp/')&&x).join('\n');
 const names=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z','--','pages','js','css','config','package.json','package-lock.json','firebase.json'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
 const hashes={};for(const f of new Set(names)){const p=path.join(root,f);if(fs.existsSync(p)&&fs.statSync(p).isFile())hashes[f]=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');}
 return {status,hashes};
}
(async()=>{
 const inputs=require('./audio.cjs').preflight();
 const before=fingerprint();fs.mkdirSync(path.join(__dirname,'output/v2'),{recursive:true});
 fs.writeFileSync(path.join(__dirname,'output/v2/run-before.json'),JSON.stringify(before,null,2));
 await require('./capture.cjs')();await require('./export-v2.cjs')(inputs);
 const after=fingerprint();const unchanged=JSON.stringify(before)===JSON.stringify(after);
 const initialPath=path.join(__dirname,'output/v2/production-before.json');
 const implementationUnchanged=!fs.existsSync(initialPath)||JSON.stringify(JSON.parse(fs.readFileSync(initialPath)))===JSON.stringify(after.hashes);
 fs.writeFileSync(path.join(__dirname,'output/v2/safety-check.json'),JSON.stringify({productionFilesUnchanged:unchanged,unchangedSinceV2ImplementationStarted:implementationUnchanged,filesChecked:Object.keys(before.hashes).length,scope:'pages, js, css, config, package manifests, firebase.json; git status outside media-mvp',before,after},null,2));
 if(!unchanged)throw Error('Workspace changed during generation. See safety-check.json; no files were reverted.');
 if(!implementationUnchanged)throw Error('Production differs from the pre-implementation snapshot; inspect safety-check.json.');
 console.log('Safety check passed: existing production files and git status unchanged.');
})().catch(e=>{console.error(e);process.exitCode=1;});

}
