const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function loadConsentModule(globals = {}) {
  const filePath = path.join(__dirname, '..', 'src', 'lib', 'consent.ts');
  const source = fs.readFileSync(filePath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });

  const mod = { exports: {} };
  const wrapper = vm.runInThisContext(
    `(function(exports, require, module, document, window, CustomEvent, Event) {\n${outputText}\n})`,
  );
  wrapper(
    mod.exports,
    require,
    mod,
    globals.document,
    globals.window,
    globals.CustomEvent || class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    globals.Event || class Event { constructor(type) { this.type = type; } },
  );
  return mod.exports;
}

describe('Cookie Consent Manager (src/lib/consent.ts)', () => {
  it('serializeConsentCookie and parseConsentCookie roundtrip cleanly and force essential=true', () => {
    const consentMod = loadConsentModule();
    const raw = consentMod.serializeConsentCookie({
      version: 1,
      essential: false,
      preferences: true,
      media: false,
      updatedAt: '2026-12-03T15:00:00.000Z',
    });

    const parsed = consentMod.parseConsentCookie(raw);
    assert.deepStrictEqual(parsed, {
      version: 1,
      essential: true,
      preferences: true,
      media: false,
      updatedAt: '2026-12-03T15:00:00.000Z',
    });
  });

  it('parseConsentCookie rejects malformed JSON, wrong version, and invalid fields', () => {
    const consentMod = loadConsentModule();
    assert.strictEqual(consentMod.parseConsentCookie(null), null);
    assert.strictEqual(consentMod.parseConsentCookie('not-json'), null);
    assert.strictEqual(
      consentMod.parseConsentCookie(
        encodeURIComponent(JSON.stringify({ version: 99, preferences: true, media: true, updatedAt: 'x' })),
      ),
      null,
    );
    assert.strictEqual(
      consentMod.parseConsentCookie(
        encodeURIComponent(JSON.stringify({ version: 1, preferences: 'yes', media: true, updatedAt: 'x' })),
      ),
      null,
    );
  });

  it('saveConsent writes SameSite=Lax cookie with Max-Age and clears optional localStorage when preferences=false', () => {
    const storageMap = new Map([
      ['adl_bookmarks_blog', '["p1"]'],
      ['adl_bookmarks_project', '["pr1"]'],
      ['adl_commenter_name', 'Ahmed'],
      ['liked_blog_123', 'true'],
      ['theme', 'dark'],
    ]);

    const mockLocalStorage = {
      get length() {
        return storageMap.size;
      },
      key(index) {
        return Array.from(storageMap.keys())[index] ?? null;
      },
      removeItem(k) {
        storageMap.delete(k);
      },
    };

    const dispatched = [];
    const mockDocument = { cookie: '' };
    const mockWindow = {
      location: { protocol: 'https:' },
      localStorage: mockLocalStorage,
      dispatchEvent(ev) {
        dispatched.push(ev);
      },
    };

    const consentMod = loadConsentModule({ document: mockDocument, window: mockWindow });
    const saved = consentMod.saveConsent({ preferences: false, media: true });

    assert.strictEqual(saved.essential, true);
    assert.strictEqual(saved.preferences, false);
    assert.strictEqual(saved.media, true);
    assert.strictEqual(mockDocument.cookie.includes('adl_consent='), true);
    assert.strictEqual(mockDocument.cookie.includes('SameSite=Lax'), true);
    assert.strictEqual(mockDocument.cookie.includes('Secure'), true);
    assert.strictEqual(mockDocument.cookie.includes(`Max-Age=${consentMod.CONSENT_MAX_AGE_SECONDS}`), true);

    assert.strictEqual(storageMap.has('adl_bookmarks_blog'), false);
    assert.strictEqual(storageMap.has('adl_bookmarks_project'), false);
    assert.strictEqual(storageMap.has('adl_commenter_name'), false);
    assert.strictEqual(storageMap.has('liked_blog_123'), false);
    assert.strictEqual(storageMap.get('theme'), 'dark');
    assert.strictEqual(dispatched.length, 1);
    assert.strictEqual(dispatched[0].type, consentMod.CONSENT_CHANGE_EVENT);
  });
});
