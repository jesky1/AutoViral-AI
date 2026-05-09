import React from 'react';
import { registerRoot } from 'remotion';
import { NewsTemplate } from './components/NewsTemplate';
import { Composition } from 'remotion';

export const RemotionVideo: React.FC = () => {
  return (
    <>
      <Composition
        id="NewsVideo"
        component={NewsTemplate}
        durationInFrames={900} // 30 seconds at 30fps
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          videoUrl: 'https://example.com/video.mp4',
          audioUrl: 'https://example.com/audio.mp3',
          text: 'Sample News Text',
        }}
      />
    </>
  );
};

registerRoot(RemotionVideo);
