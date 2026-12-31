import type {
  Brief,
  PhraseExtractor,
  QuestionGenerator
} from "../types";

import { classifyRequirements } from "./classifyRequirements";
import { detectMissingInformation } from "./detectMissingInformation";
import { ruleBasedExtractPhrases } from "./ruleBasedExtractor";
import { generateQuestions } from "../questions/generateQuestions";
import { buildProjectBrief } from "./buildProjectBrief";
import { detectContradictions } from "./detectContradictions";

export interface ReviewEngineOptions {
  extractor?: PhraseExtractor;
  questionGenerator?: QuestionGenerator;
}

export function generateBrief(
  request: string,
  options: ReviewEngineOptions = {}
): Brief {

  const normalizedRequest = request.trim();

  const extractor =
    options.extractor ?? ruleBasedExtractPhrases;

  const questionGenerator =
    options.questionGenerator ?? generateQuestions;

  const extractedPhrases = normalizedRequest
    ? extractor(normalizedRequest)
    : [];

  const classifiedRequirements =
    classifyRequirements(extractedPhrases);

  const missingRequirements =
    detectMissingInformation(normalizedRequest);

  const initialRequirements = [
    ...classifiedRequirements,
    ...missingRequirements
  ];

  const requirements =
    detectContradictions(initialRequirements);

  const questions =
    questionGenerator(requirements);

  const projectBrief =
    buildProjectBrief(
      requirements,
      normalizedRequest
    );

  return {
    originalRequest: normalizedRequest,
    extractedPhrases,
    requirements,
    questions,
    projectBrief
  };
}