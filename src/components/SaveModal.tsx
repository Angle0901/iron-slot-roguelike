import React, { useState } from 'react';
import { exportSaveJson, importSaveJson } from '../engine/storage';
import { GameState } from '../types/game';

interface SaveModalProps {
  state: GameState;
  onClose: () => void;
  onImportState: (next: GameState) => void;
  onRestartRun: () => void;
  onSimulateSet: (kind: 'compound' | 'machine' | 'isolation') => void;
}

export const SaveModal: React.FC<SaveModalProps> = ({
  state,
  onClose,
  onImportState,
  onRestartRun,
  onSimulateSet
}) => {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');

  const handleExport = () => {
    const json = exportSaveJson(state);
    setText(json);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(json).catch(() => {});
      setMsg('已生成存档文本并尝试复制到剪贴板');
    } else {
      setMsg('已生成存档文本，请长按全选复制');
    }
  };

  const handleImport = () => {
    const res = importSaveJson(text);
    if (!res.ok || !res.state) {
      setMsg(res.error ?? '导入失败');
      return;
    }
    onImportState(res.state);
    setMsg('导入成功！');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ fontWeight: 800, fontSize: 16 }}>⚙️ 存档与远征管理</div>
        <div style={{ fontSize: 12, color: '#9ca3af' }}>
          本地自动保存于浏览器 localStorage。建议定期导出 JSON 备份以防 Safari 清理缓存。
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-blue" style={{ flex: 1 }} onClick={handleExport}>
            📤 导出存档 JSON
          </button>
          <button className="btn btn-green" style={{ flex: 1 }} onClick={handleImport}>
            📥 导入存档 JSON
          </button>
        </div>

        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="点击导出生成存档，或将备份 JSON 粘贴到此处再点导入..."
          style={{
            width: '100%',
            background: '#0d1016',
            color: '#e5e7eb',
            border: '1px solid #334155',
            borderRadius: 6,
            padding: 8,
            fontSize: 11
          }}
        />
        {msg && <div style={{ fontSize: 12, color: 'var(--bronze)' }}>{msg}</div>}

        <button
          className="btn btn-danger"
          onClick={() => {
            onRestartRun();
            onClose();
          }}
        >
          🔄 随时重开新三幕远征（保留历史PR基准）
        </button>

        {/* 家里试玩快速模拟入口（便于去健身房前先试手感） */}
        <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#9ca3af' }}>
            🧪 居家试玩快速注资（不计入真实 PR，用于验证流派手感）
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
            <button
              className="btn"
              style={{ fontSize: 12, padding: '6px 4px' }}
              onClick={() => onSimulateSet('compound')}
            >
              +1复合组
            </button>
            <button
              className="btn"
              style={{ fontSize: 12, padding: '6px 4px' }}
              onClick={() => onSimulateSet('machine')}
            >
              +1器械组
            </button>
            <button
              className="btn"
              style={{ fontSize: 12, padding: '6px 4px' }}
              onClick={() => onSimulateSet('isolation')}
            >
              +1孤立组
            </button>
          </div>
        </div>

        <button className="btn" onClick={onClose}>
          关闭
        </button>
      </div>
    </div>
  );
};
