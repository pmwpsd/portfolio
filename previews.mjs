import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,statSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';

// Run after updating project images. Commit the encodings so Pages needs only Node.
const run = args => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner','-loglevel','error','-y',...args],{maxBuffer: 128e6});
const refs = ['content/projects.json','content/profile.json'].map(f=>readFileSync(f,'utf8')).join(' ');
const files = new Set(['assets/hero-graphic-motion.webp', ...refs.match(/assets\/[\w.-]+\.(?:webp|jpg|png)/g)]);
const manifest = {};
mkdirSync('assets/previews',{recursive:true});
for (const path of files) {
  const data = readFileSync(path);
  const hash = createHash('sha256').update(data).digest('hex').slice(0,12);
  const header = run(['-i',path,'-frames:v','1','-c:v','bmp','-f','image2pipe','-']);
  const width = header.readUInt32LE(18), height = Math.abs(header.readInt32LE(22));
  const variants = {};
  manifest[path] = {width,height,hash,variants};
  for (const size of [384,800,1200]) {
    if (size >= width || data.length < 24000 || size===1200 && width<1500) continue;
    const out = 'assets/previews/'+hash+'-'+size+'.webp';
    run(['-i',path,'-vf','scale='+size+':-1:flags=lanczos','-quality',size===384?'80':'87',out]);
    if (statSync(out).size < data.length*.86) variants[size]=out;
    else rmSync(out);
  }
}
writeFileSync('content/previews.json',JSON.stringify(manifest,null,2)+'\n');
