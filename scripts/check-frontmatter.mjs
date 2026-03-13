#!/usr/bin/env node
// Validate SKILL.md frontmatter: name and description are required, name must match directory name.
import { readdirSync, readFileSync } from "node:fs";
import { join, basename, dirname } from "node:path";

const skillsDir = ".claude/skills";
let errors = 0;

for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const skillPath = join(skillsDir, entry.name, "SKILL.md");
  let content;
  try {
    content = readFileSync(skillPath, "utf8");
  } catch {
    // No SKILL.md in this directory — skip
    continue;
  }

  const dirName = entry.name;
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    console.error(`FAIL [${dirName}]: missing YAML frontmatter`);
    errors++;
    continue;
  }

  const fm = fmMatch[1];

  // Extract name field
  const nameMatch = fm.match(/^name:\s*(.+)$/m);
  if (!nameMatch) {
    console.error(`FAIL [${dirName}]: missing 'name' in frontmatter`);
    errors++;
  } else {
    const name = nameMatch[1].replace(/^["']|["']$/g, "").trim();
    if (name !== dirName) {
      console.error(`FAIL [${dirName}]: frontmatter name '${name}' does not match directory '${dirName}'`);
      errors++;
    }
  }

  // Extract description field
  const descMatch = fm.match(/^description:\s*.+$/m);
  if (!descMatch) {
    console.error(`FAIL [${dirName}]: missing 'description' in frontmatter`);
    errors++;
  }
}

if (errors > 0) {
  console.error(`\n❌ ${errors} frontmatter issue(s) found`);
  process.exit(1);
} else {
  console.log("✅ All SKILL.md frontmatter valid");
}
