import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

if (typeof window !== 'undefined') {
  window.clipmind = {
    // Events
    onNewClip: (callback) => listen('new-clip', (event) => {
      const { text, source_app } = event.payload;
      callback(text, source_app);
    }),
    onQuickPasteReset: (callback) => listen('quick-paste-reset', () => callback()),
    onShouldSetupOllama: (callback) => listen('should-setup-ollama', () => callback()),
    onOllamaSetupProgress: (callback) => listen('ollama-setup-progress', (event) => callback(event.payload)),

    // System commands
    hideQuickPaste: () => invoke('hide_quickpaste'),
    writeClipboard: (text) => invoke('write_clipboard', { text }),
    pasteClip: (text) => invoke('paste_clip', { text }),
    setupOllama: () => invoke('setup_ollama'),

    // Database commands
    insertClip: (data) => invoke('insert_clip', { data }),
    getAllClips: () => invoke('get_all_clips'),
    searchClips: (query) => invoke('search_clips', { query }),
    getClipsByCategory: (category) => invoke('get_clips_by_category', { category }),
    togglePin: (id) => invoke('toggle_pin', { id }),
    deleteClip: (id) => invoke('delete_clip', { id }),
    clearAll: () => invoke('clear_all'),
    updateClipAI: (id, data) => invoke('update_clip_ai', { id, summary: data.summary, aiTags: data.ai_tags }),
    getStats: () => invoke('get_stats'),

    // Collections
    getAllCollections: () => invoke('get_all_collections'),
    insertCollection: (data) => invoke('insert_collection', { data }),
    deleteCollection: (id) => invoke('delete_collection', { id }),
    addClipToCollection: (clipId, collectionId) => invoke('add_clip_to_collection', { clipId, collectionId }),
    removeClipFromCollection: (clipId, collectionId) => invoke('remove_clip_from_collection', { clipId, collectionId }),
    getClipsInCollection: (collectionId) => invoke('get_clips_in_collection', { collectionId }),
  };
}
