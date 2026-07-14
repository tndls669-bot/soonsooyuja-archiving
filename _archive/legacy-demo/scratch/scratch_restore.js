const fs = require('fs');
const path = require('path');

const logPath = "C:\\Users\\tndls\\.gemini\\antigravity-ide\\brain\\ce75eb1f-0f0a-4fcf-af30-6cc2c6be483b\\.system_generated\\logs\\transcript_full.jsonl";
const targetSteps = new Set([142, 146, 150, 160, 166, 168]);

const htmlLines = {};

console.log("Reading log file from:", logPath);
try {
  const fileContent = fs.readFileSync(logPath, 'utf8');
  const lines = fileContent.split('\n');
  
  for (let line of lines) {
    if (!line.trim()) continue;
    try {
      const data = JSON.parse(line);
      const stepIndex = data.step_index;
      if (targetSteps.has(stepIndex)) {
        const content = data.content || "";
        if (content.includes("Showing lines")) {
          const contentLines = content.split('\n');
          for (let cLine of contentLines) {
            const match = cLine.match(/^\s*(\d+):(?: (.*))?$/);
            if (match) {
              const lineNum = parseInt(match[1], 10);
              const lineContent = match[2] !== undefined ? match[2] : "";
              htmlLines[lineNum] = lineContent;
            }
          }
        }
      }
    } catch (e) {
      // Ignore malformed JSON lines
    }
  }
} catch (e) {
  console.error("Error reading or parsing log file:", e);
  process.exit(1);
}

console.log("Unique original lines recovered:", Object.keys(htmlLines).length);

const totalLines = 1808;
const rebuildLines = [];
let missingCount = 0;

for (let i = 1; i <= totalLines; i++) {
  if (htmlLines[i] !== undefined) {
    rebuildLines.push(htmlLines[i]);
  } else {
    rebuildLines.push("");
    missingCount++;
  }
}

console.log("Missing lines count:", missingCount);

const targetStart = 343; // 0-indexed: index 343 is line 344
const targetEnd = 356;   // 0-indexed: index 356 is line 357

const replacementPath = path.join(__dirname, "replacement.txt");
console.log("Reading replacement.txt from:", replacementPath);
let replacementText = "";
try {
  replacementText = fs.readFileSync(replacementPath, 'utf8');
} catch (e) {
  console.error("Error reading replacement.txt:", e);
  process.exit(1);
}

// Split replacement text by lines
const replacementLines = replacementText.split(/\r?\n/);

const finalLines = [];
// 0 to 342
for (let i = 0; i < targetStart; i++) {
  finalLines.push(rebuildLines[i]);
}

// append replacement
finalLines.push(...replacementLines);

// 357 to end
for (let i = targetEnd + 1; i < rebuildLines.length; i++) {
  finalLines.push(rebuildLines[i]);
}

const outputPath = path.join(__dirname, "index.html");
try {
  fs.writeFileSync(outputPath, finalLines.join('\n'), 'utf8');
  console.log("RESTORE COMPLETED SUCCESSFULLY WITH NODEJS AND UTF-8 ENCODING!");
} catch (e) {
  console.error("Error writing index.html:", e);
  process.exit(1);
}
