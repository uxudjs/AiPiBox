/**
 * 全局设置中心模态框
 * 负责管理 AI 提供商配置、场景模型绑定、对话预设、联网搜索、知识库偏好、云同步及系统维护工具。
 * 支持配置的本地暂存与批量应用。
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  X, Cpu, Settings as SettingsIcon, Shield, Globe, Search, MessageSquare, ChevronRight,
  ChevronDown, Check, Trash2, AlertCircle, BookOpen, Activity, Clock, LogOut, HelpCircle,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import KnowledgeBaseSettings from './KnowledgeBaseSettings';
import SystemLogs from './SystemLogs';
import ModelSelector from './ModelSelector';
import Switch from '../ui/Switch';
import { ProviderList, ProviderEditor } from './ProviderSettings';
import ProviderModels from './ProviderModels';
import ModelEditor from './ModelEditor';
import CloudSyncSettings from './CloudSyncSettings';
import ConversationSettings from './ConversationSettings';
import HelpGuide from './HelpGuide';
import { useTranslation } from '../../i18n';
import { useConfigStore, getAliyunRegionUrl } from '../../store/useConfigStore';
import { useAuthStore } from '../../store/useAuthStore';
import { clearAllData } from '../../db';
import { syncService } from '../../services/syncService';
import { testConnection, fetchModels } from '../../services/aiService';
import { logger } from '../../services/logger';
import { getProxyApiUrl } from '../../utils/envDetect';
import { useKnowledgeBaseStore } from '../../store/useKnowledgeBaseStore';

/**
 * 设置模态框组件
 * @param {object} props - 组件属性
 * @param {boolean} props.isOpen - 是否显示弹窗
 * @param {Function} props.onClose - 关闭回调
 * @param {string} [props.initialTab] - 初始激活的标签页 ID
 */
const SettingsModal = ({ isOpen, onClose, initialTab = 'llm' }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [editingProvider, setEditingProvider] = useState(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [modelSearchQuery, setModelSearchQuery] = useState('');
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [editingModel, setEditingModel] = useState(null);
  const [isTestingSync, setIsTestingSync] = useState(false);
  const [proxyStatus, setProxyStatus] = useState(() => syncService.getProxyStatus());
  const [cloudSyncError, setCloudSyncError] = useState(null);
  
  const [localConfig, setLocalConfig] = useState(null);

  const { 
    providers: storeProviders, 
    proxy: storeProxy, 
    general: storeGeneral, 
    defaultModels: storeDefaultModels, 
    searchSettings: storeSearchSettings, 
    conversationPresets: storeConversationPresets,
    conversationSettings: storeConversationSettings,
    cloudSync: storeCloudSync,
    updateProvider, 
    updateProxy, 
    updateGeneral, 
    updateDefaultModels, 
    saveConfig, 
    updateSearchSettings,
    updateCloudSync,
    updateConversationPresets,
    updateConversationSettings,
    // ✅ 修复：从 useConfigStore 中移除 setPersistence（该方法不存在于此 store）
  } = useConfigStore();
  const { retrievalSettings: storeRetrievalSettings, updateRetrievalSettings } = useKnowledgeBaseStore();
  // ✅ 修复：从正确的 useAuthStore 解构 setPersistence
  const { sessionPassword, logout, persistenceMode, setPersistence } = useAuthStore();

  useEffect(() => {
    if (isOpen) {
      setLocalConfig({
        providers: JSON.parse(JSON.stringify(storeProviders)),
        proxy: { ...storeProxy },
        general: { ...storeGeneral },
        defaultModels: { ...storeDefaultModels },
        searchSettings: { ...storeSearchSettings },
        conversationPresets: { ...storeConversationPresets },
        conversationSettings: JSON.parse(JSON.stringify(storeConversationSettings)),
        cloudSync: { ...storeCloudSync },
        retrievalSettings: { ...storeRetrievalSettings },
        // ✅ 修复：在 localConfig 初始化时正确载入 persistenceMode
        persistenceMode: persistenceMode,
      });
    } else {
      setLocalConfig(null);
      setEditingProvider(null);
      setModelSearchQuery('');
    }
  }, [isOpen]);

  const [openGeneralDropdown, setOpenGeneralDropdown] = useState(null);
  const [openSearchDropdown, setOpenSearchDropdown] = useState(false);
  
  const searchDropdownScrollRef = useRef(null);
  const generalDropdownScrollRef = useRef(null);
  const contentScrollRef = useRef(null);

  const [tempApiKey, setTempApiKey] = useState('');

  useEffect(() => {
    if (editingProvider) {
      setTempApiKey(editingProvider.apiKey || '');
      setTestResult(null);
    }
  }, [editingProvider]);
  
  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);
  
  useEffect(() => {
    if (isOpen && localConfig?.cloudSync?.enabled && localConfig?.proxy?.enabled) {
      const updateProxyStatus = async () => {
        await syncService.checkProxyHealth();
        setProxyStatus(syncService.getProxyStatus());
      };
      
      updateProxyStatus();
      const interval = setInterval(updateProxyStatus, 30000);
      return () => clearInterval(interval);
    } else if (isOpen) {
      const status = syncService.getProxyStatus();
      if (!localConfig?.proxy?.enabled) {
        setProxyStatus({ ...status, isAvailable: false });
      } else {
        setProxyStatus(status);
      }
    }
  }, [isOpen, localConfig?.cloudSync?.enabled, localConfig?.proxy?.enabled]);
  
  useEffect(() => {
    const handleWheel = (e) => {
      let targetScrollContainer = null;
      
      if (openSearchDropdown && searchDropdownScrollRef.current) {
        targetScrollContainer = searchDropdownScrollRef.current;
      } else if (openGeneralDropdown && generalDropdownScrollRef.current) {
        targetScrollContainer = generalDropdownScrollRef.current;
      }
      
      if (!targetScrollContainer) return;
      
      const isMouseInDropdown = targetScrollContainer.contains(e.target);
      
      if (isMouseInDropdown) {
        const { scrollTop, scrollHeight, clientHeight } = targetScrollContainer;
        const isScrollingDown = e.deltaY > 0;
        const isScrollingUp = e.deltaY < 0;
        const canScrollDown = scrollTop < scrollHeight - clientHeight - 1;
        const canScrollUp = scrollTop > 1;
        
        if ((isScrollingDown && canScrollDown) || (isScrollingUp && canScrollUp)) {
          e.preventDefault();
          targetScrollContainer.scrollTop += e.deltaY;
        }
      }
    };
    
    if (openSearchDropdown || openGeneralDropdown) {
      window.addEventListener('wheel', handleWheel, { passive: false });
      return () => window.removeEventListener('wheel', handleWheel);
    }
  }, [openSearchDropdown, openGeneralDropdown]);

  if (!isOpen || !localConfig) return null;

  const {
    providers,
    proxy,
    general,
    defaultModels,
    searchSettings,
    conversationPresets,
    conversationSettings,
    cloudSync,
    retrievalSettings
  } = localConfig;

  /**
   * 更新本地暂存配置
   * @param {string} section - 配置区块名
   * @param {object} updates - 待更新项
   */
  const updateLocalConfig = (section, updates) => {
    setLocalConfig(prev => {
      if (!prev) return prev;
      if (section === 'providers') {
        return { ...prev, providers: updates };
      }
      return {
        ...prev,
        [section]: { ...prev[section], ...updates }
      };
    });
  };

  /**
   * 测试当前提供商配置是否连通
   */
  const handleTestConnection = async () => {
    if (!editingProvider) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      const actualBaseUrl = getAliyunRegionUrl(editingProvider);
      const ok = await testConnection(editingProvider.id, editingProvider.apiKey, actualBaseUrl, proxy, editingProvider.format || 'openai');
      setTestResult({ success: ok, message: ok ? t('settings.llm.connectionSuccess') : t('settings.llm.connectionFailed') });
    } catch (e) {
      setTestResult({ success: false, message: `${t('error.apiError')}: ${e.message}` });
    } finally {
      setIsTesting(false);
    }
  };

  /**
   * 在线拉取提供商支持的模型列表
   */
  const handleFetchModels = async () => {
    if (!editingProvider) return;
    setIsFetching(true);
    setTestResult(null);
    
    try {
      const actualBaseUrl = getAliyunRegionUrl(editingProvider);
      const models = await fetchModels(
        editingProvider.id, 
        editingProvider.apiKey, 
        actualBaseUrl, 
        proxy, 
        editingProvider.format || 'openai'
      );
      
      if (!Array.isArray(models)) {
        throw new Error(t('error.invalidResponse'));
      }
      
      if (models.length > 500) {
        const confirmed = confirm(t('settings.llm.fetchLargeConfirm', { count: models.length }));
        if (!confirmed) {
          setIsFetching(false);
          return;
        }
      }
      
      const validatedModels = models.map(m => ({
        id: String(m.id || 'unknown'),
        name: String(m.name || m.id || 'Unknown Model'), 
        selected: m.selected === true,
        capabilities: {
          thinking: m.capabilities?.thinking || false,
          multimodal: m.capabilities?.multimodal || false,
          tools: m.capabilities?.tools || false
        }
      }));
      
      const updatedProviders = providers.map(p => 
        p.id === editingProvider.id ? { ...p, models: validatedModels } : p
      );
      updateLocalConfig('providers', updatedProviders);
      
      setEditingProvider(prev => ({
        ...prev,
        models: validatedModels
      }));
      
      setTestResult({ 
        success: true, 
        message: t('settings.llm.fetchSuccess', { count: validatedModels.length }) 
      });
      
    } catch (e) {
      const errorMsg = e.message || t('common.unknown');
      logger.error('SettingsModal', 'Fetch models error:', e);
      setTestResult({ 
        success: false, 
        message: t('settings.llm.fetchFailed', { error: errorMsg }) 
      });
    } finally {
      setIsFetching(false);
    }
  };

  const renderSearchEngineSelector = () => {
    const engines = [
      { value: 'bing', label: 'Bing Search', icon: Globe },
      { value: 'google', label: 'Google Custom Search', icon: Globe },
      { value: 'tavily', label: 'Tavily AI (' + t('common.recommend') + ')', icon: Search }
    ];
    
    const currentEngine = engines.find(e => e.value === searchSettings.engine) || engines[0];
    
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenSearchDropdown(!openSearchDropdown)}
          className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm flex items-center justify-between hover:bg-accent/80 transition-colors"
        >
          <span className="truncate">{currentEngine.label}</span>
          <ChevronDown className={cn("w-4 h-4 opacity-50 transition-transform duration-300 flex-shrink-0 ml-2", openSearchDropdown && "rotate-180")} />
        </button>

        {openSearchDropdown && (
          <>
            <div className="fixed inset-0 z-[80]" onClick={() => setOpenSearchDropdown(false)} />
            <div className="absolute top-full left-0 mt-2 w-full bg-card border rounded-3xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-[100]">
              <div className="p-2 border-b flex items-center justify-center bg-accent/20">
                <span className="text-xs font-black text-primary uppercase tracking-widest">{t('settings.search.selectEngine')}</span>
              </div>
              <div ref={searchDropdownScrollRef} className="max-h-[min(400px,calc(100vh-300px))] overflow-y-auto p-1.5 custom-scrollbar space-y-1">
                {engines.map(engine => {
                  const isSelected = searchSettings.engine === engine.value;
                  const EngineIcon = engine.icon;
                  return (
                    <button
                      key={engine.value}
                      type="button"
                      onClick={() => {
                        updateLocalConfig('searchSettings', { engine: engine.value });
                        setOpenSearchDropdown(false);
                      }}
                      className={cn(
                        "w-full text-left p-2 rounded-lg transition-all flex items-center justify-between group/item border border-transparent",
                        isSelected ? "bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20" : "hover:bg-primary/5 hover:border-primary/20"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center transition-colors", isSelected ? "bg-white/20" : "bg-accent")}>
                          <EngineIcon className={cn("w-4 h-4", isSelected ? "text-white" : "text-muted-foreground")} />
                        </div>
                        <span className="text-xs truncate">{engine.label}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderGeneralSelector = (options, currentValue, onChange, label) => {
    const currentOption = options.find(o => o.value === currentValue) || options[0];
    const isOpen = openGeneralDropdown === label;
    
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenGeneralDropdown(isOpen ? null : label)}
          className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm flex items-center justify-between hover:bg-accent/80 transition-colors"
        >
          <span className="truncate">{currentOption.label}</span>
          <ChevronDown className={cn("w-4 h-4 opacity-50 transition-transform duration-300 flex-shrink-0 ml-2", isOpen && "rotate-180")} />
        </button>

        {isOpen && (
          <>
            <div className="fixed inset-0 z-[80]" onClick={() => setOpenGeneralDropdown(null)} />
            <div className="absolute top-full left-0 mt-2 w-full bg-card border rounded-3xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-[100]">
              <div className="p-2 border-b flex items-center justify-center bg-accent/20">
                <span className="text-xs font-black text-primary uppercase tracking-widest">{label}</span>
              </div>
              <div ref={generalDropdownScrollRef} className="max-h-[min(400px,calc(100vh-300px))] overflow-y-auto p-1.5 custom-scrollbar space-y-1">
                {options.map(option => {
                  const isSelected = currentValue === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onChange(option.value);
                        setOpenGeneralDropdown(null);
                      }}
                      className={cn(
                        "w-full text-left p-2 rounded-lg transition-all flex items-center justify-between group/item border border-transparent",
                        isSelected ? "bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20" : "hover:bg-primary/5 hover:border-primary/20"
                      )}
                    >
                      <span className="text-xs truncate">{option.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  /**
   * 应用所有变更到全局 Store
   */
  const applyAllChanges = async () => {
    try {
      providers.forEach(p => updateProvider(p.id, p));
      updateProxy(proxy);
      updateGeneral(general);
      updateDefaultModels(defaultModels);
      updateSearchSettings(searchSettings);
      updateConversationPresets(conversationPresets);
      updateConversationSettings(conversationSettings);
      
      try {
        await updateCloudSync(cloudSync);
      } catch (err) {
        logger.error('SettingsModal', 'Failed to update cloud sync', err);
      }
      
      updateRetrievalSettings(retrievalSettings);
      
      // ✅ 修复：setPersistence 现在来自 useAuthStore，调用正确
      if (localConfig.persistenceMode) {
        await setPersistence(localConfig.persistenceMode);
      }

      await saveConfig(sessionPassword);
      syncService.debouncedSync();
      
      return true;
    } catch (err) {
      logger.error('SettingsModal', 'Failed to apply changes', err);
      alert(t('error.saveFailed'));
      return false;
    }
  };

  const handleApply = async () => {
    const success = await applyAllChanges();
    if (success) onClose();
  };

  const handleSaveOnly = async () => {
    const success = await applyAllChanges();
    if (success) {
        alert(t('common.saveSuccess'));
    }
  };

  const handleSignOut = () => {
    if (confirm(t('settings.security.signOutConfirm'))) {
      logout();
      window.location.reload();
    }
  };

  /**
   * 危险操作：清空所有应用数据并登出
   */
  const handleClearData = async () => {
    if (confirm(t('settings.security.clearDataConfirm'))) {
      try {
        await syncService.deleteCloudData();
      } catch (err) {
        logger.error('SettingsModal', 'Failed to clear cloud data', err);
        if (!confirm(t('settings.security.clearCloudDataFailedConfirm'))) {
          return;
        }
      }
      await clearAllData();
      logout();
      window.location.reload();
    }
  };

  /**
   * 导出加密备份文件
   */
  const handleExportBackup = async () => {
    const password = prompt(t('settings.security.exportPassword'));
    if (!password) return;
    
    try {
      const blob = await syncService.exportFullBackup(password, {
        includeSystemLogs: false, 
        includePublished: true     
      });
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aipibox-backup-${new Date().toISOString().split('T')[0]}.aipibox`;
      a.click();
      URL.revokeObjectURL(url);
      
      const fileSize = (blob.size / 1024 / 1024).toFixed(2);
      alert(t('settings.security.exportSuccess', { size: fileSize }));
    } catch (e) {
      alert(t('settings.security.exportFailed', { error: e.message }));
    }
  };

  /**
   * 手动触发云端数据同步
   */
  const handleManualSync = async () => {
    const { sessionPassword } = useAuthStore.getState();
    if (!sessionPassword) {
      alert(t('auth.pleaseLogin'));
      return;
    }

    const saved = await applyAllChanges();
    if (!saved) return;

    try {
      await syncService.syncWithConflictResolution(sessionPassword);
      alert(t('settings.security.syncSuccess'));
    } catch (error) {
      alert(t('settings.security.syncFailed', { error: error.message }));
    }
  };

  /**
   * 从备份文件导入数据
   */
  const handleImportBackup = async () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.aipibox';
    fileInput.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const password = prompt(t('settings.security.importPassword'));
      if (!password) return;

      try {
        const result = await syncService.importFullBackup(file, password);
        
        if (result.success) {
          const stats = result.stats;
          const message = t('settings.security.importSuccess') + '\n\n' +
            `${t('settings.security.conversations')}: ${stats.conversations}\n` +
            `${t('settings.security.messages')}: ${stats.messages}\n` +
            `${t('settings.security.images')}: ${stats.images}\n` +
            `${t('settings.security.knowledgeBases')}: ${stats.knowledgeBases}\n\n` +
            t('settings.security.reloadPrompt');
          
          alert(message);
          onClose();
          setTimeout(() => window.location.reload(), 500);
        }
      } catch (err) {
        alert(t('settings.security.importFailed', { error: err.message }));
      }
    };
    fileInput.click();
  };

  const tabs = [
    { id: 'llm', label: t('settings.tabs.llm'), icon: Cpu },
    { id: 'presets', label: t('settings.tabs.presets'), icon: MessageSquare },
    { id: 'conversation', label: t('settings.tabs.conversation'), icon: MessageSquare },
    { id: 'search', label: t('settings.tabs.search'), icon: Search },
    { id: 'knowledge-base', label: t('settings.tabs.knowledgeBase'), icon: BookOpen },
    { id: 'general', label: t('settings.tabs.general'), icon: SettingsIcon },
    { id: 'security', label: t('settings.tabs.security'), icon: Shield },
    { id: 'proxy', label: t('settings.tabs.proxy'), icon: Globe },
    { id: 'logs', label: t('settings.tabs.logs'), icon: Activity },
    { id: 'help', label: t('settings.tabs.help'), icon: HelpCircle },
  ];

  if (!localConfig) return null;

  return (
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 backdrop-blur-sm p-0 md:p-4">
      <div className="bg-background w-full h-full md:max-w-4xl md:h-[85vh] md:rounded-2xl shadow-2xl flex flex-col overflow-hidden border">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2 flex-1">
            {editingProvider && (
              <button onClick={() => {
                setEditingProvider(null);
                setModelSearchQuery('');
              }} className="p-1 hover:bg-accent rounded-md md:hidden">
                <ChevronRight className="w-5 h-5 rotate-180" />
              </button>
            )}
            <h2 className="text-xl font-bold">
              {editingProvider ? editingProvider.name : tabs.find(t_ => t_.id === activeTab)?.label || t('settings.title')}
            </h2>
            
            {activeTab === 'logs' && !editingProvider && (
              <div className="flex-1 flex justify-end ml-4">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder={t('settings.logs.searchPlaceholder')}
                    value={logSearchQuery}
                    onChange={(e) => setLogSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-sm bg-accent rounded-md focus:ring-1 focus:ring-primary outline-none border-none"
                  />
                </div>
              </div>
            )}
          </div>
          
          <button onClick={onClose} className="p-2 hover:bg-accent rounded-full transition-colors ml-4">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className={cn(
            "w-16 md:w-64 border-r bg-accent/20 flex flex-col py-4 overflow-y-auto custom-scrollbar",
            editingProvider && "hidden md:flex"
          )}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                    setActiveTab(tab.id);
                    setEditingProvider(null);
                    setModelSearchQuery('');
                }}
                className={cn(
                  "flex items-center gap-3 px-4 md:px-6 py-3 text-sm transition-colors relative",
                  activeTab === tab.id 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-accent/50"
                )}
              >
                <tab.icon className="w-5 h-5 flex-shrink-0" />
                <span className="hidden md:inline">{tab.label}</span>
                {activeTab === tab.id && <div className="absolute right-0 top-0 bottom-0 w-1 bg-primary" />}
              </button>
            ))}
          </div>

          <div 
            ref={contentScrollRef}
            className={cn(
              "flex-1 bg-card/30",
              activeTab === 'logs' 
                ? "p-0 overflow-hidden flex flex-col" 
                : "p-6 md:p-8 space-y-8 overflow-y-auto custom-scrollbar"
            )}
          >
            {activeTab === 'llm' && !editingProvider && (
              <ProviderList
                t={t}
                providers={providers}
                setEditingProvider={setEditingProvider}
                updateLocalConfig={updateLocalConfig}
              />
            )}

            {activeTab === 'llm' && editingProvider && (
              <ProviderEditor
                t={t}
                providers={providers}
                editingProvider={editingProvider}
                setEditingProvider={setEditingProvider}
                updateLocalConfig={updateLocalConfig}
                tempApiKey={tempApiKey}
                setTempApiKey={setTempApiKey}
                setModelSearchQuery={setModelSearchQuery}
                isFetching={isFetching}
                handleFetchModels={handleFetchModels}
                isTesting={isTesting}
                handleTestConnection={handleTestConnection}
                testResult={testResult}
              >
                {editingProvider.models?.length > 0 && (
                  <ProviderModels
                    t={t}
                    providers={providers}
                    editingProvider={editingProvider}
                    setEditingProvider={setEditingProvider}
                    updateLocalConfig={updateLocalConfig}
                    modelSearchQuery={modelSearchQuery}
                    setModelSearchQuery={setModelSearchQuery}
                    setEditingModel={setEditingModel}
                    contentScrollRef={contentScrollRef}
                  />
                )}
              </ProviderEditor>
            )}

            {activeTab === 'search' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-lg font-semibold border-b pb-2">{t('settings.search.title')}</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl border bg-card">
                    <div>
                      <p className="font-medium text-sm">{t('settings.search.enableSearch')}</p>
                      <p className="text-xs text-muted-foreground">{t('settings.search.enableSearchHint')}</p>
                    </div>
                    <Switch 
                      checked={searchSettings.enabled}
                      onChange={(e) => updateLocalConfig('searchSettings', { enabled: e.target.checked })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t('settings.search.searchEngine')}</label>
                    {renderSearchEngineSelector()}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      {searchSettings.engine === 'tavily' && 'Tavily API Key'}
                      {searchSettings.engine === 'bing' && 'Bing Search API Key'}
                      {searchSettings.engine === 'google' && 'Google API Key | CX'}
                    </label>
                    <input 
                      type="password" 
                      value={searchSettings.apiKey}
                      onChange={(e) => updateLocalConfig('searchSettings', { apiKey: e.target.value })}
                      className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm font-mono"
                      placeholder={
                        searchSettings.engine === 'tavily' ? 'tvly-xxxxx...' :
                        searchSettings.engine === 'bing' ? 'your-bing-api-key' :
                        'YOUR_API_KEY|YOUR_SEARCH_ENGINE_ID'
                      }
                    />
                    <div className="px-2 space-y-1">
                      {searchSettings.engine === 'tavily' && (
                        <>
                          <p className="text-[10px] text-muted-foreground">
                            {t('settings.search.tavilyHint')}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            <a href="https://tavily.com" target="_blank" className="text-primary hover:underline">{t('settings.search.tavilyLink')}</a>
                          </p>
                        </>
                      )}
                      {searchSettings.engine === 'bing' && (
                        <>
                          <p className="text-[10px] text-muted-foreground">
                            {t('settings.search.bingHint')}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            <a href="https://portal.azure.com" target="_blank" className="text-primary hover:underline">{t('settings.search.bingLink')}</a>
                          </p>
                        </>
                      )}
                      {searchSettings.engine === 'google' && (
                        <>
                          <p className="text-[10px] text-muted-foreground">
                            {t('settings.search.googleHint')}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {t('settings.search.googleFormat')}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            <a href="https://console.cloud.google.com" target="_blank" className="text-primary hover:underline">{t('settings.search.googleLink')}</a>
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {!searchSettings.apiKey && (
                    <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex gap-3">
                      <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-yellow-500">{t('settings.search.apiKeyRequired')}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {t('settings.search.apiKeyRequiredHint')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'knowledge-base' && (
              <div className="space-y-6 animate-in fade-in">
                <KnowledgeBaseSettings 
                  retrievalSettings={retrievalSettings}
                  onUpdateRetrievalSettings={(updates) => updateLocalConfig('retrievalSettings', updates)}
                />
              </div>
            )}

            {activeTab === 'proxy' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-lg font-semibold border-b pb-2">{t('settings.proxy.title')}</h3>
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 rounded-xl border bg-card">
                    <div className="space-y-1 flex-1">
                      <p className="font-medium text-sm">{t('settings.proxy.proxyMode')}</p>
                      <p className="text-xs text-muted-foreground">{t('settings.proxy.proxyHint')}</p>
                      
                    </div>
                    <Switch 
                      checked={proxy.enabled}
                      onChange={(e) => updateLocalConfig('proxy', { enabled: e.target.checked })}
                      className="ml-4"
                    />
                  </div>

                  {proxy.enabled && (
                    <div className="space-y-4 animate-in slide-in-from-top-2">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t('settings.proxy.cloudProxyUrl')}</label>
                        <input 
                          type="text" 
                          value={proxy.cloudUrl || ''}
                          onChange={(e) => updateLocalConfig('proxy', { cloudUrl: e.target.value })}
                          placeholder={`${window.location.origin}${getProxyApiUrl()}`}
                          className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                          {t('settings.proxy.cloudProxyHint')}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">{t('settings.proxy.accessCode')}</label>
                        <input 
                          type="password" 
                          value={proxy.accessCode || ''}
                          onChange={(e) => updateLocalConfig('proxy', { accessCode: e.target.value })}
                          placeholder="AUTH_SECRET"
                          className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm font-mono"
                        />
                        <p className="text-xs text-muted-foreground">
                          {t('settings.proxy.accessCodeHint')}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex gap-4">
                        <Shield className="w-6 h-6 text-green-500 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium">{t('settings.security.encryptionEnabled')}</p>
                          <p className="text-xs text-muted-foreground">{t('settings.security.encryptionHint')}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-lg font-semibold border-b pb-2">{t('settings.security.title')}</h3>
                <div className="space-y-4">
                   <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex gap-4">
                      <Shield className="w-6 h-6 text-green-500 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{t('settings.security.encryptionEnabled')}</p>
                        <p className="text-xs text-muted-foreground">{t('settings.security.encryptionHint')}</p>
                      </div>
                   </div>

                   <CloudSyncSettings
                     t={t}
                     cloudSync={cloudSync}
                     storeCloudSync={storeCloudSync}
                     updateLocalConfig={updateLocalConfig}
                     applyAllChanges={applyAllChanges}
                     handleManualSync={handleManualSync}
                     proxyStatus={proxyStatus}
                     setProxyStatus={setProxyStatus}
                     isTestingSync={isTestingSync}
                     setIsTestingSync={setIsTestingSync}
                     cloudSyncError={cloudSyncError}
                     setCloudSyncError={setCloudSyncError}
                   />
                   
                   <div className="space-y-2">
                    <label className="text-sm font-medium">{t('settings.security.persistence')}</label>
                    <div className="relative">
                      <button
                          type="button"
                          onClick={() => setOpenGeneralDropdown(openGeneralDropdown === 'persistence' ? null : 'persistence')}
                          className="w-full px-4 py-3 bg-accent rounded-xl border-none focus:ring-2 focus:ring-primary text-sm flex items-center justify-between hover:bg-accent/80 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <span className="truncate">
                              {(localConfig.persistenceMode || persistenceMode) === 'none' ? t('settings.security.persistenceNone') : 
                              (localConfig.persistenceMode || persistenceMode) === '1d' ? t('settings.security.persistence1d') :
                              (localConfig.persistenceMode || persistenceMode) === '5d' ? t('settings.security.persistence5d') :
                              (localConfig.persistenceMode || persistenceMode) === '10d' ? t('settings.security.persistence10d') :
                              (localConfig.persistenceMode || persistenceMode) === '30d' ? t('settings.security.persistence30d') : t('common.unknown')}
                            </span>
                          </div>
                          <ChevronDown className={cn("w-4 h-4 opacity-50 transition-transform duration-300 flex-shrink-0 ml-2", openGeneralDropdown === 'persistence' && "rotate-180")} />
                        </button>

                        {openGeneralDropdown === 'persistence' && (
                          <>
                            <div 
                              className="fixed inset-0 z-[80]" 
                              onClick={() => setOpenGeneralDropdown(null)}
                            />
                            <div className="absolute top-full left-0 mt-2 w-full bg-card border rounded-3xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-[100]">
                              <div className="p-2 border-b flex items-center justify-center bg-accent/20">
                                <span className="text-xs font-black text-primary uppercase tracking-widest">{t('settings.security.selectDuration')}</span>
                              </div>
                              <div className="max-h-[400px] overflow-y-auto p-1.5 custom-scrollbar space-y-1">
                                {[
                                  { value: 'none', label: t('settings.security.persistenceNone') },
                                  { value: '1d', label: t('settings.security.persistence1d') },
                                  { value: '5d', label: t('settings.security.persistence5d') },
                                  { value: '10d', label: t('settings.security.persistence10d') },
                                  { value: '30d', label: t('settings.security.persistence30d') }
                                ].map(option => {
                                  const isSelected = (localConfig.persistenceMode || persistenceMode) === option.value;
                                  return (
                                    <button
                                      key={option.value}
                                      type="button"
                                      onClick={() => {
                                        setLocalConfig(prev => ({ ...prev, persistenceMode: option.value }));
                                        setOpenGeneralDropdown(null);
                                      }}
                                      className={cn(
                                        "w-full text-left p-2 rounded-lg transition-all flex items-center justify-between group/item border border-transparent",
                                        isSelected 
                                          ? "bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20" 
                                          : "hover:bg-primary/5 hover:border-primary/20"
                                      )}
                                    >
                                      <span className="text-xs truncate">{option.label}</span>
                                      {isSelected && <Check className="w-3.5 h-3.5" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </>
                        )}
                    </div>
                    <p className="text-[10px] text-muted-foreground px-1">{t('settings.security.persistenceHint')}</p>
                  </div>

                   <div className="grid grid-cols-1 gap-3">
                      <button 
                        onClick={handleExportBackup}
                        className="w-full px-4 py-3 bg-accent hover:bg-accent/80 rounded-xl text-sm font-medium transition-colors"
                      >
                        {t('settings.security.exportBackup')}
                      </button>
                      <button 
                        onClick={handleImportBackup}
                        className="w-full px-4 py-3 bg-accent hover:bg-accent/80 rounded-xl text-sm font-medium transition-colors"
                      >
                        {t('settings.security.importBackup')}
                      </button>
                      <button 
                        onClick={handleSignOut}
                        className="w-full px-4 py-3 border border-destructive/30 text-destructive hover:bg-destructive/10 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <LogOut className="w-4 h-4" /> {t('settings.security.signOut')}
                      </button>
                      <button 
                        onClick={handleClearData}
                        className="w-full px-4 py-3 border border-destructive/30 text-destructive hover:bg-destructive/10 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" /> {t('settings.security.clearData')}
                      </button>
                   </div>
                </div>
              </div>
            )}

            {activeTab === 'logs' && (
              <div className="flex-1 min-h-0 animate-in fade-in">
                <SystemLogs 
                  searchQuery={logSearchQuery} 
                  scrollParent={null}
                />
              </div>
            )}

            {activeTab === 'help' && (
              <div className="h-full overflow-y-auto custom-scrollbar animate-in fade-in">
                <HelpGuide />
              </div>
            )}

            {activeTab === 'general' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-lg font-semibold border-b pb-2">{t('settings.general.title')}</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t('settings.general.language')}</label>
                    {renderGeneralSelector(
                      [
                        { value: 'zh-CN', label: '简体中文' },
                        { value: 'zh-TW', label: '繁體中文' },
                        { value: 'en-US', label: 'English' },
                        { value: 'ja-JP', label: '日本語' },
                        { value: 'ko-KR', label: '한국어' }
                      ],
                      general.language,
                      (value) => updateLocalConfig('general', { language: value }),
                      t('settings.general.selectLanguage')
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t('settings.general.theme')}</label>
                    {renderGeneralSelector(
                      [
                        { value: 'system', label: t('settings.general.systemTheme') },
                        { value: 'light', label: t('settings.general.lightTheme') },
                        { value: 'dark', label: t('settings.general.darkTheme') }
                      ],
                      general.theme,
                      (value) => updateLocalConfig('general', { theme: value }),
                      t('settings.general.selectTheme')
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'presets' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-lg font-semibold border-b pb-2">{t('settings.presets.title')}</h3>
                <div className="space-y-4">
                  {[
                    { key: 'chat', label: t('settings.presets.chatModel') },
                    { key: 'naming', label: t('settings.presets.namingModel') },
                    { key: 'search', label: t('settings.presets.searchModel') },
                    { key: 'compression', label: t('settings.presets.compressionModel') },
                    { key: 'ocr', label: t('settings.presets.ocrModel') }
                  ].map(field => (
                    <div key={field.key} className="space-y-2">
                      <label className="text-sm font-medium">{field.label}</label>
                      <ModelSelector
                        label={field.label}
                        value={defaultModels[field.key]}
                        onChange={(modelId) => updateLocalConfig('defaultModels', { [field.key]: modelId })}
                        providers={providers}
                        type={field.key}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'conversation' && (
              <ConversationSettings
                t={t}
                conversationPresets={conversationPresets}
                conversationSettings={conversationSettings}
                updateLocalConfig={updateLocalConfig}
              />
            )}
          </div>
        </div>

        <div className="p-4 border-t bg-accent/10 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-6 py-2 rounded-xl text-sm font-medium hover:bg-accent transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button 
            onClick={handleSaveOnly}
            className="px-6 py-2 bg-accent text-accent-foreground rounded-xl text-sm font-medium hover:bg-accent/80 transition-all flex items-center justify-center"
          >
            {t('common.save')}
          </button>
          <button 
            onClick={handleApply}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 shadow-lg shadow-primary/20 transition-all flex items-center justify-center"
          >
            {t('settings.footer.saveAndApply')}
          </button>
        </div>
      </div>

      {editingModel && (
        <ModelEditor
          t={t}
          providers={providers}
          setEditingProvider={setEditingProvider}
          editingModel={editingModel}
          setEditingModel={setEditingModel}
          updateLocalConfig={updateLocalConfig}
        />
      )}
    </div>
  );
};

export default SettingsModal;
