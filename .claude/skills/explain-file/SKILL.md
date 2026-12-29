---
name: explain-file
description: Explains a file to the owner line by line, covering every line. Load every time the owner asks to explain a file, or a selected part of one, for example "explain vitest.config.ts" or "what does this file do".
---

# Explain a file

1. Read the whole file as it is now, never from memory. If no file is named, use the selected lines, or else the file open in the editor.
2. Start with one or two sentences: what the file is for, and who uses it or when it runs.
3. Go through it from top to bottom, and **explain every line**:
   - Show a small piece of code, 1 to 6 lines, with its line numbers. Then explain each line of it in its own bullet.
   - Never skip a line or write "the rest is similar". Imports, options and types count too.
   - Only blank lines and lines with nothing but closing brackets need no explanation.
   - If a line repeats an earlier one, say so in a few words and name what is different.
4. For each line say what it does, and why it is there when that isn't obvious. If it helps, say what would break without it.
5. End with how the pieces work together, in two or three sentences or one small example.

## How to write it

- Simple words. DDD, hexagonal, OOP and NestJS are new to the owner, so explain a technical word the first time it appears.
- Check what other files or libraries do before describing them. If the reason for a line is unknown, say so.
- If a line looks wrong or unneeded, say so, but don't change the file.
- For a file over about 150 lines, explain it in parts: say how many parts there are, do the first, and continue when the owner says so. Every line still gets explained.
- If the file is the owner's current training task, explain what is there, but don't give away the solution.
