/**
 * Copyright(c) Live2D Inc. All rights reserved.
 *
 * Use of this source code is governed by the Live2D Open Software license
 * that can be found at https://www.live2d.com/eula/live2d-open-software-license-agreement_en.html.
 */

"use strict";
const fs = require("fs");
const path = require("path");

const root = __dirname;

const VENDOR_CORE = path.join(root, "vendor/Core");

/**
 * vendor/Core 直下に置いた場合も、SDK 一式を zip 展開したネスト構造
 * （例: CubismSdkForWeb-5-r.5/CubismSdkForWeb-5-r.5/Core/）の場合も検出する。
 * @returns {string|null} live2dcubismcore.js があるディレクトリ、無ければ null
 */
function resolveCubismCoreSourceDir() {
  const directJs = path.join(VENDOR_CORE, "live2dcubismcore.js");
  if (fs.existsSync(directJs)) {
    return VENDOR_CORE;
  }
  function walk(dir, depth) {
    const maxDepth = 12;
    if (depth > maxDepth || !fs.existsSync(dir)) {
      return null;
    }
    const st = fs.statSync(dir);
    if (!st.isDirectory()) {
      return null;
    }
    const js = path.join(dir, "live2dcubismcore.js");
    if (fs.existsSync(js)) {
      return dir;
    }
    for (const name of fs.readdirSync(dir)) {
      if (name === "node_modules") {
        continue;
      }
      const sub = path.join(dir, name);
      const found = walk(sub, depth + 1);
      if (found) {
        return found;
      }
    }
    return null;
  }
  return walk(VENDOR_CORE, 0);
}

/**
 * Node の fs.cpSync が一部環境で不安定なため、再帰コピーで代替する。
 */
function copyDirRecursive(src, dst) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      copyDirRecursive(path.join(src, name), path.join(dst, name));
    }
  } else {
    fs.copyFileSync(src, dst);
  }
}

const publicResources = [
  {
    src: null,
    dst: path.join(root, "public/Core"),
    resolveSrc: resolveCubismCoreSourceDir,
  },
  {
    src: path.join(root, "vendor/CubismWebSamples/Samples/Resources"),
    dst: path.join(root, "public/Resources"),
  },
  {
    src: path.join(root, "vendor/Framework/Shaders"),
    dst: path.join(root, "public/Framework/Shaders"),
  },
];

function copyIfExists(entry) {
  let src = entry.src;
  if (typeof entry.resolveSrc === "function") {
    src = entry.resolveSrc();
    if (!src) {
      console.warn(
        "[copy_resources] skip (Cubism Core not found under vendor/Core)"
      );
      return;
    }
  }
  if (!fs.existsSync(src)) {
    console.warn(`[copy_resources] skip (missing): ${path.relative(root, src)}`);
    return;
  }
  if (fs.existsSync(entry.dst)) {
    fs.rmSync(entry.dst, { recursive: true });
  }
  try {
    copyDirRecursive(src, entry.dst);
  } catch (err) {
    console.error("[copy_resources] failed:", err);
    process.exit(1);
  }
  console.log(
    `[copy_resources] copied: ${path.relative(root, src)} -> ${path.relative(root, entry.dst)}`
  );
}

publicResources.forEach(copyIfExists);

const coreJs = path.join(root, "public/Core/live2dcubismcore.js");
if (!fs.existsSync(coreJs)) {
  console.warn(
    "[copy_resources] WARNING: public/Core/live2dcubismcore.js is missing.\n" +
      "  Download Cubism SDK for Web from https://www.live2d.com/download/cubism-sdk/download-web/\n" +
      "  and copy the Core folder contents into: vendor/Core/\n" +
      "  Then run: npm run copy_resources"
  );
}
