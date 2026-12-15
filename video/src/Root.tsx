import React from 'react';
import { Composition } from 'remotion';
import { FPS, H, W } from './kit';
import { Launch, LAUNCH_DURATION } from './Launch';
import { TH, TW, Tutorial, TUTORIAL_DURATION } from './Tutorial';
import { EarthAd, EARTH_DURATION } from './EarthAd';

export const Root: React.FC = () => (
  <>
    <Composition id="launch" component={Launch} durationInFrames={LAUNCH_DURATION} fps={FPS} width={W} height={H} />
 <Composition id="earth" component={EarthAd} durationInFrames={EARTH_DURATION} fps={FPS} width={W} height={H} />
    <Composition id="tutorial" component={Tutorial} durationInFrames={TUTORIAL_DURATION} fps={FPS} width={TW} height={TH} />
  </>
);
