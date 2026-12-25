import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { webSearchTool } from '../tools/webSearchTool.js';
import { getUserMemoryTool } from '../tools/getUserMemoryTool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

function printHeader(title) {
  console.log(`\n=== ${title} ===`);
}

function prettyPrintJson(raw) {
  try {
    console.log(JSON.stringify(JSON.parse(raw), null, 2));
  } catch {
    console.log(raw);
  }
}

async function main() {
  printHeader('Registered Tool Metadata');
  console.log(`1. ${webSearchTool.name}: ${webSearchTool.description}`);
  console.log(`2. ${getUserMemoryTool.name}: ${getUserMemoryTool.description}`);

  // 1. webSearchTool normal execution (live Tavily if key exists, otherwise mock fallback)
  printHeader('Test 1: webSearchTool (normal call)');
  const searchResult = await webSearchTool.invoke({
    company: 'Razorpay',
    role: 'Backend Engineer',
    focusArea: 'Node.js',
    maxResults: 2,
  });
  prettyPrintJson(searchResult);

  // 2. webSearchTool API failure recovery (simulated HTTP 500 without touching real network)
  printHeader('Test 2: webSearchTool (simulated API failure recovery)');
  const originalFetch = globalThis.fetch;
  const originalTavilyKey = process.env.TAVILY_API_KEY;
  try {
    process.env.TAVILY_API_KEY = 'tvly-simulated-test-key';
    globalThis.fetch = async () => ({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
    });

    const failedSearchResult = await webSearchTool.invoke({
      company: 'Stripe',
      role: 'Full-Stack Developer',
      maxResults: 2,
    });
    prettyPrintJson(failedSearchResult);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalTavilyKey === undefined) {
      delete process.env.TAVILY_API_KEY;
    } else {
      process.env.TAVILY_API_KEY = originalTavilyKey;
    }
  }

  // 3. webSearchTool Zod schema validation guard
  printHeader('Test 3: webSearchTool (Zod invalid input rejection)');
  try {
    await webSearchTool.invoke({
      company: '   ',
      role: 'Backend Engineer',
    });
    console.log('Unexpected: invalid input passed validation!');
  } catch (error) {
    console.log(`Blocked by Zod schema as expected: ${error.name} - ${error.message.split('\n')[0]}`);
  }

  // 4. getUserMemoryTool invalid userId handling
  printHeader('Test 4: getUserMemoryTool (invalid userId format)');
  const invalidIdResult = await getUserMemoryTool.invoke({
    userId: 'not-a-valid-object-id',
  });
  prettyPrintJson(invalidIdResult);

  // 5. getUserMemoryTool disconnected DB fail-fast
  const sampleUserId = process.argv[2] || new mongoose.Types.ObjectId().toString();
  printHeader('Test 5: getUserMemoryTool (DB disconnected fail-fast)');
  const disconnectedResult = await getUserMemoryTool.invoke({
    userId: sampleUserId,
    limit: 5,
  });
  prettyPrintJson(disconnectedResult);

  // 6. Optional live MongoDB check if MONGO_URI is present
  if (process.env.MONGO_URI) {
    printHeader(`Test 6: getUserMemoryTool (live MongoDB query for userId=${sampleUserId})`);
    try {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
      });
      const liveMemoryResult = await getUserMemoryTool.invoke({
        userId: sampleUserId,
        limit: 5,
      });
      prettyPrintJson(liveMemoryResult);
    } catch (error) {
      console.log(`Could not connect to MongoDB for live test: ${error.message}`);
    } finally {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  } else {
    printHeader('Test 6: Skipped live MongoDB test (MONGO_URI not set in backend/.env)');
  }
}

main().catch((error) => {
  console.error('Unexpected test runner error:', error);
  process.exit(1);
});
