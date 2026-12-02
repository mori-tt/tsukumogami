// Narration script for the Tsukumogami demo video.
// Each segment: id, narration text (en), target visual. Durations are measured
// from generated TTS audio at build time.

export const SEGMENTS = [
  {
    id: "s1-title",
    tts: "In Japanese folklore, objects neglected for a hundred years gain a spirit. They are called tsukumogami. Your codebase has them too.",
    padAfter: 1.2,
  },
  {
    id: "s2-problem",
    tts: "Every team has TODOs, hacks, and outdated dependencies that nobody owns. A grep list is easy to ignore. A curse god living in your API folder is not.",
    padAfter: 0.8,
  },
  {
    id: "s3-web",
    tts: "This is mocha, a real open-source repository, scanned by Tsukumogami. Every candle that's out is one point of haunting — ninety-nine of a hundred here. Each directory is a room; the darker the room, the more haunted it is. TODOs become paper lanterns. FIXMEs, broken umbrellas. Outdated packages, straw sandals walking on their own. They evolve with age: a harmless wisp at first, a curse god after one year — and each scroll tells you how many days remain before the next evolution. Copy the ofuda, a ready-made fix prompt, and it is sealed in vermilion. Calm mode removes the motion, but keeps every stage readable.",
    padAfter: 1.0,
  },
  {
    id: "s4-mcp",
    tts: "The same eyes are exposed over MCP, so any agent — Kiro, Claude Code, Cursor — can see the yokai too. Here, through the MCP inspector: scan a repository, list its worst offenders, inspect one closely, and the exorcise tool hands back its ofuda — the fix prompt. The agent fixes the code and commits. Rescan, and the server reports the purification right in the response. The loop closes inside the conversation — and unchanged repositories are cached, so rescanning is cheap.",
    padAfter: 2.8,
  },
  {
    id: "s5-engineering",
    tts: "It was built spec-first: eighteen requirements, sixteen correctness properties — every one a property-based test, two hundred runs each. Agent hooks run affected tests on save, write the devlog after every task, and print the repository's own omen at session start. A curse-gate workflow fails CI when curse gods appear. And when the credits ran out mid-build, the spec was strong enough to carry the rest without drift.",
    padAfter: 0.8,
  },
  {
    id: "s6-close",
    tts: "Tsukumogami. Your neglected code comes back to haunt you. Try it — link below.",
    padAfter: 2.0,
  },
];
