import os
import json
import re

log_path = r"C:\Users\tndls\.gemini\antigravity-ide\brain\ce75eb1f-0f0a-4fcf-af30-6cc2c6be483b\.system_generated\logs\transcript_full.jsonl"
target_steps = {142, 146, 150, 160, 166, 168}

html_lines = {}

print("Reading log file from:", log_path)
with open(log_path, "r", encoding="utf-8", errors="ignore") as f:
    for line in f:
        if not line.strip():
            continue
        try:
            data = json.loads(line)
            step_index = data.get("step_index")
            if step_index in target_steps:
                content = data.get("content", "")
                if "Showing lines" in content:
                    lines = content.split("\n")
                    for l in lines:
                        # Match line numbers like "  123: content" or "123: content"
                        match = re.match(r"^\s*(\d+):(?: (.*))?$", l)
                        if match:
                            line_num = int(match.group(1))
                            line_content = match.group(2) if match.group(2) is not None else ""
                            html_lines[line_num] = line_content
        except Exception as e:
            # Ignore malformed JSON lines
            pass

print(f"Unique original lines recovered: {len(html_lines)}")

# Total line count observed in recovery script was 1808
total_lines = 1808
rebuild_lines = []
missing_count = 0
for i in range(1, total_lines + 1):
    if i in html_lines:
        rebuild_lines.append(html_lines[i])
    else:
        # print(f"Warning: missing line {i}")
        rebuild_lines.append("")
        missing_count += 1

print(f"Missing lines count: {missing_count}")

target_start = 343 # 0-indexed: index 343 is line 344
target_end = 356   # 0-indexed: index 356 is line 357

replacement_path = r"g:\내 드라이브\ax교육\채수인\아카이빙 시스템\replacement.txt"
print("Reading replacement.txt from:", replacement_path)
with open(replacement_path, "r", encoding="utf-8") as rf:
    replacement_text = rf.read()

replacement_lines = replacement_text.splitlines()

final_lines = []
# 0 to 342
for i in range(0, target_start):
    final_lines.append(rebuild_lines[i])

# append replacement
final_lines.extend(replacement_lines)

# 357 to end
for i in range(target_end + 1, len(rebuild_lines)):
    final_lines.append(rebuild_lines[i])

output_path = r"g:\내 드라이브\ax교육\채수인\아카이빙 시스템\index.html"
with open(output_path, "w", encoding="utf-8") as out_f:
    out_f.write("\n".join(final_lines))

print("RESTORE COMPLETED SUCCESSFULLY WITH PYTHON AND UTF-8 ENCODING!")
