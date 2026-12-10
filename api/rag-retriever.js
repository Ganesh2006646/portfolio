// Pure zero-dependency Hybrid RAG retriever (Semantic Cosine + Lexical BM25 + NDA/Stale Blocklist)
const vectors = require('../data/vectors.json');
const kbUpdates = require('../data/kb_updates.json');

/* Hard deprecation & NDA safety denylist over legacy vectors.json chunks */
const BLOCKED_CHUNK_PATTERN = /\b(bizfirst|browserhub|sanatan|sanatanseva|unlox|ai\s*pioneers|iccct|iccct2027|research\s*paper|manuscript|first\s*author|ieee\s*figure|pathways\s*to\s*sustainable|1st\s*place.*dispute|2nd\s*place.*rice|3rd\s*place.*flip)\b/i;

function isBlockedChunk(payload) {
  if (!payload) return true;
  const hay = `${payload.chunk_id || ''} ${payload.context_header || ''} ${payload.content || ''}`;
  if (BLOCKED_CHUNK_PATTERN.test(hay)) return true;
  if (/\b8\.4\b/.test(hay) && /cgpa/i.test(hay)) return true;
  if (/jul\s*2026\s*[—–-]\s*present.*swasti/i.test(hay)) return true;
  return false;
}

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'of', 'on', 'and', 'a', 'to', 'in', 'for', 'with', 'about',
  'what', 'how', 'who', 'did', 'does', 'has', 'have', 'are', 'you', 'your', 'me',
  'my', 'ganesh', 'his', 'tell', 'show', 'explain', 'give', 'more', 'all', 'an'
]);

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9.+_-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function scoreLexicalKb(query) {
  const qLower = (query || '').toLowerCase();
  const tokens = tokenize(query);
  const scored = kbUpdates.map((entry) => {
    const tagStr = (entry.tags || []).join(' ').toLowerCase();
    const headerStr = (entry.context_header || '').toLowerCase();
    const bodyStr = (entry.content || '').toLowerCase();

    let hits = 0;
    for (const tok of tokens) {
      if (tagStr.includes(tok)) hits += 3.2;
      if (headerStr.includes(tok)) hits += 2.6;
      if (bodyStr.includes(tok)) hits += 1.2;
    }

    if (/(all|list|flagship|project|build|portfolio|work)/i.test(qLower) && entry.category === 'projects') hits += 2.5;
    if (/(experience|intern|work|job|swasti|codsoft|trivok|fieldwork|aiot)/i.test(qLower) && entry.category === 'experience') hits += 2.5;
    if (/(cgpa|grade|amrita|education|leetcode|codechef|profile|contact|email|linkedin)/i.test(qLower) && entry.category === 'identity') hits += 2.8;
    if (/(cert|amazon|mlss|ibm|coursera|isro|kdsh|award|honor)/i.test(qLower) && entry.category === 'achievements') hits += 2.8;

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

function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

function retrieveHybridContext(query, queryVector) {
  const lexicalMatches = scoreLexicalKb(query).slice(0, 5);

  let vectorMatches = [];
  if (Array.isArray(queryVector) && queryVector.length > 0) {
    vectorMatches = vectors
      .filter((point) => !isBlockedChunk(point.payload))
      .map((point) => ({
        score: cosineSimilarity(queryVector, point.vector),
        payload: point.payload
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }

  const seenIds = new Set();
  const merged = [];

  for (const m of lexicalMatches) {
    if (!seenIds.has(m.payload.chunk_id)) {
      seenIds.add(m.payload.chunk_id);
      merged.push(m);
    }
  }
  for (const m of vectorMatches) {
    if (!seenIds.has(m.payload.chunk_id) && merged.length < 9) {
      seenIds.add(m.payload.chunk_id);
      merged.push(m);
    }
  }

  return merged;
}

module.exports = {
  isBlockedChunk,
  scoreLexicalKb,
  cosineSimilarity,
  retrieveHybridContext
};
