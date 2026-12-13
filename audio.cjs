const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
function ffmpeg(){
 const candidates=[process.env.FFMPEG_PATH,path.join(__dirname,'../outputs/teaser-en/tooling/node_modules/ffmpeg-static/ffmpeg.exe'),'ffmpeg'];
 try{candidates.unshift(require('ffmpeg-static'));}catch{}
 for(const p of candidates.filter(Boolean))if(spawnSync(p,['-version'],{windowsHide:true}).status===0)return p;
 throw Error('FFmpeg missing. Set FFMPEG_PATH.');
}
function preflight(){
 const voice=path.join(__dirname,'assets/voice/voiceover.m4a'),dir=path.join(__dirname,'assets/music');
 if(!fs.existsSync(voice))throw Error('Required narration missing: media-mvp/assets/voice/voiceover.m4a');
 const tracks=fs.existsSync(dir)?fs.readdirSync(dir).filter(n=>/_en/i.test(n)&&/\.(mp3|m4a|wav|aac|flac|ogg)$/i.test(n)&&fs.statSync(path.join(dir,n)).isFile()).sort():[];
 if(!tracks.length)throw Error('No approved _en music track found in media-mvp/assets/music/.');
 // Stable selection keeps repeat runs reproducible; no external media discovery.
 const music=path.join(dir,tracks[0]);console.log('Selected English music:',tracks[0]);
 return {voice,music,availableEnglishTracks:tracks};
}
function run(args,cwd){const r=spawnSync(ffmpeg(),['-hide_banner','-loglevel','error','-y',...args],{cwd,encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error(r.stderr||'FFmpeg failed');}
function mean(file,start=3,end=14){const r=spawnSync(ffmpeg(),['-hide_banner','-i',file,'-af',`atrim=start=${start}:end=${end},volumedetect`,'-f','null','-'],{encoding:'utf8',windowsHide:true});const m=r.stderr.match(/mean_volume: ([-\d.]+) dB/);if(!m)throw Error('Audio energy verification failed: '+file);return Number(m[1]);}
module.exports={ffmpeg,preflight,run,mean};
