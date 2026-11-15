# AI Orchestration and Model Contracts

## 1. Model responsibility boundaries

### Gnani Prisma — speech recognition
Input: audio file/stream supported by the currently verified API contract, plus language/model settings where required.  
Output: transcript and provider metadata.

Prisma does not diagnose faults or decide case status.

### Gnani Evon — reasoning
Input:
- confirmed transcript and corrections,
- structured product information,
- conversation history,
- technician observations,
- retrieved approved manual excerpts,
- verified repair history.

Output:
- extracted facts,
- inferences clearly separated from facts,
- missing information,
- one next question,
- possible causes with evidence and uncertainty,
- suggested safe next step,
- escalation recommendation,
- structured summary.

Evon does not confirm a repair, authorize dangerous work, claim a part was replaced, or close a case.

### Gnani Timbre — speech generation
Input: approved response text, validated language/voice mapping, and current supported audio configuration.  
Output: generated audio and provider metadata.

Timbre does not author the technical content; it speaks text generated/approved by the workflow.

## 2. Multi-turn state machine

States:
- `awaiting_audio`
- `transcribing`
- `transcript_review`
- `reasoning`
- `awaiting_customer_answer`
- `generating_speech`
- `ready_for_technician`
- `provider_error`
- `cancelled`

Transitions must be explicit and server-validated.

Pseudo-flow:
1. Receive audio.
2. Validate file and session.
3. Call Prisma.
4. Save original transcript.
5. Allow correction.
6. Call Evon with structured context.
7. Validate Evon JSON.
8. If one focused question is needed and follow-up count < 5:
   - save question,
   - call Timbre,
   - return text + audio,
   - wait for answer.
9. Otherwise create technician handoff summary.
10. Persist all provenance and state transitions.

## 3. Proposed internal Evon output schema

This is an application-owned schema, not a claimed native Evon API schema. Validate with Zod and revise after real model tests.

```json
{
  "language": "te",
  "product": {
    "category": "washing_machine",
    "brand": null,
    "model": null
  },
  "reported_facts": [
    {
      "value": "water is not draining",
      "source": "customer_transcript",
      "confirmed_by_user": true
    }
  ],
  "inferences": [],
  "error_codes": [],
  "missing_information": [
    "product model"
  ],
  "possible_causes": [],
  "next_question": {
    "text": "What is the washing machine model?",
    "reason": "Model-specific troubleshooting reference is needed"
  },
  "safe_next_step": "Ask for the model number; do not ask customer to open the appliance",
  "requires_technician": true,
  "source_references": [],
  "uncertainties": []
}
```

## 4. Prompt design rules

- Use versioned prompts.
- Define role and task narrowly.
- Separate untrusted user/document content from system instructions.
- Ask for schema-constrained JSON.
- Require explicit `unknown`/empty values when evidence is absent.
- Require source IDs for manual-derived claims.
- Require model to say when sources do not support an answer.
- Prohibit unsafe electrical instructions to customers.
- Do not request personal data not needed for the repair.
- Avoid asking multiple unrelated questions in one turn.
- Do not allow model-generated text to update verified repair fields directly.

## 5. Language routing

Maintain a configuration registry, not hard-coded assumptions:
- language code used by Prisma,
- language label,
- whether Prisma was tested for that language,
- Timbre voice ID,
- whether Timbre was tested for that language,
- Evon language evaluation result,
- code-mixing evaluation result.

Only expose end-to-end language choices when all required components have passed a test. Otherwise show the capability as experimental or unavailable.

## 6. Evaluation dataset

Create a small consented or synthetic dataset:
- clear Telugu,
- noisy Telugu,
- Telugu-English mixed,
- Hindi,
- English,
- common appliance terms and error codes,
- accents and varied speaking speeds.

For each sample record:
- reference transcript,
- model transcript,
- corrections,
- language,
- audio format/duration,
- noise condition,
- latency,
- pass/fail notes.

For Evon, evaluate:
- schema validity,
- extraction correctness,
- relevance of follow-up question,
- unsupported claim rate,
- source-groundedness,
- safety compliance.

For Timbre, evaluate:
- audio generation success,
- intelligibility,
- language/voice match,
- pronunciation of product terms and error codes,
- latency.
