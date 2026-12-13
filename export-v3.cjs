const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),audio=require('./audio.cjs');
const out=path.join(__dirname,'output/v3'),target=path.join(__dirname,'output/wellness-reel-v3.mp4');
module.exports=async()=>{
 const run=a=>audio.run(a,out),cap=JSON.parse(fs.readFileSync(path.join(out,'capture.json'))),m=cap.markers;
 const musicDir=path.join(__dirname,'assets/music'),tracks=fs.readdirSync(musicDir).filter(n=>/_en/i.test(n)&&/\.(mp3|wav|m4a|aac|flac|ogg)$/i.test(n)).sort();if(!tracks.length)throw Error('No approved _en music found.');
 const music=path.join(musicDir,tracks[0]),voice=path.join(__dirname,'assets/voice/final-voice.wav'),hasVoice=fs.existsSync(voice);
 const font=(process.env.PAC_FONT_PATH||'C:/Windows/Fonts/segoeuib.ttf').replace(/\\/g,'/').replace(':','\\:');
 const txt=(s,y,size=56,color='white')=>`drawtext=fontfile='${font}':text='${s}':fontsize=${size}:fontcolor=${color}:x=(w-tw)/2:y=${y}`;
 run(['-f','concat','-safe','0','-i','frames.txt','-vf','fps=30,scale=1080:1920','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','browser-recording.mp4']);
 // Three contiguous excerpts of one recording; preserve interactions and their natural order.
 const segments=[[m.start,m.weekly,4],[m.weekly,m.match,5],[m.match,m.end,3]];
 for(const [i,[s,e,d]] of segments.entries())run(['-i','browser-recording.mp4','-vf',`trim=start=${s}:end=${e},setpts=(PTS-STARTPTS)*${d/(e-s)},fps=30,scale=1000:1778,pad=1080:1920:40:71:black`,'-t',String(d),'-an','-c:v','libx264','-preset','fast','-crf','18',`live-${i}.mp4`]);
 for(const [name,lines] of [['hook',[txt('SLEPT BADLY.',740,90),txt('MATCH DAY IS COMING.',870,72,'0xffc72c')]],['end',[txt('ProAthleteCare',650,65,'0xffc72c'),txt('TRAIN SMARTER.',830,78),txt('NOT JUST HARDER.',940,72)]]])run(['-f','lavfi','-i','color=black:s=1080x1920:r=30:d=2','-vf',lines.join(','),'-c:v','libx264','-pix_fmt','yuv420p',name+'.mp4']);
 fs.writeFileSync(path.join(out,'timeline.txt'),['hook','live-0','live-1','live-2','end'].map(n=>`file '${n}.mp4'`).join('\n'));
 const args=['-f','concat','-safe','0','-i','timeline.txt','-stream_loop','-1','-i',music];
 let ag='[1:a]atrim=0:16,asetpts=PTS-STARTPTS,loudnorm=I=-23:TP=-2:LRA=9,afade=t=in:d=0.3,afade=t=out:st=15:d=1[a]';
 const vf=[txt('SEE WHAT CONDITION',1520,56),txt('YOU BRING INTO MATCH DAY.',1600,52,'0xffc72c')].map(f=>f+":box=1:boxcolor=black@0.85:boxborderw=18:enable='between(t,11,14)'");
 let voiceDuration=null,subtitles='No voice file: no narration subtitles';
 if(hasVoice){
  const inf=spawnSync(audio.ffmpeg(),['-hide_banner','-i',voice],{encoding:'utf8',windowsHide:true}).stderr;const dur=inf.match(/Duration: (\d+):(\d+):([\d.]+)/);if(!dur)throw Error('Cannot read final-voice.wav');voiceDuration=Number(dur[1])*3600+Number(dur[2])*60+Number(dur[3]);if(voiceDuration>12)throw Error('final-voice.wav must fit the 12-second narration window (2–14s).');
  args.push('-i',voice);ag='[2:a]loudnorm=I=-16:TP=-2:LRA=9,adelay=2000:all=1,apad,atrim=0:16,asplit[v][side];[1:a]atrim=0:16,asetpts=PTS-STARTPTS,loudnorm=I=-24:TP=-3:LRA=9,afade=t=in:d=0.3,afade=t=out:st=15:d=1[m];[m][side]sidechaincompress=threshold=.025:ratio=6:attack=15:release=300[duck];[v][duck]amix=inputs=2:normalize=0,alimiter=limit=.95:level=false[a]';
  const srt=path.join(__dirname,'assets/voice/final-voice.srt');
  if(fs.existsSync(srt)){fs.copyFileSync(srt,path.join(out,'voice.srt'));vf.push("subtitles=voice.srt:force_style='FontName=Segoe UI,FontSize=18,PrimaryColour=&HFFFFFF,Outline=2,MarginV=100'");subtitles='Supplied final-voice.srt, timeline-relative cues';}
  else {console.warn('Voice included. For accurately synchronized subtitles, provide final-voice.srt with timeline-relative cues (voice starts at 2s).');subtitles='Missing timing file; no fabricated subtitle synchronization';}
 }
 run([...args,'-filter_complex',ag,'-vf',vf.join(','),'-map','0:v','-map','[a]','-t','16','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-b:a','192k','-movflags','+faststart',target]);
 run(['-i',target,'-f','null','-']);run(['-ss','3','-i',target,'-frames:v','1','-update','1','preview.jpg']);
 const info=spawnSync(audio.ffmpeg(),['-hide_banner','-i',target],{encoding:'utf8',windowsHide:true}).stderr;if(!/1080x1920/.test(info)||!/Duration: 00:00:16\./.test(info)||!/Audio: aac/.test(info))throw Error('Invalid export');
 fs.writeFileSync(path.join(out,'export-check.json'),JSON.stringify({decoded:true,duration:16,dimensions:'1080x1920',music:tracks[0],voice:hasVoice?'final-voice.wav':null,voiceDuration,subtitles,liveBrowserSeconds:12,frames:cap.frames},null,2));console.log('Exported V3; voice:',hasVoice,'music:',tracks[0]);
};
