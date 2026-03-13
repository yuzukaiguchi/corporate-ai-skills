#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function usage() {
  console.error("Usage: node scripts/drawio_to_uri.cjs <diagram.drawio> [--viewer]");
}

const args = process.argv.slice(2);

if (args.length === 0) {
  usage();
  process.exit(1);
}

const viewerMode = args.includes("--viewer");
const fileArg = args.find((arg) => !arg.startsWith("--"));

if (!fileArg) {
  usage();
  process.exit(1);
}

const filePath = path.resolve(process.cwd(), fileArg);
const xml = fs.readFileSync(filePath, "utf8").trim();

if (!xml.startsWith("<?xml") && !xml.startsWith("<mxfile")) {
  console.error("Input must be a draw.io XML file.");
  process.exit(1);
}

const baseUrl = viewerMode
  ? "https://viewer.diagrams.net/?lightbox=1&layers=1#R"
  : "https://app.diagrams.net/?splash=0#R";

process.stdout.write(`${baseUrl}${encodeURIComponent(xml)}\n`);
