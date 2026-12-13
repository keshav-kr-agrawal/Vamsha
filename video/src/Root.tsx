import React from 'react';
import {Composition} from 'remotion';
import {Ref1} from './scenes/Ref1';
import {Ref7} from './scenes/Ref7';

export const W = 1920, H = 1080, FPS = 30;
export const Root: React.FC = () => (
  <>
    <Composition id="Ref1" component={Ref1} width={W} height={H} fps={FPS} durationInFrames={150} />
    <Composition id="Ref7" component={Ref7} width={W} height={H} fps={FPS} durationInFrames={150} />
  </>
);
