import { describe, it, expect } from "vitest";
import { isScannablePath } from "./paths.js";

describe("isScannablePath", () => {
  it("allows normal source files", () => {
    expect(isScannablePath("src/server/index.ts")).toBe(true);
    expect(isScannablePath("lib/utils.js")).toBe(true);
    expect(isScannablePath("README.md")).toBe(true);
  });

  it("skips node_modules", () => {
    expect(isScannablePath("node_modules/lodash/index.js")).toBe(false);
    expect(isScannablePath("packages/node_modules/x/index.js")).toBe(false);
  });

  it("skips vendor", () => {
    expect(isScannablePath("vendor/bootstrap.js")).toBe(false);
  });

  it("skips dist", () => {
    expect(isScannablePath("dist/index.js")).toBe(false);
  });

  it("skips build", () => {
    expect(isScannablePath("build/app.js")).toBe(false);
  });

  it("skips out", () => {
    expect(isScannablePath("out/index.js")).toBe(false);
  });

  it("skips .next", () => {
    expect(isScannablePath(".next/server/app.js")).toBe(false);
  });

  it("skips coverage", () => {
    expect(isScannablePath("coverage/lcov.info")).toBe(false);
  });

  it("skips .git", () => {
    expect(isScannablePath(".git/config")).toBe(false);
  });

  it("skips lockfiles", () => {
    expect(isScannablePath("package-lock.json")).toBe(false);
    expect(isScannablePath("pnpm-lock.yaml")).toBe(false);
    expect(isScannablePath("yarn.lock")).toBe(false);
    expect(isScannablePath("bun.lockb")).toBe(false);
  });

  it("skips *.min.* files", () => {
    expect(isScannablePath("public/app.min.js")).toBe(false);
    expect(isScannablePath("assets/bundle.min.css")).toBe(false);
  });

  it("allows files with 'min' in a different position", () => {
    expect(isScannablePath("src/minimize.ts")).toBe(true);
  });

  it("root-level files are allowed", () => {
    expect(isScannablePath("index.ts")).toBe(true);
  });
});
