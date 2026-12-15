import React from 'react';
import { Composition } from 'remotion';
import { FPS, H, W } from './kit';
import { Launch, LAUNCH_DURATION } from './Launch';
import { TH, TW, Tutorial, TUTORIAL_DURATION } from './Tutorial';

export const Root: React.FC = () => (
  <>
    <Composition id="launch" component={Launch} durationInFrames={LAUNCH_DURATION} fps={FPS} width={W} height={H} />
    <Composition id="tutorial" component={Tutorial} durationInFrames={TUTORIAL_DURATION} fps={FPS} width={TW} height={TH} />
  </>
);
