#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, "skills");
const DATA_FILE = path.join(ROOT, "skills-data.js");

function parseFrontmatter(md) {
  const match = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: md };
  const yaml = match[1];
  const body = match[2];
  const meta = {};
  const lines = yaml.split(/\r?\n/);
  let currentKey = null;
  let multiline = [];

  for (const line of lines) {
    const keyMatch = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (keyMatch) {
      if (currentKey && multiline.length) {
        meta[currentKey] = multiline.join(" ").trim();
        multiline = [];
      }
      const key = keyMatch[1];
      const val = keyMatch[2].trim();
      if (val === ">-" || val === "|" || val === ">") {
        currentKey = key;
        multiline = [];
      } else if (val.startsWith("[") && val.endsWith("]")) {
        meta[key] = val
          .slice(1, -1)
          .split(",")
          .map((s) => s.trim().replace(/^['"]|['"]$/g, ""))
          .filter(Boolean);
        currentKey = null;
      } else {
        meta[key] = val.replace(/^['"]|['"]$/g, "");
        currentKey = null;
      }
    } else if (currentKey && /^\s+/.test(line)) {
      multiline.push(line.trim());
    }
  }
  if (currentKey && multiline.length) {
    meta[currentKey] = multiline.join(" ").trim();
  }
  return { meta, body };
}

function loadExistingData() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  const windowObj = {};
  const fn = new Function("window", raw);
  fn(windowObj);
  return Array.isArray(windowObj.SKILLS_DATA) ? windowObj.SKILLS_DATA : [];
}

function inferCategory(slug, text) {
  const s = `${slug} ${text}`.toLowerCase();
  if (/(remotion|motion|video|lottie|rive|audio|sfx|shader|manim|ffmpeg|caption|kinetic)/.test(s)) return "motion";
  if (/(godot|unity|game|3d|three\.js|blender|rpg|voxel|physics|shader-graph|dungeon)/.test(s)) return "games";
  if (/(clone|screenshot|figma|dribbble|extract|teardown)/.test(s)) return "clone";
  if (/(postgres|redis|sql|graphql|api|trpc|webhook|queue|bullmq|prisma|drizzle|grpc|backend|auth|oauth)/.test(s)) return "backend";
  if (/(flutter|react-native|swift|kotlin|expo|mobile|ios|android|pwa|biometric)/.test(s)) return "mobile";
  if (/(security|owasp|pentest|csp|xss|sqli|vault|cve|hmac|rbac|encryption|zero-trust)/.test(s)) return "security";
  if (/(pandas|polars|duckdb|etl|scraper|scrape|analytics|kpi|bi|data|airflow|csv|excel)/.test(s)) return "data";
  if (/(seo|marketing|ads|pixel|funnel|copywriting|email|growth|aso|pricing|utm)/.test(s)) return "marketing";
  if (/(ai|llm|rag|agent|mcp|prompt|whisper|tts|ocr|vector|lora|langgraph|eval)/.test(s)) return "ai";
  if (/(docker|ci-cd|github-actions|terraform|nginx|cloudflare|vercel|netlify|deploy|cron|linux|cli)/.test(s)) return "tools";
  if (/(tailwind|next|react|ui|carousel|button|css|html|modal|table|form|tip-tap|rtl|web)/.test(s)) return "web";
  return "code";
}

function main() {
  const existing = loadExistingData();
  const bySlug = new Map(existing.map((item) => [item.slug || item.id, item]));

  if (!fs.existsSync(SKILLS_DIR)) {
    console.log("skills/ directory not found; keeping existing skills-data.js.");
    return;
  }

  const dirs = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  let added = 0;
  let updated = 0;

  for (const slug of dirs) {
    const skillPath = path.join(SKILLS_DIR, slug, "SKILL.md");
    if (!fs.existsSync(skillPath)) continue;
    const md = fs.readFileSync(skillPath, "utf8");
    const { meta } = parseFrontmatter(md);

    if (bySlug.has(slug)) {
      const entry = bySlug.get(slug);
      if (entry.skillMarkdown !== md) {
        entry.skillMarkdown = md;
        updated++;
      }
      if (!entry.category) entry.category = meta.category || inferCategory(slug, md);
    } else {
      const title =
        meta.title ||
        slug
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
      const category = meta.category || inferCategory(slug, meta.description || md);
      const desc = meta.description || `سكيل متخصصة لـ ${title} جاهزة للتشغيل الفوري.`;
      const tags = Array.isArray(meta.tags) && meta.tags.length ? meta.tags : [category, slug.split("-")[0], "Antigravity"];
      const badge = meta.badge || category.toUpperCase();
      const promptExample =
        meta.promptExample || `استخدم مهارة ${slug}: نفّذ المطلوب باحترافية مع التحقق الكامل قبل التسليم.`;

      const newItem = {
        id: slug,
        category,
        badge,
        title,
        desc,
        tags,
        demoType: "none",
        promptExample,
        slug,
        installed: false,
        skillMarkdown: md,
      };
      existing.push(newItem);
      bySlug.set(slug, newItem);
      added++;
    }
  }

  const output = `window.SKILLS_DATA = ${JSON.stringify(existing, null, 2)};\n`;
  fs.writeFileSync(DATA_FILE, output, "utf8");
  console.log(`Synced skills-data.js: total=${existing.length}, added=${added}, updated=${updated}`);
}

main();
