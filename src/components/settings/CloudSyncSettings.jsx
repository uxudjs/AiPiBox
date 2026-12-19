import React from 'react';
import { RefreshCw, Activity } from 'lucide-react';
import { cn } from '../../utils/cn';
import { getSyncApiUrl } from '../../utils/envDetect';
import { syncService } from '../../services/syncService';
import Switch from '../ui/Switch';
import SyncStatusIndicator from '../sync/SyncStatusIndicator';

const CloudSyncSettings = ({
  t, cloudSync, storeCloudSync, updateLocalConfig, applyAllChanges, handleManualSync,
  proxyStatus, setProxyStatus, isTestingSync, setIsTestingSync, cloudSyncError, setCloudSyncError,
}) => {
  return (
    <>
      <div className="flex items-center justify-between p-4 rounded-xl border bg-card">
        <div className="flex-1">
          <p className="font-medium text-sm">{t('settings.security.cloudSync')}</p>
          <p className="text-xs text-muted-foreground">{t('settings.security.cloudSyncHint')}</p>

          {cloudSync?.enabled && (
            <div className="mt-2 flex items-center gap-2 text-xs">
              {proxyStatus.isAvailable ? (
                <>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-green-600 dark:text-green-400">
                    {t('settings.security.syncServerOnline')}
                  </span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 bg-red-500 rounded-full" />
                  <span className="text-red-600 dark:text-red-400">
                    {t('settings.security.syncServerOffline')}
                  </span>
                </>
              )}
            </div>
          )}

          {cloudSyncError && (
            <div className="mt-2 p-2 rounded bg-red-500/10 border border-red-500/20">
              <p className="text-xs text-red-600 dark:text-red-400">{cloudSyncError}</p>
            </div>
          )}
        </div>
        <Switch
          checked={cloudSync?.enabled ?? false}
          onChange={async (e) => {
            const enabled = e.target.checked;
            setCloudSyncError(null);
            updateLocalConfig('cloudSync', { enabled });

            if (enabled) {
              syncService.checkProxyHealth().then(isHealthy => {
                setProxyStatus(syncService.getProxyStatus());
                if (!isHealthy) {
                  setCloudSyncError(t('settings.security.syncServerNotAvailable'));
                }
              });
            }
          }}
          className="ml-4"
        />
      </div>

      {cloudSync?.enabled && (
        <div className="space-y-4 mt-4 p-4 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-200 dark:border-blue-800 animate-in slide-in-from-top-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">{t('settings.security.syncApiUrl')}</label>
              <button
                onClick={async () => {
                  setIsTestingSync(true);
                  setCloudSyncError(null);
                  const success = await applyAllChanges();
                  if (success) {
                    const isHealthy = await syncService.checkProxyHealth(true);
                    setProxyStatus(syncService.getProxyStatus());
                    if (!isHealthy) {
                      setCloudSyncError(t('settings.security.syncServerNotAvailable'));
                    } else {
                      alert(t('settings.security.syncServerOnline'));
                    }
                  }
                  setIsTestingSync(false);
                }}
                disabled={isTestingSync}
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                {isTestingSync ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Activity className="w-3 h-3" />}
                {t('settings.llm.testConnection')}
              </button>
            </div>
            <input
              type="text"
              value={cloudSync.apiUrl || ''}
              onChange={(e) => {
                updateLocalConfig('cloudSync', { apiUrl: e.target.value });
                if (cloudSyncError) setCloudSyncError(null);
              }}
              onBlur={(e) => {
                const cleanedUrl = e.target.value.trim().replace(/\/+$/, '');
                updateLocalConfig('cloudSync', { apiUrl: cleanedUrl });
              }}
              placeholder={`${window.location.origin}${getSyncApiUrl()}`}
              className="w-full px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-primary text-sm"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('settings.security.syncApiUrlHint')}
            </p>
          </div>

          <div className="flex items-start justify-between">
            <div>
              <label className="text-sm font-medium">{t('settings.security.syncImages')}</label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {t('settings.security.syncImagesHint')}
              </p>
            </div>
            <Switch
              checked={cloudSync.syncImages ?? false}
              onChange={(e) => {
                if (!e.target.checked) {
                  if (confirm(t('settings.security.syncImagesOffConfirm'))) {
                    updateLocalConfig('cloudSync', { syncImages: false });
                  }
                } else {
                  updateLocalConfig('cloudSync', { syncImages: true });
                }
              }}
              className="ml-4"
            />
          </div>

          <div className="flex items-start justify-between">
            <div>
              <label className="text-sm font-medium">{t('settings.security.autoSync')}</label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {t('settings.security.autoSyncHint')}
              </p>
            </div>
            <Switch
              checked={cloudSync.autoSync ?? true}
              onChange={(e) => updateLocalConfig('cloudSync', { autoSync: e.target.checked })}
              className="ml-4"
            />
          </div>

          <SyncStatusIndicator />

          <button
            onClick={handleManualSync}
            disabled={storeCloudSync?.syncStatus === 'syncing' || !cloudSync?.enabled}
            className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm font-medium transition-colors"
          >
            <RefreshCw className={cn(
              "w-4 h-4",
              storeCloudSync?.syncStatus === 'syncing' && "animate-spin"
            )} />
            {t('settings.security.syncNow')}
          </button>
        </div>
      )}
    </>
  );
};

export default CloudSyncSettings;
