import type { PhraseSignal } from "../../types";

export interface BenchmarkCase {
  domain: string;
  request: string;
  expectedPhrases: {
    phrase: string;
    signal: PhraseSignal;
  }[];
}

export const crossDomainCases: BenchmarkCase[] = [

  {
    domain: "E-commerce",

    request:
      "Create an online store. Add product search. Include checkout.",

    expectedPhrases: [
      { phrase: "Create an online store", signal: "positive" },
      { phrase: "Add product search", signal: "positive" },
      { phrase: "Include checkout", signal: "positive" }
    ]
  },

  {
    domain: "Healthcare",

    request:
      "Create a patient portal. Allow patients to book appointments.",

    expectedPhrases: [
      { phrase: "Create a patient portal", signal: "positive" },
      { phrase: "Allow patients to book appointments", signal: "ambiguous" }
    ]
  },

  {
    domain: "Education",

    request:
      "Create a learning platform. Allow students to submit assignments.",

    expectedPhrases: [
      { phrase: "Create a learning platform", signal: "positive" },
      { phrase: "Allow students to submit assignments", signal: "positive" }
    ]
  },

  {
    domain: "Gaming",

    request:
      "Build a multiplayer survival game. Add player progression.",

    expectedPhrases: [
      { phrase: "Build a multiplayer survival game", signal: "positive" },
      { phrase: "Add player progression", signal: "positive" }
    ]
  },

  {
    domain: "Business Software",

    request:
      "Develop an inventory dashboard. Track stock levels.",

    expectedPhrases: [
      { phrase: "Develop an inventory dashboard", signal: "positive" },
      { phrase: "Track stock levels", signal: "positive" }
    ]
  },

  {
    domain: "Portfolio",

    request:
      "Create a portfolio website. Display project samples. Include a contact form.",

    expectedPhrases: [
      { phrase: "Create a portfolio website", signal: "positive" },
      { phrase: "Display project samples", signal: "positive" },
      { phrase: "Include a contact form", signal: "positive" }
    ]
  },

  {
    domain: "Business Automation",

    request:
      "Build an invoice automation tool. Generate invoices. Send email notifications.",

    expectedPhrases: [
      { phrase: "Build an invoice automation tool", signal: "positive" },
      { phrase: "Generate invoices", signal: "positive" },
      { phrase: "Send email notifications", signal: "positive" }
    ]
  },

  {
    domain: "API Development",

    request:
      "Develop an API service. Provide authentication. Store customer records.",

    expectedPhrases: [
      { phrase: "Develop an API service", signal: "positive" },
      { phrase: "Provide authentication", signal: "positive" },
      { phrase: "Store customer records", signal: "positive" }
    ]
  }

];