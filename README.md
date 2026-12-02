# AI 起名平台（按《任务三（1）.doc》顺序完成）

项目严格按实验文档推进：

1. **阶段1：单模型原型**——先接豆包（火山方舟），跑通 SSE 流式起名与 Supabase 历史保存。
2. **阶段2：多模型重构**——用 `modelConfigMap` 统一配置 `doubao`、`deepseek`、`qwen`、`kimi`，前端下拉切换，后端共用一套调用代码。
3. **阶段3：Supabase 建表**——在 Supabase SQL Editor 执行 `db/schema.sql`。
4. **阶段4：GitHub + Vercel**——确认 `.env` 不入库，推送 main 分支后导入 Vercel 并配置环境变量。

## 目录结构

```text
ai-naming-platform/
├── api/
│   ├── name.js          # 起名接口：共用模型调用、SSE 转发、写历史
│   └── history.js       # 最近 20 条历史记录查询
├── lib/
│   ├── modelConfig.js  # modelConfigMap：各模型地址、密钥环境变量、默认模型
│   └── supabase.js      # Supabase 客户端懒加载与历史写入
├── db/
│   └── schema.sql       # name_history 建表 SQL + RLS 策略
├── index.html          # 页面结构
├── style.css           # 页面样式
├── app.js              # 前端交互、模型下拉、SSE 解析、历史渲染
├── .env.example        # 环境变量模板（复制为 .env 后填写）
├── .gitignore
└── README.md
```

## 本地配置

```bash
cp .env.example .env
```

| 变量 | 说明 |
| --- | --- |
| `SUPABASE_URL` | Supabase 项目地址 |
| `SUPABASE_ANON_KEY` | Supabase anon / publishable key |
| `DOUBAO_API_KEY` | 火山方舟 API Key |
| `DOUBAO_MODEL` | 火山方舟接入点 ID，格式 `ep-xxxx` |
| `DEEPSEEK_API_KEY` / `DEEPSEEK_MODEL` | DeepSeek Key 与模型名 |
| `QWEN_API_KEY` / `QWEN_MODEL` | 通义千问 Key 与模型名；地址必须是 compatible-mode |
| `KIMI_API_KEY` / `KIMI_MODEL` | Kimi Key 与模型名 |

安装依赖：

```bash
npm install
```

本地预览：

```bash
vercel dev
```

## 模型兼容关系

四个平台都使用 OpenAI 兼容的 `/chat/completions` 接口：

| 模型 | 兼容地址 |
| --- | --- |
| 豆包（火山方舟） | `https://ark.cn-beijing.volces.com/api/v1` |
| DeepSeek | `https://api.deepseek.com/v1` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` |
| Kimi | `https://api.moonshot.cn/v1` |

> DeepSeek 旧名 `deepseek-chat` 已弃用，当前代码默认使用 `deepseek-flash`。

## 安全要求

- 密钥只放 `.env` 或 Vercel 环境变量，不写进前端或后端源码。
- `.env` 已在 `.gitignore` 中，不能提交 GitHub。
- 正式上线建议后端使用 `service_role` key；anon key 不应承担敏感写权限。
