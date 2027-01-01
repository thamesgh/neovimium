chrome.runtime.onMessage.addListener(({ href }, sender) => {
  if (!sender.tab || !/^(https?:|file:)/i.test(href)) return
  chrome.tabs.create({ url: href, active: false, openerTabId: sender.tab.id })
})
