import React from 'react';
import { RotateCcw, Info } from 'lucide-react';
import Switch from '../ui/Switch';

const ConversationSettings = ({ t, conversationPresets, conversationSettings, updateLocalConfig }) => {
  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="space-y-6">
        <h3 className="text-lg font-semibold border-b pb-2">{t('settings.conversation.newConversationPresets')}</h3>

        <div className="space-y-2">
          <label className="text-sm font-medium">{t('settings.conversation.prompt')}</label>
          <textarea
            value={conversationPresets.systemPrompt}
            onChange={(e) => updateLocalConfig('conversationPresets', { systemPrompt: e.target.value })}
            placeholder={t('settings.conversation.promptPlaceholder')}
            className="w-full px-4 py-3 bg-accent/50 rounded-xl border border-border/50 focus:ring-2 focus:ring-primary focus:border-primary text-sm min-h-[100px] resize-none"
          />
          <button
            onClick={() => updateLocalConfig('conversationPresets', {
              systemPrompt: '',
              contextLimit: null,
              temperature: null,
              topP: null,
              topK: null,
              frequencyPenalty: null,
              presencePenalty: null,
              maxTokens: null,
              stream: true
            })}
            className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            {t('settings.conversation.resetToDefault')}
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">{t('settings.conversation.contextLimit')}</label>
            <Info className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="65"
              step="1"
              value={conversationPresets.contextLimit ?? 65}
              onChange={(e) => {
                const numValue = parseInt(e.target.value);
                updateLocalConfig('conversationPresets', { contextLimit: numValue === 65 ? null : numValue });
              }}
              className="flex-1 h-2 bg-accent/50 rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <span className="text-sm font-medium min-w-[60px] text-right">
              {conversationPresets.contextLimit === null ? t('settings.conversation.unlimited') : conversationPresets.contextLimit}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{t('settings.conversation.contextLimitHint')}</p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">{t('settings.conversation.temperature')}</label>
            <Info className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="-0.1"
              max="2"
              step="0.1"
              value={conversationPresets.temperature ?? -0.1}
              onChange={(e) => {
                const numValue = parseFloat(e.target.value);
                updateLocalConfig('conversationPresets', { temperature: numValue < 0 ? null : numValue });
              }}
              className="flex-1 h-2 bg-accent/50 rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <span className="text-sm font-medium min-w-[60px] text-right">
              {conversationPresets.temperature === null ? t('settings.conversation.notSet') : conversationPresets.temperature.toFixed(1)}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">{t('settings.conversation.topP')}</label>
            <Info className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="-0.05"
              max="1"
              step="0.05"
              value={conversationPresets.topP ?? -0.05}
              onChange={(e) => {
                const numValue = parseFloat(e.target.value);
                updateLocalConfig('conversationPresets', { topP: numValue < 0 ? null : numValue });
              }}
              className="flex-1 h-2 bg-accent/50 rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <span className="text-sm font-medium min-w-[60px] text-right">
              {conversationPresets.topP === null ? t('settings.conversation.notSet') : conversationPresets.topP.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between py-3">
          <label className="text-sm font-medium">{t('settings.conversation.streaming')}</label>
          <Switch
            checked={conversationPresets.stream}
            onChange={(e) => updateLocalConfig('conversationPresets', { stream: e.target.checked })}
          />
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-lg font-semibold border-b pb-2">{t('settings.conversation.conversationSettings')}</h3>

        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t('settings.conversation.display')}</h4>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.showWordCount')}</label>
            <Switch
              checked={conversationSettings.display.showWordCount}
              onChange={(e) => updateLocalConfig('conversationSettings', { display: { ...conversationSettings.display, showWordCount: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.showTokenCount')}</label>
            <Switch
              checked={conversationSettings.display.showTokenCount}
              onChange={(e) => updateLocalConfig('conversationSettings', { display: { ...conversationSettings.display, showTokenCount: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.showModelName')}</label>
            <Switch
              checked={conversationSettings.display.showModelName}
              onChange={(e) => updateLocalConfig('conversationSettings', { display: { ...conversationSettings.display, showModelName: e.target.checked } })}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t('settings.conversation.features')}</h4>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.autoCollapseCode')}</label>
            <Switch
              checked={conversationSettings.features.autoCollapseCode}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, autoCollapseCode: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.autoGenerateTitle')}</label>
            <Switch
              checked={conversationSettings.features.autoGenerateTitle}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, autoGenerateTitle: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.spellCheck')}</label>
            <Switch
              checked={conversationSettings.features.spellCheck}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, spellCheck: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.markdownRender')}</label>
            <Switch
              checked={conversationSettings.features.markdownRender}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, markdownRender: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="space-y-0.5">
              <label className="text-sm">{t('settings.conversation.latexRender')}</label>
            </div>
            <Switch
              checked={conversationSettings.features.latexRender}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, latexRender: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <label className="text-sm">{t('settings.conversation.mermaidRender')}</label>
            <Switch
              checked={conversationSettings.features.mermaidRender}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, mermaidRender: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="space-y-0.5">
              <label className="text-sm">{t('settings.conversation.autoPreviewArtifacts')}</label>
              <p className="text-xs text-muted-foreground">{t('settings.conversation.autoPreviewHint')}</p>
            </div>
            <Switch
              checked={conversationSettings.features.autoPreviewArtifacts}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, autoPreviewArtifacts: e.target.checked } })}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="space-y-0.5">
              <label className="text-sm">{t('settings.conversation.pasteAsFile')}</label>
              <p className="text-xs text-muted-foreground">{t('settings.conversation.pasteAsFileHint')}</p>
            </div>
            <Switch
              checked={conversationSettings.features.pasteAsFile}
              onChange={(e) => updateLocalConfig('conversationSettings', { features: { ...conversationSettings.features, pasteAsFile: e.target.checked } })}
            />
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold mb-3">{t('compression.autoCompression')}</h4>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium">{t('compression.autoCompression')}</p>
              <p className="text-xs text-muted-foreground">{t('compression.autoCompressionHint')}</p>
            </div>
            <Switch
              checked={conversationSettings.compression.autoCompress}
              onChange={(e) => updateLocalConfig('conversationSettings', { compression: { ...conversationSettings.compression, autoCompress: e.target.checked } })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t('compression.autoCompressionThreshold')}</label>
            <p className="text-xs text-muted-foreground mb-2">{t('compression.autoCompressionThresholdHint')}</p>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="10"
                max="200"
                step="10"
                value={conversationSettings.compression.autoCompressThreshold}
                onChange={(e) => updateLocalConfig('conversationSettings', { compression: { ...conversationSettings.compression, autoCompressThreshold: parseInt(e.target.value) } })}
                className="flex-1 h-2 bg-accent rounded-lg appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, hsl(var(--primary)) 0%, hsl(var(--primary)) ${((conversationSettings.compression.autoCompressThreshold - 10) / 190) * 100}%, hsl(var(--accent)) ${((conversationSettings.compression.autoCompressThreshold - 10) / 190) * 100}%, hsl(var(--accent)) 100%)`
                }}
              />
              <span className="text-sm font-mono min-w-[80px] text-right">{conversationSettings.compression.autoCompressThreshold} {t('compression.messages')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConversationSettings;
