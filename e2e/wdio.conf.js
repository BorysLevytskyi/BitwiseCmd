import fs from 'node:fs';
import path from 'node:path';

const isTruthy = (value) => value === '1' || value === 'true';

// Base URL of the app under test. `--baseUrl` on the CLI takes precedence.
const baseUrl = process.env.BASE_URL || 'https://bitwisecmd.com';

// Headless in CI (GitHub Actions sets CI=true) or when explicitly requested.
const headless = isTruthy(process.env.HEADLESS) || isTruthy(process.env.CI);

// Chrome for Testing build used by WebdriverIO's built-in browser management.
// WDIO downloads this exact Chrome + matching chromedriver, so runner image
// Chrome updates can't break the suite. Bump deliberately.
const chromeVersion = process.env.CHROME_VERSION || '158.0.8127.88';

// Where WDIO stores downloaded browsers/drivers (default: OS temp dir). CI sets it so it can be cached.
const cacheDir = process.env.WDIO_CACHE_DIR || undefined;

const artifactsDir = path.resolve('artifacts');

// Per-worker state for failure screenshots (see jasmineOpts and afterTest below).
const currentSpec = { name: '', failed: false };

const chromeArgs = headless
    ? ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,1024']
    : [];

export const config = {
    runner: 'local',
    cacheDir,
    specs: ['./test/specs/**/*.js'],
    exclude: [],
    maxInstances: 3,
    capabilities: [{
        browserName: 'chrome',
        browserVersion: chromeVersion,
        'goog:chromeOptions': {
            args: chromeArgs
        }
    }],
    logLevel: 'warn',
    outputDir: artifactsDir,
    bail: 1,
    baseUrl,
    waitforTimeout: 10000,
    connectionRetryTimeout: 120000,
    connectionRetryCount: 3,
    framework: 'jasmine',
    reporters: ['spec'],
    jasmineOpts: {
        defaultTimeoutInterval: 60000,
        // Jasmine expect() failures don't throw, so afterTest reports passed=true for them.
        // Record them here so afterTest can still take a failure screenshot.
        expectationResultHandler: function (passed) {
            if (!passed) {
                currentSpec.failed = true;
            }
        }
    },

    onPrepare: function () {
        fs.mkdirSync(path.join(artifactsDir, 'screenshots'), { recursive: true });
        console.log(`[e2e] baseUrl=${baseUrl} chrome=${chromeVersion} headless=${headless}`);
    },

    before: function () {
        // WDIO passes an empty test object to afterTest with Jasmine; track the spec name ourselves.
        jasmine.getEnv().addReporter({
            specStarted: (spec) => {
                currentSpec.name = spec.fullName;
                currentSpec.failed = false;
            }
        });
    },

    afterTest: async function (test, context, { passed }) {
        if (passed && !currentSpec.failed) {
            return;
        }
        const name = `${currentSpec.name || 'unnamed'}`.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 150);
        await browser.saveScreenshot(path.join(artifactsDir, 'screenshots', `${name}.png`));
    }
};
