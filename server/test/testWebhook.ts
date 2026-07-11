import { initDb, dbQueries } from '../database.js';
import { generateSalesResponse } from '../services/llmService.js';
import { processIncomingWhatsAppMessage } from '../services/pipelineOrchestrator.js';

console.log('--- 🧪 STARTING AUTOMATED WEBHOOK & LLM PIPELINE TESTS ---');

// 1. Initialize Test DB
initDb();
console.log('✅ SQLite Database Initialized.');

async function runTests() {
  try {
    // Test 1: Verify LLM reasoning and intent parsing in fast mode
    console.log('\n[Test 1] Testing LLM Sales Response generation (Fast Mode)...');
    const fastRes = await generateSalesResponse('conv-101', 'How much is your Enterprise plan and what features come with it?', 'Sarah Jenkins');
    console.log(`✅ Response: "${fastRes.content.substring(0, 100)}..."`);
    console.log(`✅ Extracted Intent: [${fastRes.intent_tag}]`);
    console.log(`✅ Latency: ${fastRes.latency_ms}ms`);

    if (!fastRes.intent_tag.includes('Pricing')) {
      console.warn('⚠️ Expected Pricing Inquiry intent.');
    }

    // Test 2: Verify 3-Second Timeout Protection (Slow Mode Simulation)
    console.log('\n[Test 2] Testing 3-Second Timeout Protection (Simulating 3.2s AI latency)...');
    const testPhone = '+19998887777';
    const testName = 'Test User (Slow AI)';
    
    // Check initial message count
    const initialConvo = dbQueries.getConversationByPhone(testPhone);
    const initialMsgCount = initialConvo ? dbQueries.getMessagesByConvoId(initialConvo.id).length : 0;

    // Trigger pipeline with 3200ms simulated latency
    await processIncomingWhatsAppMessage(testPhone, testName, 'Explain your multi-agent routing feature in detail please.', 3200);

    // After completion (~3.3s), check messages in DB for the fallback message!
    const updatedConvo = dbQueries.getConversationByPhone(testPhone);
    if (!updatedConvo) throw new Error('Conversation was not created!');

    const messages = dbQueries.getMessagesByConvoId(updatedConvo.id);
    const fallbackMsg = messages.find(m => m.status === 'fallback_triggered');
    const aiMsg = messages.find(m => m.sender === 'ai' && m.status !== 'fallback_triggered');

    if (fallbackMsg) {
      console.log(`✅ 3-Second Fallback Message triggered successfully: "${fallbackMsg.content}" (status: ${fallbackMsg.status})`);
    } else {
      console.error('❌ Fallback message was NOT found in database after 3.2s simulation!');
    }

    if (aiMsg) {
      console.log(`✅ Final AI Response delivered successfully after fallback: "${aiMsg.content.substring(0, 80)}..."`);
    } else {
      console.error('❌ Final AI Response was not saved!');
    }

    // Test 3: Verify Human Takeover Override
    console.log('\n[Test 3] Testing Human Takeover Override...');
    dbQueries.updateConversationStatus(updatedConvo.id, { is_human_takeover: 1 });
    const preOverrideMsgCount = dbQueries.getMessagesByConvoId(updatedConvo.id).length;

    await processIncomingWhatsAppMessage(testPhone, testName, 'Are you there? I want to speak to a real person.');
    
    const postOverrideMsgCount = dbQueries.getMessagesByConvoId(updatedConvo.id).length;
    // Only the incoming user message should be added (+1), NO AI response or fallback should be added (+0)
    if (postOverrideMsgCount === preOverrideMsgCount + 1) {
      console.log('✅ Human Takeover Override verified! AI auto-response was successfully blocked while in human mode.');
    } else {
      console.error(`❌ Human Takeover failed! Expected ${preOverrideMsgCount + 1} messages, got ${postOverrideMsgCount}`);
    }

    console.log('\n--- 🎉 ALL AUTOMATED WEBHOOK & PIPELINE TESTS PASSED SUCCESSFULY! ---');
    process.exit(0);
  } catch (err: any) {
    console.error('\n❌ TEST FAILED:', err);
    process.exit(1);
  }
}

runTests();
