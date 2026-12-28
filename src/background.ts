const host = 'https://chatgpt.com/*'
const id = 'seaglass-site'
async function show(tab: chrome.tabs.Tab) {
  if (!tab.id) return
  if (!tab.url?.startsWith('https://chatgpt.com/')) {
    await chrome.tabs.create({ url: chrome.runtime.getURL('studio.html') })
    return
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] })
    await chrome.tabs.sendMessage(tab.id, { type: 'seaglass-open' })
  } catch {
    await chrome.tabs.create({ url: chrome.runtime.getURL('studio.html#help') })
  }
}
chrome.action.onClicked.addListener(show)
async function register() {
  const allowed = await chrome.permissions.contains({ origins: [host] })
  const active = (await chrome.scripting.getRegisteredContentScripts({ ids: [id] })).length
  if (!active && allowed)
    await chrome.scripting.registerContentScripts([
      { id, matches: [host], js: ['content.js'], runAt: 'document_idle', persistAcrossSessions: true },
    ])
  if (active && !allowed) await chrome.scripting.unregisterContentScripts({ ids: [id] })
}
chrome.runtime.onInstalled.addListener(() => void register())
chrome.runtime.onStartup.addListener(() => void register())
chrome.permissions.onAdded.addListener(() => void register())
chrome.permissions.onRemoved.addListener((m) => {
  void register()
  if (m.origins?.includes(host))
    void chrome.tabs.query({}).then((tabs) => {
      for (const t of tabs) if (t.id) void chrome.tabs.sendMessage(t.id, { type: 'revoke' }).catch(() => {})
    })
})
chrome.runtime.onMessage.addListener((m, s, send) => {
  if (s.id !== chrome.runtime.id) return
  if (m.type === 'newstudio') {
    chrome.tabs.create({ url: chrome.runtime.getURL('studio.html#help') })
    send(true)
  }
})
