import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function startRendering() {
  const projectId = process.argv[2];
  if (!projectId) {
    console.error('Please provide a project ID');
    process.exit(1);
  }

  try {
    // 1. Get project data
    const project = await prisma.videoProject.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      console.error('Project not found');
      process.exit(1);
    }

    // Update status to PROCESSING
    await prisma.videoProject.update({
      where: { id: projectId },
      data: { status: 'PROCESSING' },
    });

    console.log(`Starting render for project: ${projectId}`);

    // 2. Bundle the project
    const bundleLocation = await bundle(
      path.resolve(process.cwd(), 'src/remotion-entry.tsx'),
      () => {},
      {
        // Add browser resolution if needed
      }
    );

    // 3. Select composition
    // We pass the actual data from DB as inputProps
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: 'NewsVideo',
      inputProps: {
        videoUrl: project.backgroundImageUrl || 'https://example.com/placeholder.mp4',
        audioUrl: project.customAudioUrl || 'https://example.com/placeholder.mp3',
        text: project.summaryText || 'Breaking News',
      },
    });

    const outputLocation = path.resolve(process.cwd(), `public/renders/${projectId}.mp4`);

    // 4. Render media
    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      outputLocation,
      inputProps: {
        videoUrl: project.backgroundImageUrl || 'https://example.com/placeholder.mp4',
        audioUrl: project.customAudioUrl || 'https://example.com/placeholder.mp3',
        text: project.summaryText || 'Breaking News',
      },
    });

    console.log('Render successful:', outputLocation);

    // 5. Update DB status to COMPLETED
    const videoUrl = `/renders/${projectId}.mp4`; // Relative path for frontend
    await prisma.videoProject.update({
      where: { id: projectId },
      data: { 
        status: 'COMPLETED',
        videoDownloadUrl: videoUrl,
      },
    });

    console.log('Database updated successfully');
  } catch (error) {
    console.error('Render failed:', error);
    await prisma.videoProject.update({
      where: { id: process.argv[2] },
      data: { 
        status: 'FAILED',
        errorMessage: String(error),
      },
    });
    process.exit(1);
  }
}

startRendering();
