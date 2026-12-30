import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { looksLikeProject } from "../shared/looksLikeProject.js";

const sample = (name) => readFileSync(new URL(`samples/${name}.txt`, import.meta.url), "utf8");

test("obvious non-projects get the warning", () => {
  for (const text of [
    sample("F-question"), "hello how are you doing today", "Good morning sir, thank you so much!",
    "https://example.com/a-website-link", "😀😀😀😀😀😀😀😀😀😀😀😀", "1234567890 1234567890", "aaaaaaaaaaaaaaaaaaaaaaaa",
  ]) assert.equal(looksLikeProject(text), false, text);
});

test("real requests never get the warning", () => {
  for (const text of [
    ...["A-store", "B-portfolio", "C-access", "D-hinglish"].map(sample),
    "Our Shopify store checkout is broken since yesterday. Can you fix it today?",
    "yaar landing page chahiye mere gym ke liye, 5k max, jaldi chahiye",
    "मुझे अपनी दुकान के लिए वेबसाइट चाहिए",
    "How much do you charge for a logo?", "What is the cost of an online store?",
    "Redesign this please https://example.com", "Something for the wedding, invitations and a guest list",
  ]) assert.equal(looksLikeProject(text), true, text);
});
