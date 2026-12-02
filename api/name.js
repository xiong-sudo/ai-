import 'dotenv/config';
import { getModelConfig } from '../lib/modelConfig.js';
import { saveHistory } from '../lib/supabase.js';

export const config = {
  runtime: 'nodejs',
  maxDuration: 60,
};

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function writeSse(res, event, payload) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      return sendJson(res, 405, { error: '仅支持 POST 请求' });
    }

    const body = await readBody(req);
    const requirement = String(body.requirement || '').trim();
    const modelKey = String(body.model || 'doubao').trim();
    const config = getModelConfig(modelKey);

    if (!requirement) {
      return sendJson(res, 400, { error: '请输入起名需求，例如：男孩、国风、简约' });
    }

    if (!config) {
      return sendJson(res, 400, {
        error: `未知模型：${modelKey}`,
        supported: ['doubao', 'deepseek', 'qwen', 'kimi'],
      });
    }

    if (!config.apiKey) {
      return sendJson(res, 500, {
        error: `缺少 ${config.apiKeyEnv} 环境变量`,
        model: config.modelKey,
        label: config.label,
      });
    }

    if (!config.model || config.model === 'ep-xxxx') {
      return sendJson(res, 500, {
        error: `缺少 ${config.modelEnv} 配置；${config.modelHint}`,
        model: config.modelKey,
        label: config.label,
      });
    }

    const systemPrompt = [
      '你是一名专业中文起名顾问。',
      '根据用户需求给出 3 组名字方案，每组必须包含：名字、读音或出处、寓意解释。',
      '输出分段清晰，不要寒暄，不要编造真实人物或官方历史事件。',
    ].join('\n');

    const upstream = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: requirement },
        ],
        stream: true,
        temperature: 0.8,
        max_tokens: 1024,
      }),
    });

    if (!upstream.ok || !upstream.body) {
      const detail = await upstream.text().catch(() => '');
      return sendJson(res, 502, {
        error: `模型接口返回错误：${upstream.status}`,
        detail,
      });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullResult = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() || '';

      for (const eventText of events) {
        const dataLine = eventText
          .split('\n')
          .find((line) => line.startsWith('data:'));

        if (!dataLine) continue;

        const data = dataLine.slice(5).trim();
        if (!data || data === '[DONE]') continue;

        try {
          const json = JSON.parse(data);
          const content = json.choices?.[0]?.delta?.content || '';
          if (content) {
            fullResult += content;
            writeSse(res, 'chunk', { content });
          }
        } catch {
          // 忽略不完整或非 JSON 的 SSE 分片，避免打断流式输出。
        }
      }
    }

    const history = await saveHistory({
      requirement,
      result: fullResult,
      modelName: config.modelKey,
    });

    writeSse(res, 'done', {
      result: fullResult,
      modelName: config.modelKey,
      modelLabel: config.label,
      saved: history.saved,
      historyError: history.error,
    });
    res.end();
  } catch (err) {
    if (!res.headersSent) {
      sendJson(res, 500, { error: err.message });
    } else {
      writeSse(res, 'error', { message: err.message });
      res.end();
    }
  }
}
