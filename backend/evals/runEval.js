import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { coachNode } from '../graph/interviewGraph.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const EVAL_DATASET = [
  {
    id: 'TC1',
    difficulty: 'easy',
    answerType: 'strong',
    subTopic: 'HTTP Status Codes',
    question:
      'What is the difference between HTTP 401 Unauthorized and 403 Forbidden, and when would you return each in a REST API?',
    expectedRubric: {
      keyPoints: [
        '401 means missing or invalid authentication (who are you?)',
        '403 means authenticated user lacks permission/role (you cannot access this)',
        'Concrete example like expired JWT -> 401, regular user accessing admin route -> 403',
      ],
      commonMistake: 'Confusing 401 and 403 or claiming both mean invalid credentials',
      strongAnswerSignal: 'Distinguishes authentication vs authorization clearly with examples.',
    },
    userAnswer:
      '401 is an authentication error — it means the client did not prove who they are, for example a missing or expired JWT token. 403 is an authorization error — the server knows who the user is, their login is valid, but they do not have permission for that resource, like a normal user calling an admin delete endpoint.',
    expectedDecision: 'next_question',
  },
  {
    id: 'TC2',
    difficulty: 'medium',
    answerType: 'partial',
    subTopic: 'Redis Caching',
    question:
      'How would you add Redis caching in front of a heavy MongoDB product catalog query, and how do you keep cached data fresh?',
    expectedRubric: {
      keyPoints: [
        'Cache-aside pattern (check Redis -> on miss query MongoDB -> store in Redis)',
        'TTL expiration to bound staleness',
        'Explicit cache invalidation on write/update/delete',
      ],
      commonMistake: 'Only saying "store data in Redis" without addressing staleness or invalidation',
      strongAnswerSignal: 'Covers cache-aside read flow, TTL, and write invalidation cleanly.',
    },
    userAnswer:
      'I would check Redis first when a request comes in, and if the data is not there, I would query MongoDB and save the result in Redis so the next request is much faster.',
    expectedDecision: 'follow_up',
  },
  {
    id: 'TC3',
    difficulty: 'hard',
    answerType: 'partial',
    subTopic: 'Webhook Reliability',
    question:
      'Design a reliable webhook delivery system for payment events so merchants neither lose events nor process duplicate charges.',
    expectedRubric: {
      keyPoints: [
        'Asynchronous queue + retry with exponential backoff on non-2xx/timeouts',
        'Idempotency key / event ID so merchants deduplicate retries safely',
        'Dead-letter queue (DLQ) or alerting after max retries plus HMAC signature verification',
      ],
      commonMistake: 'Retrying synchronously inside the main payment API request without idempotency',
      strongAnswerSignal: 'Combines async retries, idempotency keys, signature security, and DLQ handling.',
    },
    userAnswer:
      'I would push webhook events into a background queue and retry sending them a few times if the merchant endpoint returns a 500 error or times out.',
    expectedDecision: 'follow_up',
  },
  {
    id: 'TC4',
    difficulty: 'easy',
    answerType: 'wrong',
    subTopic: 'Database Indexing',
    question:
      'Why does adding a database index speed up read queries, and what is the main downside of adding too many indexes?',
    expectedRubric: {
      keyPoints: [
        'Avoids full collection/table scans using a data structure like a B-tree',
        'Slower writes (inserts/updates/deletes) because indexes must also be updated',
        'Extra disk/RAM storage overhead',
      ],
      commonMistake: 'Thinking indexes speed up every operation including inserts with zero cost',
      strongAnswerSignal: 'Explains read speedup via B-tree lookup vs write/storage trade-off.',
    },
    userAnswer:
      'Honestly I am not sure how indexes work internally, I just know we create them sometimes when queries feel slow. Can you explain it simply?',
    expectedDecision: 'stuck',
  },
  {
    id: 'TC5',
    difficulty: 'medium',
    answerType: 'wrong',
    subTopic: 'JWT Security',
    question:
      'Is it safe to store a user’s password or private API keys inside a standard JWT payload? Why or why not?',
    expectedRubric: {
      keyPoints: [
        'Standard JWT (JWS) is only Base64URL-encoded and signed, NOT encrypted',
        'Anyone with the token can decode and read the payload immediately',
        'Signature only ensures integrity/tamper detection, not confidentiality',
      ],
      commonMistake: 'Believing JWT payloads are encrypted and hidden from clients',
      strongAnswerSignal: 'Clearly distinguishes signing (integrity) from encryption (confidentiality).',
    },
    userAnswer:
      'Yes, it is totally safe to put passwords and secret API keys inside a JWT payload because JWT encrypts the entire payload with our secret key so nobody can read it.',
    expectedDecision: 'stuck',
  },
];

function buildGraphStateForCase(testCase) {
  return {
    sessionId: `eval-${testCase.id}`,
    userId: null,
    questions: [
      {
        id: 1,
        difficulty: testCase.difficulty,
        subTopic: testCase.subTopic,
        questionText: testCase.question,
        expectedRubric: testCase.expectedRubric,
      },
    ],
    currentQuestionIndex: 0,
    currentQuestion: testCase.question,
    rubric: testCase.expectedRubric,
    chatHistory: [],
    userAnswer: testCase.userAnswer,
    followUpCount: 0,
  };
}

function pad(text, width) {
  const str = String(text ?? '');
  return str.length >= width ? str.slice(0, width) : str + ' '.repeat(width - str.length);
}

function printResultsTable(rows) {
  const line =
    '+------+------------+---------+---------------+---------------+--------+----------+';
  console.log('\n' + line);
  console.log(
    '| ID   | Difficulty | Type    | Expected      | Actual        | Status | Latency  |'
  );
  console.log(line);
  for (const r of rows) {
    console.log(
      `| ${pad(r.id, 4)} | ${pad(r.difficulty, 10)} | ${pad(r.answerType, 7)} | ${pad(r.expected, 13)} | ${pad(r.actual, 13)} | ${pad(r.match, 6)} | ${pad(r.latency, 8)} |`
    );
  }
  console.log(line);
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.error(
      'GEMINI_API_KEY is missing in backend/.env. Add it before running the live eval suite.'
    );
    process.exit(1);
  }

  console.log(
    `Running RoleReady Coach Eval Suite (${EVAL_DATASET.length} golden cases)...`
  );
  console.log(`Model: ${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}`);

  const rows = [];
  const failures = [];
  let passed = 0;

  for (const testCase of EVAL_DATASET) {
    const start = Date.now();
    try {
      const output = await coachNode(buildGraphStateForCase(testCase));
      const elapsedMs = Date.now() - start;
      const actual = output?.agentDecision || 'unknown';
      const isMatch = actual === testCase.expectedDecision;
      if (isMatch) passed++;
      else {
        failures.push({
          id: testCase.id,
          expected: testCase.expectedDecision,
          actual,
          replyPreview: String(output?.reply || '').slice(0, 140),
        });
      }

      rows.push({
        id: testCase.id,
        difficulty: testCase.difficulty,
        answerType: testCase.answerType,
        expected: testCase.expectedDecision,
        actual,
        match: isMatch ? 'PASS' : 'FAIL',
        latency: `${elapsedMs}ms`,
      });
    } catch (error) {
      const elapsedMs = Date.now() - start;
      failures.push({
        id: testCase.id,
        expected: testCase.expectedDecision,
        actual: 'ERROR',
        replyPreview: error.message,
      });
      rows.push({
        id: testCase.id,
        difficulty: testCase.difficulty,
        answerType: testCase.answerType,
        expected: testCase.expectedDecision,
        actual: 'ERROR',
        match: 'FAIL',
        latency: `${elapsedMs}ms`,
      });
    }
  }

  printResultsTable(rows);

  const accuracy = ((passed / EVAL_DATASET.length) * 100).toFixed(1);
  console.log(
    `\nDecision Accuracy: ${passed}/${EVAL_DATASET.length} (${accuracy}%)`
  );

  if (failures.length > 0) {
    console.log('\nMismatch / Error Details:');
    for (const f of failures) {
      console.log(
        `- ${f.id}: expected "${f.expected}", got "${f.actual}" -> ${f.replyPreview}`
      );
    }
  }

  if (rows.every((r) => r.actual === 'ERROR')) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Eval suite failed:', error);
  process.exit(1);
});
