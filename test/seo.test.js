const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function loadSeoModule() {
  const filePath = path.join(__dirname, '..', 'src', 'lib', 'seo.ts');
  const source = fs.readFileSync(filePath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });

  const mod = { exports: {} };
  const fn = new vm.Script(outputText, { filename: 'seo.js' });
  const wrapper = vm.runInThisContext(`(function(exports, require, module, process) {\n${outputText}\n})`);
  void fn;
  wrapper(mod.exports, require, mod, {
    ...process,
    env: {
      ...process.env,
      NEXT_PUBLIC_SITE_URL: 'https://adltunisie.org',
      NEXT_PUBLIC_API_URL: 'https://apiv1.adltunisie.org/api/v1',
    },
  });
  return mod.exports;
}

const seo = loadSeoModule();

describe('SEO Helper Module (src/lib/seo.ts)', () => {
  it('resolveAbsoluteImageUrl resolves external, local, upload, and fallback paths', () => {
    assert.strictEqual(
      seo.resolveAbsoluteImageUrl('https://res.cloudinary.com/demo/image/upload/v1/cover.jpg'),
      'https://res.cloudinary.com/demo/image/upload/v1/cover.jpg',
    );
    assert.strictEqual(
      seo.resolveAbsoluteImageUrl('/logo.png'),
      'https://adltunisie.org/logo.png',
    );
    assert.strictEqual(
      seo.resolveAbsoluteImageUrl('/uploads/banner.png'),
      'https://apiv1.adltunisie.org/uploads/banner.png',
    );
    assert.strictEqual(
      seo.resolveAbsoluteImageUrl(null),
      'https://adltunisie.org/logo.png',
    );
    assert.strictEqual(
      seo.resolveAbsoluteImageUrl(undefined),
      'https://adltunisie.org/logo.png',
    );
  });

  it('createPageMetadata builds canonical, OpenGraph, and Twitter metadata with absolute logo fallback', () => {
    const meta = seo.createPageMetadata({
      title: 'Projets & Programmes',
      description: 'Découvrez nos initiatives locales.',
      path: '/projects',
      keywords: ['ADL Tunisie', 'projets'],
    });

    assert.strictEqual(meta.title, 'Projets & Programmes');
    assert.strictEqual(meta.description, 'Découvrez nos initiatives locales.');
    assert.deepStrictEqual(meta.keywords, ['ADL Tunisie', 'projets']);
    assert.strictEqual(meta.alternates.canonical, '/projects');
    assert.strictEqual(meta.openGraph.url, 'https://adltunisie.org/projects');
    assert.strictEqual(meta.openGraph.title, 'Projets & Programmes | ADL Tunisie');
    assert.strictEqual(meta.openGraph.locale, 'fr_TN');
    assert.strictEqual(meta.openGraph.images[0].url, 'https://adltunisie.org/logo.png');
    assert.strictEqual(meta.twitter.card, 'summary_large_image');
    assert.deepStrictEqual(meta.twitter.images, ['https://adltunisie.org/logo.png']);
  });

  it('serializeJsonLd escapes < to \\u003c to prevent script tag breakout', () => {
    const serialized = seo.serializeJsonLd({
      '@type': 'Article',
      headline: '</script><script>alert(1)</script>',
    });
    assert.strictEqual(serialized.includes('</script>'), false);
    assert.strictEqual(serialized.includes('\\u003c/script>'), true);
  });
});
