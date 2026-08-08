const allowedTags = new Set(["h1", "h2", "h3", "p", "strong", "em", "code", "pre", "blockquote", "ol", "ul", "li", "a", "img", "br"]);

const safeUrl = (value, image = false) => {
  if (!value) return "";
  if (value.startsWith("/") || value.startsWith("#")) return value;
  try {
    const parsed = new URL(value);
    return ["https:", ...(process.env.NODE_ENV !== "production" ? ["http:"] : [])].includes(parsed.protocol) ? value : "";
  } catch (_) { return image ? "" : value.startsWith("mailto:") ? value : ""; }
};

module.exports = (html = "") => String(html)
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/<(script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
  .replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (whole, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();
    if (!allowedTags.has(tag)) return "";
    if (whole.startsWith("</")) return `</${tag}>`;
    const attrs = [];
    rawAttrs.replace(/([a-zA-Z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, name, a, b) => {
      const key = name.toLowerCase();
      const value = a ?? b ?? "";
      if (key.startsWith("on") || key === "style") return "";
      if (tag === "a" && key === "href") { const url = safeUrl(value); if (url) attrs.push(`href="${url.replace(/"/g, "&quot;")}"`); }
      if (tag === "a" && ["title", "rel"].includes(key)) attrs.push(`${key}="${value.replace(/"/g, "&quot;")}"`);
      if (tag === "img" && key === "src") { const url = safeUrl(value, true); if (url) attrs.push(`src="${url.replace(/"/g, "&quot;")}"`); }
      if (tag === "img" && ["alt", "title", "width", "height"].includes(key)) attrs.push(`${key}="${value.replace(/"/g, "&quot;")}"`);
      if (["h1", "h2", "h3"].includes(tag) && key === "id" && /^[A-Za-z][\w-]*$/.test(value)) attrs.push(`id="${value}"`);
      return "";
    });
    if (tag === "a" && !attrs.some((a) => a.startsWith("rel="))) attrs.push('rel="noopener noreferrer"');
    return `<${tag}${attrs.length ? ` ${attrs.join(" ")}` : ""}>`;
  });
