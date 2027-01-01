# F10. Design

You design the main passenger pages in Figma, partly with its AI and partly by hand. Claude reads them from there and builds them with shadcn/ui.

**shadcn/ui** is a set of ready components, such as buttons, forms and dialogs. They are copied into our code, so we can change them.

**When:** alongside F1. F10.1 to F10.5 must be done before F1.7, the first real page.
**Not included:** staff pages, dark mode, animations, a logo contest. One simple look, light only.

## 1. What must always be true

1. Every page is built from shadcn components. A custom one is drawn only when shadcn has nothing that fits, such as the seat map.
2. Colours, fonts and rounded corners are set once, as variables. No page has its own.
3. A main page is designed before it is built. The other pages, and all staff pages, are built by Claude straight in code with the same look.
4. Every page works on a phone and on a computer.
5. Text is readable: contrast of at least 4.5 to 1. Colour is never the only sign, so "Delayed" is also written.
6. Nothing costs money.

## 2. How a page gets made

Figma's AI draws one part of a page at a time, never a whole page. That saves credits, and each part is easier to fix.

Example: the search page.

```text
Claude writes a prompt for one part: the search form
        ↓
You run it in Figma
        ↓
You fix it by hand with parts from a free shadcn kit,
Claude helps with advice
        ↓
Next part: the list of results, in the same style
        ↓
The page is finished, and you send Claude the link
        ↓
Claude reads it once and builds it from our components
        ↓
You compare the site with the design
```

The design decides how a page **looks**. The feature's plan decides what it **does**. If they disagree, Claude asks.

### All main pages in half a day

The owner wants to design all of them in one go. Figma's AI alone can't do that: 150 credits a day is about 5 small prompts. So the first drafts come from Claude:

```text
You and Claude choose the look
        ↓
Claude builds quick drafts of all main pages in code, with made-up data
        ↓
Claude sends them to Figma, where they become layers you can edit
        ↓
You change them by hand, and use the AI credits on the hardest parts
        ↓
Claude reads each finished page once
```

Sending pages to Figma is free and doesn't count as a read. We try it with one page first. If it doesn't work well, you build the pages by hand from the kit.

## 3. What the free Figma plan allows

Checked on 31 December 2026 in [Figma's own list](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/). Figma may change it.

- Claude can read from Figma **20 times a month**.
- Claude can't edit your Figma file. That needs a paid plan. It can only [send finished pages there](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/).
- Figma's AI has [150 credits a day and 500 a month](https://help.figma.com/hc/en-us/articles/33459875669015-How-AI-credits-work). A prompt costs more the bigger it is: guides say about 30 for a small change and 100 or more for a page from scratch.

So we save credits:

- Ask for one part at a time, and small changes are made by hand.
- Buttons, inputs and other ready parts come from the kit, never from the AI.

And we save reads:

- One read per page, only when its design is finished. Phone and computer are read separately, so 7 pages take about 14 of the 20.
- Colours and fonts are read once and then live in our code.
- Claude never reads a whole file, only the link to one page.
- If the reads run out, you export the page as a picture and Claude works from that.

## 4. What is in the Figma file

**The main pages**, about 7, only for passengers. This is a first guess, you choose the final list in F10.2:

1. Home with the flight board
2. Search results
3. Seat map
4. Passengers and payment
5. My bookings
6. Check-in and boarding pass
7. Login

**Also in the file:**

- **Look:** colours, fonts, spacing, rounded corners. They have the same names as in shadcn: `background`, `foreground`, `primary`, `muted`, `destructive`, `border`, `ring`, `radius`.
- **Components:** the ones we use, named as in shadcn: Button, Input, Card, Dialog, Table, Badge.
- **One Figma page per feature:** "F1 Login", "F2 Board" and so on.

For each main page:

- phone, 390 wide, and computer, 1440 wide
- the normal state, and also loading, empty and error if the page has them

The font must have Ukrainian letters. Ukrainian words are often longer, so buttons and table columns need spare room.

## 5. Where it lands in the code

```text
apps/web/
  components.json        settings of shadcn
  app/globals.css        colours, fonts, corners as variables
  src/shared/ui/         the shadcn components
```

`shared` is the lowest layer, so every page may use these components.

## 6. What can go wrong

- **Figma's AI draws something shadcn doesn't have:** Claude uses the closest component and tells you.
- **A text is too pale to read:** Claude makes the colour darker and tells you, so you can change Figma too.
- **The design changes after the page is built:** send the link again. It costs one more read.
- **Figma can't be reached:** work from an exported picture.

## 7. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F10.1** **Owner:** Figma account and file, connect it to Claude Code
- **F10.2** Both: the list of main pages, a free shadcn kit (Obra Studio is the first to try), and the look: colours and font
- **F10.3** Claude: shadcn in `apps/web`, the variables, the first components, and drafts of all main pages sent to Figma. The drafts are not part of the site
- **F10.4** **Owner:** all main pages in Figma, in about half a day, with advice from Claude
- **F10.5** Claude: reads the finished pages, updates the variables and components

The pages themselves are built later, each in its own feature.

### F10.1: connecting Figma

1. Make a free account and an empty design file.
2. In a terminal: `claude plugin install figma@claude-plugins-official`
3. Restart Claude Code, type `/plugin`, choose `figma` under Installed, and sign in.
4. Ask Claude "who am I in Figma?". This question doesn't use up a read.
5. Check in Figma how many AI credits you have left.

## 8. Tests

- The pages keep their own tests from their features.
- F10.5 checks that the colours have enough contrast.

## 9. Done when

- [ ] Claude can read a page from Figma by its link
- [ ] All main pages are designed for phone and computer
- [ ] Changing one variable in `globals.css` changes the whole site
- [ ] The login page on the site looks like the one in Figma
