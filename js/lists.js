const wordCache = new Map();

export function prettifyName(file) {
  const base = file.replace(/\.txt$/i, "").replace(/_+/g, " ").trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function createListLoader(config, getLanguage) {
  function detectRepo() {
    if (config.owner && config.repo) return { owner: config.owner, repo: config.repo };
    const host = location.hostname;
    if (host.endsWith(".github.io")) {
      const owner = host.split(".")[0];
      const repo = location.pathname.split("/").filter(Boolean)[0] || `${owner}.github.io`;
      return { owner, repo };
    }
    return null;
  }
  async function loadListsFromApi() {
    const info = detectRepo();
    if (!info) throw new Error("GitHub repository not detected");
    let url = `https://api.github.com/repos/${info.owner}/${info.repo}/contents/${config.listsDir}`;
    if (config.branch) url += `?ref=${encodeURIComponent(config.branch)}`;
    const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub API: ${res.status}`);
    const items = await res.json();
    return items.filter((i) => i.type === "file" && /\.txt$/i.test(i.name))
      .sort((a, b) => a.name.localeCompare(b.name, getLanguage(), { numeric: true }))
      .map((i) => ({ file: i.name, name: prettifyName(i.name) }));
  }
  async function loadListsFromIndex() {
    const res = await fetch(`${config.listsDir}/index.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error("index.json not found");
    const data = await res.json();
    return data.map((e) => typeof e === "string"
      ? { file: e, name: prettifyName(e) }
      : { file: e.file, name: e.name || prettifyName(e.file) });
  }
  async function loadLists() {
    try {
      const lists = await loadListsFromIndex();
      if (lists.length) return lists;
      throw new Error("No list found in index.json");
    } catch (err) {
      console.warn("index.json unavailable, trying GitHub API:", err.message);
      return loadListsFromApi();
    }
  }
  async function loadWords(file) {
    if (wordCache.has(file)) return wordCache.get(file);
    const res = await fetch(`${config.listsDir}/${encodeURIComponent(file)}`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Unable to load ${file}`);
    const text = await res.text();
    const words = [...new Set(text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#")))];
    wordCache.set(file, words);
    return words;
  }
  async function loadWordsFromFiles(files) {
    const results = await Promise.all(files.map(loadWords));
    return [...new Set(results.flat())];
  }
  return { loadLists, loadWordsFromFiles };
}
