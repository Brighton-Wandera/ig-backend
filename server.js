require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { extractInstagram } = require('./extractor');
const { proxyVideo } = require('./proxy');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting: 10 requests per minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { status: 'error', message: 'Too many requests, please wait' }
});
app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Main extraction endpoint
app.post('/api/instagram/resolve', async (req, res) => {
  const { url } = req.body;
  
  if (!url || !url.includes('instagram.com')) {
    return res.status(400).json({ 
      status: 'error', 
      message: 'Invalid Instagram URL' 
    });
  }

  try {
    console.log(`[${new Date().toISOString()}] Extracting: ${url}`);
    const result = await extractInstagram(url);
    
    if (result.status === 'ok') {
      // Proxy the video through our server for stability
      const proxyUrl = `/api/stream/${Buffer.from(result.video_url).toString('base64')}`;
      
      res.json({
        status: 'ok',
        video_url: `${req.protocol}://${req.get('host')}${proxyUrl}`,
        thumbnail: result.thumbnail,
        title: result.title,
        cached: false
      });
    } else {
      res.json(result);
    }
  } catch (error) {
    console.error('Extraction error:', error.message);
    res.status(500).json({ 
      status: 'error', 
      message: 'Extraction failed' 
    });
  }
});

// Video proxy/streaming endpoint
app.get('/api/stream/:encodedUrl', async (req, res) => {
  try {
    const videoUrl = Buffer.from(req.params.encodedUrl, 'base64').toString('utf-8');
    await proxyVideo(videoUrl, req, res);
  } catch (error) {
    console.error('Proxy error:', error.message);
    res.status(500).send('Stream failed');
  }
});

app.listen(PORT, () => {
  console.log(`IG Backend running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
