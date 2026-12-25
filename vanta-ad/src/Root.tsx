import React from 'react';
import { Composition } from 'remotion';
import { Film } from './Film';
// q scales the canvas (0.333 = animatic), samples scales the sub-frames per frame
const sizes = { v: [1080, 1920], w: [1920, 1080] } as const;
export const Root: React.FC = () => (<>
  {(['v', 'w'] as const).map(format => (
    <Composition key={format} id={format === 'v' ? 'vertical' : 'wide'} component={Film as any} fps={60} durationInFrames={1800} width={sizes[format][0]} height={sizes[format][1]}
      defaultProps={{ format, q: 1, samples: 1, sound: true }}
      calculateMetadata={({ props }: any) => ({ width: Math.round(sizes[format][0] * props.q / 2) * 2, height: Math.round(sizes[format][1] * props.q / 2) * 2 })} />))}
</>);
