/**
 * Anthropic client wrapper.
 * Returns null if ANTHROPIC_API_KEY is not set — callers must handle
 * the null case by falling back to the deterministic keyword parser.
 */

import Anthropic from "@anthropic-ai/sdk";
import { env } from "../env.js";

export const anthropic = env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  : null;
