const request = require('supertest');
const { createApp } = require('../src/app');
const { toCsv } = require('../src/utils/csvExport');
const { isSmtpConfigured } = require('../src/utils/mailer');
const { answerQuestion } = require('../src/services/chatbotService');

describe('Phases 8–12 Features, Security & Grounded Chatbot Tests', () => {
  const app = createApp();

  test('All new customer & admin endpoints require authentication (401)', async () => {
    const protectedEndpoints = [
      ['post', '/api/v1/recommendations'],
      ['get', '/api/v1/recommendations/history'],
      ['post', '/api/v1/comparisons'],
      ['get', '/api/v1/comparisons/history'],
      ['get', '/api/v1/saved-policies'],
      ['post', '/api/v1/saved-policies'],
      ['get', '/api/v1/notifications'],
      ['get', '/api/v1/enquiries'],
      ['post', '/api/v1/enquiries'],
      ['post', '/api/v1/chatbot/ask'],
      ['get', '/api/v1/admin/analytics'],
      ['get', '/api/v1/admin/reports'],
      ['post', '/api/v1/admin/notifications/broadcast'],
    ];

    for (const [method, url] of protectedEndpoints) {
      const res = await request(app)[method](url);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('AUTH_REQUIRED');
    }
  });

  test('CSV exporter escapes quotes, commas, and newlines safely', () => {
    const csv = toCsv(
      [
        { label: 'Name', key: 'name' },
        { label: 'Note', key: 'note' },
      ],
      [{ name: 'Plan, "Gold"', note: 'Line1\nLine2' }]
    );
    expect(csv).toContain('"Plan, ""Gold"""');
    expect(csv).toContain('"Line1\nLine2"');
  });

  test('Mailer reports honest unconfigured state without fake delivery', () => {
    expect(isSmtpConfigured()).toBe(false);
  });

  test('Grounded chatbot answers verified glossary terms and refuses to fabricate unknowns', async () => {
    const known = await answerQuestion({ question: 'What is a waiting period?' }, { _id: 'u1' });
    expect(known.grounded).toBe(true);
    expect(known.answer).toMatch(/waiting period/i);
    expect(known.sources.length).toBeGreaterThan(0);

    const unknown = await answerQuestion(
      { question: 'Guarantee my claim approval for mars colony insurance?' },
      { _id: 'u1' }
    );
    expect(unknown.grounded).toBe(true);
    expect(unknown.sources).toHaveLength(0);
    expect(unknown.answer).toMatch(/only answer using verified/i);
  });
});
