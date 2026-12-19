import React from 'react';
import { X, RotateCcw, Brain, Camera, Image as ImageIcon, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';
import { inferModelDisplayName } from '../../utils/modelNameInference';

const formatNumberWithCommas = (num) => {
  if (!num && num !== 0) return '';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const parseFormattedNumber = (str) => {
  if (!str) return undefined;
  const cleanedStr = str.replace(/,/g, '');
  const num = parseInt(cleanedStr, 10);
  return isNaN(num) || num < 0 ? undefined : num;
};

const ModelEditor = ({
  t, providers, setEditingProvider, editingModel, setEditingModel, updateLocalConfig,
}) => {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl border p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-lg font-bold">{editingModel.isNew ? t('settings.llm.newModel') : t('settings.llm.editModel')}</h3>
          <button onClick={() => setEditingModel(null)} className="p-1 hover:bg-accent rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t('model.modelId')}</label>
            <input
              type="text"
              value={editingModel.id}
              onChange={(e) => {
                const newId = e.target.value;
                setEditingModel(prev => {
                  const shouldInferName = prev.isNew && (!prev.name || prev.name === inferModelDisplayName(prev.id, prev.providerId));
                  const inferredName = shouldInferName ? inferModelDisplayName(newId, prev.providerId) : prev.name;

                  return {
                    ...prev,
                    id: newId,
                    name: inferredName || prev.name
                  };
                });
              }}
              placeholder={t('model.modelIdPlaceholder')}
              className="w-full px-3 py-2 bg-accent rounded-lg border-none focus:ring-2 focus:ring-primary text-sm font-mono"
              disabled={!editingModel.isNew}
            />
            <p className="text-[10px] text-muted-foreground px-1">{t('model.modelIdHint')}</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t('model.displayName')}</label>
            <div className="relative flex gap-2">
              <input
                type="text"
                value={editingModel.name}
                onChange={(e) => setEditingModel(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t('model.displayNamePlaceholder')}
                className="flex-1 px-3 py-2 bg-accent rounded-lg border-none focus:ring-2 focus:ring-primary text-sm"
              />
              {!editingModel.isNew && editingModel.id && (
                <button
                  onClick={() => {
                    const inferredName = inferModelDisplayName(editingModel.id, editingModel.providerId);
                    if (inferredName) {
                      setEditingModel(prev => ({ ...prev, name: inferredName }));
                    }
                  }}
                  className="px-3 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg transition-colors flex items-center justify-center"
                  title={t('model.autoInferHint')}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground px-1">{t('model.displayNameHint')}</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t('model.capabilities.title')}</label>
            <div className="flex gap-2">
              <button
                onClick={() => setEditingModel(prev => ({
                  ...prev,
                  capabilities: { ...prev.capabilities, thinking: !prev.capabilities?.thinking }
                }))}
                className={cn(
                  "flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5",
                  editingModel.capabilities?.thinking
                    ? "bg-orange-500/10 text-orange-500 ring-1 ring-orange-500/20 shadow-sm shadow-orange-500/10"
                    : "bg-accent/30 text-muted-foreground/30 grayscale"
                )}
              >
                <Brain className="w-3.5 h-3.5" /> {t('model.capabilities.thinking')}
              </button>
              <button
                onClick={() => setEditingModel(prev => ({
                  ...prev,
                  capabilities: { ...prev.capabilities, multimodal: !prev.capabilities?.multimodal }
                }))}
                className={cn(
                  "flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5",
                  editingModel.capabilities?.multimodal
                    ? "bg-purple-500/10 text-purple-500 ring-1 ring-purple-500/20 shadow-sm shadow-purple-500/10"
                    : "bg-accent/30 text-muted-foreground/30 grayscale"
                )}
              >
                <Camera className="w-3.5 h-3.5" /> {t('model.capabilities.multimodal')}
              </button>
              <button
                onClick={() => setEditingModel(prev => ({
                  ...prev,
                  capabilities: { ...prev.capabilities, imageGen: !prev.capabilities?.imageGen }
                }))}
                className={cn(
                  "flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5",
                  editingModel.capabilities?.imageGen
                    ? "bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/20 shadow-sm shadow-blue-500/10"
                    : "bg-accent/30 text-muted-foreground/30 grayscale"
                )}
              >
                <ImageIcon className="w-3.5 h-3.5" /> {t('model.capabilities.imageGen')}
              </button>
              <button
                onClick={() => setEditingModel(prev => ({
                  ...prev,
                  capabilities: { ...prev.capabilities, tools: !prev.capabilities?.tools }
                }))}
                className={cn(
                  "flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5",
                  editingModel.capabilities?.tools
                    ? "bg-green-500/10 text-green-500 ring-1 ring-green-500/20 shadow-sm shadow-green-500/10"
                    : "bg-accent/30 text-muted-foreground/30 grayscale"
                )}
              >
                <Sparkles className="w-3.5 h-3.5" /> {t('model.capabilities.tools')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t('model.contextWindow')}</label>
              <input
                type="text"
                value={formatNumberWithCommas(editingModel.contextWindow)}
                onChange={(e) => {
                  const value = parseFormattedNumber(e.target.value);
                  setEditingModel(prev => ({ ...prev, contextWindow: value }));
                }}
                placeholder={t('model.defaultUnlimited')}
                className="w-full px-3 py-2 bg-accent rounded-lg border-none focus:ring-2 focus:ring-primary text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t('model.maxOutput')}</label>
              <input
                type="text"
                value={formatNumberWithCommas(editingModel.maxTokens)}
                onChange={(e) => {
                  const value = parseFormattedNumber(e.target.value);
                  setEditingModel(prev => ({ ...prev, maxTokens: value }));
                }}
                placeholder={t('model.defaultUnlimited')}
                className="w-full px-3 py-2 bg-accent rounded-lg border-none focus:ring-2 focus:ring-primary text-sm"
              />
            </div>
          </div>

          {editingModel.capabilities?.thinking && (
            <div className="space-y-1.5 animate-in slide-in-from-top-2">
              <label className="text-sm font-medium">{t('model.maxThinking')}</label>
              <input
                type="text"
                value={formatNumberWithCommas(editingModel.maxThinkingTokens)}
                onChange={(e) => {
                  const value = parseFormattedNumber(e.target.value);
                  setEditingModel(prev => ({ ...prev, maxThinkingTokens: value }));
                }}
                placeholder={t('model.defaultUnlimited')}
                className="w-full px-3 py-2 bg-accent rounded-lg border-none focus:ring-2 focus:ring-primary text-sm"
              />
              <p className="text-[10px] text-muted-foreground px-1">{t('model.maxThinkingHint')}</p>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={() => setEditingModel(null)}
            className="flex-1 px-4 py-2 rounded-lg text-sm font-medium hover:bg-accent transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={() => {
              if (!editingModel.id || !editingModel.name) {
                alert(t('model.fillRequired'));
                return;
              }

              if (editingModel.isNew) {
                const provider = providers.find(p => p.id === editingModel.providerId);
                if (provider?.models?.some(m => m.id === editingModel.id)) {
                  alert(t('model.idExists'));
                  return;
                }

                const newModel = {
                  id: editingModel.id,
                  name: editingModel.name,
                  selected: false,
                  capabilities: editingModel.capabilities,
                  contextWindow: editingModel.contextWindow,
                  maxTokens: editingModel.maxTokens,
                  maxThinkingTokens: editingModel.maxThinkingTokens
                };

                const updatedProviders = providers.map(p =>
                  p.id === editingModel.providerId
                    ? { ...p, models: [...(p.models || []), newModel] }
                    : p
                );
                updateLocalConfig('providers', updatedProviders);

                setEditingProvider(prev => ({
                  ...prev,
                  models: [...(prev.models || []), newModel]
                }));
              } else {
                const updatedProviders = providers.map(p =>
                  p.id === editingModel.providerId
                    ? {
                        ...p,
                        models: p.models.map(m => m.id === editingModel.id ? {
                          ...m,
                          name: editingModel.name,
                          capabilities: editingModel.capabilities,
                          contextWindow: editingModel.contextWindow,
                          maxTokens: editingModel.maxTokens,
                          maxThinkingTokens: editingModel.maxThinkingTokens
                        } : m)
                      }
                    : p
                );
                updateLocalConfig('providers', updatedProviders);

                setEditingProvider(prev => ({
                  ...prev,
                  models: prev.models.map(m =>
                    m.id === editingModel.id
                      ? {
                          ...m,
                          name: editingModel.name,
                          capabilities: editingModel.capabilities,
                          contextWindow: editingModel.contextWindow,
                          maxTokens: editingModel.maxTokens,
                          maxThinkingTokens: editingModel.maxThinkingTokens
                        }
                      : m
                  )
                }));
              }
              setEditingModel(null);
            }}
            className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            {editingModel.isNew ? t('common.create') : t('common.save')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModelEditor;
