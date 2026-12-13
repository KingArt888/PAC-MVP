const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process');
const audio=require('./audio.cjs'),dir=__dirname,out=path.join(dir,'output/v2');
module.exports=async function exportV2(inputs=audio.preflight()){
 fs.mkdirSync(out,{recursive:true});const run=a=>audio.run(a,out);
 const font=(process.env.PAC_FONT_PATH||'C:/Windows/Fonts/segoeuib.ttf').replace(/\\/g,'/');
 if(!fs.existsSync(font))throw Error('PAC_FONT_PATH must identify an existing bold TTF.');
 const escaped=font.replace(':','\\:');
 const text=(s,y,size=40,color='white')=>`drawtext=fontfile='${escaped}':text='${s}':fontsize=${size}:fontcolor=${color}:x=(w-tw)/2:y=${y}`;
 const scenes=[
  {d:2,lines:[text('SLEPT BADLY.',740,94),text('STILL TRAIN HARD?',870,82,'0xffc72c')]},
  {d:2.5,img:'inputs-1.png',title:'RECOVERY STARTS HERE.'},
  {d:2.5,img:'inputs-2.png',title:'HOW READY ARE YOU?'},
  {d:2,img:'analysis.png',title:'YOUR CONDITION. YOUR NEXT STEP.'},
  {d:1.5,img:'trend-4.png',title:'READINESS THROUGH THE WEEK.'},
  {d:1.5,img:'trend-5.png',title:'MATCH DAY GETS CLOSER.'},
  {d:1.5,img:'weekly-4.png',title:'TWO DAYS TO MATCH DAY.',note:'Selected day context / latest check-in'},
  {d:1.5,img:'weekly-5.png',title:'ONE DAY TO MATCH DAY.',note:'Selected day context / latest check-in'},
  {d:2,img:'weekly-6.png',title:'WHAT ARE YOU BRINGING TO THE GAME?',note:'Selected day context / latest check-in'},
  {d:3,lines:[text('TRAIN SMARTER.',740,87,'0xffc72c'),text('NOT JUST HARDER.',865,81),text('ProAthleteCare',1115,39)]}
 ];
 for(const [i,s]of scenes.entries()){
  const args=['-f','lavfi','-i',`color=c=black:s=1080x1920:r=30:d=${s.d}`];
  let graph='[0:v]';const f=[text('PROATHLETECARE',190,30,'0xffc72c'),'drawbox=x=490:y=268:w=100:h=3:color=0xffc72c:t=fill'];
  if(s.img){args.push('-loop','1','-framerate','30','-i',s.img);graph='[1:v]scale=980:960:force_original_aspect_ratio=decrease,format=rgba[card];[0:v][card]overlay=x=(W-w)/2:y=650+(740-h)/2:shortest=1,';f.push(text(s.title,395,s.title.length>35?36:43),text(s.note||'DEMO DATA / REAL PAC INTERFACE',1620,25,'0x999999'));}
  else f.push(...s.lines);
  // Gentle camera push on the whole frame; only 0.6%, retaining legibility.
  f.push(`zoompan=z='1+0.006*on/${Math.round(s.d*30)}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1080x1920:fps=30`,'fade=t=in:d=0.12',`fade=t=out:st=${s.d-.12}:d=0.12`);
  run([...args,'-filter_complex',graph+f.join(',')+'[v]','-map','[v]','-t',String(s.d),'-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p',`scene-${i}.mp4`]);
 }
 fs.writeFileSync(path.join(out,'scenes.txt'),scenes.map((_,i)=>`file 'scene-${i}.mp4'`).join('\n'));
 const cues=require('./subtitles.json');const subtitleFilters=[];
 for(const [i,c]of cues.entries()){
  fs.writeFileSync(path.join(out,`subtitle-${i}.txt`),c.text);
  subtitleFilters.push(`drawtext=fontfile='${escaped}':textfile='subtitle-${i}.txt':fontsize=44:line_spacing=12:fontcolor=${c.gold?'0xffc72c':'white'}:x=(w-tw)/2:y=1440:box=1:boxcolor=black@0.8:boxborderw=16:enable='between(t,${c.start},${c.end-.01})'`);
 }
 const stamp=t=>{const ms=Math.round(t*1000);return `00:00:${String(Math.floor(ms/1000)).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`;};
 fs.writeFileSync(path.join(out,'subtitles.srt'),cues.map((c,i)=>`${i+1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join('\n'));
 run(['-i',inputs.voice,'-stream_loop','-1','-i',inputs.music,'-filter_complex',
 '[0:a]aresample=48000,loudnorm=I=-16:TP=-2:LRA=9,adelay=1000:all=1,apad,atrim=0:20,asplit=3[voice][side][vs];[1:a]aresample=48000,atrim=0:20,asetpts=PTS-STARTPTS,loudnorm=I=-22:TP=-3:LRA=9,volume=0.5,afade=t=in:d=0.35,afade=t=out:st=19:d=1[m];[m][side]sidechaincompress=threshold=0.018:ratio=8:attack=15:release=350,asplit=2[duck][ms];[voice][duck]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95:level=false[mix]',
 '-map','[mix]','-c:a','pcm_s16le','mix.wav','-map','[vs]','-c:a','pcm_s16le','voice-stem.wav','-map','[ms]','-c:a','pcm_s16le','music-ducked.wav']);
 const voiceDb=audio.mean(path.join(out,'voice-stem.wav')),musicDb=audio.mean(path.join(out,'music-ducked.wav'));
 if(!Number.isFinite(voiceDb)||!Number.isFinite(musicDb)||voiceDb-musicDb<6)throw Error('Narration is not sufficiently dominant over music.');
 const target=path.join(dir,'output/wellness-reel-v2.mp4');
 run(['-f','concat','-safe','0','-i','scenes.txt','-i','mix.wav','-vf',subtitleFilters.join(','),'-map','0:v','-map','1:a','-t','20','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',target]);
 run(['-i',target,'-f','null','-']);
 const info=spawnSync(audio.ffmpeg(),['-hide_banner','-i',target],{encoding:'utf8',windowsHide:true}).stderr;
 if(!/1080x1920/.test(info)||!/Duration: 00:00:20\./.test(info)||!/Audio: aac/.test(info))throw Error('Unexpected export format.');
 run(['-i',target,'-vf','fps=1/2,scale=270:480,tile=5x2','-frames:v','1','-update','1','contact-sheet.jpg']);
 const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
 fs.writeFileSync(path.join(out,'generation-log.json'),JSON.stringify({duration:20,format:'1080x1920 / 30fps / H.264 + AAC',voice:inputs.voice,voiceSha256:sha(inputs.voice),music:inputs.music,musicSha256:sha(inputs.music),availableEnglishTracks:inputs.availableEnglishTracks,voiceDelaySeconds:1,subtitleTiming:'Phrase cues aligned to recording pauses; source speech approximately 1.59–13.66 s',voiceMeanDb:voiceDb,musicDuringVoiceMeanDb:musicDb,ducking:'sidechaincompress threshold .018, ratio 8, attack 15ms, release 350ms',decoded:true,ffmpegInfo:info},null,2));
 fs.writeFileSync(path.join(dir,'output/caption-v2.txt'),'Poor recovery today. Match day is getting closer.\nProAthleteCare connects your daily readiness with the week ahead — so you can see what condition you are bringing into the game.\n\nDemo data shown.\n#ProAthleteCare #SportsPerformance #AthleteMonitoring\n');
 console.log(`V2 exported. Voice ${voiceDb} dB; ducked music ${musicDb} dB.`);
};
