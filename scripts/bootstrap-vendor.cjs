/**
 * Cubism Web Framework と Cubism Web Samples（リソース用）を vendor に取得する。
 * GitHub にホストされていない Cubism Core（live2dcubismcore.js）は含まれません。
 * https://www.live2d.com/download/cubism-sdk/download-web/ から SDK を入手し、
 * vendor/Core/ にコピーしてください（vendor/Core/README.md 参照）。
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const TAG = "5-r.5";

function ensureClone(repoUrl, destDir) {
  const marker = path.join(destDir, ".git");
  if (fs.existsSync(marker)) {
    console.log(`[bootstrap-vendor] skip (exists): ${path.relative(ROOT, destDir)}`);
    return;
  }
  if (fs.existsSync(destDir)) {
    fs.rmSync(destDir, { recursive: true, force: true });
  }
  fs.mkdirSync(path.dirname(destDir), { recursive: true });
  console.log(`[bootstrap-vendor] cloning ${repoUrl} -> ${path.relative(ROOT, destDir)}`);
  execSync(`git clone --depth 1 --branch ${TAG} "${repoUrl}" "${destDir}"`, {
    stdio: "inherit",
    cwd: ROOT,
  });
}

function main() {
  ensureClone(
    "https://github.com/Live2D/CubismWebFramework.git",
    path.join(ROOT, "vendor", "Framework")
  );
  ensureClone(
    "https://github.com/Live2D/CubismWebSamples.git",
    path.join(ROOT, "vendor", "CubismWebSamples")
  );
}

main();
