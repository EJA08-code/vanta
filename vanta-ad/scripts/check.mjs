// Checks the finished files: size, length, frame rate, every frame present, black or repeated frames, audio peaks, colour tags.
import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const run = promisify(execFile), ad = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); let bad = 0; const say = (ok, m) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + m); };
const only = process.argv[2]; await Promise.all([['vertical', 1080, 1920], ['wide', 1920, 1080]].filter(x => !only || x[0] === only).map(async ([id, w, h]) => { const f = path.join(ad, `vanta-ad-${id}.mp4`), o = { maxBuffer: 1 << 28 };
  const [p, v, a] = await Promise.all([run('ffprobe', ['-v', 'error', '-count_packets', '-show_streams', '-show_format', '-of', 'json', f], o),
    run('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-an', '-vf', 'scale=270:-2,blackframe=amount=100:threshold=20,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=-', '-f', 'null', '-'], o),
    run('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'astats=measure_perchannel=none,ebur128=peak=true', '-f', 'null', '-'], o)]);
  const j = JSON.parse(p.stdout), s = j.streams.find(x => x.codec_type === 'video'), au = j.streams.find(x => x.codec_type === 'audio'); console.log('\n' + path.basename(f));
  say(s.width === w && s.height === h, `${s.width}x${s.height}`); say(s.r_frame_rate === '60/1' && s.avg_frame_rate === '60/1', `frame rate ${s.avg_frame_rate}`); say(+s.nb_read_packets === 1800, `${s.nb_read_packets} frames`); say(Math.abs(j.format.duration - 30) < .05, `${(+j.format.duration).toFixed(3)} s, audio ${(+au.duration).toFixed(3)} s`); say(s.pix_fmt === 'yuv420p' && s.color_space === 'bt709', `${s.codec_name} ${s.pix_fmt} ${s.color_space}, ${au.codec_name} ${au.sample_rate} Hz, ${(j.format.size / 1e6).toFixed(1)} MB`);
  const black = [...v.stderr.matchAll(/blackframe.*?frame:(\d+)/g)].map(m => +m[1]); say(!black.length, `fully black frames: ${black.length} ${black.slice(0, 8)}`);
  const d = [...v.stdout.matchAll(/YDIF=([\d.]+)/g)].map(m => +m[1]), same = d.map((x, i) => x === 0 && i ? i : -1).filter(i => i > 0); say(!same.length, `exactly repeated frames: ${same.length} ${same.slice(0, 8)}`);
  const peak = +a.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/)[1], lufs = a.stderr.match(/I:\s+(-?[\d.]+) LUFS/g).at(-1); say(peak < -.5, `true peak ${peak} dBFS, ${lufs}`); }));
process.exit(bad ? 1 : 0);
