import { describe, it, expect } from 'vitest';
import { isAllowedHost } from '../../functions/api/ai-proxy.js';

// Exercise the production predicate. No requests leave this test.
describe('AI proxy host allowlist', () => {
  it.each([
    'api.openai.com',
    'api.anthropic.com',
    'api.google.com',
    'generativelanguage.googleapis.com',
    'api.deepseek.com',
    'api.siliconflow.cn',
    'openrouter.ai',
    'api.mistral.ai',
    'api.groq.com',
    'api.perplexity.ai',
    'api.x.ai',
    'dashscope.aliyuncs.com',
    'dashscope-intl.aliyuncs.com',
    'dashscope.us-west-1.aliyuncs.com',
    'open.bigmodel.cn',
    'ark.cn-beijing.volces.com',
    'api.tavily.com',
    'api.bing.microsoft.com',
    'www.googleapis.com',
    'api.replicate.com',
    'api.stability.ai',
    'my-resource.openai.azure.com',
    'one.api.openai.com'
  ])('accepts supported host %s', host => {
    expect(isAllowedHost(host)).toBe(true);
  });

  it.each([
    'evil-api.openai.com.attacker.com',
    'openai.com.evil.com',
    'api.openai.com.attacker.com',
    'fakeopenai.com',
    'random.domain.com',
    'not-in-list.com',
    'two.one.api.openai.com',
    ''
  ])('rejects unrelated or out-of-scope host %s', host => {
    expect(isAllowedHost(host)).toBe(false);
  });
});
