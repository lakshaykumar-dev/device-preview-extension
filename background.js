const viewer = chrome.runtime.getURL('viewer.html');
const dropRule = (tabId) => chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [tabId * 2, tabId * 2 + 1] });

// Icon toggles preview in the same tab: site -> viewer, viewer -> back to the page it was showing.
chrome.action.onClicked.addListener((tab) => {
  const url = tab.url || '';
  if (url.startsWith(viewer)) {
    const back = new URL(url).searchParams.get('u');
    if (back) chrome.tabs.update(tab.id, { url: back });
  } else if (/^https?:/.test(url)) {
    chrome.tabs.update(tab.id, { url: viewer + '?u=' + encodeURIComponent(url) });
  }
});

// The viewer adds a header-stripping rule for its tab; drop it once the tab leaves the viewer or closes.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.url && !info.url.startsWith(viewer)) dropRule(tabId);
});
chrome.tabs.onRemoved.addListener(dropRule);
