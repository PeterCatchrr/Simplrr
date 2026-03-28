import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import pg from "pg";
import { speechToText, ensureCompatibleFormat } from "./replit_integrations/audio/client";
import { generatePricingPdf } from "./pricing-pdf";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/register", async (req: Request, res: Response) => {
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
    } catch (err: any) {
      console.error("Register error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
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
          createdAt: Number(user.created_at),
        },
      });
    } catch (err: any) {
      console.error("Login error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/recover", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: "Email is required" });
      const emailLower = email.toLowerCase().trim();
      const result = await pool.query("SELECT password_hash FROM app_users WHERE email = $1", [emailLower]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "No account found with this email" });
      }
      return res.json({ success: true, password: result.rows[0].password_hash });
    } catch (err: any) {
      console.error("Recover error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/delete-account", async (req: Request, res: Response) => {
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
    } catch (err: any) {
      console.error("Delete account error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/sync/push", async (req: Request, res: Response) => {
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
              "INSERT INTO app_list_groups (id, user_email, name, color, is_expanded, sort_order, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)",
              [g.id, emailLower, g.name, g.color || null, g.isExpanded !== false, g.sortOrder || 0, g.createdAt]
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
    } catch (err: any) {
      console.error("Push sync error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/sync/pull/:email", async (req: Request, res: Response) => {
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
        pool.query("SELECT * FROM app_settings WHERE user_email = $1", [emailLower]),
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
          createdAt: Number(user.created_at),
        },
        projects: projectsRes.rows.map((r) => ({
          id: r.id, name: r.name, emoji: r.emoji, notes: r.notes, color: r.color,
          groupId: r.group_id, sortOrder: r.sort_order, backgroundTheme: r.background_theme, createdAt: Number(r.created_at),
        })),
        tasks: tasksRes.rows.map((r) => ({
          id: r.id, title: r.title, createdAt: Number(r.created_at),
          dueDate: r.due_date ? Number(r.due_date) : null,
          completedAt: r.completed_at ? Number(r.completed_at) : null,
          isFocus: r.is_focus, isImportant: r.is_important, projectId: r.project_id,
          tags: r.tags || [], notes: r.notes || "", images: r.images || [],
          lastInteractedAt: r.last_interacted_at ? Number(r.last_interacted_at) : null,
          declutterDismissedAt: r.declutter_dismissed_at ? Number(r.declutter_dismissed_at) : null,
        })),
        subtasks: subtasksRes.rows.map((r) => ({
          id: r.id, title: r.title, isDone: r.is_done, taskId: r.task_id,
        })),
        listGroups: groupsRes.rows.map((r) => ({
          id: r.id, name: r.name, color: r.color || undefined, isExpanded: r.is_expanded, sortOrder: r.sort_order, createdAt: Number(r.created_at),
        })),
        tags: tagsRes.rows.map((r) => ({
          id: r.id, name: r.name, color: r.color, createdAt: Number(r.created_at),
        })),
        settings: settingsRes.rows.map((r) => ({
          key: r.key, value: r.value,
        })),
      });
    } catch (err: any) {
      console.error("Pull sync error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/transcribe", async (req: Request, res: Response) => {
    try {
      const { audio } = req.body;
      if (!audio) {
        return res.status(400).json({ error: "Audio data (base64) is required" });
      }
      const rawBuffer = Buffer.from(audio, "base64");
      const { buffer: audioBuffer, format } = await ensureCompatibleFormat(rawBuffer);
      const transcript = await speechToText(audioBuffer, format);
      return res.json({ transcript });
    } catch (err: any) {
      console.error("Transcription error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/summarize", async (req: Request, res: Response) => {
    try {
      const { transcript } = req.body;
      if (!transcript) {
        return res.status(400).json({ error: "Transcript is required" });
      }
      const { openai } = await import("./replit_integrations/audio/client");
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are an expert meeting summarizer. Given a meeting transcript, produce a concise summary with: 1) A brief overview (2-3 sentences), 2) Key discussion points (bullet list), 3) Action items if any. Format in plain text, no markdown headers.",
          },
          { role: "user", content: `Please summarize this meeting transcript:\n\n${transcript}` },
        ],
        max_tokens: 600,
      });
      const summary = completion.choices[0]?.message?.content || "";
      return res.json({ summary });
    } catch (err: any) {
      console.error("Summarize error:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  app.get("/status", (_req: Request, res: Response) => {
    res.json({ status: "ok", timestamp: Date.now() });
  });

  app.get("/pricing.pdf", (_req: Request, res: Response) => {
    generatePricingPdf(res);
  });

  const httpServer = createServer(app);
  return httpServer;
}
