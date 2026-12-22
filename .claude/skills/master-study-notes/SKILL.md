---
name: master-study-notes
description: Turn a textbook chapter or technical reading (CS, physics, math) into a conversational, engaging chapter in the spirit of Feynman's books, accurate to the source and readable without it. Use when asked to make, remake, or improve study notes from a book chapter.
---

# Master Study Notes

Write notes that someone would read for pleasure and understand the subject afterwards. The model is Feynman's popular books and lectures: a curious person thinking out loud with a friend.

The usual failure is a reference sheet: correct, complete, and dull. If the draft is mostly bullets, tables, and bold labels, it has failed, even if every fact is there.

## Stage 1: Extract (private, never shown)

- Read the whole chapter from the source, including footnotes, tables, and figures. Render figure pages as images if text extraction drops them.
- Collect all key definitions, theorems, equations, schemas, examples, edge cases, warnings, and mistakes in the book.
- Ground every fact in the source. Tag facts from elsewhere as `[beyond chapter]`.
- This list is a checklist for coverage. It is not an outline, so don't let its structure leak into the text.

## Stage 2: Tell it as a story

**Find the chain of questions.** Before writing, work out which problem leads to the first idea, which new problem that idea causes, and so on. That chain is the outline. Where possible, let the reader invent the idea: build the naive version, watch it break, and repair it.

**In each section:**

- Start from something concrete: a puzzle, a situation, or something that goes wrong. Name the concept after the reader has felt the need for it.
- Explain in full paragraphs that lead into one another. Raise the question a curious reader would ask at that point, then answer it properly.
- Use everyday comparisons and say where they break. Prefer one good comparison that returns later to several that appear once.
- Put real numbers in and work them out. Say what a number means.
- Explain the reason behind each rule, so that the reader could rebuild it. For math and physics, go through derivations step by step, say why each step is allowed, and set equations in LaTeX (`$$...$$`).
- Define every term, symbol, and acronym in the sentence where it first appears. Don't open with a glossary.
- Be honest about what is awkward, disputed, or ugly in the subject. Light humor is welcome if it comes from the material.

**The chapter as a whole:**

- Follow at least one example from the source from start to finish, showing the state after each step.
- Give the trade-offs as an honest account of what was gained and what it cost. Mention the author's warnings and any mistakes in the book.
- Near the end, add three "explain why..." questions with answers in a `<details>` block, and three things to remember.
- Put comparison tables, glossaries, and other lookup material in a last section, after the story. In the body, use a table or list only where prose would be harder to follow.
- Choose section headings that fit this chapter. Don't reuse fixed headings such as "Definitions & Notation" or "Mechanics".
- Take the length the ideas need. Don't compress to save space, and don't pad. Cut repetition before you cut explanation.

### Voice

Speak to the reader as "you" and think along as "we". Use simple words and natural sentences of varied length.

**Reference sheet (avoid):**

> **Idempotent:** calling a method many times has the same effect on the server as calling it once. `PUT` and `DELETE` are idempotent, `POST` is not.

**Story (aim for this):**

> You're on a train and tap "Order." The train enters a tunnel, and no answer comes. Did you order the thing or not? Perhaps the request got lost, or perhaps only the reply did, and from your seat the two look exactly the same. So we can't know what happened. But suppose that sending it twice did the same as sending it once. Then you could just send it again and stop worrying. Actions like that are called *idempotent*.

## Stage 3: Check

1. **Prose.** Apply `humanizer` to the narrative. Where its advice to keep technical writing plain or short conflicts with the voice above, the voice wins. Keep real questions, comparisons, and jokes. Still remove its actual targets: empty run-ups, one-line morals, forced triads, and dramatic fragments.
2. **Never alter** LaTeX, code blocks, API schemas, exact figures, or `[beyond chapter]` tags during this pass.
3. **Facts.** Go through the Stage 1 list and confirm that nothing important is missing or changed. Don't invent history, quotes, or measurements. If the project has runnable code, run the examples before describing their output.
4. **Mechanics.** Check links, anchors, and diagrams.
5. **Read it as a newcomer.** Would they want to read the next section? Could they explain the idea to a friend? Rewrite any section where the answer is no.
