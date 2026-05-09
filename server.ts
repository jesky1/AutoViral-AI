import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { PrismaClient } from "@prisma/client";
import axios from "axios";
import * as cheerio from "cheerio";
import admin from "firebase-admin";
import { GoogleGenAI } from "@google/genai";
import { ElevenLabsClient } from "elevenlabs";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

// Supabase Setup
const supabase = process.env.SUPABASE_URL && process.env.SUPABASE_KEY 
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)
  : null;

// ElevenLabs Setup
const elevenlabs = process.env.ELEVENLABS_API_KEY 
  ? new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY })
  : null;

// Initialize Firebase Admin
try {
  admin.initializeApp();
  console.log("Firebase Admin initialized");
} catch (e) {
  console.warn("Firebase Admin initialization failed. Auth will be disabled/simulated.", e);
}

// Auth Middleware
const authenticate = async (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(); 
  }

  const idToken = authHeader.split("Bearer ")[1];
  try {
    if (admin.apps.length === 0) {
      console.warn("Firebase Admin not initialized, skipping token verification");
      return next();
    }
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error("Auth error:", error);
    res.status(401).json({ error: "Invalid token" });
  }
};

// Processing Functions

/**
 * processNewsAI
 * 1. Summarizes news article using Gemini into TikTok scenes (3-5).
 * 2. Generates TTS using ElevenLabs.
 * 3. Saves audio to Supabase Storage.
 * 4. Sources background videos from Pexels based on scene keywords.
 */
async function processNewsAI(articleText: string) {
  try {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) throw new Error("GEMINI_API_KEY is missing");

    const ai = new GoogleGenAI({ apiKey: geminiKey });

    // 1. Script Generation
    const prompt = `Ringkas berita ini menjadi naskah TikTok 30 detik yang viral dan santai.
Hasilkan JSON murni tanpa markdown dengan struktur:
{
  "hook": "Kalimat pembuka yang memancing perhatian",
  "body": ["Isi berita kalimat 1", "Isi berita kalimat 2"],
  "cta": "Call to action di akhir video",
  "full_script": "Gabungan keseluruhan naskah",
  "visual_keywords": ["keyword visual 1", "keyword visual 2", "keyword visual 3"]
}

Berita: ${articleText}`;

    const result = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    const scriptData = JSON.parse(result.text || "{}");
    const scenes: string[] = scriptData.visual_prompts || [];

    if (!Array.isArray(scenes) || scenes.length === 0) {
      throw new Error("Invalid scene generation from AI.");
    }

    const fullScript = scriptData.full_script || scenes.join(" ");

    // 2. Audio Generation (ElevenLabs)
    let audioUrl = "https://example.com/mock-audio.mp3";
    if (elevenlabs && supabase) {
      const audioStream = await elevenlabs.generate({
        voice: "Rachel", // Default voice
        text: fullScript,
        model_id: "eleven_multilingual_v2"
      });

      // Convert stream to buffer
      const chunks: any[] = [];
      for await (const chunk of (audioStream as any)) {
        chunks.push(chunk);
      }
      const audioBuffer = Buffer.concat(chunks);

      // 3. Save to Supabase Storage
      const fileName = `voiceovers/${Date.now()}-${Math.random().toString(36).substring(7)}.mp3`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('assets') // Ensure 'assets' bucket exists
        .upload(fileName, audioBuffer, {
          contentType: 'audio/mpeg'
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('assets')
        .getPublicUrl(fileName);
      
      audioUrl = publicUrlData.publicUrl;
    }

    // 4. Source Visuals (Pexels)
    const backgroundVideos = await Promise.all(scenes.map(async (scene) => {
      try {
        // Extract keyword from scene using Gemini (sub-task)
        const kwResult = await ai.models.generateContent({
          model: "gemini-1.5-flash",
          contents: `Ekstrak 1 kata kunci visual bahasa Inggris yang paling representatif dari kalimat ini untuk mencari video. Hanya 1 kata!: "${scene}"`
        });
        const keyword = (kwResult.text || "").trim();

        const pexelsKey = process.env.PEXELS_API_KEY;
        if (!pexelsKey) return "https://example.com/placeholder-video.mp4";

        const pexelsRes = await axios.get(`https://api.pexels.com/videos/search?query=${keyword}&per_page=1&orientation=portrait`, {
          headers: { 'Authorization': pexelsKey }
        });

        return pexelsRes.data.videos[0]?.video_files[0]?.link || "https://example.com/placeholder-video.mp4";
      } catch (err) {
        console.error("Pexels fetch error:", err);
        return "https://example.com/placeholder-video.mp4";
      }
    }));

    return {
      scenes,
      audioUrl,
      backgroundVideos
    };

  } catch (error: any) {
    console.error("processNewsAI Error:", error);
    throw error;
  }
}
async function scrapeArticle(url: string): Promise<string> {
  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    const $ = cheerio.load(data);
    
    let text = "";
    $("p").each((_, el) => {
      const pText = $(el).text().trim();
      if (pText.length > 50) { 
        text += pText + " ";
      }
    });

    return text.substring(0, 5000);
  } catch (error) {
    console.error("Scraping error:", error);
    throw new Error("Failed to scrape article content");
  }
}

async function generateTTS(text: string): Promise<string> {
  console.log("Generating TTS for text...");
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return "https://example.com/sample-audio.mp3";
}

async function generateVideo(summary: string, audioUrl: string, options: { style?: string | null, music?: string | null, duration?: number | null, backgroundImageUrl?: string | null }): Promise<string> {
  console.log(`Starting video synthesis with options:`, options);
  await new Promise(r => setTimeout(r, 5000)); // Simulate work
  const videoId = Math.random().toString(36).substring(7);
  return `https://example.com/videos/autoviral-${videoId}.mp4`;
}

async function processVideo(projectId: string) {
  const updateStatus = async (status: "PROCESSING" | "COMPLETED" | "FAILED", data: Partial<any> = {}) => {
    return prisma.videoProject.update({
      where: { id: projectId },
      data: { status, ...data },
    });
  };

  try {
    const project = await prisma.videoProject.findUnique({ where: { id: projectId } });
    if (!project) return;

    await updateStatus("PROCESSING");

    // 1. Scraping
    let scrapedText = project.articleUrl;
    if (project.inputMode !== "prompt") {
      try {
        console.log(`Scraping article: ${project.articleUrl}`);
        scrapedText = await scrapeArticle(project.articleUrl);
        if (!scrapedText || scrapedText.trim().length < 100) {
          throw new Error("Article content too short or not found.");
        }
      } catch (err: any) {
        await updateStatus("FAILED", { errorMessage: `Scraping failed: ${err.message}` });
        return;
      }
    }

    // 2. Summarization
    let summary = "";
    try {
      console.log(`Summarizing for project: ${projectId}`);
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && apiKey !== "dummy") {
        const { GoogleGenAI } = await import("@google/genai");
        const ai = new GoogleGenAI({ apiKey });
        const systemPrompt = project.inputMode === "prompt"
          ? `Buat naskah TikTok orisinal dan viral berdasarkan ide/prompt berikut.
Hasilkan JSON murni tanpa markdown dengan struktur persis seperti ini:
{
  "hook": "kalimat pembuka (1 baris) yang menarik",
  "body": ["isi video bagian 1", "isi video bagian 2"],
  "cta": "kalimat call to action",
  "full_script": "gabungan semua naskah narator",
  "visual_keywords": ["keyword visual 1", "keyword visual 2"]
}

Ide:
${scrapedText}`
          : `Ringkas artikel ini menjadi naskah TikTok vertikal yang viral.
Hasilkan JSON murni tanpa markdown dengan struktur persis seperti ini:
{
  "hook": "kalimat pembuka (1 baris)",
  "body": ["isi berita kalimat 1", "isi berita kalimat 2"],
  "cta": "kalimat call to action",
  "full_script": "gabungan semua di atas",
  "visual_keywords": ["keyword ilustrasi 1", "keyword ilustrasi 2"]
}

Artikel:
${scrapedText}`;

        const result = await ai.models.generateContent({
          model: "gemini-1.5-flash",
          contents: systemPrompt,
          config: { responseMimeType: "application/json" }
        });
        summary = result.text || "";
        if (!summary) throw new Error("AI returned empty summary.");
      } else {
        summary = "[Simulated Summary] This news article is fascinating and will likely go viral on TikTok!";
      }
    } catch (err: any) {
      await updateStatus("FAILED", { errorMessage: `Summarization failed: ${err.message}` });
      return;
    }

    // 3. TTS
    let audioUrl = "";
    try {
      console.log(`Generating TTS for project: ${projectId}`);
      audioUrl = await generateTTS(summary);
    } catch (err: any) {
      await updateStatus("FAILED", { errorMessage: `TTS generation failed: ${err.message}` });
      return;
    }

    // 4. Video Generation
    let videoUrl = "";
    try {
      console.log(`Generating video for project: ${projectId}`);
      videoUrl = await generateVideo(summary, audioUrl, {
        style: project.style,
        music: project.music,
        duration: project.duration,
        backgroundImageUrl: project.backgroundImageUrl
      });
    } catch (err: any) {
      await updateStatus("FAILED", { errorMessage: `Video generation failed: ${err.message}` });
      return;
    }

    await updateStatus("COMPLETED", {
      summaryText: summary,
      audioUrl: audioUrl,
      videoDownloadUrl: videoUrl,
      errorMessage: null,
    });
    console.log(`Project ${projectId} completed.`);

  } catch (error: any) {
    console.error(`Unexpected error processing project ${projectId}:`, error);
    await prisma.videoProject.update({
      where: { id: projectId },
      data: { status: "FAILED", errorMessage: `System error: ${error.message}` },
    });
  }
}

// Vite middleware for development
async function startServer() {
  try {
    console.log("Starting server initialization...");
    const app = express();
    const PORT = 3000;

    app.use(express.json({ limit: '10mb' }));
    app.use(authenticate);

    // API Health Check
    app.get("/api/health", (req, res) => {
      res.json({ status: "ok", timestamp: new Date().toISOString() });
    });

    // API Routes
    app.get("/api/projects", async (req: any, res) => {
      console.log(`[${new Date().toISOString()}] GET /api/projects - User: ${req.user?.uid || 'anonymous'}`);
      try {
        const userId = req.user?.uid;
        const projects = await prisma.videoProject.findMany({
          where: userId ? { userId } : { userId: null },
          orderBy: { createdAt: "desc" },
          take: 50, // Limit to prevent massive loads
        });
        res.json(projects);
      } catch (error: any) {
        console.error("Fetch projects error:", error);
        // Explicitly handle Prisma 429 or connection errors if they occur
        const status = error?.code === 'P2024' || error?.message?.includes('429') ? 429 : 500;
        res.status(status).json({ 
          error: "Failed to fetch projects", 
          details: error instanceof Error ? error.message : String(error) 
        });
      }
    });

    app.patch("/api/projects/:id", async (req: any, res) => {
      const { id } = req.params;
      const { summaryText, duration } = req.body;
      const userId = req.user?.uid;

      try {
        const existing = await prisma.videoProject.findUnique({ where: { id } });
        if (!existing || existing.userId !== userId) {
          return res.status(403).json({ error: "Unauthorized" });
        }

        const project = await prisma.videoProject.update({
          where: { id },
          data: { 
            summaryText: summaryText !== undefined ? summaryText : existing.summaryText,
            duration: duration !== undefined ? parseInt(duration) : existing.duration
          },
        });
        res.json(project);
      } catch (error) {
        console.error("Update project error:", error);
        res.status(500).json({ error: "Failed to update project" });
      }
    });

    app.post("/api/generate", async (req: any, res) => {
      const { articleUrl, style, music, duration, backgroundImage, quality, aspectRatio, customAudioUrl, inputMode } = req.body;
      const userId = req.user?.uid;

      if (!articleUrl) {
        return res.status(400).json({ error: "Input is required" });
      }

      try {
        const project = await prisma.videoProject.create({
          data: {
            userId: userId || null,
            articleUrl,
            inputMode: inputMode || "link",
            status: "PENDING",
            style: style || "Modern",
            music: music || "Trending",
            duration: duration ? parseInt(duration) : 30,
            quality: quality || "HD",
            aspectRatio: aspectRatio || "9:16",
            backgroundImageUrl: backgroundImage || null,
            customAudioUrl: customAudioUrl || null,
          },
        });

        processVideo(project.id).catch(console.error);
        res.json(project);
      } catch (error) {
        console.error("Generate error:", error);
        res.status(500).json({ error: "Failed to initiate generation" });
      }
    });

    app.post("/api/preview", async (req: any, res) => {
      const { articleUrl, inputMode } = req.body;
      if (!articleUrl) {
        return res.status(400).json({ error: "Input is required" });
      }

      try {
        let scrapedText = articleUrl;
        if (inputMode !== "prompt") {
          console.log(`Generating preview for: ${articleUrl}`);
          scrapedText = await scrapeArticle(articleUrl);
        } else {
          console.log(`Generating preview for prompt of length ${articleUrl.length}`);
        }
        
        let summary = "";
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey && apiKey !== "dummy") {
          const { GoogleGenAI } = await import("@google/genai");
          const ai = new GoogleGenAI({ apiKey });
          const systemPrompt = inputMode === "prompt"
            ? `Buat naskah TikTok orisinal dan viral berdasarkan ide/prompt berikut.
Hasilkan JSON murni tanpa markdown dengan struktur persis seperti ini:
{
  "hook": "kalimat pembuka (1 baris) yang menarik",
  "body": ["isi video bagian 1", "isi video bagian 2"],
  "cta": "kalimat call to action",
  "full_script": "gabungan semua naskah narator",
  "visual_keywords": ["keyword visual 1", "keyword visual 2"]
}

Ide:
${scrapedText}`
            : `Ringkas artikel ini menjadi naskah TikTok vertikal.
Hasilkan JSON murni tanpa markdown dengan struktur persis seperti ini:
{
  "hook": "kalimat pembuka",
  "body": ["isi berita ringkas 1", "isi berita ringkas 2"],
  "cta": "kalimat ajakan",
  "full_script": "gabungan keseluruhan baris untuk dibaca",
  "visual_keywords": ["keyword 1", "keyword 2"]
}

Artikel:
${scrapedText}`;

          const result = await ai.models.generateContent({
            model: "gemini-1.5-flash",
            contents: systemPrompt,
            config: { responseMimeType: "application/json" }
          });
          summary = result.text || "";
        } else {
          summary = "[Simulated Preview] Big news! This article is definitely going viral today. Stick around to find out why this is changing everything!";
        }

        const audioUrl = await generateTTS(summary);
        res.json({ summary, audioUrl });
      } catch (error) {
        console.error("Preview error:", error);
        res.status(500).json({ error: "Failed to generate preview", details: error instanceof Error ? error.message : String(error) });
      }
    });

    // Vite middleware for development
    if (process.env.NODE_ENV !== "production") {
      console.log("Setting up Vite middleware...");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      console.log("Setting up static production routes...");
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Critical server startup error:", err);
    process.exit(1);
  }
}

startServer();
