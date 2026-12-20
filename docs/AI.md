# AI architecture decision

The MVP does not require an LLM. A deterministic English investigation draft is generated from verified structured evidence. A separate optional suggestion endpoint uses the OpenAI Responses API with default model gpt-6-luna and no tools. Only normalized issue code, kind, severity and version are supplied; no identifiers or buyer PII. Limit output to 250 tokens, no stored response; feature flag default off, fallback deterministic. Daily per-workspace soft cap 10 suggestions, needs distributed atomic rate limiting for production.

Why Luna: official model catalog positions it for cost-sensitive focused high-volume tasks. Current listed standard prices are $0.10 input / $0.50 output per million tokens (check before release). Example 600 input + 250 output tokens is $0.000185 before other billing or reasoning. Do not represent estimated cost as a guarantee. Evaluate on real anonymized examples and use the smallest reliable model. Model can be changed through OPENAI_MODEL; validate access and version in staging.

Model docs: https://developers.openai.com/api/docs/models/gpt-6-luna
Pricing: https://developers.openai.com/api/docs/pricing

AI never decides whether a refund is due, never approves or submits a claim and has no access to supplier credentials.
