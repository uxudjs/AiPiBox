import React from 'react';
import { Plus, Brain, Camera, Image as ImageIcon, Sparkles, Edit2, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import VirtualList from '../ui/VirtualList';

const ProviderModels = ({
  t, providers, editingProvider, setEditingProvider, updateLocalConfig,
  modelSearchQuery, setModelSearchQuery, setEditingModel, contentScrollRef,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">{t('settings.llm.modelManagement')} ({editingProvider.models.length})</label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder={t('settings.llm.searchModel')}
            value={modelSearchQuery}
            onChange={(e) => setModelSearchQuery(e.target.value)}
            className="px-3 py-1 text-xs bg-accent rounded-lg border-none focus:ring-1 focus:ring-primary"
          />

          <button
            onClick={() => setEditingModel({
              providerId: editingProvider.id,
              id: '',
              name: '',
              customId: '',
              selected: false,
              capabilities: { thinking: false, multimodal: false, tools: false },
              isNew: true
            })}
            className="px-3 py-1 text-xs bg-primary text-primary-foreground rounded-lg hover:opacity-90 flex items-center justify-center gap-1"
          >
            <Plus className="w-3 h-3" /> {t('settings.llm.newModel')}
          </button>
        </div>
      </div>
      <div className="border rounded-xl bg-accent/10">
        {(() => {
          const filteredModels = Array.isArray(editingProvider.models)
            ? editingProvider.models.filter(m => {
                if (!m || !m.id) return false;
                if (!modelSearchQuery) return true;
                const query = modelSearchQuery.toLowerCase();
                return String(m.name || '').toLowerCase().includes(query) ||
                       String(m.id || '').toLowerCase().includes(query);
              })
            : [];

          if (filteredModels.length === 0) {
            return (
              <div className="p-8 text-center text-sm text-muted-foreground">
                {modelSearchQuery ? t('sidebar.noMatches') : t('settings.presets.noModels')}
              </div>
            );
          }

          return (
            <VirtualList
              items={filteredModels}
              itemHeight={50}
              scrollParent={contentScrollRef.current}
              containerHeight={400}
              overscan={3}
              className="p-1 custom-scrollbar"
              renderItem={(m) => (
                <div className="p-1.5 bg-card rounded-lg flex items-center justify-between group transition-all hover:bg-accent/50 h-full">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={m.selected === true}
                      onChange={() => {
                        const updatedProviders = providers.map(p =>
                          p.id === editingProvider.id
                            ? {
                                ...p,
                                models: p.models.map(model =>
                                  model.id === m.id ? { ...model, selected: !model.selected } : model
                                )
                              }
                            : p
                        );
                        updateLocalConfig('providers', updatedProviders);

                        setEditingProvider(prev => ({
                          ...prev,
                          models: prev.models.map(model =>
                            model.id === m.id
                              ? { ...model, selected: !(model.selected === true) }
                              : model
                          )
                        }));
                      }}
                      className="w-4 h-4 rounded border-primary text-primary flex-shrink-0"
                    />
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold truncate">{m.name || m.id}</span>
                      </div>
                      <div className="flex gap-1.5 mt-0.5">
                        <button
                          onClick={() => {
                            const updatedProviders = providers.map(p =>
                              p.id === editingProvider.id
                                ? {
                                    ...p,
                                    models: p.models.map(model =>
                                      model.id === m.id ? { ...model, capabilities: { ...model.capabilities, thinking: !model.capabilities?.thinking } } : model
                                    )
                                  }
                                : p
                            );
                            updateLocalConfig('providers', updatedProviders);

                            setEditingProvider(prev => ({
                              ...prev,
                              models: prev.models.map(model =>
                                model.id === m.id
                                  ? { ...model, capabilities: { ...model.capabilities, thinking: !model.capabilities?.thinking } }
                                  : model
                              )
                            }));
                          }}
                          className={cn("p-1 rounded transition-colors", m.capabilities?.thinking ? "text-orange-500 bg-orange-500/10" : "text-muted-foreground/20 bg-accent/30 grayscale")}
                          title={t('model.capabilities.thinking')}
                        >
                          <Brain className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => {
                            const updatedProviders = providers.map(p =>
                              p.id === editingProvider.id
                                ? {
                                    ...p,
                                    models: p.models.map(model =>
                                      model.id === m.id ? { ...model, capabilities: { ...model.capabilities, multimodal: !model.capabilities?.multimodal } } : model
                                    )
                                  }
                                : p
                            );
                            updateLocalConfig('providers', updatedProviders);

                            setEditingProvider(prev => ({
                              ...prev,
                              models: prev.models.map(model =>
                                model.id === m.id
                                  ? { ...model, capabilities: { ...model.capabilities, multimodal: !model.capabilities?.multimodal } }
                                  : model
                              )
                            }));
                          }}
                          className={cn("p-1 rounded transition-colors", m.capabilities?.multimodal ? "text-purple-500 bg-purple-500/10" : "text-muted-foreground/20 bg-accent/30 grayscale")}
                          title={t('model.capabilities.multimodal')}
                        >
                          <Camera className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const updatedProviders = providers.map(p =>
                              p.id === editingProvider.id
                                ? {
                                    ...p,
                                    models: p.models.map(model =>
                                      model.id === m.id ? { ...model, capabilities: { ...model.capabilities, imageGen: !model.capabilities?.imageGen } } : model
                                    )
                                  }
                                : p
                            );
                            updateLocalConfig('providers', updatedProviders);

                            setEditingProvider(prev => ({
                              ...prev,
                              models: prev.models.map(model =>
                                model.id === m.id
                                  ? { ...model, capabilities: { ...model.capabilities, imageGen: !model.capabilities?.imageGen } }
                                  : model
                              )
                            }));
                          }}
                          className={cn("p-1 rounded transition-colors", m.capabilities?.imageGen ? "text-blue-500 bg-blue-500/10" : "text-muted-foreground/20 bg-accent/30 grayscale")}
                          title={t('model.capabilities.imageGen')}
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const updatedProviders = providers.map(p =>
                              p.id === editingProvider.id
                                ? {
                                    ...p,
                                    models: p.models.map(model =>
                                      model.id === m.id ? { ...model, capabilities: { ...model.capabilities, tools: !model.capabilities?.tools } } : model
                                    )
                                  }
                                : p
                            );
                            updateLocalConfig('providers', updatedProviders);

                            setEditingProvider(prev => ({
                              ...prev,
                              models: prev.models.map(model =>
                                model.id === m.id
                                  ? { ...model, capabilities: { ...model.capabilities, tools: !model.capabilities?.tools } }
                                  : model
                              )
                            }));
                          }}
                          className={cn("p-1 rounded transition-colors", m.capabilities?.tools ? "text-green-500 bg-green-500/10" : "text-muted-foreground/20 bg-accent/30 grayscale")}
                          title={t('model.capabilities.tools')}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => setEditingModel({
                        providerId: editingProvider.id,
                        ...m,
                        isNew: false
                      })}
                      className="p-1.5 hover:bg-primary/10 rounded transition-colors"
                      title={t('common.edit')}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(t('settings.llm.deleteModelConfirm', { name: m.name || m.id }))) {
                          const updatedProviders = providers.map(p =>
                            p.id === editingProvider.id
                              ? { ...p, models: p.models.filter(model => model.id !== m.id) }
                              : p
                          );
                          updateLocalConfig('providers', updatedProviders);

                          setEditingProvider(prev => ({
                            ...prev,
                            models: prev.models.filter(model => model.id !== m.id)
                          }));
                        }
                      }}
                      className="p-1.5 hover:bg-destructive/10 text-destructive rounded transition-colors"
                      title={t('common.delete')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            />
          );
        })()}
      </div>
      <p className="text-[10px] text-muted-foreground italic px-1">{t('settings.llm.selectToShow')}</p>
    </div>
  );
};

export default ProviderModels;
