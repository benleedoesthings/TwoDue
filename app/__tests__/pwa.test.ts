import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  THEME_COLOR_DARK,
  THEME_COLOR_LIGHT,
  registerServiceWorker,
  syncThemeColorMeta,
} from "~/lib/register-sw";

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe("PWA manifest and icons", () => {
  const publicDir = path.resolve(process.cwd(), "public");

  it("ships a valid manifest with required 192, 512, and maskable icons present on disk", () => {
    const manifestPath = path.join(publicDir, "manifest.webmanifest");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    expect(manifest.name).toBe("TwoDue");
    expect(manifest.short_name).toBe("TwoDue");
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(Array.isArray(manifest.icons)).toBe(true);

    const has192 = manifest.icons.some(
      (i: { sizes: string; purpose?: string }) => i.sizes === "192x192" && i.purpose === "any",
    );
    const has512 = manifest.icons.some(
      (i: { sizes: string; purpose?: string }) => i.sizes === "512x512" && i.purpose === "any",
    );
    const hasMaskable = manifest.icons.some(
      (i: { sizes: string; purpose?: string }) => i.sizes === "512x512" && i.purpose === "maskable",
    );
    expect(has192).toBe(true);
    expect(has512).toBe(true);
    expect(hasMaskable).toBe(true);

    for (const icon of manifest.icons as Array<{ src: string; sizes: string }>) {
      const iconPath = path.join(publicDir, icon.src.replace(/^\//, ""));
      expect(fs.existsSync(iconPath)).toBe(true);
      const [expectedW, expectedH] = icon.sizes.split("x").map(Number);
      expect(readPngDimensions(iconPath)).toEqual({ width: expectedW, height: expectedH });
    }

    const appleTouchPath = path.join(publicDir, "apple-touch-icon.png");
    expect(fs.existsSync(appleTouchPath)).toBe(true);
    expect(readPngDimensions(appleTouchPath)).toEqual({ width: 180, height: 180 });
    expect(fs.existsSync(path.join(publicDir, "favicon.ico"))).toBe(true);
  });
});

describe("register-sw helpers", () => {
  afterEach(() => {
    document.head.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("syncs the theme-color meta tag for light and dark mode", () => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = THEME_COLOR_LIGHT;
    document.head.appendChild(meta);

    syncThemeColorMeta(true);
    expect(meta.getAttribute("content")).toBe(THEME_COLOR_DARK);

    syncThemeColorMeta(false);
    expect(meta.getAttribute("content")).toBe(THEME_COLOR_LIGHT);
  });

  it("registers /sw.js cleanly when enabled and swallows registration rejections", async () => {
    const registerMock = vi.fn().mockRejectedValue(new Error("blocked"));
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: registerMock },
      configurable: true,
    });
    Object.defineProperty(document, "readyState", {
      value: "complete",
      configurable: true,
    });

    expect(() => registerServiceWorker({ forceEnable: true })).not.toThrow();
    expect(registerMock).toHaveBeenCalledWith("/sw.js");
  });
});
