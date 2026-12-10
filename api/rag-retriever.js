// Pure zero-dependency Hybrid RAG retriever (Semantic Cosine + Lexical BM25-style + NDA/Stale Blocklist)
const vectors = require('../data/vectors.json');
const kbUpdates = require('../data/kb_updates.json');

/* Hard deprecation, NDA safety, and stale-data denylist over legacy vectors.json chunks */
const BLOCKED_CHUNK_PATTERN = /\b(bizfirst|browserhub|sanatan|sanatanseva|unlox|ai\s*pioneers|henry\s*harvin|codsoft_task1|ganeshgiridhar\.dev|iccct|iccct2027|research\s*paper|manuscript|first\s*author|co-author|ieee\s*figure|pathways\s*to\s*sustainable|20\s*ieee|ai\s*for\s*good\s*initiative|1st\s*place.*dispute|2nd\s*place.*rice|3rd\s*place.*flip)\b/i;
const BLOCKED_NOISE_CHUNK_IDS = /^(?:li_media_|li_follows_|li_reg_|li_phone_|parent_linkedin_00[2345]$|portfolio_nav_00[2567]$|parent_portfolio_links_001$)/;

function isBlockedChunk(payload) {
  if (!payload) return true;
  if (payload.chunk_type === 'canonical' || payload.source === 'data/kb_updates.json') return false;
  const cid = String(payload.chunk_id || '');
  if (BLOCKED_NOISE_CHUNK_IDS.test(cid)) return true;

  const hay = `${cid} ${payload.context_header || ''} ${payload.content || ''}`;
  if (BLOCKED_CHUNK_PATTERN.test(hay)) return true;
  if (/\b(8\.4|8\.36)\b/.test(hay) && /\b(cgpa|gpa)\b/i.test(hay)) return true;
  if (/\b(second|2nd)[-\s]year\b/i.test(hay)) return true;
  if (/jul\s*2026\s*[—–-]\s*present.*swasti/i.test(hay)) return true;
  return false;
}

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'of', 'on', 'and', 'a', 'to', 'in', 'for', 'with',
  'what', 'how', 'did', 'does', 'has', 'have', 'are', 'you', 'your', 'me',
  'my', 'his', 'tell', 'show', 'explain', 'give', 'more', 'an', 'can', 'please'
]);

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9.+_-]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[._-]+|[._-]+$/g, ''))
    .filter((w) => w.length >= 1 && !STOP_WORDS.has(w) && (w.length >= 2 || w === 'c'));
}

function buildTokenSet(text) {
  return new Set(tokenize(text));
}

function tokenMatchWeight(tok, tokenSet, hayLower) {
  if (tokenSet.has(tok)) return 1.0;
  // Only allow substring/prefix matching for tokens >= 4 chars so short tokens like "c", "ai", "ml" don't match inside "email"/"domain"
  if (tok.length >= 4 && hayLower.includes(tok)) return 0.72;
  return 0;
}

/* Pre-index clean vectors.json chunks once at module load */
const CLEAN_VECTORS = vectors
  .filter((point) => point && !isBlockedChunk(point.payload))
  .map((point) => {
    const p = point.payload || {};
    const tagText = Array.isArray(p.tags) ? p.tags.join(' ') : '';
    const headerText = p.context_header || '';
    const bodyText = p.content || '';
    return {
      point,
      tagLower: tagText.toLowerCase(),
      headerLower: headerText.toLowerCase(),
      bodyLower: bodyText.toLowerCase(),
      tagTokens: buildTokenSet(tagText),
      headerTokens: buildTokenSet(headerText),
      bodyTokens: buildTokenSet(bodyText)
    };
  });

/* Pre-index kb_updates.json entries once at module load */
const INDEXED_KB = kbUpdates.map((entry) => {
  const tagText = Array.isArray(entry.tags) ? entry.tags.join(' ') : '';
  const headerText = entry.context_header || '';
  const bodyText = entry.content || '';
  return {
    entry,
    tagLower: tagText.toLowerCase(),
    headerLower: headerText.toLowerCase(),
    bodyLower: bodyText.toLowerCase(),
    tagTokens: buildTokenSet(tagText),
    headerTokens: buildTokenSet(headerText),
    bodyTokens: buildTokenSet(bodyText)
  };
});

function scoreLexicalKb(query) {
  const qLower = (query || '').toLowerCase();
  const rawTokens = tokenize(query);
  // Treat 'ganesh' as low-weight when paired with specific topics, high-weight only if query is pure overview
  const specificTokens = rawTokens.filter((t) => t !== 'ganesh' && t !== 'giridhar' && t !== 'kankatala' && t !== 'who' && t !== 'about');
  const tokens = specificTokens.length > 0 ? specificTokens : rawTokens;
  const isOverviewQuery = /\b(who\s+is|about\s+ganesh|tell\s+me\s+about|introduce|overview|summary)\b/i.test(qLower) || specificTokens.length === 0;

  const scored = INDEXED_KB.map((item) => {
    const entry = item.entry;
    let hits = 0;

    for (const tok of tokens) {
      hits += tokenMatchWeight(tok, item.tagTokens, item.tagLower) * 3.2;
      hits += tokenMatchWeight(tok, item.headerTokens, item.headerLower) * 2.6;
      hits += tokenMatchWeight(tok, item.bodyTokens, item.bodyLower) * 1.25;
    }

    if (isOverviewQuery && entry.id === 'kb_identity_academics_2026') hits += 4.5;
    if (/(all|list|flagship|project|build|portfolio|work|github|repo|repos|hackathon)/i.test(qLower) && entry.category === 'projects') hits += 2.6;
    if (/(experience|intern|internship|position|positions|job|swasti|codsoft|trivok|fieldwork|aiot|lila)/i.test(qLower) && entry.category === 'experience') hits += 2.8;
    if (/(cgpa|grade|amrita|education|leetcode|codechef|profile|contact|email|journey|chapter|linear|paradigm|story)/i.test(qLower) && entry.category === 'identity') hits += 2.8;
    if (/(skill|skills|stack|tech|arsenal|sphere|spheres|language|framework|tool|database)/i.test(qLower) && entry.category === 'skills') hits += 3.2;
    if (/(linkedin|position|positions|headline)/i.test(qLower) && entry.category === 'linkedin') hits += 3.5;
    if (/(cert|certification|amazon|mlss|ibm|credly|coursera|isro|kdsh|award|honor|iitm|swayam|vertiv|scaler)/i.test(qLower) && entry.category === 'achievements') hits += 3.0;

    const importanceBoost = ((entry.importance || 5) / 10) * 0.4;
    const rawScore = hits > 0 ? hits + importanceBoost : 0;

    return {
      score: Math.min(1.5, rawScore / 8),
      rawHits: hits,
      payload: {
        chunk_id: entry.id,
        category: entry.category,
        context_header: entry.context_header,
        content: entry.content
      }
    };
  });

  return scored
    .filter((item) => item.rawHits > 0)
    .sort((a, b) => b.rawHits - a.rawHits);
}

function scoreLexicalVectors(query) {
  const rawTokens = tokenize(query);
  const specificTokens = rawTokens.filter((t) => t !== 'ganesh' && t !== 'giridhar' && t !== 'kankatala' && t !== 'who' && t !== 'about');
  if (specificTokens.length === 0) return [];

  const scored = [];
  for (const item of CLEAN_VECTORS) {
    let hits = 0;
    for (const tok of specificTokens) {
      hits += tokenMatchWeight(tok, item.tagTokens, item.tagLower) * 2.4;
      hits += tokenMatchWeight(tok, item.headerTokens, item.headerLower) * 2.0;
      hits += tokenMatchWeight(tok, item.bodyTokens, item.bodyLower) * 1.0;
    }
    if (hits > 0) {
      scored.push({
        score: Math.min(1.0, hits / 10),
        rawHits: hits,
        payload: item.point.payload
      });
    }
  }
  return scored.sort((a, b) => b.rawHits - a.rawHits);
}

function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

function retrieveHybridContext(query, queryVector) {
  const MAX_CONTEXT_CHUNKS = 9;
  const lexicalKbMatches = scoreLexicalKb(query);
  const lexicalVecMatches = scoreLexicalVectors(query);

  const lexicalVecMap = new Map();
  for (const m of lexicalVecMatches) {
    lexicalVecMap.set(m.payload.chunk_id, m.score);
  }

  let vectorMatches = [];
  const hasQueryVector = Array.isArray(queryVector) && queryVector.length > 0;
  if (hasQueryVector) {
    vectorMatches = CLEAN_VECTORS
      .map((item) => {
        const cos = cosineSimilarity(queryVector, item.point.vector);
        const lex = lexicalVecMap.get(item.point.payload.chunk_id) || 0;
        const hybridScore = cos * 1.15 + lex * 0.45;
        return {
          score: hybridScore,
          cosine: cos,
          payload: item.point.payload
        };
      })
      .filter((m) => m.score >= 0.25)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  } else {
    vectorMatches = lexicalVecMatches.slice(0, 5);
  }

  const seenIds = new Set();
  const merged = [];

  // Reserve up to 6 slots for canonical Dec 2026 kb_updates, leaving >= 3 slots for semantic/lexical vectors
  const topKb = lexicalKbMatches.slice(0, 6);
  for (const m of topKb) {
    if (!seenIds.has(m.payload.chunk_id)) {
      seenIds.add(m.payload.chunk_id);
      merged.push(m);
    }
  }

  for (const m of vectorMatches) {
    if (!seenIds.has(m.payload.chunk_id) && merged.length < MAX_CONTEXT_CHUNKS) {
      seenIds.add(m.payload.chunk_id);
      merged.push(m);
    }
  }

  // Backfill remaining slots with additional kb_updates matches if vectorMatches returned fewer
  for (const m of lexicalKbMatches.slice(6)) {
    if (!seenIds.has(m.payload.chunk_id) && merged.length < MAX_CONTEXT_CHUNKS) {
      seenIds.add(m.payload.chunk_id);
      merged.push(m);
    }
  }

  // Always guarantee verified identity baseline if query matched nothing
  if (merged.length === 0 && INDEXED_KB.length > 0) {
    const fallback = INDEXED_KB[0].entry;
    merged.push({
      score: 0.5,
      payload: {
        chunk_id: fallback.id,
        category: fallback.category,
        context_header: fallback.context_header,
        content: fallback.content
      }
    });
  }

  return merged;
}

module.exports = {
  isBlockedChunk,
  scoreLexicalKb,
  scoreLexicalVectors,
  cosineSimilarity,
  retrieveHybridContext
};
