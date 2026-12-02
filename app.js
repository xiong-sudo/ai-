const requirementInput = document.getElementById('requirement');
const modelSelect = document.getElementById('modelSelect');
const generateBtn = document.getElementById('generateBtn');
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const historyListEl = document.getElementById('historyList');

function setStatus(text) {
  statusEl.textContent = text;
}

async function loadHistory() {
  try {
    const response = await fetch('/api/history');
    const data = await response.json();
    renderHistory(data.rows || []);
  } catch (err) {
    historyListEl.textContent = `历史记录加载失败：${err.message}`;
  }
}

function renderHistory(rows) {
  historyListEl.textContent = '';

  if (!rows.length) {
    historyListEl.textContent = '暂无历史记录。';
    return;
  }

  for (const row of rows) {
    const item = document.createElement('div');
    item.className = 'history-item';

    const meta = document.createElement('div');
    meta.className = 'history-meta';

    const model = document.createElement('span');
    model.textContent = `模型：${row.model_name || '未知'}`;

    const time = document.createElement('span');
    time.textContent = `时间：${new Date(row.created_at).toLocaleString('zh-CN')}`;

    const requirement = document.createElement('div');
    requirement.className = 'history-requirement';
    requirement.textContent = `需求：${row.user_requirement}`;

    const result = document.createElement('div');
    result.className = 'history-result';
    result.textContent = row.name_result;

    meta.append(model, time);
    item.append(meta, requirement, result);
    historyListEl.append(item);
  }
}

async function generateNames() {
  const requirement = requirementInput.value.trim();
  const model = modelSelect.value;

  if (!requirement) {
    setStatus('请先输入起名需求。');
    return;
  }

  generateBtn.disabled = true;
  resultEl.textContent = '';
  setStatus('正在请求模型，结果将流式显示……');

  try {
    const response = await fetch('/api/name', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requirement, model }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: '请求失败' }));
      throw new Error(errorData.error || errorData.detail || `HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() || '';

      for (const eventText of events) {
        let eventName = 'message';
        let data = '';

        for (const line of eventText.split('\n')) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim();
          if (line.startsWith('data:')) data = line.slice(5).trim();
        }

        if (!data) continue;
        const payload = JSON.parse(data);

        if (eventName === 'chunk') {
          resultEl.textContent += payload.content || '';
        } else if (eventName === 'done') {
          setStatus(payload.saved
            ? '生成完成，历史记录已保存到 Supabase。'
            : `生成完成；历史记录未保存：${payload.historyError || '未知原因'}`);
          await loadHistory();
        } else if (eventName === 'error') {
          throw new Error(payload.message || '模型调用失败');
        }
      }
    }
  } catch (err) {
    setStatus(`出错了：${err.message}`);
  } finally {
    generateBtn.disabled = false;
  }
}

generateBtn.addEventListener('click', generateNames);
loadHistory();
