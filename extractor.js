const { chromium } = require('playwright');
const pLimit = require('p-limit');
const path = require('path');
const fs = require('fs');
const { mergeStreams } = require('./merger');

// Concurrency limit: max 2 extractions at once
const limit = pLimit(2);

// Cookie persistence path
const COOKIES_PATH = path.join(__dirname, 'cookies', 'instagram.json');

// Fingerprint config for stability
const BROWSER_CONFIG = {
    viewport: { width: 1920, height: 1080 },
    locale: 'en-US',
    timezoneId: 'America/New_York',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    deviceScaleFactor: 1,
    hasTouch: false,
    isMobile: false
};

async function extractInstagram(url) {
    return limit(async () => {
        let browser = null;

        try {
            // Launch browser
            browser = await chromium.launch({
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-gpu'
                ]
            });

            // Create context with fingerprint stability
            const contextOptions = { ...BROWSER_CONFIG };

            // Load cookies if they exist
            if (fs.existsSync(COOKIES_PATH)) {
                contextOptions.storageState = COOKIES_PATH;
                console.log('Loaded existing cookies');
            }

            const context = await browser.newContext(contextOptions);
            const page = await context.newPage();

            // Navigate to Instagram URL
            await page.goto(url, {
                waitUntil: 'domcontentloaded',
                timeout: 30000
            });

            // Wait for content to load
            await page.waitForTimeout(3000);

            // Check if private/login required
            const isPrivate = await page.evaluate(() => {
                const text = document.body.innerText.toLowerCase();
                return text.includes('log in') && text.includes('see photos') ||
                    text.includes('this account is private') ||
                    text.includes('sorry, this page');
            });

            if (isPrivate) {
                await browser.close();
                return {
                    status: 'private',
                    message: 'This post is private or requires login'
                };
            }

            // Extract video URL from page
            const videoData = await page.evaluate(() => {
                // Method 1: Direct video element
                const video = document.querySelector('video');
                if (video && video.src) {
                    return {
                        video_url: video.src,
                        type: 'direct'
                    };
                }

                // Method 2: Video source element
                const source = document.querySelector('video source');
                if (source && source.src) {
                    return {
                        video_url: source.src,
                        type: 'source'
                    };
                }

                // Method 3: Scan all scripts for video_url
                const scripts = document.querySelectorAll('script');
                for (const script of scripts) {
                    const text = script.textContent || '';

                    // Look for video_url in JSON
                    const videoMatch = text.match(/"video_url"\s*:\s*"([^"]+)"/);
                    if (videoMatch) {
                        return {
                            video_url: videoMatch[1].replace(/\\u0026/g, '&'),
                            type: 'script'
                        };
                    }

                    // Look for playback_video_url
                    const playbackMatch = text.match(/"playback_video_url"\s*:\s*"([^"]+)"/);
                    if (playbackMatch) {
                        return {
                            video_url: playbackMatch[1].replace(/\\u0026/g, '&'),
                            type: 'playback'
                        };
                    }
                }

                // Method 4: Check meta tags
                const ogVideo = document.querySelector('meta[property="og:video"]');
                if (ogVideo && ogVideo.content) {
                    return {
                        video_url: ogVideo.content,
                        type: 'og'
                    };
                }

                return null;
            });

            // Get thumbnail
            const thumbnail = await page.evaluate(() => {
                const ogImage = document.querySelector('meta[property="og:image"]');
                return ogImage ? ogImage.content : null;
            });

            // Get title
            const title = await page.evaluate(() => {
                const ogTitle = document.querySelector('meta[property="og:title"]');
                return ogTitle ? ogTitle.content : 'Instagram Video';
            });

            // Save cookies for future use
            await context.storageState({ path: COOKIES_PATH });

            await browser.close();

            if (!videoData || !videoData.video_url) {
                return {
                    status: 'error',
                    message: 'Could not find video URL'
                };
            }

            console.log(`Extracted via ${videoData.type}: ${videoData.video_url.substring(0, 80)}...`);

            // Check if DASH (separate audio/video) - would need merge
            // For now, assume single MP4
            return {
                status: 'ok',
                video_url: videoData.video_url,
                thumbnail: thumbnail,
                title: title
            };

        } catch (error) {
            console.error('Playwright error:', error.message);
            if (browser) await browser.close();

            return {
                status: 'error',
                message: error.message
            };
        }
    });
}

module.exports = { extractInstagram };
