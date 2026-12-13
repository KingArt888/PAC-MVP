const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'..');
function fingerprint(){
 const status=execFileSync('git',['status','--porcelain','--untracked-files=all'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).split(/\r?\n/).filter(x=>!x.includes('media-mvp/')&&x).join('\n');
 const names=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z','--','pages','js','css','config','package.json','package-lock.json','firebase.json'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
 const hashes={};for(const f of new Set(names)){const p=path.join(root,f);if(fs.existsSync(p)&&fs.statSync(p).isFile())hashes[f]=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');}
 return {status,hashes};
}

(async()=>{
 const before=fingerprint();fs.mkdirSync(path.join(__dirname,'output/v3'),{recursive:true});fs.writeFileSync(path.join(__dirname,'output/v3/before.json'),JSON.stringify(before));
 await require('./capture-v3.cjs')();await require('./export-v3.cjs')();
 const after=fingerprint();const unchanged=JSON.stringify(before)===JSON.stringify(after);fs.writeFileSync(path.join(__dirname,'output/v3/safety-check.json'),JSON.stringify({productionFilesUnchanged:unchanged,filesChecked:Object.keys(before.hashes).length}));if(!unchanged)throw Error('Production state changed; nothing reverted.');
 console.log('V3 complete; production unchanged.');
})().catch(e=>{console.error(e);process.exitCode=1;});
