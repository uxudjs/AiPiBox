import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SettingsModal from './SettingsModal';
import { syncService } from '../../services/syncService';

const config = vi.hoisted(() => ({
  providers: [{ id: 'openai', name: 'Provider A', apiKey: '', baseUrl: '',
    models: [{ id: 'existing', name: 'Existing model', selected: false }] }],
  proxy: { enabled: false },
  cloudSync: { enabled: false },
  conversationPresets: { systemPrompt: 'Initial', temperature: 0.8, topP: null, contextLimit: null, stream: true },
  conversationSettings: { display: {}, features: {}, compression: { autoCompressThreshold: 40 } },
  updateProvider: vi.fn(), updateProxy: vi.fn(), updateGeneral: vi.fn(), updateDefaultModels: vi.fn(),
  updateSearchSettings: vi.fn(), updateConversationPresets: vi.fn(), updateConversationSettings: vi.fn(),
  updateCloudSync: vi.fn(), saveConfig: vi.fn(),
}));

vi.mock('../../i18n', () => ({ useTranslation: () => ({ t: key => key }) }));
vi.mock('../../store/useConfigStore', () => ({ useConfigStore: () => config, ALIYUN_REGIONS: {} }));
vi.mock('../../store/useAuthStore', () => ({ useAuthStore: () => ({}) }));
vi.mock('../../store/useKnowledgeBaseStore', () => ({
  useKnowledgeBaseStore: () => ({ updateRetrievalSettings: vi.fn() }),
}));
vi.mock('../../services/syncService', () => ({
  syncService: {
    checkProxyHealth: vi.fn().mockResolvedValue(false),
    getProxyStatus: () => ({ isAvailable: false }),
    debouncedSync: vi.fn(),
  },
}));
vi.mock('../../services/aiService', () => ({}));
vi.mock('../../services/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('../../db', () => ({}));
vi.mock('./KnowledgeBaseSettings', () => ({ default: () => null }));
vi.mock('./ModelSelector', () => ({ default: () => null }));
vi.mock('./SystemLogs', () => ({ default: () => null }));
vi.mock('./HelpGuide', () => ({ default: () => null }));
vi.mock('../sync/SyncStatusIndicator', () => ({ default: () => null }));

describe('SettingsModal', () => {
  let container, root, onClose;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    onClose = vi.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  function open(tab = 'llm') {
    act(() => root.render(<SettingsModal isOpen onClose={onClose} initialTab={tab} />));
  }

  function button(text) {
    const match = [...container.querySelectorAll('button')].find(b => b.textContent.includes(text));
    expect(match, text).toBeDefined();
    return match;
  }

  function click(text) {
    act(() => button(text).click());
  }

  function type(input, value) {
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  async function apply() {
    await act(async () => button('settings.footer.saveAndApply').click());
    expect(config.saveConfig).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  }

  it('keeps provider changes local and disables network actions without a key', () => {
    open();
    click('Provider A');
    expect(button('settings.llm.fetchModels').disabled).toBe(true);
    expect(button('settings.llm.testConnection').disabled).toBe(true);
    type(container.querySelector('input[type=password]'), 'draft');
    expect(button('settings.llm.fetchModels').disabled).toBe(false);
    click('settings.llm.backToList');
    click('Provider A');
    expect(container.querySelector('input[type=password]').value).toBe('draft');
    click('common.cancel');
    expect(config.providers[0].apiKey).toBe('');
    expect(config.updateProvider).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('filters models and keeps selection after navigating back to the list', async () => {
    open();
    click('Provider A');
    const search = container.querySelector('[placeholder="settings.llm.searchModel"]');
    type(search, 'absent');
    expect(container.textContent).toContain('sidebar.noMatches');
    type(search, 'EXISTING');
    act(() => container.querySelector('input[type=checkbox]').click());
    click('settings.llm.backToList');
    click('Provider A');
    expect(container.querySelector('[placeholder="settings.llm.searchModel"]').value).toBe('');
    expect(container.querySelector('input[type=checkbox]').checked).toBe(true);
    await apply();
    expect(config.updateProvider.mock.calls[0][1].models[0].selected).toBe(true);
    expect(config.providers[0].models[0].selected).toBe(false);
  });

  it('rejects missing and duplicate model IDs and applies numeric token limits', async () => {
    open();
    click('Provider A');
    click('settings.llm.newModel');
    click('common.create');
    expect(window.alert).toHaveBeenLastCalledWith('model.fillRequired');
    const id = container.querySelector('[placeholder="model.modelIdPlaceholder"]');
    type(id, 'existing');
    type(container.querySelector('[placeholder="model.displayNamePlaceholder"]'), 'My model');
    click('common.create');
    expect(window.alert).toHaveBeenLastCalledWith('model.idExists');
    type(id, 'new-id');
    const limit = container.querySelector('[placeholder="model.defaultUnlimited"]');
    type(limit, '16384');
    expect(limit.value).toBe('16,384');
    click('common.create');
    expect(container.textContent).toContain('My model');
    expect(config.updateProvider).not.toHaveBeenCalled();
    await apply();
    expect(config.updateProvider.mock.calls[0][1].models).toEqual([
      config.providers[0].models[0],
      expect.objectContaining({ id: 'new-id', name: 'My model', contextWindow: 16384, selected: false }),
    ]);
  });

  it('shows an offline sync warning and trims the server URL before applying', async () => {
    open('security');
    await act(async () => container.querySelector('input[type=checkbox]').click());
    expect(syncService.checkProxyHealth).toHaveBeenCalledOnce();
    expect(container.textContent).toContain('settings.security.syncServerNotAvailable');
    const url = container.querySelector('input[type=text]');
    type(url, ' https://sync.example.test/api/// ');
    act(() => url.dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    expect(config.updateCloudSync).not.toHaveBeenCalled();
    await apply();
    expect(config.updateCloudSync).toHaveBeenCalledWith({ enabled: true, apiUrl: 'https://sync.example.test/api' });
  });

  it('resets conversation defaults without mutating the saved presets', async () => {
    open('conversation');
    click('settings.conversation.resetToDefault');
    expect(container.querySelector('textarea').value).toBe('');
    expect(config.conversationPresets.systemPrompt).toBe('Initial');
    await apply();
    expect(config.updateConversationPresets).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: '', temperature: null, stream: true,
    }));
  });
});
