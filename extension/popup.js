// Cite It: builds an MLA-style citation for AI use. No network requests, nothing leaves the popup.
const $ = s => document.querySelector(s);
const out = $('#out'), tool = $('#tool'), prompt = $('#prompt'), levels = [...document.querySelectorAll('.levels button')];
let level = 2;

function today() {
  const d = new Date(), m = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
  return `${d.getDate()} ${m[d.getMonth()]} ${d.getFullYear()}`;
}

function render() {
  const o = tool.selectedOptions[0], asked = prompt.value.trim() || prompt.placeholder;
  if (level === 1) {
    out.textContent = 'Level 1 is help with research and brainstorming, like a search engine. It usually needs no citation, but be ready to say how you used it. If you quote what it said, cite it like Level 2.';
  } else {
    const use = level === 2 ? 'Used to revise my own writing.' : 'Used to generate content, with teacher permission.';
    out.textContent = `“${asked}” prompt. ${o.value}, ${o.dataset.co}, ${today()}, ${o.dataset.url}. AI Level ${level}: ${use}`;
  }
  levels.forEach(b => { const on = +b.dataset.l === level; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  if (globalThis.chrome && chrome.storage) chrome.storage.local.set({ level, tool: tool.selectedIndex });
}

levels.forEach(b => b.addEventListener('click', () => { level = +b.dataset.l; render(); }));
tool.addEventListener('change', render);
prompt.addEventListener('input', render);
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(out.textContent); $('#copy').textContent = 'Copied'; }
  catch (e) { $('#copy').textContent = 'Select the text and copy it'; }
  setTimeout(() => { $('#copy').textContent = 'Copy citation'; }, 1400);
});

if (globalThis.chrome && chrome.storage) {
  chrome.storage.local.get(['level', 'tool'], s => { if (s.level) level = s.level; if (s.tool != null) tool.selectedIndex = s.tool; render(); });
} else render();
