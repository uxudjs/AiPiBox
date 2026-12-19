import React from 'react';
import { X, Check, Plus, RefreshCw, AlertCircle, Activity } from 'lucide-react';
import { cn } from '../../utils/cn';
import { ALIYUN_REGIONS } from '../../store/useConfigStore';

/**
 * AI 提供商视觉品牌配色映射
 */
const PROVIDER_BRAND_COLORS = {
  'openai': { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', ring: 'ring-emerald-500/20' },
  'anthropic': { bg: 'bg-purple-500/10', text: 'text-purple-600 dark:text-purple-400', ring: 'ring-purple-500/20' },
  'google': { bg: 'bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', ring: 'ring-blue-500/20' },
  'gemini': { bg: 'bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', ring: 'ring-blue-500/20' },
  'ollama': { bg: 'bg-slate-500/10', text: 'text-slate-600 dark:text-slate-400', ring: 'ring-slate-500/20' },
  'deepseek': { bg: 'bg-cyan-500/10', text: 'text-cyan-600 dark:text-cyan-400', ring: 'ring-cyan-500/20' },
  'siliconflow': { bg: 'bg-indigo-500/10', text: 'text-indigo-600 dark:text-indigo-400', ring: 'ring-indigo-500/20' },
  'openrouter': { bg: 'bg-violet-500/10', text: 'text-violet-600 dark:text-violet-400', ring: 'ring-violet-500/20' },
  'mistral': { bg: 'bg-orange-500/10', text: 'text-orange-600 dark:text-orange-400', ring: 'ring-orange-500/20' },
  'groq': { bg: 'bg-yellow-500/10', text: 'text-yellow-600 dark:text-yellow-500', ring: 'ring-yellow-500/20' },
  'perplexity': { bg: 'bg-teal-500/10', text: 'text-teal-600 dark:text-teal-400', ring: 'ring-teal-500/20' },
  'xai': { bg: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', ring: 'ring-rose-500/20' },
  'aliyun': { bg: 'bg-blue-600/10', text: 'text-blue-700 dark:text-blue-400', ring: 'ring-blue-600/20' },
  'chatglm': { bg: 'bg-green-500/10', text: 'text-green-600 dark:text-green-400', ring: 'ring-green-500/20' },
  'volcengine': { bg: 'bg-red-500/10', text: 'text-red-600 dark:text-red-400', ring: 'ring-red-500/20' },
  'azure': { bg: 'bg-sky-500/10', text: 'text-sky-600 dark:text-sky-400', ring: 'ring-sky-500/20' },
  'lmstudio': { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', ring: 'ring-amber-500/20' },
};

/**
 * 获取提供商对应的视觉风格颜色
 * @param {string} providerId - 提供商 ID
 * @returns {object} 包含样式类名的对象
 */
const getProviderColors = (providerId) => {
  const id = String(providerId).toLowerCase();
  return PROVIDER_BRAND_COLORS[id] || {
    bg: 'bg-accent',
    text: 'text-muted-foreground',
    ring: 'ring-border'
  };
};

export const ProviderList = ({ t, providers, setEditingProvider, updateLocalConfig }) => {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{t('settings.llm.title')}</h3>
        <button
          onClick={() => {
            const newProvider = { id: `custom-${Date.now()}`, name: t('inputArea.unnamedProvider'), baseUrl: '', apiKey: '', enabled: true, models: [], format: 'openai' };
            updateLocalConfig('providers', [...providers, newProvider]);
          }}
          className="flex items-center gap-1 text-xs text-primary hover:underline"
        >
          <Plus className="w-3 h-3" /> {t('settings.llm.addCustom')}
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {providers.map(p => (
          <div key={p.id} className="relative group">
            <button
              onClick={() => setEditingProvider(p)}
              className={cn(
                "w-full flex items-center justify-between p-4 rounded-xl border bg-card hover:border-primary/50 transition-all hover:shadow-md text-left",
                p.apiKey && "border-primary/30"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold",
                    p.apiKey ? getProviderColors(p.id).bg : "bg-accent",
                    p.apiKey ? getProviderColors(p.id).text : "text-muted-foreground"
                )}>
                  {String(p.name || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="font-medium text-sm">{p.name}</div>
                  <div className="text-[10px] text-muted-foreground truncate max-w-[120px]">
                    {p.apiKey ? t('settings.llm.modelsCount', { count: p.models?.length || 0 }) : t('settings.llm.notConfigured')}
                  </div>
                </div>
              </div>
              {p.apiKey && <Check className="w-4 h-4 text-green-500" />}
            </button>
            {p.id.startsWith('custom-') && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateLocalConfig('providers', providers.filter(pr => pr.id !== p.id));
                }}
                className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProviderEditor = ({
  t, providers, editingProvider, setEditingProvider, updateLocalConfig,
  tempApiKey, setTempApiKey, setModelSearchQuery,
  isFetching, handleFetchModels, isTesting, handleTestConnection, testResult,
  children,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
      <div className="flex items-center justify-between border-b pb-4">
         <div className="flex items-center gap-4">
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl",
              getProviderColors(editingProvider.id).bg,
              getProviderColors(editingProvider.id).text
            )}>
              {String(editingProvider.name || '?').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editingProvider.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const updatedProviders = providers.map(p => p.id === editingProvider.id ? { ...p, name } : p);
                    updateLocalConfig('providers', updatedProviders);
                    setEditingProvider(prev => ({ ...prev, name }));
                  }}
                  className="font-bold bg-transparent border-none focus:ring-0 p-0 w-32"
                />
                <h3 className="font-bold">{t('settings.llm.configuration')}</h3>
              </div>
              <p className="text-xs text-muted-foreground">{t('settings.llm.customConfigHint')}</p>
            </div>
         </div>
         <button
          onClick={() => {
            setEditingProvider(null);
            setModelSearchQuery('');
          }}
          className="text-sm text-primary hover:underline"
         >
          {t('settings.llm.backToList')}
         </button>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">{t('settings.llm.apiKey')}</label>
          <input
            type="password"
            value={tempApiKey}
            onChange={(e) => {
              const apiKey = e.target.value;
              setTempApiKey(apiKey);
              const updatedProviders = providers.map(p => p.id === editingProvider.id ? { ...p, apiKey } : p);
              updateLocalConfig('providers', updatedProviders);
              setEditingProvider(prev => ({ ...prev, apiKey }));
            }}
            className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary font-mono text-sm"
            placeholder="sk-..."
          />
        </div>

        {editingProvider.id.startsWith('custom-') && (
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('settings.llm.apiFormat')}</label>
            <select
              value={editingProvider.format || 'openai'}
              onChange={(e) => {
                const format = e.target.value;
                const updatedProviders = providers.map(p => p.id === editingProvider.id ? { ...p, format } : p);
                updateLocalConfig('providers', updatedProviders);
                setEditingProvider(prev => ({ ...prev, format }));
              }}
              className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm"
            >
              <option value="openai">OpenAI</option>
              <option value="claude">Claude</option>
              <option value="gemini">Google Gemini</option>
            </select>
          </div>
        )}

          {editingProvider.id === 'aliyun' && (
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('settings.llm.serverRegion')}</label>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(ALIYUN_REGIONS).map(([key, regionData]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      const region = key;
                      const updatedProviders = providers.map(p =>
                        p.id === editingProvider.id ? { ...p, region, baseUrl: regionData.url } : p
                      );
                      updateLocalConfig('providers', updatedProviders);
                      setEditingProvider(prev => ({ ...prev, region, baseUrl: regionData.url }));
                    }}
                    className={cn(
                      "px-4 py-3 rounded-xl text-sm font-medium transition-all border",
                      (editingProvider.region || 'china') === key
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-accent hover:bg-accent/80 border-border"
                    )}
                  >
                    {t(`settings.region.${key}`)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">
              {editingProvider.id === 'aliyun' ? t('settings.llm.customEndpoint') : t('settings.llm.apiEndpoint')}
            </label>
          <input
            type="text"
            value={editingProvider.baseUrl}
            onChange={(e) => {
              const baseUrl = e.target.value;
              const updatedProviders = providers.map(p => p.id === editingProvider.id ? { ...p, baseUrl } : p);
              updateLocalConfig('providers', updatedProviders);
              setEditingProvider(prev => ({ ...prev, baseUrl }));
            }}
            className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm"
            placeholder={editingProvider.id === 'aliyun' ? t('settings.llm.customEndpointHint') : 'https://...'}
          />
          {editingProvider.id === 'aliyun' && (
            <p className="text-xs text-muted-foreground">
              {t('settings.llm.customEndpointHint')}
            </p>
          )}
        </div>

        <div className="pt-4 flex flex-col gap-3">
          <div className="flex gap-3">
            <button
              onClick={handleFetchModels}
              disabled={isFetching || !tempApiKey}
              className="flex-1 py-3 bg-primary/10 text-primary font-medium rounded-xl hover:bg-primary/20 transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isFetching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {t('settings.llm.fetchModels')}
            </button>
            <button
              onClick={handleTestConnection}
              disabled={isTesting || !tempApiKey}
              className="flex-1 py-3 bg-accent font-medium rounded-xl hover:bg-accent/80 transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isTesting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
              {t('settings.llm.testConnection')}
            </button>
          </div>
          {testResult && (
            <div className={cn(
              "p-3 rounded-lg text-xs flex items-center gap-2",
              testResult.success ? "bg-green-500/10 text-green-500" : "bg-destructive/10 text-destructive"
            )}>
              {testResult.success ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {testResult.message}
            </div>
          )}
        </div>

        {children}
      </div>
    </div>
  );
};
