import React from 'react';
import { 
  AbsoluteFill, 
  Video, 
  Audio, 
  interpolate, 
  useCurrentFrame, 
  useVideoConfig,
  spring
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';

const { fontFamily } = loadFont();

interface NewsTemplateProps {
  videoUrl: string;
  audioUrl: string;
  text: string;
}

/**
 * NewsTemplate Component
 * - Portrait 1080x1920 layout
 * - Ken Burns background video effect
 * - Glassmorphism text overlay
 * - Word-by-word synchronized animation
 */
export const NewsTemplate: React.FC<NewsTemplateProps> = ({ 
  videoUrl, 
  audioUrl, 
  text 
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Ken Burns Effect: Slow zoom in
  const scale = interpolate(frame, [0, durationInFrames], [1, 1.2]);

  // Timing for word-by-word animation
  const words = text.split(/\s+/);
  const wordsPerFrame = durationInFrames / words.length;

  return (
    <AbsoluteFill className="bg-zinc-950 overflow-hidden">
      {/* Background Layer: Video with Ken Burns */}
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <Video
          src={videoUrl}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'blur(4px)',
          }}
          startFrom={0}
          muted
        />
      </AbsoluteFill>

      {/* Overlay Layer: Cyan to Deep Blue Gradient */}
      <AbsoluteFill 
        style={{
          background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.4), rgba(30, 58, 138, 0.4))',
        }}
      />

      {/* Content Layer: Text Overlay */}
      <AbsoluteFill className="flex items-center justify-center p-12">
        <div 
          style={{
            background: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '32px',
            padding: '48px 32px',
            width: '90%',
            maxWidth: '900px',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
            fontFamily,
          }}
        >
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            {words.map((word, i) => {
              const startFrame = i * wordsPerFrame;
              
              // Spring animation for each word
              const progress = spring({
                frame: frame - startFrame,
                fps,
                config: {
                  stiffness: 120,
                  damping: 12,
                },
              });

              const translateY = interpolate(progress, [0, 1], [20, 0]);
              const opacity = progress;

              return (
                <span
                  key={`${word}-${i}`}
                  style={{
                    opacity,
                    transform: `translateY(${translateY}px)`,
                    color: 'white',
                    fontSize: '64px',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    textAlign: 'center',
                    lineHeight: '1.1',
                    letterSpacing: '-2px',
                    textShadow: '0 10px 20px rgba(0,0,0,0.3)',
                    display: 'inline-block',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>

      {/* Audio Layer */}
      <Audio src={audioUrl} />
    </AbsoluteFill>
  );
};
