#!/usr/bin/env node
// Validate that backtick-quoted file paths in SKILL.md actually exist.
// Paths containing {variables} are skipped (template placeholders).
// Gitignored config files (company.yaml, keyword-mapping.yaml) are skipped.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const skillsDir = ".claude/skills";
let errors = 0;

// Patterns that look like file paths in backticks
const pathPattern = /`([^`]*\/[^`]+)`/g;

// Skip paths with template variables like {company_name}
const hasVariable = /\{[^}]+\}/;

// Skip URLs and shell commands
const isNotPath = /^(https?:|node |bash |npm |mkdir |cp |cd |#|\/\/|git )/;

// Gitignored config files — expected to not exist in a fresh clone
const gitignored = new Set([
  "config/company.yaml",
  "config/keyword-mapping.yaml",
]);

for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const skillPath = join(skillsDir, entry.name, "SKILL.md");
  let content;
  try {
    content = readFileSync(skillPath, "utf8");
  } catch {
    continue;
  }

  const dirName = entry.name;
  let match;
  const checked = new Set();

  while ((match = pathPattern.exec(content)) !== null) {
    const ref = match[1].trim();

    // Skip template variables, URLs, commands
    if (hasVariable.test(ref)) continue;
    if (isNotPath.test(ref)) continue;

    // Skip gitignored config files
    if (gitignored.has(ref)) continue;

    // Skip data file references (runtime-generated)
    if (ref.startsWith("data/") || ref.startsWith("output/")) continue;

    // Determine check path
    let checkPath;
    if (ref.startsWith(".claude/") || ref.startsWith("knowledge/") || ref.startsWith("docs/")) {
      // Repo-relative paths
      checkPath = ref;
    } else if (ref.startsWith("config/")) {
      // Config paths are repo-relative
      checkPath = ref;
    } else if (ref.startsWith("references/") || ref.startsWith("scripts/") || ref.startsWith("templates/")) {
      // Relative to skill directory
      checkPath = join(skillsDir, dirName, ref);
    } else {
      // Skip other relative paths (e.g., 00_報告用資料/, output/, etc.)
      continue;
    }

    if (checked.has(checkPath)) continue;
    checked.add(checkPath);

    if (!existsSync(checkPath)) {
      console.error(`FAIL [${dirName}]: reference not found: ${ref} (checked: ${checkPath})`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`\n❌ ${errors} broken reference(s) found`);
  process.exit(1);
} else {
  console.log("✅ All SKILL.md references valid");
}
