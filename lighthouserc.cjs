// Lighthouse CI settings. Runs against the built site in dist/.
// Mobile by default. The CI workflow runs it again with the desktop preset.
module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      url: [
        'http://localhost/index.html',
        'http://localhost/quote.html',
        'http://localhost/gallery.html',
        'http://localhost/staging.html',
        'http://localhost/es.html',
      ],
      // Three runs per page; scores below use the median run, which smooths out
      // the noise on shared CI machines.
      numberOfRuns: 3,
      settings: { chromeFlags: '--no-sandbox --headless=new' },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        'categories:accessibility': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        'categories:best-practices': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        'categories:seo': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
      },
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/reports' },
  },
};
