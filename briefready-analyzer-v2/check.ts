import { extractPhrases } from "./src/analyzer/phraseExtractor";

// [message, phrase we expect, signal we expect]
const cases: [string, string, string][] = [
  ["Launch no later than 5 May", "5 May", "positive"],
  ["I will send the photos later", "send the photos", "positive"],
  ["Could you add a contact form?", "contact form", "positive"],
  ["We need a website with no login", "website", "positive"],
  ["We need a website with no login", "login", "negative"],
  ["No login, add a gallery", "gallery", "positive"],
  ["We don't need login, gallery or online payments", "online payments", "negative"],
  ["Online payments are not required", "Online payments", "negative"],
  ["We might add a gallery later", "gallery", "uncertain"],
  ["We will share the training schedule", "training schedule", "positive"],
  ["We will share the training schedule", "share the training schedule", "positive"],
  ["Launch on May 5", "May 5", "positive"],
  ["Launch on 5th of May", "5th of May", "positive"],
  ["Launch on 5 Jan", "5 Jan", "positive"],
  ["Add two contact forms", "contact forms", "positive"],
  ["We can provide the images", "provide the images", "positive"],
  ["Skip the gallery", "gallery", "negative"],
  ["Our budget is ₹20,000", "budget is ₹20,000", "positive"],
  ["Send us the source code", "source code", "positive"],
];

let failed = 0;
for (const [message, phrase, signal] of cases) {
  const result = extractPhrases(message);
  const ok = result.some((r) => r.phrase === phrase && r.signal === signal)
    && result.every((r) => message.slice(r.startIndex, r.endIndex) === r.phrase);
  if (!ok) { failed++; console.log("FAIL:", message, "->", result); }
}
console.log(`${cases.length - failed}/${cases.length} passed`);
