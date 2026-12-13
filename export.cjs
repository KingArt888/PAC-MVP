const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const dir=__dirname,out=path.join(dir,'output');
function ffmpeg(){
 const candidates=[process.env.FFMPEG_PATH,path.join(dir,'../outputs/teaser-en/tooling/node_modules/ffmpeg-static/ffmpeg.exe'),'ffmpeg'];
 try{candidates.unshift(require('ffmpeg-static'));}catch{}
 for(const x of candidates.filter(Boolean)){const r=spawnSync(x,['-version'],{encoding:'utf8',windowsHide:true});if(r.status===0)return x;}
 throw Error('FFmpeg missing. Set FFMPEG_PATH or install ffmpeg-static inside media-mvp.');
}
module.exports=async function exportReel(){
 const ff=ffmpeg(),font=process.env.PAC_FONT_PATH||'C:/Windows/Fonts/segoeuib.ttf';
 if(!fs.existsSync(font))throw Error('Set PAC_FONT_PATH to a local bold TTF font.');
 const escaped=font.replace(/\\/g,'/').replace(':','\\:');
 const text=(s,y,size=40,color='white')=>`drawtext=fontfile='${escaped}':text='${s}':fontsize=${size}:fontcolor=${color}:x=(w-tw)/2:y=${y}`;
 function run(args){const r=spawnSync(ff,['-hide_banner','-loglevel','error','-y',...args],{cwd:out,encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error(r.stderr||'FFmpeg failed');}
 const scenes=[
  {duration:2,lines:[text('SLEPT BADLY.',740,94),text('STILL TRAIN HARD?',870,82,'0xffc72c')]},
  {duration:3,image:'inputs-1.png',title:'CHECK YOUR RECOVERY.',note:'Sleep 2/10  /  Soreness 8/10'},
  {duration:3,image:'inputs-2.png',title:'CHECK YOUR READINESS.',note:'Stress 8/10  /  Readiness 2/10'},
  {duration:5,image:'analysis.png',title:'LET READINESS GUIDE THE DAY.',note:'Your daily check-in. A clearer next step.'},
  {duration:3,lines:[text('TRAIN SMARTER.',740,87,'0xffc72c'),text('NOT JUST HARDER.',865,81),text('ProAthleteCare',1115,39)]}
 ];
 for(const [i,s]of scenes.entries()){
  const input=['-f','lavfi','-i',`color=c=0x000000:s=1080x1920:r=30:d=${s.duration}`];
  const filters=[text('PROATHLETECARE',210,30,'0xffc72c'),'drawbox=x=490:y=288:w=100:h=3:color=0xffc72c:t=fill'];
  let graph='';
  if(s.image){input.push('-loop','1','-framerate','30','-i',s.image);
   graph='[1:v]scale=980:1080:force_original_aspect_ratio=decrease,format=rgba[card];[0:v][card]overlay=x=(W-w)/2:y=(H-h)/2:shortest=1,';
   filters.push(text(s.title,405,43),text(s.note,1510,35),text('DEMO DATA / ACTUAL WELLNESS INTERFACE',1650,25,'0x999999'));
  }else{graph='[0:v]';filters.push(...s.lines);}
  // Subtle fades preserve reading time; no flashy effects or simulated UI.
  filters.push('fade=t=in:d=0.16',`fade=t=out:st=${s.duration-.16}:d=0.16`);
  run([...input,'-filter_complex',graph+filters.join(',')+'[v]','-map','[v]','-t',String(s.duration),'-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p',`scene-${i}.mp4`]);
 }
 fs.writeFileSync(path.join(out,'scenes.txt'),scenes.map((_,i)=>`file 'scene-${i}.mp4'`).join('\n'));
 run(['-f','concat','-safe','0','-i','scenes.txt','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','16','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','wellness-reel.mp4']);
 run(['-i','wellness-reel.mp4','-f','null','-']);
 run(['-ss','10','-i','wellness-reel.mp4','-frames:v','1','-update','1','preview.png']);
 run(['-i','wellness-reel.mp4','-vf','fps=1/3,scale=270:480,tile=5x1','-frames:v','1','-update','1','contact-sheet.jpg']);
 const probe=spawnSync(ff,['-hide_banner','-i',path.join(out,'wellness-reel.mp4')],{encoding:'utf8',windowsHide:true}).stderr;
 if(!/1080x1920/.test(probe)||!/Duration: 00:00:16\./.test(probe))throw Error('Unexpected output size/duration');
 fs.writeFileSync(path.join(out,'export-check.txt'),probe);
 fs.writeFileSync(path.join(out,'caption.txt'),'Poor recovery changes the decision.\nProAthleteCare connects daily readiness with what the athlete should do next.\n\n#ProAthleteCare #SportsPerformance #AthleteMonitoring\n');
 console.log('Exported output/wellness-reel.mp4 (1080x1920, 16s, H.264/AAC).');
};
if(require.main===module)module.exports().catch(e=>{console.error(e);process.exitCode=1;});
