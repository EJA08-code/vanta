import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, cancelRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { createFilm } from './engine/film.js';
export const Film: React.FC<{ format: 'v' | 'w'; samples: number; sound: boolean }> = ({ format, samples, sound }) => {
  const frame = useCurrentFrame(), { width, height } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), [film, setFilm] = useState<any>(null);
  const [ready] = useState(() => delayRender('Loading layers', { timeoutInMilliseconds: 240000 }));
  useEffect(() => { createFilm(ref.current!, { format, base: staticFile('').replace(/\/?$/, '/'), quality: samples }).then(f => { setFilm(f); }).catch(cancelRender); }, []);
  useLayoutEffect(() => { if (!film) return; const h = delayRender('Drawing ' + frame, { timeoutInMilliseconds: 240000 }); try { film.render(frame); continueRender(ready); continueRender(h); } catch (e) { cancelRender(e as Error); } }, [film, frame]);
  return <AbsoluteFill style={{ background: '#000' }}><canvas ref={ref} width={width} height={height} style={{ width, height }} />{sound ? <Audio src={staticFile('score.wav')} /> : null}</AbsoluteFill>;
};
