const stripHtml = (value = "") => String(value).replace(/<[^>]*>/g, " ");

const wordsFrom = (value = "") => stripHtml(value).trim().split(/\s+/).filter(Boolean);

const countWords = (value = "") => wordsFrom(value).length;

const calculateReadingTime = (value = "") => Math.max(1, Math.ceil(countWords(value) / 200));

const escapeRegExp = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const keywordDensity = (content = "", keyword = "") => {
  const words = wordsFrom(content);

  if (!keyword || words.length === 0) {
    return {
      keyword: keyword || "",
      occurrences: 0,
      wordCount: words.length,
      density: 0
    };
  }

  const matches = stripHtml(content).match(new RegExp(`\\b${escapeRegExp(keyword)}\\b`, "gi")) || [];

  return {
    keyword,
    occurrences: matches.length,
    wordCount: words.length,
    density: Number(((matches.length / words.length) * 100).toFixed(2))
  };
};

const h1ContainsKeyword = (content = "", keyword = "", title = "") => {
  if (!keyword) {
    return false;
  }

  const h1Matches = [...String(content).matchAll(/<h1[^>]*>(.*?)<\/h1>/gis)].map((match) => stripHtml(match[1]));
  const candidates = h1Matches.length > 0 ? h1Matches : [title];

  return candidates.some((candidate) => candidate.toLowerCase().includes(keyword.toLowerCase()));
};

const imagesMissingAlt = (content = "") => {
  const images = [...String(content).matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);

  return images.filter((image) => !/\balt\s*=\s*["'][^"']+["']/i.test(image)).length;
};

const hasInternalLink = (content = "") => /<a\b[^>]+href\s*=\s*["'](\/(?!\/)|#|https?:\/\/(?:www\.)?soliditylabs\.)/i.test(content);

const buildSeoWarnings = (post) => {
  const warnings = [];
  const content = post.contentHtml || post.content || "";
  const metaTitle = post.metaTitle || post.seoTitle || "";
  const metaDescription = post.metaDescription || post.seoDescription || "";
  const focusKeyword = post.focusKeyword || "";
  const faqItems = Array.isArray(post.faqItems) ? post.faqItems : [];

  if (!metaTitle) {
    warnings.push({ code: "missing_meta_title", message: "Meta title is missing." });
  }

  if (metaTitle.length > 60) {
    warnings.push({ code: "meta_title_too_long", message: "Meta title is over 60 characters." });
  }

  if (!metaDescription) {
    warnings.push({ code: "missing_meta_description", message: "Meta description is missing." });
  }

  if (metaDescription.length > 160) {
    warnings.push({ code: "meta_description_too_long", message: "Meta description is over 160 characters." });
  }

  if (focusKeyword && !h1ContainsKeyword(content, focusKeyword, post.title)) {
    warnings.push({ code: "h1_missing_focus_keyword", message: "H1 does not contain the focus keyword." });
  }

  if (!post.featuredImageAlt && !post.coverImageAlt) {
    warnings.push({ code: "featured_image_missing_alt", message: "Featured image alt text is missing." });
  }

  const missingAltCount = imagesMissingAlt(content);
  if (missingAltCount > 0) {
    warnings.push({ code: "images_missing_alt", message: `${missingAltCount} content image(s) are missing alt text.` });
  }

  if (!hasInternalLink(content)) {
    warnings.push({ code: "no_internal_links", message: "Post does not include an internal link." });
  }

  if (faqItems.length < 5) {
    warnings.push({ code: "faq_minimum_not_met", message: "FAQ block has fewer than five question-answer pairs." });
  }

  if (!post.quickAnswerText) {
    warnings.push({ code: "missing_quick_answer", message: "Featured snippet / AI answer is missing." });
  }

  return warnings;
};

const extractTableOfContents = (content = "") => {
  return [...String(content).matchAll(/<h([23])[^>]*?(?:id=["']([^"']+)["'])?[^>]*>(.*?)<\/h[23]>/gis)].map((match) => {
    const text = stripHtml(match[3]).trim();
    const anchor = match[2] || text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    return {
      level: Number(match[1]),
      text,
      anchor
    };
  });
};

const buildStructuredData = (post) => {
  const url = post.canonicalUrl || "";
  const faqItems = Array.isArray(post.faqItems) ? post.faqItems.filter((item) => item.question && item.answer) : [];
  const definitions = Array.isArray(post.definitionBlocks) ? post.definitionBlocks.filter((item) => item.term && item.definition) : [];

  return {
    article: {
      "@context": "https://schema.org",
      "@type": post.schemaType || "Article",
      headline: post.title,
      description: post.metaDescription || post.seoDescription || post.excerpt,
      image: post.ogImageUrl || post.featuredImageUrl || post.coverImage || undefined,
      datePublished: post.publishedAt ? post.publishedAt.toISOString() : undefined,
      dateModified: post.lastModifiedAt ? post.lastModifiedAt.toISOString() : post.updatedAt.toISOString(),
      author: {
        "@type": "Person",
        name: post.authorProfile?.name || post.authorName,
        description: post.authorProfile?.bio || undefined,
        sameAs: post.authorProfile?.linkedinUrl || undefined
      }
    },
    faqPage: faqItems.length > 0 ? {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer
        }
      }))
    } : null,
    definedTerms: definitions.map((item) => ({
      "@context": "https://schema.org",
      "@type": "DefinedTerm",
      name: item.term,
      description: item.definition,
      url
    }))
  };
};

const buildSerpPreview = (post) => ({
  desktop: {
    title: post.metaTitle || post.seoTitle || post.title,
    url: post.canonicalUrl || `/blog/${post.slug}`,
    description: post.metaDescription || post.seoDescription || post.excerpt
  },
  mobile: {
    title: (post.metaTitle || post.seoTitle || post.title).slice(0, 60),
    url: post.canonicalUrl || `/blog/${post.slug}`,
    description: (post.metaDescription || post.seoDescription || post.excerpt).slice(0, 160)
  }
});

const buildShareLinks = (post) => {
  const canonicalUrl = post.canonicalUrl || `/blog/${post.slug}`;
  const trackedUrl = canonicalUrl.includes("?")
    ? `${canonicalUrl}&utm_source=share&utm_medium=copy_link`
    : `${canonicalUrl}?utm_source=share&utm_medium=copy_link`;
  const encodedUrl = encodeURIComponent(trackedUrl);
  const encodedTitle = encodeURIComponent(post.title);

  return {
    copyLink: trackedUrl,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
  };
};

module.exports = {
  buildSeoWarnings,
  buildSerpPreview,
  buildShareLinks,
  buildStructuredData,
  calculateReadingTime,
  countWords,
  extractTableOfContents,
  keywordDensity
};
