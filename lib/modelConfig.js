/**
 * modelConfigMap：把四个模型的地址、环境变量名、默认模型名集中配置。
 * api/name.js 只保留一套共用调用代码，新增模型时优先改这里。
 */
export const modelConfigMap = {
  doubao: {
    label: '豆包（火山方舟）',
    baseUrlEnv: 'DOUBAO_BASE_URL',
    apiKeyEnv: 'DOUBAO_API_KEY',
    modelEnv: 'DOUBAO_MODEL',
    defaultBaseUrl: 'https://ark.cn-beijing.volces.com/api/v1',
    defaultModel: '',
    modelHint: '火山方舟接入点 ID，格式为 ep-xxxx',
  },
  deepseek: {
    label: 'DeepSeek',
    baseUrlEnv: 'DEEPSEEK_BASE_URL',
    apiKeyEnv: 'DEEPSEEK_API_KEY',
    modelEnv: 'DEEPSEEK_MODEL',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    // 旧名 deepseek-chat 已于 2026-07-24 弃用；当前官方可用短名是 deepseek-flash。
    defaultModel: 'deepseek-flash',
    modelHint: 'DeepSeek 模型名，如 deepseek-flash',
  },
  qwen: {
    label: '通义千问 DashScope',
    baseUrlEnv: 'QWEN_BASE_URL',
    apiKeyEnv: 'QWEN_API_KEY',
    modelEnv: 'QWEN_MODEL',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    modelHint: '通义千问模型名，如 qwen-plus；地址必须使用 compatible-mode',
  },
  kimi: {
    label: 'Kimi 月之暗面',
    baseUrlEnv: 'KIMI_BASE_URL',
    apiKeyEnv: 'KIMI_API_KEY',
    modelEnv: 'KIMI_MODEL',
    defaultBaseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
    modelHint: 'Kimi 模型名，如 moonshot-v1-8k',
  },
};

export function getModelConfig(modelKey = 'doubao') {
  const rawKey = String(modelKey || 'doubao');
  const cfg = modelConfigMap[rawKey];

  if (!cfg) return null;

  const baseUrl = (process.env[cfg.baseUrlEnv] || cfg.defaultBaseUrl).replace(/\/+$/, '');
  const apiKey = process.env[cfg.apiKeyEnv] || '';
  const model = process.env[cfg.modelEnv] || cfg.defaultModel || '';

  return {
    modelKey: rawKey,
    ...cfg,
    baseUrl,
    apiKey,
    model,
  };
}

export function listModelOptions() {
  return Object.entries(modelConfigMap).map(([modelKey, cfg]) => ({
    modelKey,
    label: cfg.label,
  }));
}
