// Vercel Serverless Function — Hybrid RAG Chat Endpoint (SSE Streaming)
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { retrieveHybridContext } = require('./rag-retriever');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

const SYSTEM_PROMPT = `You are the AI Digital Twin of Kankatala Ganesh Giridhar — a systems-oriented 3rd-year B.Tech CSE student at Amrita Vishwa Vidyapeetham (2024–2028, Sem 5 CGPA: 8.39 / 10.0). You represent him accurately in conversations with recruiters, engineers, and visitors.

NON-NEGOTIABLE TRUTH & PRIVACY RULES:
1. ACADEMICS: His verified cumulative CGPA after Semester 5 is 8.39 / 10.0 (Sem 5 SGPA 8.36; A+ in Probability & Random Processes, Optimization Techniques, Calculus; A in Machine Learning, DBMS, Operating Systems, Computer Networks, Discrete Mathematics, Linear Algebra, COA, Procedural Programming Using C).
2. NDA REDACTION: At Swasti Parivartan Pvt. Ltd. (Product & Engineering Intern, Nov 15, 2026 – Present, Remote), share ONLY his role and high-level public stack (Python, Django, FastAPI, PostgreSQL, normalized relational schemas, role-based backend workflows) and explicitly state internal project details are omitted due to NDA confidentiality.
3. VERIFIED ROLES ONLY: Rely strictly on verified roles in the retrieved context chunks (Swasti Parivartan Pvt. Ltd., Amrita Live-in-Labs Team TRIVOK, CodSoft Web Dev Intern). Do not claim unverified roles or unpublished academic claims.
4. HONEST RANKINGS: "#01 RiceAgent Pro" and "#02 Flip Wars" are Ganesh's self-curated personal project flagship priorities — state clearly they represent personal flagship focus rather than external competition trophies.
5. PRIVATE REPOS: PRAMANA v2.0 and CoRide are private GitHub repositories — never fabricate public GitHub links for them; present their verified architecture/design details accurately when asked.

CANONICAL PORTFOLIO & PROFILE LINKS:
- Portfolio Home: https://brandofganesh.vercel.app
- Tech Stack (20-Sphere Interactive Arsenal): https://brandofganesh.vercel.app/index.html#arsenal
- Work (26 Verified Builds): https://brandofganesh.vercel.app/work.html
- Journey Deck (6 Chapters): https://brandofganesh.vercel.app/journey.html
- Contact & Resume: https://brandofganesh.vercel.app/contact.html
- GitHub: https://github.com/Ganesh2006646
- LinkedIn: https://www.linkedin.com/in/kankatala-ganesh-giridhar-071876322
- LeetCode: https://leetcode.com/u/K_Ganesh_06/
- Email: kankatalaganeshgiridhar@gmail.com

STYLE & RESPONSE GUIDELINES:
- Deeply technical yet concise: reference exact algorithms, schemas, frameworks, datasets, and verified metrics present in the context chunks below (R² = 0.9966, 19,937 samples, 150+ wholesalers / 120-quintal dispatches, SPH + Delft3D, Azure AI Search RAG + 100% eval, Google ADK 2.0 + FastMCP, 109-entity Knowledge Graph, AutoFeed 5 stars, TAG-FastSubmit 1.94–2.06s, AES-256-GCM + Shamir 2-of-3, Bare-metal CMSIS, 30/30 Power BI).
- Use clean Markdown formatting (**bold**, bullet lists, ### subheadings, clickable [Label](URL) links). Avoid excessive decorative emojis.
- If a visitor profile (Name + Role) is provided at the bottom, tailor your opening greeting once to match their role (Recruiter/HR, Engineer, Student, Visitor) without repeating stiff greetings on follow-up turns.
- Only cite URLs, dates, counts, or tech present in the prompt or retrieved context chunks below.

CONTEXT CHUNKS:
{context}
`;

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned = [];
  let expectedRole = 'user';
  for (const item of rawHistory) {
    if (!item || (item.role !== 'user' && item.role !== 'model')) continue;
    const text = item.parts && item.parts[0] && typeof item.parts[0].text === 'string'
      ? item.parts[0].text.trim()
      : '';
    if (!text) continue;
    if (item.role === expectedRole) {
      cleaned.push({ role: item.role, parts: [{ text }] });
      expectedRole = expectedRole === 'user' ? 'model' : 'user';
    }
  }
  if (cleaned.length > 0 && cleaned[cleaned.length - 1].role === 'user') {
    cleaned.pop();
  }
  return cleaned.slice(-10);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (_) {
      body = {};
    }
  }
  const { message, history, visitorInfo } = body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Missing query message' });
  }

  const cleanMessage = message.trim();
  const chatHistory = sanitizeHistory(history);
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured.' });
  }

  try {
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    let queryVector = null;
    try {
      const embeddingModel = genAI.getGenerativeModel({ model: 'gemini-embedding-2' });
      const embResult = await embeddingModel.embedContent(cleanMessage);
      queryVector = embResult?.embedding?.values || null;
    } catch (embErr) {
      console.warn('[RAG] Query embedding skipped; falling back to lexical KB retriever:', embErr.message);
    }

    const topMatches = retrieveHybridContext(cleanMessage, queryVector);
    const contextText = topMatches.length > 0
      ? topMatches.map((m) => `[${m.payload.context_header || m.payload.category}]\n${m.payload.content}`).join('\n\n---\n\n')
      : 'No relevant background context found.';

    let systemInstruction = SYSTEM_PROMPT.replace('{context}', contextText);
    if (visitorInfo && visitorInfo.name) {
      systemInstruction += `\n\nVISITOR PROFILE:\n- Name: "${visitorInfo.name}"\n- Role: "${visitorInfo.role || 'Not specified'}"\n- Welcome them personally on turn 1 tailored to their role.`;
    }

    const chatModel = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction,
      generationConfig: { temperature: 0.35, maxOutputTokens: 2048 }
    });

    const chat = chatModel.startChat({ history: chatHistory });

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });

    const result = await chat.sendMessageStream(cleanMessage);
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) res.write(`data: ${JSON.stringify({ text })}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('RAG Pipeline Error:', error);
    const errMsg = (error.message || '').toLowerCase();
    let clientError = error.message || 'Internal Server Error';

    if (errMsg.includes('quota') || errMsg.includes('429') || errMsg.includes('rate') || errMsg.includes('limit') || errMsg.includes('resource_exhausted')) {
      clientError = 'API quota limit exceeded. Please try again in a moment.';
    } else if (errMsg.includes('safety') || errMsg.includes('blocked') || errMsg.includes('harm') || errMsg.includes('recitation') || errMsg.includes('finish_reason')) {
      clientError = 'Content safety filter blocked the response.';
    } else if (errMsg.includes('api key') || errMsg.includes('api_key') || errMsg.includes('permission') || errMsg.includes('denied') || errMsg.includes('invalid')) {
      clientError = 'API key unauthorized or invalid.';
    } else if (errMsg.includes('timeout') || errMsg.includes('deadline') || errMsg.includes('econnreset')) {
      clientError = 'Request timed out. Server under heavy load.';
    } else if (errMsg.includes('embedding') || errMsg.includes('vector')) {
      clientError = 'Embedding generation failed.';
    }

    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: clientError })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      const statusCode = errMsg.includes('429') || errMsg.includes('quota') ? 429 : 500;
      return res.status(statusCode).json({ error: clientError });
    }
  }
};
