import { describe, it, expect } from "vitest";
import { findMarkers } from "./markers.js";

describe("findMarkers — required examples from runbook", () => {
  it('"// TODO: retry" → todo, text "retry"', () => {
    const hits = findMarkers("// TODO: retry");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "todo", text: "retry" });
  });

  it('"foo(); // FIXME(#42): leak" → fixme, tag "#42", issueRef 42, text "leak"', () => {
    const hits = findMarkers("foo(); // FIXME(#42): leak");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "fixme", tag: "#42", issueRef: 42, text: "leak" });
  });

  it('"/* HACK: temp */" → hack, text "temp"', () => {
    const hits = findMarkers("/* HACK: temp */");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "hack", text: "temp" });
  });

  it('"<!-- XXX: remove -->" → hack, text "remove"', () => {
    const hits = findMarkers("<!-- XXX: remove -->");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "hack", text: "remove" });
  });

  it('"# TODO" → todo, text ""', () => {
    const hits = findMarkers("# TODO");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "todo", text: "" });
  });

  it('" * TODO: doc comment" → todo', () => {
    const hits = findMarkers(" * TODO: doc comment");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "todo", text: "doc comment" });
  });

  it('"const u = "http://x"; // TODO: y" → todo, text "y"', () => {
    const hits = findMarkers('const u = "http://x"; // TODO: y');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "todo", text: "y" });
  });

  it('"i--; // FIXME" → fixme, text ""', () => {
    const hits = findMarkers("i--; // FIXME");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "fixme", text: "" });
  });

  it('"const todoList = []" → no hits', () => {
    expect(findMarkers("const todoList = []")).toHaveLength(0);
  });

  it('"// TODOS are fun" → no hits (word boundary)', () => {
    expect(findMarkers("// TODOS are fun")).toHaveLength(0);
  });

  it('"TODO: no comment token" → no hits', () => {
    expect(findMarkers("TODO: no comment token")).toHaveLength(0);
  });
});

describe("findMarkers — comment tokens", () => {
  it("detects // token", () => {
    expect(findMarkers("// HACK: x")[0]).toMatchObject({ kind: "hack", text: "x" });
  });

  it("detects # token (Python/Ruby/YAML)", () => {
    expect(findMarkers("# FIXME: y")[0]).toMatchObject({ kind: "fixme", text: "y" });
  });

  it("detects /* token", () => {
    expect(findMarkers("/* TODO: z */")[0]).toMatchObject({ kind: "todo", text: "z" });
  });

  it("detects * token (JSDoc style)", () => {
    expect(findMarkers(" * TODO: jsdoc")[0]).toMatchObject({ kind: "todo", text: "jsdoc" });
  });

  it("detects <!-- token (HTML)", () => {
    expect(findMarkers("<!-- FIXME: html -->")[0]).toMatchObject({ kind: "fixme", text: "html" });
  });
});

describe("findMarkers — tags and issueRef", () => {
  it("tag without # is stored but no issueRef", () => {
    const hits = findMarkers("// TODO(cleanup): do it");
    expect(hits[0]).toMatchObject({ kind: "todo", tag: "cleanup", text: "do it" });
    expect(hits[0]?.issueRef).toBeUndefined();
  });

  it("tag #123 produces issueRef 123", () => {
    const hits = findMarkers("// TODO(#123): retry on 429");
    expect(hits[0]).toMatchObject({ tag: "#123", issueRef: 123, text: "retry on 429" });
  });
});

describe("findMarkers — XXX maps to hack", () => {
  it("XXX → hack", () => {
    expect(findMarkers("// XXX: ugly")[0]).toMatchObject({ kind: "hack" });
  });
});

describe("findMarkers — boundary conditions", () => {
  it("empty string → no hits", () => {
    expect(findMarkers("")).toHaveLength(0);
  });

  it("multiline content → correct line numbers", () => {
    const content = "line 1\n// TODO: on line two\nline 3";
    const hits = findMarkers(content);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.line).toBe(2);
  });

  it("two markers on separate lines → two hits", () => {
    const content = "// TODO: a\n// FIXME: b";
    const hits = findMarkers(content);
    expect(hits).toHaveLength(2);
  });

  it("two comment tokens on the same line → at most one hit (first match)", () => {
    // e.g. /* TODO: skip this */ // FIXME: should detect FIXME? No — first match wins
    const hits = findMarkers("/* TODO: first */ // FIXME: second");
    expect(hits).toHaveLength(1);
    expect(hits[0]?.kind).toBe("todo");
  });

  it("mixed-case FIXME is not detected", () => {
    expect(findMarkers("// Fixme: mixed case")).toHaveLength(0);
    expect(findMarkers("// fixme: lowercase")).toHaveLength(0);
  });

  it("XTODO does not match", () => {
    expect(findMarkers("// XTODO: prefix")).toHaveLength(0);
  });

  it("marker followed by word char is not matched", () => {
    // e.g. TODOS
    expect(findMarkers("// TODOS: list")).toHaveLength(0);
  });
});
