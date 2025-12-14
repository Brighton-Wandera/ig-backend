const https = require('https');
const http = require('http');

/**
 * Proxies video stream from Instagram CDN through our server
 * This prevents URL expiry and adds stability
 */
async function proxyVideo(videoUrl, req, res) {
    return new Promise((resolve, reject) => {
        const url = new URL(videoUrl);
        const protocol = url.protocol === 'https:' ? https : http;

        const options = {
            hostname: url.hostname,
            port: url.port || (url.protocol === 'https:' ? 443 : 80),
            path: url.pathname + url.search,
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://www.instagram.com/',
                'Accept': '*/*'
            }
        };

        // Forward Range header for resumable downloads
        if (req.headers.range) {
            options.headers['Range'] = req.headers.range;
        }

        const proxyReq = protocol.request(options, (proxyRes) => {
            // Forward response headers
            res.writeHead(proxyRes.statusCode, {
                'Content-Type': proxyRes.headers['content-type'] || 'video/mp4',
                'Content-Length': proxyRes.headers['content-length'],
                'Accept-Ranges': 'bytes',
                'Content-Disposition': 'attachment; filename="instagram_video.mp4"'
            });

            // Pipe the video data
            proxyRes.pipe(res);

            proxyRes.on('end', resolve);
            proxyRes.on('error', reject);
        });

        proxyReq.on('error', (error) => {
            console.error('Proxy request error:', error.message);
            reject(error);
        });

        proxyReq.end();
    });
}

module.exports = { proxyVideo };
