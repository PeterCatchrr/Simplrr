var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/replit_integrations/audio/client.ts
var client_exports = {};
__export(client_exports, {
  convertToWav: () => convertToWav,
  detectAudioFormat: () => detectAudioFormat,
  ensureCompatibleFormat: () => ensureCompatibleFormat,
  openai: () => openai,
  speechToText: () => speechToText,
  speechToTextStream: () => speechToTextStream,
  textToSpeech: () => textToSpeech,
  textToSpeechStream: () => textToSpeechStream,
  voiceChat: () => voiceChat,
  voiceChatStream: () => voiceChatStream
});
import OpenAI, { toFile } from "openai";
import { Buffer as Buffer2 } from "node:buffer";
import { spawn } from "child_process";
import { writeFile, unlink, readFile } from "fs/promises";
import { randomUUID } from "crypto";
import { tmpdir } from "os";
import { join } from "path";
function detectAudioFormat(buffer) {
  if (buffer.length < 12) return "unknown";
  if (buffer[0] === 82 && buffer[1] === 73 && buffer[2] === 70 && buffer[3] === 70) {
    return "wav";
  }
  if (buffer[0] === 26 && buffer[1] === 69 && buffer[2] === 223 && buffer[3] === 163) {
    return "webm";
  }
  if (buffer[0] === 255 && (buffer[1] === 251 || buffer[1] === 250 || buffer[1] === 243) || buffer[0] === 73 && buffer[1] === 68 && buffer[2] === 51) {
    return "mp3";
  }
  if (buffer[4] === 102 && buffer[5] === 116 && buffer[6] === 121 && buffer[7] === 112) {
    return "mp4";
  }
  if (buffer[0] === 79 && buffer[1] === 103 && buffer[2] === 103 && buffer[3] === 83) {
    return "ogg";
  }
  return "unknown";
}
async function convertToWav(audioBuffer) {
  const inputPath = join(tmpdir(), `input-${randomUUID()}`);
  const outputPath = join(tmpdir(), `output-${randomUUID()}.wav`);
  try {
    await writeFile(inputPath, audioBuffer);
    await new Promise((resolve2, reject) => {
      const ffmpeg = spawn("ffmpeg", [
        "-i",
        inputPath,
        "-vn",
        // Extract audio only (ignore video track)
        "-f",
        "wav",
        "-ar",
        "16000",
        // 16kHz sample rate (good for speech)
        "-ac",
        "1",
        // Mono
        "-acodec",
        "pcm_s16le",
        "-y",
        // Overwrite output
        outputPath
      ]);
      ffmpeg.stderr.on("data", () => {
      });
      ffmpeg.on("close", (code) => {
        if (code === 0) resolve2();
        else reject(new Error(`ffmpeg exited with code ${code}`));
      });
      ffmpeg.on("error", reject);
    });
    return await readFile(outputPath);
  } finally {
    await unlink(inputPath).catch(() => {
    });
    await unlink(outputPath).catch(() => {
    });
  }
}
async function ensureCompatibleFormat(audioBuffer) {
  const detected = detectAudioFormat(audioBuffer);
  if (detected === "wav") return { buffer: audioBuffer, format: "wav" };
  if (detected === "mp3") return { buffer: audioBuffer, format: "mp3" };
  const wavBuffer = await convertToWav(audioBuffer);
  return { buffer: wavBuffer, format: "wav" };
}
async function voiceChat(audioBuffer, voice = "alloy", inputFormat = "wav", outputFormat = "mp3") {
  const audioBase64 = audioBuffer.toString("base64");
  const response = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: outputFormat },
    messages: [{
      role: "user",
      content: [
        { type: "input_audio", input_audio: { data: audioBase64, format: inputFormat } }
      ]
    }]
  });
  const message = response.choices[0]?.message;
  const transcript = message?.audio?.transcript || message?.content || "";
  const audioData = message?.audio?.data ?? "";
  return {
    transcript,
    audioResponse: Buffer2.from(audioData, "base64")
  };
}
async function voiceChatStream(audioBuffer, voice = "alloy", inputFormat = "wav") {
  const audioBase64 = audioBuffer.toString("base64");
  const stream = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: "pcm16" },
    messages: [{
      role: "user",
      content: [
        { type: "input_audio", input_audio: { data: audioBase64, format: inputFormat } }
      ]
    }],
    stream: true
  });
  return (async function* () {
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta;
      if (!delta) continue;
      if (delta?.audio?.transcript) {
        yield { type: "transcript", data: delta.audio.transcript };
      }
      if (delta?.audio?.data) {
        yield { type: "audio", data: delta.audio.data };
      }
    }
  })();
}
async function textToSpeech(text, voice = "alloy", format = "wav") {
  const response = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format },
    messages: [
      { role: "system", content: "You are an assistant that performs text-to-speech." },
      { role: "user", content: `Repeat the following text verbatim: ${text}` }
    ]
  });
  const audioData = response.choices[0]?.message?.audio?.data ?? "";
  return Buffer2.from(audioData, "base64");
}
async function textToSpeechStream(text, voice = "alloy") {
  const stream = await openai.chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: "pcm16" },
    messages: [
      { role: "system", content: "You are an assistant that performs text-to-speech." },
      { role: "user", content: `Repeat the following text verbatim: ${text}` }
    ],
    stream: true
  });
  return (async function* () {
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta;
      if (!delta) continue;
      if (delta?.audio?.data) {
        yield delta.audio.data;
      }
    }
  })();
}
async function speechToText(audioBuffer, format = "wav") {
  const file = await toFile(audioBuffer, `audio.${format}`);
  const response = await openai.audio.transcriptions.create({
    file,
    model: "gpt-4o-mini-transcribe"
  });
  return response.text;
}
async function speechToTextStream(audioBuffer, format = "wav") {
  const file = await toFile(audioBuffer, `audio.${format}`);
  const stream = await openai.audio.transcriptions.create({
    file,
    model: "gpt-4o-mini-transcribe",
    stream: true
  });
  return (async function* () {
    for await (const event of stream) {
      if (event.type === "transcript.text.delta") {
        yield event.delta;
      }
    }
  })();
}
var openai;
var init_client = __esm({
  "server/replit_integrations/audio/client.ts"() {
    "use strict";
    openai = new OpenAI({
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL
    });
  }
});

// server/index.ts
import express from "express";

// server/routes.ts
init_client();
import { createServer } from "node:http";
import pg from "pg";
var pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL
});
async function registerRoutes(app2) {
  app2.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, name, photoUri, mobile, inspirationMode, dataConsent, createdAt } = req.body;
      if (!email || !name || !password) {
        return res.status(400).json({ error: "Email, name and password are required" });
      }
      const emailLower = email.toLowerCase().trim();
      const existing = await pool.query("SELECT * FROM app_users WHERE email = $1", [emailLower]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: "An account with this email already exists. Please sign in instead." });
      }
      await pool.query(
        "INSERT INTO app_users (email, name, password_hash, photo_uri, mobile, inspiration_mode, data_consent, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [emailLower, name, password, photoUri || null, mobile || "", inspirationMode || "quote", dataConsent || false, createdAt || Date.now()]
      );
      return res.json({ success: true, isExisting: false, email: emailLower });
    } catch (err) {
      console.error("Register error:", err);
      return res.status(500).json({ error: err.message });
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
      const emailLower = email.toLowerCase().trim();
      const result = await pool.query("SELECT * FROM app_users WHERE email = $1", [emailLower]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "No account found with this email" });
      }
      const user = result.rows[0];
      if (user.password_hash !== password) {
        return res.status(401).json({ error: "Incorrect password" });
      }
      return res.json({
        success: true,
        profile: {
          name: user.name,
          email: user.email,
          photoUri: user.photo_uri,
          mobile: user.mobile,
          inspirationMode: user.inspiration_mode,
          dataConsent: user.data_consent,
          hasCompletedOnboarding: true,
          createdAt: Number(user.created_at)
        }
      });
    } catch (err) {
      console.error("Login error:", err);
      return res.status(500).json({ error: err.message });
    }
  });
  app2.post("/api/auth/delete-account", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
      const emailLower = email.toLowerCase().trim();
      const result = await pool.query("SELECT * FROM app_users WHERE email = $1", [emailLower]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "No account found" });
      }
      if (result.rows[0].password_hash !== password) {
        return res.status(401).json({ error: "Incorrect password" });
      }
      await pool.query("DELETE FROM app_users WHERE email = $1", [emailLower]);
      return res.json({ success: true });
    } catch (err) {
      console.error("Delete account error:", err);
      return res.status(500).json({ error: err.message });
    }
  });
  app2.post("/api/sync/push", async (req, res) => {
    try {
      const { email, projects, tasks, subtasks, listGroups, tags, settings, profile } = req.body;
      if (!email) return res.status(400).json({ error: "Email is required" });
      const emailLower = email.toLowerCase().trim();
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        if (profile) {
          await client.query(
            "UPDATE app_users SET name = $1, photo_uri = $2, mobile = $3, inspiration_mode = $4, data_consent = $5 WHERE email = $6",
            [profile.name, profile.photoUri || null, profile.mobile || "", profile.inspirationMode || "quote", profile.dataConsent || false, emailLower]
          );
        }
        await client.query("DELETE FROM app_subtasks WHERE user_email = $1", [emailLower]);
        await client.query("DELETE FROM app_tasks WHERE user_email = $1", [emailLower]);
        await client.query("DELETE FROM app_projects WHERE user_email = $1", [emailLower]);
        await client.query("DELETE FROM app_list_groups WHERE user_email = $1", [emailLower]);
        await client.query("DELETE FROM app_tags WHERE user_email = $1", [emailLower]);
        await client.query("DELETE FROM app_settings WHERE user_email = $1", [emailLower]);
        if (projects && projects.length > 0) {
          for (const p of projects) {
            await client.query(
              "INSERT INTO app_projects (id, user_email, name, emoji, notes, color, group_id, sort_order, background_theme, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
              [p.id, emailLower, p.name, p.emoji || "", p.notes || "", p.color || "", p.groupId || null, p.sortOrder || 0, p.backgroundTheme || null, p.createdAt]
            );
          }
        }
        if (tasks && tasks.length > 0) {
          for (const t of tasks) {
            await client.query(
              "INSERT INTO app_tasks (id, user_email, title, created_at, due_date, completed_at, is_focus, is_important, project_id, tags, notes, images, last_interacted_at, declutter_dismissed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)",
              [t.id, emailLower, t.title, t.createdAt, t.dueDate || null, t.completedAt || null, t.isFocus || false, t.isImportant || false, t.projectId || null, t.tags || [], t.notes || "", t.images || [], t.lastInteractedAt || null, t.declutterDismissedAt || null]
            );
          }
        }
        if (subtasks && subtasks.length > 0) {
          for (const s of subtasks) {
            await client.query(
              "INSERT INTO app_subtasks (id, user_email, title, is_done, task_id) VALUES ($1,$2,$3,$4,$5)",
              [s.id, emailLower, s.title, s.isDone || false, s.taskId]
            );
          }
        }
        if (listGroups && listGroups.length > 0) {
          for (const g of listGroups) {
            await client.query(
              "INSERT INTO app_list_groups (id, user_email, name, is_expanded, sort_order, created_at) VALUES ($1,$2,$3,$4,$5,$6)",
              [g.id, emailLower, g.name, g.isExpanded !== false, g.sortOrder || 0, g.createdAt]
            );
          }
        }
        if (tags && tags.length > 0) {
          for (const t of tags) {
            await client.query(
              "INSERT INTO app_tags (id, user_email, name, color, created_at) VALUES ($1,$2,$3,$4,$5)",
              [t.id, emailLower, t.name, t.color || "", t.createdAt]
            );
          }
        }
        if (settings && settings.length > 0) {
          for (const s of settings) {
            await client.query(
              "INSERT INTO app_settings (user_email, key, value) VALUES ($1,$2,$3) ON CONFLICT (user_email, key) DO UPDATE SET value = $3",
              [emailLower, s.key, s.value]
            );
          }
        }
        await client.query("COMMIT");
        return res.json({ success: true });
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error("Push sync error:", err);
      return res.status(500).json({ error: err.message });
    }
  });
  app2.get("/api/sync/pull/:email", async (req, res) => {
    try {
      const emailLower = req.params.email.toLowerCase().trim();
      const userResult = await pool.query("SELECT * FROM app_users WHERE email = $1", [emailLower]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: "User not found" });
      }
      const [projectsRes, tasksRes, subtasksRes, groupsRes, tagsRes, settingsRes] = await Promise.all([
        pool.query("SELECT * FROM app_projects WHERE user_email = $1", [emailLower]),
        pool.query("SELECT * FROM app_tasks WHERE user_email = $1", [emailLower]),
        pool.query("SELECT * FROM app_subtasks WHERE user_email = $1", [emailLower]),
        pool.query("SELECT * FROM app_list_groups WHERE user_email = $1", [emailLower]),
        pool.query("SELECT * FROM app_tags WHERE user_email = $1", [emailLower]),
        pool.query("SELECT * FROM app_settings WHERE user_email = $1", [emailLower])
      ]);
      const user = userResult.rows[0];
      return res.json({
        success: true,
        profile: {
          name: user.name,
          email: user.email,
          photoUri: user.photo_uri,
          mobile: user.mobile,
          inspirationMode: user.inspiration_mode,
          dataConsent: user.data_consent,
          hasCompletedOnboarding: true,
          createdAt: Number(user.created_at)
        },
        projects: projectsRes.rows.map((r) => ({
          id: r.id,
          name: r.name,
          emoji: r.emoji,
          notes: r.notes,
          color: r.color,
          groupId: r.group_id,
          sortOrder: r.sort_order,
          backgroundTheme: r.background_theme,
          createdAt: Number(r.created_at)
        })),
        tasks: tasksRes.rows.map((r) => ({
          id: r.id,
          title: r.title,
          createdAt: Number(r.created_at),
          dueDate: r.due_date ? Number(r.due_date) : null,
          completedAt: r.completed_at ? Number(r.completed_at) : null,
          isFocus: r.is_focus,
          isImportant: r.is_important,
          projectId: r.project_id,
          tags: r.tags || [],
          notes: r.notes || "",
          images: r.images || [],
          lastInteractedAt: r.last_interacted_at ? Number(r.last_interacted_at) : null,
          declutterDismissedAt: r.declutter_dismissed_at ? Number(r.declutter_dismissed_at) : null
        })),
        subtasks: subtasksRes.rows.map((r) => ({
          id: r.id,
          title: r.title,
          isDone: r.is_done,
          taskId: r.task_id
        })),
        listGroups: groupsRes.rows.map((r) => ({
          id: r.id,
          name: r.name,
          isExpanded: r.is_expanded,
          sortOrder: r.sort_order,
          createdAt: Number(r.created_at)
        })),
        tags: tagsRes.rows.map((r) => ({
          id: r.id,
          name: r.name,
          color: r.color,
          createdAt: Number(r.created_at)
        })),
        settings: settingsRes.rows.map((r) => ({
          key: r.key,
          value: r.value
        }))
      });
    } catch (err) {
      console.error("Pull sync error:", err);
      return res.status(500).json({ error: err.message });
    }
  });
  app2.post("/api/transcribe", async (req, res) => {
    try {
      const { audio } = req.body;
      if (!audio) {
        return res.status(400).json({ error: "Audio data (base64) is required" });
      }
      const rawBuffer = Buffer.from(audio, "base64");
      const { buffer: audioBuffer, format } = await ensureCompatibleFormat(rawBuffer);
      const transcript = await speechToText(audioBuffer, format);
      return res.json({ transcript });
    } catch (err) {
      console.error("Transcription error:", err);
      return res.status(500).json({ error: err.message });
    }
  });
  app2.post("/api/summarize", async (req, res) => {
    try {
      const { transcript } = req.body;
      if (!transcript) {
        return res.status(400).json({ error: "Transcript is required" });
      }
      const { openai: openai2 } = await Promise.resolve().then(() => (init_client(), client_exports));
      const completion = await openai2.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are an expert meeting summarizer. Given a meeting transcript, produce a concise summary with: 1) A brief overview (2-3 sentences), 2) Key discussion points (bullet list), 3) Action items if any. Format in plain text, no markdown headers."
          },
          { role: "user", content: `Please summarize this meeting transcript:

${transcript}` }
        ],
        max_tokens: 600
      });
      const summary = completion.choices[0]?.message?.content || "";
      return res.json({ summary });
    } catch (err) {
      console.error("Summarize error:", err);
      return res.status(500).json({ error: err.message });
    }
  });
  app2.get("/status", (_req, res) => {
    res.json({ status: "ok", timestamp: Date.now() });
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/index.ts
import * as fs from "fs";
import * as path from "path";
var app = express();
var log = console.log;
function setupCors(app2) {
  app2.use((req, res, next) => {
    const origins = /* @__PURE__ */ new Set();
    if (process.env.REPLIT_DEV_DOMAIN) {
      origins.add(`https://${process.env.REPLIT_DEV_DOMAIN}`);
    }
    if (process.env.REPLIT_DOMAINS) {
      process.env.REPLIT_DOMAINS.split(",").forEach((d) => {
        origins.add(`https://${d.trim()}`);
      });
    }
    const origin = req.header("origin");
    const isLocalhost = origin?.startsWith("http://localhost:") || origin?.startsWith("http://127.0.0.1:");
    if (origin && (origins.has(origin) || isLocalhost)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
      );
      res.header("Access-Control-Allow-Headers", "Content-Type");
      res.header("Access-Control-Allow-Credentials", "true");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });
}
function setupBodyParsing(app2) {
  app2.use(
    express.json({
      limit: "50mb",
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  app2.use(express.urlencoded({ extended: false }));
}
function setupRequestLogging(app2) {
  app2.use((req, res, next) => {
    const start = Date.now();
    const path2 = req.path;
    let capturedJsonResponse = void 0;
    const originalResJson = res.json;
    res.json = function(bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };
    res.on("finish", () => {
      if (!path2.startsWith("/api")) return;
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path2} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    });
    next();
  });
}
function getAppName() {
  try {
    const appJsonPath = path.resolve(process.cwd(), "app.json");
    const appJsonContent = fs.readFileSync(appJsonPath, "utf-8");
    const appJson = JSON.parse(appJsonContent);
    return appJson.expo?.name || "App Landing Page";
  } catch {
    return "App Landing Page";
  }
}
function serveExpoManifest(platform, res) {
  const manifestPath = path.resolve(
    process.cwd(),
    "static-build",
    platform,
    "manifest.json"
  );
  if (!fs.existsSync(manifestPath)) {
    return res.status(404).json({ error: `Manifest not found for platform: ${platform}` });
  }
  res.setHeader("expo-protocol-version", "1");
  res.setHeader("expo-sfv-version", "0");
  res.setHeader("content-type", "application/json");
  const manifest = fs.readFileSync(manifestPath, "utf-8");
  res.send(manifest);
}
function serveLandingPage({
  req,
  res,
  landingPageTemplate,
  appName
}) {
  const forwardedProto = req.header("x-forwarded-proto");
  const protocol = forwardedProto || req.protocol || "https";
  const forwardedHost = req.header("x-forwarded-host");
  const host = forwardedHost || req.get("host");
  const baseUrl = `${protocol}://${host}`;
  const expsUrl = `${host}`;
  log(`baseUrl`, baseUrl);
  log(`expsUrl`, expsUrl);
  const html = landingPageTemplate.replace(/BASE_URL_PLACEHOLDER/g, baseUrl).replace(/EXPS_URL_PLACEHOLDER/g, expsUrl).replace(/APP_NAME_PLACEHOLDER/g, appName);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(html);
}
function configureExpoAndLanding(app2) {
  const templatePath = path.resolve(
    process.cwd(),
    "server",
    "templates",
    "landing-page.html"
  );
  const landingPageTemplate = fs.readFileSync(templatePath, "utf-8");
  const appName = getAppName();
  log("Serving static Expo files with dynamic manifest routing");
  app2.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    if (req.path !== "/" && req.path !== "/manifest") {
      return next();
    }
    const platform = req.header("expo-platform");
    if (platform && (platform === "ios" || platform === "android")) {
      return serveExpoManifest(platform, res);
    }
    if (req.path === "/") {
      return serveLandingPage({
        req,
        res,
        landingPageTemplate,
        appName
      });
    }
    next();
  });
  app2.use("/assets", express.static(path.resolve(process.cwd(), "assets")));
  app2.use("/web", express.static(path.resolve(process.cwd(), "web-app")));
  app2.use(express.static(path.resolve(process.cwd(), "static-build")));
  log("Expo routing: Checking expo-platform header on / and /manifest");
}
function setupErrorHandler(app2) {
  app2.use((err, _req, res, next) => {
    const error = err;
    const status = error.status || error.statusCode || 500;
    const message = error.message || "Internal Server Error";
    console.error("Internal Server Error:", err);
    if (res.headersSent) {
      return next(err);
    }
    return res.status(status).json({ message });
  });
}
(async () => {
  setupCors(app);
  setupBodyParsing(app);
  setupRequestLogging(app);
  configureExpoAndLanding(app);
  const server = await registerRoutes(app);
  setupErrorHandler(app);
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true
    },
    () => {
      log(`express server serving on port ${port}`);
    }
  );
})();
