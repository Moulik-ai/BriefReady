import { extractPhrases } from "./src/analyzer/phraseExtractor";

const samples = [
  "We need a one-page website. Show the training schedule. I will send the photos. Go live ASAP.",
  "No online payments, but add a contact form.",
  "We might add a gallery later.",
  "Don't forget the booking page.",
  "Launch on 5 May. Go live on 12 May.",
  "",
];

for (const message of samples) {
  console.log("\nMessage:", message);
  console.table(extractPhrases(message));
}
